#Requires -Version 7
<#
.SYNOPSIS
  KMC preflight before Codex / QA / Playwright on Reseptit.

.DESCRIPTION
  Read-only identity gate. Does not clone or sync.

  Roles:
    ACTIVE         — D:\Projects\Products\Reseptit-Active (exact path)
    TASK_WORKTREE  — linked worktree whose common git dir is Active's .git
    REJECT_LEGACY  — Legacy path or Legacy-linked worktree

  RESULT=PASS|HOLD

.EXAMPLE
  pwsh -NoProfile -File D:\Projects\Staging\KMC\Invoke-ReseptitKmcPreflight.ps1

.EXAMPLE
  pwsh -NoProfile -File D:\Projects\Staging\KMC\Invoke-ReseptitKmcPreflight.ps1 -AllowDirty
#>
[CmdletBinding()]
param(
    [string] $RepoPath = 'D:\Projects\Products\Reseptit-Active',
    [string] $ActivePath = 'D:\Projects\Products\Reseptit-Active',
    [string] $LegacyPath = 'D:\Projects\Products\Reseptit',
    [string] $RepoUrl = 'https://github.com/ozirix-dev/Reseptit.git',
    [string] $ExpectedMainBranch = 'main',
    [switch] $AllowDirty,
    [switch] $RequireMainTip
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

. (Join-Path $PSScriptRoot 'ReseptitPathSafety.ps1')

$script:HoldReasons = [System.Collections.Generic.List[string]]::new()

function Write-Info {
    param([Parameter(Mandatory)][string] $Message)
    Write-Host ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $Message)
}

function Add-Hold {
    param([Parameter(Mandatory)][string] $Reason)
    $script:HoldReasons.Add($Reason)
    Write-Host ("[{0}] HOLD: {1}" -f (Get-Date -Format 'HH:mm:ss'), $Reason)
}

function Get-NormalizedRemoteUrl {
    param([Parameter(Mandatory)][string] $Url)
    $normalized = $Url.Trim().TrimEnd('/')
    if ($normalized.EndsWith('.git', [System.StringComparison]::OrdinalIgnoreCase)) {
        $normalized = $normalized.Substring(0, $normalized.Length - 4)
    }
    return $normalized.ToLowerInvariant()
}

function Invoke-GitText {
    param(
        [Parameter(Mandatory)][string[]] $Arguments,
        [string] $RepoPathLocal
    )
    $argList = [System.Collections.Generic.List[string]]::new()
    if ($RepoPathLocal) {
        $argList.Add('-C')
        $argList.Add($RepoPathLocal)
    }
    $argList.AddRange($Arguments)
    $output = & git @($argList.ToArray()) 2>&1
    $code = $LASTEXITCODE
    $text = @($output | ForEach-Object { "$_" }) -join [Environment]::NewLine
    return [pscustomobject]@{
        ExitCode = $code
        Text     = $text.Trim()
        Lines    = @($output | ForEach-Object { "$_" })
    }
}

function Emit-Result {
    param(
        [Parameter(Mandatory)][ValidateSet('PASS', 'HOLD')][string] $Result,
        [string] $Role = '',
        [string] $Detail = ''
    )
    Write-Host ''
    Write-Host "RESULT=$Result"
    if ($Role) { Write-Host "ROLE=$Role" }
    if ($Result -eq 'HOLD') {
        $i = 1
        foreach ($reason in $script:HoldReasons) {
            Write-Host ("REASON_{0}={1}" -f $i, $reason)
            $i++
        }
        if ($Detail) { Write-Host "DETAIL=$Detail" }
    } elseif ($Detail) {
        Write-Host "DETAIL=$Detail"
    }
}

# --- main -------------------------------------------------------------------

$repoFull = Get-ReseptitCanonicalPath -Path $RepoPath -AllowMissing
$activeFull = Get-ReseptitCanonicalPath -Path $ActivePath -AllowMissing
$legacyFull = Get-ReseptitCanonicalPath -Path $LegacyPath -AllowMissing

Write-Info 'Invoke-ReseptitKmcPreflight (read-only)'
Write-Info "RepoPath=$repoFull"
Write-Info "ActivePath=$activeFull"
Write-Info "LegacyPath=$legacyFull"

$role = 'UNKNOWN'

