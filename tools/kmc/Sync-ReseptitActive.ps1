#Requires -Version 7
<#
.SYNOPSIS
  Explicit fast-forward sync of Reseptit-Active to GitHub main.

.DESCRIPTION
  Separate from Ensure-ReseptitActive.ps1 (read-only / create).

  - Requires an existing independent Active clone.
  - RESULT=ALREADY_OK when clean and HEAD == origin/main == ls-remote tip.
  - RESULT=SYNCED after fetch + merge --ff-only when clean and behind.
  - RESULT=HOLD for dirty, diverged, wrong origin, linked worktree, or network errors.
  - Never reset / clean / stash / prune. Fetch uses `git fetch --no-prune origin`
    so config `fetch.prune=true` cannot delete remote-tracking refs.
  - Never touches Legacy Reseptit.

.EXAMPLE
  pwsh -NoProfile -File D:\Projects\Staging\KMC\Sync-ReseptitActive.ps1
#>
[CmdletBinding()]
param(
    [string] $ActivePath = 'D:\Projects\Products\Reseptit-Active',
    [string] $LegacyPath = 'D:\Projects\Products\Reseptit',
    [string] $RepoUrl = 'https://github.com/ozirix-dev/Reseptit.git',
    [string] $Branch = 'main',
    [string] $Upstream = 'origin/main',
    [int] $FetchRetries = 4,
    [int] $FetchRetryDelaySeconds = 5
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

function Emit-Result {
    param(
        [Parameter(Mandatory)][ValidateSet('ALREADY_OK', 'SYNCED', 'HOLD')][string] $Result,
        [string] $Detail = ''
    )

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
            if ($Detail) { Write-Host "DETAIL=$Detail" }
        }
    } elseif ($Detail) {
        Write-Host "DETAIL=$Detail"
    }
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
    if (-not $line) { throw "git ls-remote returned no tip for refs/heads/$BranchName" }
    $sha = ($line -split '\s+')[0].Trim()
    if ($sha -notmatch '^[0-9a-f]{40}$') { throw "Unexpected ls-remote SHA payload: $line" }
    return $sha
}

function Get-WorktreeChangeReport {
    param([Parameter(Mandatory)][string] $RepoPath)

    $r = Invoke-GitText -RepoPath $RepoPath -Arguments @('status', '--porcelain=v1', '-uall')
    if ($r.ExitCode -ne 0) { throw "git status failed in ${RepoPath}: $($r.Text)" }

    $staged = [System.Collections.Generic.List[string]]::new()
    $unstaged = [System.Collections.Generic.List[string]]::new()
    $untracked = [System.Collections.Generic.List[string]]::new()

    foreach ($raw in $r.Lines) {
        $line = "$raw"
        if ([string]::IsNullOrWhiteSpace($line) -or $line.Length -lt 3) { continue }
        $x = $line.Substring(0, 1)
        $y = $line.Substring(1, 1)
        $path = $line.Substring(3)
        if ($x -eq '?' -and $y -eq '?') { $untracked.Add($path); continue }
        if ($x -ne ' ' -and $x -ne '?') { $staged.Add("$x $path") }
        if ($y -ne ' ' -and $y -ne '?') { $unstaged.Add("$y $path") }
    }

    return [pscustomobject]@{
        Staged    = @($staged)
        Unstaged  = @($unstaged)
        Untracked = @($untracked)
        IsClean   = ($staged.Count -eq 0 -and $unstaged.Count -eq 0 -and $untracked.Count -eq 0)
        Porcelain = @($r.Lines | Where-Object { -not [string]::IsNullOrWhiteSpace("$_") })
    }
}

function Get-RepoSnapshot {
    param([Parameter(Mandatory)][string] $RepoPath)

    $gitPath = Join-Path $RepoPath '.git'
    $gitIsDirectory = Test-Path -LiteralPath $gitPath -PathType Container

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
        Path             = $RepoPath
        GitIsDirectory   = $gitIsDirectory
        IndependentClone = ($gitIsDirectory -and $resolvedGitDir -eq $expectedGitDir -and $resolvedCommonDir -eq $expectedGitDir)
        OriginUrl        = $(if ($originResult.ExitCode -eq 0) { $originResult.Text } else { $null })
        OriginOk         = ($originResult.ExitCode -eq 0 -and (Get-NormalizedRemoteUrl $originResult.Text) -eq (Get-NormalizedRemoteUrl $RepoUrl))
        BranchName       = $(if ($branchResult.ExitCode -eq 0) { $branchResult.Text } else { $null })
        BranchOk         = ($branchResult.ExitCode -eq 0 -and $branchResult.Text -eq $Branch)
        UpstreamName     = $(if ($upstreamResult.ExitCode -eq 0) { $upstreamResult.Text } else { $null })
        UpstreamOk       = ($upstreamResult.ExitCode -eq 0 -and $upstreamResult.Text -eq $Upstream)
        HeadSha          = $(if ($headResult.ExitCode -eq 0) { $headResult.Text } else { $null })
        OriginMainSha    = $(if ($originMainResult.ExitCode -eq 0) { $originMainResult.Text } else { $null })
        Changes          = $changes
    }
}

