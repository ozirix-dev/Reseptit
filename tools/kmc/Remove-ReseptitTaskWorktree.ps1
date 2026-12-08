#Requires -Version 7
<#
.SYNOPSIS
  Safely remove a Reseptit task worktree registered under Active.

.DESCRIPTION
  - Refuses Legacy paths and Legacy-linked worktrees.
  - Requires preflight exit 0 + RESULT=PASS + ROLE=TASK_WORKTREE before any removal.
  - Requires dirty tree empty unless -AllowDirtyDiscard is set with -ConfirmYes.
  - -DeleteBranch only for tool-owned chatN/ or codex/ branch names (`git branch -d --`).
  - Requires explicit -ConfirmYes (owner Kyllä). No mass delete. No --force unless -ForceUnlock.

.EXAMPLE
  pwsh -NoProfile -File D:\Projects\Staging\KMC\Remove-ReseptitTaskWorktree.ps1 `
    -WorktreePath 'D:\Projects\Worktrees\Reseptit-codex-kmc-demo-20261207' `
    -ConfirmYes
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [string] $WorktreePath,

    [string] $ActivePath = 'D:\Projects\Products\Reseptit-Active',
    [string] $LegacyPath = 'D:\Projects\Products\Reseptit',
    [string] $PreflightScript = (Join-Path $PSScriptRoot 'Invoke-ReseptitKmcPreflight.ps1'),
    [switch] $ConfirmYes,
    [switch] $AllowDirtyDiscard,
    [switch] $DeleteBranch,
    [switch] $ForceUnlock,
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
        [Parameter(Mandatory)][ValidateSet('REMOVED', 'HOLD', 'DRY_RUN')][string] $Result,
        [string] $Detail = ''
    )
    Write-Host ''
    Write-Host "RESULT=$Result"
    if ($Detail) { Write-Host "DETAIL=$Detail" }
}

$wtFull = Get-ReseptitCanonicalPath -Path $WorktreePath -AllowMissing
$activeFull = Get-ReseptitCanonicalPath -Path $ActivePath -AllowMissing
$legacyFull = Get-ReseptitCanonicalPath -Path $LegacyPath -AllowMissing

Write-Info "Remove-ReseptitTaskWorktree Path=$wtFull"
Write-Info "ActivePath=$activeFull"

if (-not $ConfirmYes) {
    Write-Info 'HOLD: Owner confirmation missing. Pass -ConfirmYes after review.'
    Emit-Result -Result HOLD -Detail 'ConfirmYes required.'
    exit 2
}

if (Test-ReseptitPathEquals -Left $wtFull -Right $activeFull) {
    Write-Info 'HOLD: Refusing to remove Active root.'
    Emit-Result -Result HOLD
    exit 2
}
if (Test-ReseptitPathIsLegacyTree -CandidatePath $wtFull -LegacyPath $legacyFull) {
    Write-Info (Get-ReseptitLegacyTreeHoldReason -CandidatePath $wtFull -LegacyPath $legacyFull -Label 'WorktreePath')
    Emit-Result -Result HOLD
    exit 2
}

$pf = & pwsh -NoProfile -File $PreflightScript `
    -RepoPath $wtFull `
    -ActivePath $activeFull `
    -LegacyPath $legacyFull `
    -AllowDirty `
    2>&1
# Keep native type: [int]$null becomes 0 and would fail-open.
$pfExit = $LASTEXITCODE
$pfText = @($pf | ForEach-Object { "$_" }) -join [Environment]::NewLine
Write-Host $pfText
if ($pfText -match '(?m)^ROLE=REJECT_LEGACY\s*$') {
    Emit-Result -Result HOLD -Detail 'REJECT_LEGACY'
    exit 2
}
# Fail-closed like New-ReseptitTaskWorktree: ROLE alone is not enough.
if ($null -eq $pfExit -or $pfExit -ne 0 -or $pfText -notmatch '(?m)^RESULT=PASS\s*$' -or $pfText -notmatch '(?m)^ROLE=TASK_WORKTREE\s*$') {
    Emit-Result -Result HOLD -Detail 'Preflight did not PASS as ROLE=TASK_WORKTREE.'
    exit 2
}

$branch = (& git -C $wtFull rev-parse --abbrev-ref HEAD).Trim()
$status = @(& git -C $wtFull status --porcelain=v1 -uall)
if ($status.Count -gt 0 -and -not $AllowDirtyDiscard) {
    Write-Info ("HOLD: Worktree dirty ({0} entries). Pass -AllowDirtyDiscard with -ConfirmYes to discard." -f $status.Count)
    Emit-Result -Result HOLD -Detail 'Dirty worktree.'
    exit 2
}

$ownedBranch = $branch -match '^(chat\d+|codex)/[A-Za-z0-9._/-]+$'
if ($DeleteBranch -and -not $ownedBranch) {
    Write-Info "HOLD: -DeleteBranch refused for branch '$branch' (must match chatN/ or codex/)."
    Emit-Result -Result HOLD -Detail 'DeleteBranch namespace refused before worktree remove.'
    exit 2
}

if ($DryRun) {
    Write-Info "DRY: would git -C Active worktree remove `"$wtFull`""
    if ($DeleteBranch) { Write-Info "DRY: would git branch -d -- `"$branch`"" }
    Emit-Result -Result DRY_RUN -Detail "WorktreePath=$wtFull Branch=$branch"
    exit 0
}

$removeArgs = @('-C', $activeFull, 'worktree', 'remove', $wtFull)
if ($ForceUnlock) { $removeArgs += '--force' }

& git @removeArgs
if ($LASTEXITCODE -ne 0) {
    Emit-Result -Result HOLD -Detail 'git worktree remove failed (locked or dirty?). Retry with -ForceUnlock only if reviewed.'
    exit 2
}

if ($DeleteBranch) {
    & git -C $activeFull branch -d -- $branch
    if ($LASTEXITCODE -ne 0) {
        Write-Info "WARN: worktree removed but branch -d failed for $branch (may be unmerged). Branch kept."
        Emit-Result -Result REMOVED -Detail "WorktreePath=$wtFull BranchKept=$branch"
        exit 0
    }
}

Emit-Result -Result REMOVED -Detail "WorktreePath=$wtFull Branch=$branch"
exit 0
