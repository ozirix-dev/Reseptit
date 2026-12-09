#Requires -Version 7
<#
.SYNOPSIS
  Read-check or create the independent Reseptit ACTIVE clone for KMC.

.DESCRIPTION
  Target: D:\Projects\Products\Reseptit-Active
  Origin: https://github.com/ozirix-dev/Reseptit.git

  Existing target: read-only verification only.
    - Independent clone (own .git directory)
    - Correct origin, branch main, upstream origin/main
    - Reports staged / unstaged / untracked
    - Compares git ls-remote main tip to local HEAD and origin/main
    - RESULT=ALREADY_OK when everything matches and the tree is clean
    - RESULT=HOLD otherwise (including network errors)
    - Never pull / fetch / reset / clean / stash / prune

  Missing target: clone into a unique sibling temp directory, verify, then
  rename into place. RESULT=CREATED only after final verification succeeds.

  Legacy Reseptit and its worktrees are out of scope and never touched.
  ActivePath under LegacyPath (exact or child, component-boundary) is HOLD.

.EXAMPLE
  pwsh -NoProfile -File D:\Projects\Staging\KMC\Ensure-ReseptitActive.ps1
#>
[CmdletBinding()]
param(
    [string] $ActivePath = 'D:\Projects\Products\Reseptit-Active',
    [string] $LegacyPath = 'D:\Projects\Products\Reseptit',
    [string] $RepoUrl = 'https://github.com/ozirix-dev/Reseptit.git',
    [string] $Branch = 'main',
    [string] $Upstream = 'origin/main'
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

. (Join-Path $PSScriptRoot 'ReseptitPathSafety.ps1')

$script:ResultCode = 'HOLD'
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
        [string] $RepoPath
    )

    $argList = [System.Collections.Generic.List[string]]::new()
    if ($RepoPath) {
        $argList.Add('-C')
        $argList.Add($RepoPath)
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

function Test-IsGitWorkTree {
    param([Parameter(Mandatory)][string] $Path)
    if (-not (Test-Path -LiteralPath $Path)) { return $false }
    $r = Invoke-GitText -RepoPath $Path -Arguments @('rev-parse', '--is-inside-work-tree')
    return ($r.ExitCode -eq 0 -and $r.Text -eq 'true')
}

function Get-RemoteMainSha {
    param(
        [Parameter(Mandatory)][string] $Url,
        [Parameter(Mandatory)][string] $BranchName
    )

    $r = Invoke-GitText -Arguments @('ls-remote', $Url, "refs/heads/$BranchName")
    if ($r.ExitCode -ne 0 -or [string]::IsNullOrWhiteSpace($r.Text)) {
        throw "git ls-remote failed for ${Url} refs/heads/${BranchName}: $($r.Text)"
    }

    $line = ($r.Lines | Where-Object { $_ -match '\S' } | Select-Object -First 1)
    if (-not $line) {
        throw "git ls-remote returned no tip for refs/heads/$BranchName"
    }

    $sha = ($line -split '\s+')[0].Trim()
    if ($sha -notmatch '^[0-9a-f]{40}$') {
        throw "Unexpected ls-remote SHA payload: $line"
    }
    return $sha
}

function Get-WorktreeChangeReport {
    param([Parameter(Mandatory)][string] $RepoPath)

    $r = Invoke-GitText -RepoPath $RepoPath -Arguments @('status', '--porcelain=v1', '-uall')
    if ($r.ExitCode -ne 0) {
        throw "git status failed in ${RepoPath}: $($r.Text)"
    }

    $staged = [System.Collections.Generic.List[string]]::new()
    $unstaged = [System.Collections.Generic.List[string]]::new()
    $untracked = [System.Collections.Generic.List[string]]::new()

    foreach ($raw in $r.Lines) {
        $line = "$raw"
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        if ($line.Length -lt 3) { continue }

        $x = $line.Substring(0, 1)
        $y = $line.Substring(1, 1)
        $path = $line.Substring(3)

        if ($x -eq '?' -and $y -eq '?') {
            $untracked.Add($path)
            continue
        }
        if ($x -ne ' ' -and $x -ne '?') {
            $staged.Add("$x $path")
        }
        if ($y -ne ' ' -and $y -ne '?') {
            $unstaged.Add("$y $path")
        }
    }

    return [pscustomobject]@{
        Staged      = @($staged)
        Unstaged    = @($unstaged)
        Untracked   = @($untracked)
        IsClean     = ($staged.Count -eq 0 -and $unstaged.Count -eq 0 -and $untracked.Count -eq 0)
        Porcelain   = @($r.Lines | Where-Object { -not [string]::IsNullOrWhiteSpace("$_") })
    }
}

function Get-RepoSnapshot {
    param([Parameter(Mandatory)][string] $RepoPath)

    $gitPath = Join-Path $RepoPath '.git'
    $gitIsDirectory = Test-Path -LiteralPath $gitPath -PathType Container

    # Locals must not collide with script params ($Branch/$Upstream/$RepoUrl): PS is case-insensitive.
    $headResult = Invoke-GitText -RepoPath $RepoPath -Arguments @('rev-parse', 'HEAD')
    $branchResult = Invoke-GitText -RepoPath $RepoPath -Arguments @('rev-parse', '--abbrev-ref', 'HEAD')
    $originResult = Invoke-GitText -RepoPath $RepoPath -Arguments @('remote', 'get-url', 'origin')
    $upstreamResult = Invoke-GitText -RepoPath $RepoPath -Arguments @('rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}')
    $originMainResult = Invoke-GitText -RepoPath $RepoPath -Arguments @('rev-parse', $Upstream)
    $gitDirResult = Invoke-GitText -RepoPath $RepoPath -Arguments @('rev-parse', '--git-dir')
    $commonDirResult = Invoke-GitText -RepoPath $RepoPath -Arguments @('rev-parse', '--git-common-dir')
    $changes = Get-WorktreeChangeReport -RepoPath $RepoPath

    $resolvedGitDir = $null
    $resolvedCommonDir = $null
    if ($gitDirResult.ExitCode -eq 0) {
        $resolvedGitDir = [System.IO.Path]::GetFullPath((Join-Path $RepoPath $gitDirResult.Text))
    }
    if ($commonDirResult.ExitCode -eq 0) {
        $resolvedCommonDir = [System.IO.Path]::GetFullPath((Join-Path $RepoPath $commonDirResult.Text))
    }
    $expectedGitDir = [System.IO.Path]::GetFullPath((Join-Path $RepoPath '.git'))

    return [pscustomobject]@{
        Path              = $RepoPath
        GitIsDirectory    = $gitIsDirectory
        IndependentClone  = ($gitIsDirectory -and $resolvedGitDir -eq $expectedGitDir -and $resolvedCommonDir -eq $expectedGitDir)
        OriginUrl         = $(if ($originResult.ExitCode -eq 0) { $originResult.Text } else { $null })
        OriginOk          = ($originResult.ExitCode -eq 0 -and (Get-NormalizedRemoteUrl $originResult.Text) -eq (Get-NormalizedRemoteUrl $RepoUrl))
        Branch            = $(if ($branchResult.ExitCode -eq 0) { $branchResult.Text } else { $null })
        BranchOk          = ($branchResult.ExitCode -eq 0 -and $branchResult.Text -eq $Branch)
        Upstream          = $(if ($upstreamResult.ExitCode -eq 0) { $upstreamResult.Text } else { $null })
        UpstreamOk        = ($upstreamResult.ExitCode -eq 0 -and $upstreamResult.Text -eq $Upstream)
        HeadSha           = $(if ($headResult.ExitCode -eq 0) { $headResult.Text } else { $null })
        OriginMainSha     = $(if ($originMainResult.ExitCode -eq 0) { $originMainResult.Text } else { $null })
        Changes           = $changes
        GitDir            = $resolvedGitDir
        CommonDir         = $resolvedCommonDir
    }
}

function Write-Snapshot {
    param(
        [Parameter(Mandatory)] $Snapshot,
        [string] $RemoteMainSha
    )

    Write-Info "Path=$($Snapshot.Path)"
    Write-Info "IndependentClone=$($Snapshot.IndependentClone) (.git directory=$($Snapshot.GitIsDirectory))"
    Write-Info "Origin=$($Snapshot.OriginUrl)"
    Write-Info "Branch=$($Snapshot.Branch) Upstream=$($Snapshot.Upstream)"
    Write-Info "HEAD=$($Snapshot.HeadSha)"
    Write-Info "origin/main(local ref)=$($Snapshot.OriginMainSha)"
    if ($RemoteMainSha) {
        Write-Info "GitHub main (ls-remote)=$RemoteMainSha"
    }
    Write-Info ("Staged={0} Unstaged={1} Untracked={2}" -f `
        $Snapshot.Changes.Staged.Count, `
        $Snapshot.Changes.Unstaged.Count, `
        $Snapshot.Changes.Untracked.Count)
    if (-not $Snapshot.Changes.IsClean) {
        foreach ($item in $Snapshot.Changes.Porcelain) {
            Write-Info "  dirty: $item"
        }
    }
}

function Test-SnapshotReady {
    param(
        [Parameter(Mandatory)] $Snapshot,
        [Parameter(Mandatory)][string] $RemoteMainSha
    )

    $ok = $true

    if (-not $Snapshot.IndependentClone) {
        Add-Hold 'Not an independent clone with its own .git directory (linked worktree or shared git dir).'
        $ok = $false
    }
    if (-not $Snapshot.OriginOk) {
        Add-Hold "Origin mismatch. Expected '$RepoUrl', found '$($Snapshot.OriginUrl)'."
        $ok = $false
    }
    if (-not $Snapshot.BranchOk) {
        Add-Hold "Branch is '$($Snapshot.Branch)', expected '$Branch'."
        $ok = $false
    }
    if (-not $Snapshot.UpstreamOk) {
        Add-Hold "Upstream is '$($Snapshot.Upstream)', expected '$Upstream'."
        $ok = $false
    }
    if (-not $Snapshot.Changes.IsClean) {
        Add-Hold ("Worktree is dirty (staged={0}, unstaged={1}, untracked={2})." -f `
            $Snapshot.Changes.Staged.Count, `
            $Snapshot.Changes.Unstaged.Count, `
            $Snapshot.Changes.Untracked.Count)
        $ok = $false
    }
    if ([string]::IsNullOrWhiteSpace($Snapshot.HeadSha)) {
        Add-Hold 'Unable to resolve local HEAD.'
        $ok = $false
    }
    if ([string]::IsNullOrWhiteSpace($Snapshot.OriginMainSha)) {
        Add-Hold "Unable to resolve local $Upstream."
        $ok = $false
    }

    if ($Snapshot.HeadSha -and $Snapshot.OriginMainSha -and $Snapshot.HeadSha -ne $Snapshot.OriginMainSha) {
        Add-Hold "HEAD ($($Snapshot.HeadSha)) differs from local $Upstream ($($Snapshot.OriginMainSha)). Observation only; not auto-corrected."
        $ok = $false
    }
    if ($Snapshot.HeadSha -and $Snapshot.HeadSha -ne $RemoteMainSha) {
        Add-Hold "HEAD ($($Snapshot.HeadSha)) differs from GitHub $Branch tip ($RemoteMainSha). Observation only; not auto-corrected."
        $ok = $false
    }
    if ($Snapshot.OriginMainSha -and $Snapshot.OriginMainSha -ne $RemoteMainSha) {
        Add-Hold "Local $Upstream ($($Snapshot.OriginMainSha)) differs from GitHub $Branch tip ($RemoteMainSha). Observation only; not auto-corrected."
        $ok = $false
    }

    return $ok
}

