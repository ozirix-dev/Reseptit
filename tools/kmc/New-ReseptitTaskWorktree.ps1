#Requires -Version 7
<#
.SYNOPSIS
  Create a task worktree from Reseptit-Active (never from Legacy).

.DESCRIPTION
  Requires KMC preflight PASS on Active, then:
    git -C Active worktree add [-b branch] <path> <start-point>

  Default path: D:\Projects\Worktrees\<BranchNameWithSlashesAsDashes>
  Default start point: origin/main (fetched only if -FetchFirst).

.EXAMPLE
  pwsh -NoProfile -File D:\Projects\Staging\KMC\New-ReseptitTaskWorktree.ps1 `
    -BranchName 'codex/kmc-demo-20261207'
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [string] $BranchName,

    [string] $WorktreePath,

    [string] $ActivePath = 'D:\Projects\Products\Reseptit-Active',
    [string] $LegacyPath = 'D:\Projects\Products\Reseptit',
    [string] $RepoUrl = 'https://github.com/ozirix-dev/Reseptit.git',
    [string] $StartPoint = 'origin/main',
    [string] $PreflightScript = (Join-Path $PSScriptRoot 'Invoke-ReseptitKmcPreflight.ps1'),
    [switch] $FetchFirst,
    [switch] $DryRun
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

. (Join-Path $PSScriptRoot 'ReseptitPathSafety.ps1')

function Write-Info {
    param([Parameter(Mandatory)][string] $Message)
    Write-Host ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $Message)
}

function Emit-Result {
    param(
        [Parameter(Mandatory)][ValidateSet('CREATED', 'HOLD', 'DRY_RUN')][string] $Result,
        [string] $Detail = ''
    )
    Write-Host ''
    Write-Host "RESULT=$Result"
    if ($Detail) { Write-Host "DETAIL=$Detail" }
}

$activeFull = Get-ReseptitCanonicalPath -Path $ActivePath -AllowMissing
$legacyFull = Get-ReseptitCanonicalPath -Path $LegacyPath -AllowMissing

if ($BranchName -notmatch '^(chat\d+|codex)/[A-Za-z0-9._/-]+$') {
    Write-Info "HOLD: BranchName '$BranchName' must start with chatN/ or codex/"
    Emit-Result -Result HOLD -Detail 'Invalid BranchName pattern.'
    exit 2
}

if (-not $WorktreePath) {
    $safe = ($BranchName -replace '[\\/]', '-')
    $WorktreePath = Join-Path 'D:\Projects\Worktrees' ("Reseptit-" + $safe)
}
$wtFull = Get-ReseptitCanonicalPath -Path $WorktreePath -AllowMissing

Write-Info "New-ReseptitTaskWorktree Branch=$BranchName"
Write-Info "WorktreePath=$wtFull"
Write-Info "ActivePath=$activeFull StartPoint=$StartPoint"

if (Test-ReseptitPathIsLegacyTree -CandidatePath $activeFull -LegacyPath $legacyFull) {
    Write-Info (Get-ReseptitLegacyTreeHoldReason -CandidatePath $activeFull -LegacyPath $legacyFull -Label 'ActivePath')
    Emit-Result -Result HOLD -Detail "ActivePath=$activeFull"
    exit 2
}

if (Test-ReseptitPathIsLegacyTree -CandidatePath $wtFull -LegacyPath $legacyFull) {
    Write-Info (Get-ReseptitLegacyTreeHoldReason -CandidatePath $wtFull -LegacyPath $legacyFull -Label 'WorktreePath')
    Emit-Result -Result HOLD -Detail "WorktreePath=$wtFull"
    exit 2
}

# Preflight Active (must be PASS / ACTIVE)
$pf = & pwsh -NoProfile -File $PreflightScript `
    -RepoPath $activeFull `
    -ActivePath $activeFull `
    -LegacyPath $legacyFull `
    -RepoUrl $RepoUrl `
    2>&1
$pfText = @($pf | ForEach-Object { "$_" }) -join [Environment]::NewLine
Write-Host $pfText
if ($pfText -notmatch '(?m)^RESULT=PASS\s*$' -or $pfText -notmatch '(?m)^ROLE=ACTIVE\s*$') {
    Emit-Result -Result HOLD -Detail 'Active preflight did not PASS as ROLE=ACTIVE.'
    exit 2
}

if (Test-Path -LiteralPath $wtFull) {
    Write-Info "HOLD: Worktree path already exists: $wtFull"
    Emit-Result -Result HOLD -Detail "WorktreePath=$wtFull"
    exit 2
}

$parent = Split-Path -Parent $wtFull
if (-not (Test-Path -LiteralPath $parent)) {
    if ($DryRun) {
        Write-Info "DRY: would create parent $parent"
    } else {
        New-Item -ItemType Directory -Path $parent -Force | Out-Null
    }
}

if ($FetchFirst) {
    if ($DryRun) {
        Write-Info 'DRY: would git fetch --no-prune origin'
    } else {
        # Explicit --no-prune overrides fetch.prune=true in local/global config.
        & git -C $activeFull fetch --no-prune origin
        if ($LASTEXITCODE -ne 0) {
            Emit-Result -Result HOLD -Detail 'git fetch failed'
            exit 2
        }
    }
}

$branchExists = & git -C $activeFull show-ref --verify --quiet "refs/heads/$BranchName"
$branchExistsCode = $LASTEXITCODE

if ($DryRun) {
    if ($branchExistsCode -eq 0) {
        Write-Info "DRY: would git worktree add `"$wtFull`" `"$BranchName`""
    } else {
        Write-Info "DRY: would git worktree add -b `"$BranchName`" `"$wtFull`" `"$StartPoint`""
    }
    Emit-Result -Result DRY_RUN -Detail "WorktreePath=$wtFull Branch=$BranchName"
    exit 0
}

if ($branchExistsCode -eq 0) {
    & git -C $activeFull worktree add $wtFull $BranchName
} else {
    & git -C $activeFull worktree add -b $BranchName $wtFull $StartPoint
}
if ($LASTEXITCODE -ne 0) {
    Emit-Result -Result HOLD -Detail 'git worktree add failed'
    exit 2
}

# Verify task worktree preflight
$pfWt = & pwsh -NoProfile -File $PreflightScript `
    -RepoPath $wtFull `
    -ActivePath $activeFull `
    -LegacyPath $legacyFull `
    -RepoUrl $RepoUrl `
    -AllowDirty `
    2>&1
$pfWtText = @($pfWt | ForEach-Object { "$_" }) -join [Environment]::NewLine
Write-Host $pfWtText
if ($pfWtText -notmatch '(?m)^RESULT=PASS\s*$' -or $pfWtText -notmatch '(?m)^ROLE=TASK_WORKTREE\s*$') {
    Emit-Result -Result HOLD -Detail "Worktree created but preflight ROLE was not TASK_WORKTREE. Path=$wtFull"
    exit 2
}

Emit-Result -Result CREATED -Detail "WorktreePath=$wtFull Branch=$BranchName"
exit 0