function Write-Snapshot {
    param(
        [Parameter(Mandatory)] $Snapshot,
        [string] $RemoteMainSha
    )
    Write-Info "Path=$($Snapshot.Path)"
    Write-Info "IndependentClone=$($Snapshot.IndependentClone)"
    Write-Info "Origin=$($Snapshot.OriginUrl)"
    Write-Info "Branch=$($Snapshot.BranchName) Upstream=$($Snapshot.UpstreamName)"
    Write-Info "HEAD=$($Snapshot.HeadSha)"
    Write-Info "origin/main(local ref)=$($Snapshot.OriginMainSha)"
    if ($RemoteMainSha) { Write-Info "GitHub main (ls-remote)=$RemoteMainSha" }
    Write-Info ("Staged={0} Unstaged={1} Untracked={2}" -f `
        $Snapshot.Changes.Staged.Count, $Snapshot.Changes.Unstaged.Count, $Snapshot.Changes.Untracked.Count)
    if (-not $Snapshot.Changes.IsClean) {
        foreach ($item in $Snapshot.Changes.Porcelain) { Write-Info "  dirty: $item" }
    }
}

function Test-StructuralReady {
    param([Parameter(Mandatory)] $Snapshot)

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
        Add-Hold "Branch is '$($Snapshot.BranchName)', expected '$Branch'."
        $ok = $false
    }
    if (-not $Snapshot.UpstreamOk) {
        Add-Hold "Upstream is '$($Snapshot.UpstreamName)', expected '$Upstream'."
        $ok = $false
    }
    if (-not $Snapshot.Changes.IsClean) {
        Add-Hold ("Worktree is dirty (staged={0}, unstaged={1}, untracked={2})." -f `
            $Snapshot.Changes.Staged.Count, $Snapshot.Changes.Unstaged.Count, $Snapshot.Changes.Untracked.Count)
        $ok = $false
    }
    if ([string]::IsNullOrWhiteSpace($Snapshot.HeadSha)) {
        Add-Hold 'Unable to resolve local HEAD.'
        $ok = $false
    }
    if ([string]::IsNullOrWhiteSpace($Snapshot.OriginMainSha)) {
        Add-Hold "Unable to resolve local ${Upstream}."
        $ok = $false
    }
    return $ok
}

# --- main -------------------------------------------------------------------

$activeFull = Get-ReseptitCanonicalPath -Path $ActivePath -AllowMissing
$legacyFull = Get-ReseptitCanonicalPath -Path $LegacyPath -AllowMissing
Write-Info 'Sync-ReseptitActive (explicit ff-only)'
Write-Info "ActivePath=$activeFull"
Write-Info "LegacyPath=$legacyFull (never modified)"
Write-Info "RepoUrl=$RepoUrl Branch=$Branch Upstream=$Upstream"

if (Test-ReseptitPathIsLegacyTree -CandidatePath $activeFull -LegacyPath $legacyFull) {
    Add-Hold (Get-ReseptitLegacyTreeHoldReason -CandidatePath $activeFull -LegacyPath $legacyFull -Label 'ActivePath')
    Emit-Result -Result HOLD
    exit 2
}