function Emit-Result {
    param(
        [Parameter(Mandatory)][ValidateSet('ALREADY_OK', 'CREATED', 'HOLD')][string] $Result,
        [string] $Detail = ''
    )

    $script:ResultCode = $Result
    Write-Host ''
    Write-Host "RESULT=$Result"
    if ($Result -eq 'HOLD') {
        if ($script:HoldReasons.Count -eq 0 -and $Detail) {
            Write-Host "REASON=$Detail"
        } else {
            $i = 1
            foreach ($reason in $script:HoldReasons) {
                Write-Host ("REASON_{0}={1}" -f $i, $reason)
                $i++
            }
            if ($Detail) {
                Write-Host "DETAIL=$Detail"
            }
        }
    } elseif ($Detail) {
        Write-Host "DETAIL=$Detail"
    }
}

function New-TempSiblingPath {
    param([Parameter(Mandatory)][string] $FinalPath)

    $parent = Split-Path -Parent $FinalPath
    $name = Split-Path -Leaf $FinalPath
    $stamp = Get-Date -Format 'yyyyMMddHHmmss'
    $suffix = [Guid]::NewGuid().ToString('N').Substring(0, 8)
    return (Join-Path $parent ("{0}.tmp-{1}-{2}" -f $name, $stamp, $suffix))
}