if ((Test-ReseptitSuppliedPathUnclear -Original $RepoPath -Canonical $repoFull) -or
    (Test-ReseptitSuppliedPathUnclear -Original $ActivePath -Canonical $activeFull) -or
    (Test-ReseptitSuppliedPathUnclear -Original $LegacyPath -Canonical $legacyFull)) {
    Add-Hold 'Preflight path resolution is ambiguous or broken. Refusing.'
    Emit-Result -Result HOLD -Role REJECT_LEGACY
    exit 2
}

if (-not (Test-Path -LiteralPath $repoFull)) {
    Add-Hold "RepoPath does not exist: $repoFull"
    Emit-Result -Result HOLD -Role REJECT_LEGACY
    exit 2
}

$inside = Invoke-GitText -RepoPathLocal $repoFull -Arguments @('rev-parse', '--is-inside-work-tree')
if ($inside.ExitCode -ne 0 -or $inside.Text -ne 'true') {
    Add-Hold "Not a git work tree: $repoFull"
    Emit-Result -Result HOLD -Role 'UNKNOWN'
    exit 2
}

# Reject Legacy root and any path under Legacy (component-boundary).
if (Test-ReseptitPathIsLegacyTree -CandidatePath $repoFull -LegacyPath $legacyFull) {
    $role = 'REJECT_LEGACY'
    Add-Hold (Get-ReseptitLegacyTreeHoldReason -CandidatePath $repoFull -LegacyPath $legacyFull -Label 'RepoPath')
    Emit-Result -Result HOLD -Role $role
    exit 2
}

function Resolve-GitPath {
    param(
        [Parameter(Mandatory)][string] $RepoRoot,
        [Parameter(Mandatory)][string] $GitReportedPath
    )
    if ([string]::IsNullOrWhiteSpace($GitReportedPath)) { return $null }
    if ([System.IO.Path]::IsPathRooted($GitReportedPath)) {
        return [System.IO.Path]::GetFullPath($GitReportedPath)
    }
    return [System.IO.Path]::GetFullPath((Join-Path $RepoRoot $GitReportedPath))
}

$gitPath = Join-Path $repoFull '.git'
$gitIsDir = Test-Path -LiteralPath $gitPath -PathType Container
$gitDirResult = Invoke-GitText -RepoPathLocal $repoFull -Arguments @('rev-parse', '--git-dir')
$commonDirResult = Invoke-GitText -RepoPathLocal $repoFull -Arguments @('rev-parse', '--git-common-dir')
$resolvedGitDir = Resolve-GitPath -RepoRoot $repoFull -GitReportedPath $gitDirResult.Text
$resolvedCommonDir = Resolve-GitPath -RepoRoot $repoFull -GitReportedPath $commonDirResult.Text
$activeGitDir = [System.IO.Path]::GetFullPath((Join-Path $activeFull '.git'))
$legacyGitDir = [System.IO.Path]::GetFullPath((Join-Path $legacyFull '.git'))

if ($resolvedCommonDir -and (
        (Test-ReseptitPathEquals -Left $resolvedCommonDir -Right $legacyGitDir) -or
        (Test-ReseptitPathIsSameOrUnder -Candidate $resolvedCommonDir -Root $legacyFull)
    )) {
    $role = 'REJECT_LEGACY'
    Add-Hold "RepoPath shares Legacy git directory ($resolvedCommonDir)."
    Emit-Result -Result HOLD -Role $role
    exit 2
}

if ((Test-ReseptitPathEquals -Left $repoFull -Right $activeFull) -and $gitIsDir -and (Test-ReseptitPathEquals -Left $resolvedCommonDir -Right $activeGitDir)) {
    $role = 'ACTIVE'
} elseif (Test-ReseptitPathEquals -Left $resolvedCommonDir -Right $activeGitDir) {
    $role = 'TASK_WORKTREE'
} elseif ($gitIsDir -and (Test-ReseptitPathEquals -Left $resolvedCommonDir -Right $resolvedGitDir)) {
    # Independent clone that is not Active and not Legacy — hold unless it matches expected Active
    $role = 'UNKNOWN'
    Add-Hold "Independent clone at $repoFull is not the Active root ($activeFull)."
} else {
    $role = 'UNKNOWN'
    Add-Hold "Unable to classify role for $repoFull (common-dir=$resolvedCommonDir)."
}