if (-not (Test-Path -LiteralPath $activeFull)) {
    Add-Hold "Active path missing. Run Ensure-ReseptitActive.ps1 first: $activeFull"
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

$inside = Invoke-GitText -RepoPath $activeFull -Arguments @('rev-parse', '--is-inside-work-tree')
if ($inside.ExitCode -ne 0 -or $inside.Text -ne 'true') {
    Add-Hold "Path is not a git work tree: $activeFull"
    Emit-Result -Result HOLD
    exit 2
}

$snapshot = Get-RepoSnapshot -RepoPath $activeFull
Write-Snapshot -Snapshot $snapshot -RemoteMainSha $remoteMainSha
if (-not (Test-StructuralReady -Snapshot $snapshot)) {
    Emit-Result -Result HOLD -Detail 'Structural/preflight checks failed; no sync attempted.'
    exit 2
}

# Already at tip: no fetch needed
if ($snapshot.HeadSha -eq $remoteMainSha -and $snapshot.OriginMainSha -eq $remoteMainSha) {
    Emit-Result -Result ALREADY_OK -Detail "HEAD=$($snapshot.HeadSha)"
    exit 0
}

# Before fetch: local HEAD must still equal local origin/main (both may be stale).
if ($snapshot.HeadSha -ne $snapshot.OriginMainSha) {
    Add-Hold "HEAD ($($snapshot.HeadSha)) differs from local ${Upstream} ($($snapshot.OriginMainSha)) before fetch. Diverged local history; refusing auto-sync."
    Emit-Result -Result HOLD
    exit 2
}

Write-Info 'Fetching origin...'
$fetched = $false
$lastFetchError = $null
for ($attempt = 1; $attempt -le [Math]::Max(1, $FetchRetries); $attempt++) {
    $fetch = Invoke-GitText -RepoPath $activeFull -Arguments @('fetch', '--no-prune', 'origin')
    if ($fetch.ExitCode -eq 0) {
        $fetched = $true
        Write-Info "Fetch OK (attempt $attempt/$FetchRetries)"
        break
    }
    $lastFetchError = $fetch.Text
    Write-Info "Fetch attempt $attempt/$FetchRetries failed: $($fetch.Text)"
    if ($attempt -lt $FetchRetries) { Start-Sleep -Seconds $FetchRetryDelaySeconds }
}
if (-not $fetched) {
    Add-Hold "Unable to fetch origin after $FetchRetries attempts: $lastFetchError"
    Emit-Result -Result HOLD
    exit 2
}

# Re-check cleanliness after fetch (should be unchanged)
$postFetchChanges = Get-WorktreeChangeReport -RepoPath $activeFull
if (-not $postFetchChanges.IsClean) {
    Add-Hold 'Worktree became dirty during fetch window; refusing merge.'
    Emit-Result -Result HOLD
    exit 2
}

$headAfter = (Invoke-GitText -RepoPath $activeFull -Arguments @('rev-parse', 'HEAD')).Text
$originAfter = (Invoke-GitText -RepoPath $activeFull -Arguments @('rev-parse', $Upstream)).Text
Write-Info "After fetch HEAD=$headAfter ${Upstream}=$originAfter"

if ($headAfter -eq $originAfter -and $originAfter -eq $remoteMainSha) {
    Emit-Result -Result ALREADY_OK -Detail "HEAD=$headAfter"
    exit 0
}

$mergeBase = Invoke-GitText -RepoPath $activeFull -Arguments @('merge-base', 'HEAD', $Upstream)
if ($mergeBase.ExitCode -ne 0) {
    Add-Hold "Unable to compute merge-base with ${Upstream}: $($mergeBase.Text)"
    Emit-Result -Result HOLD
    exit 2
}
if ($mergeBase.Text -ne $headAfter) {
    Add-Hold "Active main has diverged from ${Upstream}. HEAD=$headAfter tip=$originAfter merge-base=$($mergeBase.Text). Refusing non-ff sync."
    Emit-Result -Result HOLD
    exit 2
}

Write-Info "Fast-forwarding $Branch $($headAfter.Substring(0,7)) -> $($originAfter.Substring(0,7))"
$merge = Invoke-GitText -RepoPath $activeFull -Arguments @('merge', '--ff-only', $Upstream)
if ($merge.ExitCode -ne 0) {
    Add-Hold "ff-only merge failed: $($merge.Text)"
    Emit-Result -Result HOLD
    exit 2
}

$finalHead = (Invoke-GitText -RepoPath $activeFull -Arguments @('rev-parse', 'HEAD')).Text
$finalOrigin = (Invoke-GitText -RepoPath $activeFull -Arguments @('rev-parse', $Upstream)).Text
$finalChanges = Get-WorktreeChangeReport -RepoPath $activeFull

# Fresh ls-remote to confirm tip (network HOLD if fails)
try {
    $remoteFinal = Get-RemoteMainSha -Url $RepoUrl -BranchName $Branch
} catch {
    Add-Hold "Post-sync ls-remote failure: $($_.Exception.Message)"
    Emit-Result -Result HOLD -Detail "Local HEAD after merge=$finalHead"
    exit 2
}

if (-not $finalChanges.IsClean) {
    Add-Hold 'Worktree dirty after merge; unexpected.'
    Emit-Result -Result HOLD
    exit 2
}
if ($finalHead -ne $finalOrigin -or $finalHead -ne $remoteFinal) {
    Add-Hold "Post-sync mismatch. HEAD=$finalHead ${Upstream}=$finalOrigin ls-remote=$remoteFinal"
    Emit-Result -Result HOLD
    exit 2
}

Write-Info 'Legacy repo was not modified.'
Emit-Result -Result SYNCED -Detail "HEAD=$finalHead"
exit 0