function Remove-DirectorySafe {
    param([Parameter(Mandatory)][string] $Path)
    if (Test-Path -LiteralPath $Path) {
        Remove-Item -LiteralPath $Path -Recurse -Force -ErrorAction Stop
    }
}

# --- main -------------------------------------------------------------------

$activeFull = Get-ReseptitCanonicalPath -Path $ActivePath -AllowMissing
$legacyFull = Get-ReseptitCanonicalPath -Path $LegacyPath -AllowMissing
Write-Info "Ensure-ReseptitActive (read-check or create)"
Write-Info "ActivePath=$activeFull"
Write-Info "LegacyPath=$legacyFull (never modified)"
Write-Info "RepoUrl=$RepoUrl Branch=$Branch Upstream=$Upstream"

if (Test-ReseptitPathIsLegacyTree -CandidatePath $activeFull -LegacyPath $legacyFull) {
    Add-Hold (Get-ReseptitLegacyTreeHoldReason -CandidatePath $activeFull -LegacyPath $legacyFull -Label 'ActivePath')
    Emit-Result -Result HOLD
    exit 2
}

try {
    $remoteMainSha = Get-RemoteMainSha -Url $RepoUrl -BranchName $Branch
    Write-Info "GitHub $Branch tip via ls-remote: $remoteMainSha"
} catch {
    Add-Hold "Network/ls-remote failure: $($_.Exception.Message)"
    Emit-Result -Result HOLD -Detail 'Could not read current GitHub main SHA.'
    exit 2
}