$originResult = Invoke-GitText -RepoPathLocal $repoFull -Arguments @('remote', 'get-url', 'origin')
$originUrl = if ($originResult.ExitCode -eq 0) { $originResult.Text } else { $null }
$originOk = ($originResult.ExitCode -eq 0 -and (Get-NormalizedRemoteUrl $originUrl) -eq (Get-NormalizedRemoteUrl $RepoUrl))
if (-not $originOk) {
    Add-Hold "Origin mismatch. Expected '$RepoUrl', found '$originUrl'."
}

$branchResult = Invoke-GitText -RepoPathLocal $repoFull -Arguments @('rev-parse', '--abbrev-ref', 'HEAD')
$branchName = if ($branchResult.ExitCode -eq 0) { $branchResult.Text } else { $null }
$headResult = Invoke-GitText -RepoPathLocal $repoFull -Arguments @('rev-parse', 'HEAD')
$headSha = if ($headResult.ExitCode -eq 0) { $headResult.Text } else { $null }

Write-Info "ROLE=$role"
Write-Info "Origin=$originUrl"
Write-Info "Branch=$branchName"
Write-Info "HEAD=$headSha"
Write-Info "GitCommonDir=$resolvedCommonDir"

$status = Invoke-GitText -RepoPathLocal $repoFull -Arguments @('status', '--porcelain=v1', '-uall')
$dirtyLines = @($status.Lines | Where-Object { -not [string]::IsNullOrWhiteSpace("$_") })
$isClean = ($dirtyLines.Count -eq 0)
Write-Info ("DirtyEntries={0} AllowDirty={1}" -f $dirtyLines.Count, [bool]$AllowDirty)
if (-not $isClean -and -not $AllowDirty) {
    Add-Hold ("Worktree is dirty ({0} entries). Pass -AllowDirty only when explicitly authorized." -f $dirtyLines.Count)
    foreach ($line in ($dirtyLines | Select-Object -First 12)) { Write-Info "  dirty: $line" }
}

# ACTIVE root is fail-closed: must be on ExpectedMainBranch and match GitHub tip.
if ($role -eq 'ACTIVE') {
    if ($branchName -ne $ExpectedMainBranch) {
        Add-Hold "ACTIVE root must be on '$ExpectedMainBranch', found '$branchName'. Refusing ROLE=ACTIVE PASS."
    }
}

if ($RequireMainTip -or $role -eq 'ACTIVE') {
    try {
        $ls = Invoke-GitText -Arguments @('ls-remote', $RepoUrl, "refs/heads/$ExpectedMainBranch")
        if ($ls.ExitCode -ne 0 -or [string]::IsNullOrWhiteSpace($ls.Text)) {
            throw $ls.Text
        }
        $remoteTip = (($ls.Lines | Where-Object { $_ -match '\S' } | Select-Object -First 1) -split '\s+')[0]
        Write-Info "GitHub $ExpectedMainBranch tip=$remoteTip"
        if ($role -eq 'ACTIVE' -and $branchName -eq $ExpectedMainBranch -and $headSha -ne $remoteTip) {
            Add-Hold "ACTIVE main HEAD ($headSha) differs from GitHub tip ($remoteTip). Run Sync-ReseptitActive.ps1."
        }
        if ($RequireMainTip -and $headSha -ne $remoteTip) {
            Add-Hold "RequireMainTip: HEAD ($headSha) != ls-remote tip ($remoteTip)."
        }
    } catch {
        Add-Hold "Network/ls-remote failure while checking main tip: $($_.Exception.Message)"
    }
}

if ($script:HoldReasons.Count -gt 0 -or $role -eq 'REJECT_LEGACY' -or $role -eq 'UNKNOWN') {
    if ($role -eq 'UNKNOWN' -and $script:HoldReasons.Count -eq 0) {
        Add-Hold 'Role UNKNOWN.'
    }
    Emit-Result -Result HOLD -Role $role -Detail "RepoPath=$repoFull HEAD=$headSha"
    exit 2
}

Emit-Result -Result PASS -Role $role -Detail "RepoPath=$repoFull Branch=$branchName HEAD=$headSha"
exit 0