if (Test-Path -LiteralPath $activeFull) {
    Write-Info 'Target exists — read-only verification (no mutate).'

    if (-not (Test-IsGitWorkTree -Path $activeFull)) {
        Add-Hold "Path exists but is not a git work tree: $activeFull"
        Emit-Result -Result HOLD
        exit 2
    }

    try {
        $snapshot = Get-RepoSnapshot -RepoPath $activeFull
        Write-Snapshot -Snapshot $snapshot -RemoteMainSha $remoteMainSha
        $ready = Test-SnapshotReady -Snapshot $snapshot -RemoteMainSha $remoteMainSha
        if ($ready) {
            Emit-Result -Result ALREADY_OK -Detail "HEAD=$($snapshot.HeadSha)"
            exit 0
        }

        Emit-Result -Result HOLD -Detail 'Existing Active clone did not pass read-only checks.'
        exit 2
    } catch {
        Add-Hold "Read-only verification failed: $($_.Exception.Message)"
        Emit-Result -Result HOLD
        exit 2
    }
}

# Missing target → create via temp sibling
Write-Info 'Target missing — creating via unique sibling temp clone.'
$parent = Split-Path -Parent $activeFull
if (-not (Test-Path -LiteralPath $parent)) {
    New-Item -ItemType Directory -Path $parent -Force | Out-Null
    Write-Info "Created parent directory: $parent"
}

$tempPath = New-TempSiblingPath -FinalPath $activeFull
Write-Info "Temp clone path: $tempPath"

try {
    $clone = Invoke-GitText -Arguments @(
        'clone',
        '--branch', $Branch,
        '--single-branch',
        '--origin', 'origin',
        $RepoUrl,
        $tempPath
    )
    if ($clone.ExitCode -ne 0) {
        throw "git clone failed: $($clone.Text)"
    }

    # Ensure upstream tracking is origin/main (clone usually sets this for single-branch).
    $upstreamNow = Invoke-GitText -RepoPath $tempPath -Arguments @('rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}')
    if ($upstreamNow.ExitCode -ne 0 -or $upstreamNow.Text -ne $Upstream) {
        $set = Invoke-GitText -RepoPath $tempPath -Arguments @('branch', "--set-upstream-to=$Upstream", $Branch)
        if ($set.ExitCode -ne 0) {
            throw "Failed to set upstream ${Upstream}: $($set.Text)"
        }
    }

    $tempSnapshot = Get-RepoSnapshot -RepoPath $tempPath
    Write-Info 'Pre-rename verification of temp clone:'
    Write-Snapshot -Snapshot $tempSnapshot -RemoteMainSha $remoteMainSha
    if (-not (Test-SnapshotReady -Snapshot $tempSnapshot -RemoteMainSha $remoteMainSha)) {
        throw 'Temp clone failed verification before rename.'
    }

    if (Test-Path -LiteralPath $activeFull) {
        Add-Hold "Target appeared during clone. Temp=$tempPath Final=$activeFull"
        Emit-Result -Result HOLD -Detail 'Refusing rename because destination now exists.'
        exit 2
    }

    Move-Item -LiteralPath $tempPath -Destination $activeFull
    Write-Info "Moved temp clone into place: $activeFull"

    $finalSnapshot = Get-RepoSnapshot -RepoPath $activeFull
    Write-Info 'Final verification:'
    Write-Snapshot -Snapshot $finalSnapshot -RemoteMainSha $remoteMainSha
    if (-not (Test-SnapshotReady -Snapshot $finalSnapshot -RemoteMainSha $remoteMainSha)) {
        Add-Hold 'Final verification failed after rename.'
        Emit-Result -Result HOLD -Detail "ActivePath=$activeFull"
        exit 2
    }

    Emit-Result -Result CREATED -Detail "HEAD=$($finalSnapshot.HeadSha) Path=$activeFull"
    exit 0
} catch {
    Add-Hold $_.Exception.Message
    if ((Test-Path -LiteralPath $tempPath) -and -not (Test-Path -LiteralPath $activeFull)) {
        Write-Info "Leaving failed temp clone for inspection: $tempPath"
    }
    Emit-Result -Result HOLD -Detail "TempPath=$tempPath ActivePath=$activeFull"
    exit 2
}
