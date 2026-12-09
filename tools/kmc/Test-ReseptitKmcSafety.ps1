#Requires -Version 7
<#
.SYNOPSIS
  Regression harness for Chat 2 HOLD findings on PR #1136:
  Legacy path boundaries, no-prune fetch, ACTIVE feature-branch fail-closed.
#>
[CmdletBinding()]
param(
    [string] $ToolsRoot = $PSScriptRoot
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

. (Join-Path $ToolsRoot 'ReseptitPathSafety.ps1')

function Assert-True {
    param([bool] $Condition, [string] $Message)
    if (-not $Condition) { throw "ASSERT: $Message" }
}

$EnsureScript = Join-Path $ToolsRoot 'Ensure-ReseptitActive.ps1'
$SyncScript = Join-Path $ToolsRoot 'Sync-ReseptitActive.ps1'
$PreflightScript = Join-Path $ToolsRoot 'Invoke-ReseptitKmcPreflight.ps1'
$NewWtScript = Join-Path $ToolsRoot 'New-ReseptitTaskWorktree.ps1'
$RemoveScript = Join-Path $ToolsRoot 'Remove-ReseptitTaskWorktree.ps1'

$root = Join-Path ([System.IO.Path]::GetTempPath()) ("kmc-safety-" + [Guid]::NewGuid().ToString('N'))
$remote = Join-Path $root 'remote.git'
$seed = Join-Path $root 'seed'
$products = Join-Path $root 'Products'
$legacy = Join-Path $products 'Reseptit'
$activeSibling = Join-Path $products 'Reseptit-Active'
$legacyChild = Join-Path $legacy 'nested-active'
$results = [System.Collections.Generic.List[object]]::new()

Write-Host "Safety harness root: $root"
New-Item -ItemType Directory -Path $products -Force | Out-Null

try {
    # --- unit: component-boundary path helper ---
    Assert-True (-not (Test-ReseptitPathIsSameOrUnder -Candidate $activeSibling -Root $legacy)) `
        'sibling Reseptit-Active must NOT be under Reseptit'
    Assert-True (Test-ReseptitPathIsSameOrUnder -Candidate $legacyChild -Root $legacy) `
        'legacy child must be under Legacy'
    Assert-True (Test-ReseptitPathIsSameOrUnder -Candidate $legacy -Root $legacy) `
        'legacy exact must match'
    $results.Add([pscustomobject]@{ Test = 'path_component_boundary'; Pass = $true })

    # Junction redirect (Windows). Missing child and an existing child must both
    # resolve through the intermediate junction, not only the leaf LinkTarget.
    $junctionOk = $false
    $junctionAlias = Join-Path $root 'legacy-alias'
    $existingChild = Join-Path $legacy 'existing-child'
    $legacyBefore = ''
    try {
        New-Item -ItemType Directory -Path $existingChild -Force | Out-Null
        Set-Content -LiteralPath (Join-Path $existingChild 'keep.txt') -Value 'unchanged' -Encoding utf8
        cmd /c "mklink /J `"$junctionAlias`" `"$legacy`"" | Out-Null
        if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $junctionAlias)) {
            $underAlias = Join-Path $junctionAlias 'child'
            Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $underAlias -LegacyPath $legacy) `
                'path under junction alias to Legacy must be rejected as Legacy tree'
            $existingViaAlias = Join-Path $junctionAlias 'existing-child'
            Assert-True (Test-Path -LiteralPath $existingViaAlias) 'existing child through junction must be visible'
            Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $existingViaAlias -LegacyPath $legacy) `
                'existing child through junction alias must be rejected as Legacy tree'
            $legacyCase = Join-Path $products 'RESEPTIT'
            Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $existingViaAlias -LegacyPath $legacyCase) `
                'Legacy match must be case-insensitive'
            $resolvedExisting = Get-ReseptitCanonicalPath -Path $existingViaAlias -AllowMissing
            Assert-True (Test-ReseptitPathIsSameOrUnder -Candidate $resolvedExisting -Root $legacy) `
                'canonical existing-child path must land under Legacy'
            Assert-True (Test-ReseptitPathResolutionClear -Path $existingViaAlias) `
                'existing-child through a live junction must resolve clearly'
            $junctionOk = $true
        }
    } catch {
        throw "Junction existing-child setup failed: $($_.Exception.Message)"
    }
    Assert-True $junctionOk 'junction existing-child regression did not run'
    $results.Add([pscustomobject]@{ Test = 'junction_redirect'; Pass = $true; Detail = 'ran' })
    $results.Add([pscustomobject]@{ Test = 'junction_existing_child'; Pass = $true })

    $relativeParent = Join-Path $root 'outside'
    $relativeResolved = Resolve-ReseptitLinkTargetPath -LinkFullName (Join-Path $relativeParent 'link') -RawTarget '..\Products\Reseptit'
    Assert-True (Test-ReseptitPathEquals -Left $relativeResolved -Right (ConvertTo-ReseptitNormalizedPath $legacy)) `
        "relative link target must resolve from the link parent: $relativeResolved"
    $absoluteResolved = Resolve-ReseptitLinkTargetPath -LinkFullName (Join-Path $relativeParent 'link') -RawTarget $legacy
    Assert-True (Test-ReseptitPathEquals -Left $absoluteResolved -Right (ConvertTo-ReseptitNormalizedPath $legacy)) `
        'absolute link target must stay on Legacy'
    $results.Add([pscustomobject]@{ Test = 'link_target_relative_and_absolute'; Pass = $true })

    $relativeAlias = Join-Path $root 'relative-alias'
    Push-Location $root
    try {
        cmd /c "mklink /J relative-alias Products\Reseptit" | Out-Null
    } finally {
        Pop-Location
    }
    Assert-True ($LASTEXITCODE -eq 0) 'relative junction was not created'
    $relativeExisting = Join-Path $relativeAlias 'existing-child'
    Assert-True (Test-Path -LiteralPath $relativeExisting) 'existing child through a relative junction must be visible'
    Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $relativeExisting -LegacyPath $legacy) `
        'existing child through a relative junction must be rejected as Legacy tree'
    $resolvedRelative = Get-ReseptitCanonicalPath -Path $relativeExisting -AllowMissing
    Assert-True (Test-ReseptitPathIsSameOrUnder -Candidate $resolvedRelative -Root $legacy) `
        "relative junction must canonicalize under Legacy: $resolvedRelative"
    $results.Add([pscustomobject]@{ Test = 'junction_relative_existing_child'; Pass = $true })

    $symlinkAlias = Join-Path $root 'symlink-alias'
    cmd /c "mklink /D `"$symlinkAlias`" `"$legacy`"" | Out-Null
    if ($LASTEXITCODE -eq 0) {
        $symlinkExisting = Join-Path $symlinkAlias 'existing-child'
        Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $symlinkExisting -LegacyPath $legacy) `
            'existing child through a directory symlink must be rejected as Legacy tree'
        $brokenSymlink = Join-Path $root 'broken-symlink'
        $missingSymlinkTarget = Join-Path $root 'missing-symlink-target'
        cmd /c "mklink /D `"$brokenSymlink`" `"$missingSymlinkTarget`"" | Out-Null
        Assert-True ($LASTEXITCODE -eq 0) 'broken directory symlink was not created'
        Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $brokenSymlink -LegacyPath $legacy) `
            'broken symlink must fail closed as Legacy'
        Assert-True (-not (Test-ReseptitPathResolutionClear -Path $brokenSymlink)) `
            'broken symlink must not count as a clear resolution'
        Assert-True (-not (Test-Path -LiteralPath $missingSymlinkTarget)) 'broken-symlink test must not create the missing target'
        $results.Add([pscustomobject]@{ Test = 'symlink_existing_child_and_broken'; Pass = $true; Detail = 'created' })
    } else {
        Assert-True ($LASTEXITCODE -eq 1) "symlink creation failed with an unexpected exit code: $LASTEXITCODE"
        $results.Add([pscustomobject]@{ Test = 'symlink_existing_child_and_broken'; Pass = $true; Detail = 'PRIVILEGE_DENIED_SHARED_RESOLVER' })
    }

    $brokenAlias = Join-Path $root 'broken-junction'
    $brokenTarget = Join-Path $root 'missing-junction-target'
    cmd /c "mklink /J `"$brokenAlias`" `"$brokenTarget`"" | Out-Null
    Assert-True ($LASTEXITCODE -eq 0) 'broken junction was not created'
    Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $brokenAlias -LegacyPath $legacy) `
        'broken junction must fail closed as Legacy'
    Assert-True (-not (Test-ReseptitPathResolutionClear -Path $brokenAlias)) 'broken junction must not count as a clear resolution'
    Assert-True (-not (Test-Path -LiteralPath $brokenTarget)) 'broken-junction test must not create the missing target'
    $results.Add([pscustomobject]@{ Test = 'broken_junction_fail_closed'; Pass = $true })

    $cycleA = Join-Path $root 'cycle-a'
    $cycleB = Join-Path $root 'cycle-b'
    cmd /c "mklink /J `"$cycleA`" `"$cycleB`"" | Out-Null
    cmd /c "mklink /J `"$cycleB`" `"$cycleA`"" | Out-Null
    Assert-True (($LASTEXITCODE -eq 0) -and (Test-Path -LiteralPath $cycleA)) 'cycle junctions were not created'
    Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $cycleA -LegacyPath $legacy) `
        'junction cycle must fail closed as Legacy'
    Assert-True (-not (Test-ReseptitPathResolutionClear -Path $cycleA)) 'junction cycle must not count as a clear resolution'
    $results.Add([pscustomobject]@{ Test = 'junction_cycle_fail_closed'; Pass = $true })

    $brokenLegacy = Join-Path $root 'broken-legacy-root'
    $missingLegacyTarget = Join-Path $root 'missing-legacy-root-target'
    cmd /c "mklink /J `"$brokenLegacy`" `"$missingLegacyTarget`"" | Out-Null
    Assert-True ($LASTEXITCODE -eq 0) 'broken LegacyPath junction was not created'
    Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $existingChild -LegacyPath $brokenLegacy) `
        'existing Legacy child must fail closed when LegacyPath is a broken junction'
    Assert-True (Test-ReseptitPathIsSameOrUnder -Candidate $existingChild -Root $brokenLegacy) `
        'unclear Legacy root must not be compared as a raw alias'
    Assert-True (-not (Test-ReseptitPathResolutionClear -Path $brokenLegacy)) `
        'broken LegacyPath must stay unresolved'
    Assert-True (-not (Test-Path -LiteralPath $missingLegacyTarget)) 'broken LegacyPath test must not create the missing target'
    Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $existingChild -LegacyPath $cycleA) `
        'cyclic LegacyPath must fail closed before the component comparison'
    Assert-True (-not (Test-ReseptitPathIsLegacyTree -CandidatePath $activeSibling -LegacyPath $legacy)) `
        'a later clear LegacyPath must not inherit an earlier unresolved LegacyPath'
    Assert-True (-not (Test-ReseptitPathIsSameOrUnder -Candidate $activeSibling -Root $legacy)) `
        'a later clear root comparison must not inherit an unresolved root'
    Assert-True (Test-ReseptitPathResolutionClear -Path $legacy) `
        'clear Legacy root must resolve after an earlier unresolved path'
    Assert-True (Test-ReseptitPathResolutionClear -Path $activeSibling) `
        'clear sibling must resolve after an earlier unresolved path'
    Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $existingChild -LegacyPath $brokenLegacy) `
        'unresolved LegacyPath must still fail closed after a clear call'
    $results.Add([pscustomobject]@{ Test = 'legacy_root_broken_and_cycle_fail_closed'; Pass = $true })
    $results.Add([pscustomobject]@{ Test = 'legacy_root_failure_does_not_leak'; Pass = $true })

    function Get-LegacySignature {
        param([string] $Path)
        @(Get-ChildItem -LiteralPath $Path -Recurse -Force | ForEach-Object { $_.FullName.Substring($Path.Length) } | Sort-Object) -join '|'
    }
    $legacyBefore = Get-LegacySignature -Path $legacy
    $existingViaAlias = Join-Path $junctionAlias 'existing-child'

    $rEnsureAlias = & pwsh -NoProfile -File $EnsureScript -ActivePath $existingViaAlias -LegacyPath $legacy -RepoUrl $remote -Branch main -Upstream origin/main 2>&1
    $tEnsureAlias = @($rEnsureAlias | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tEnsureAlias -match '(?m)^RESULT=HOLD\s*$') "existing-child junction Ensure expected HOLD`n$tEnsureAlias"
    Assert-True ($tEnsureAlias -notmatch 'ls-remote') "existing-child junction Ensure must not reach ls-remote`n$tEnsureAlias"
    Assert-True (-not (Test-Path -LiteralPath (Join-Path $legacy '.git'))) 'Ensure must not create Legacy .git via junction'
    Assert-True ((Get-LegacySignature -Path $legacy) -eq $legacyBefore) 'Ensure must not change the Legacy tree via junction'
    $results.Add([pscustomobject]@{ Test = 'ensure_existing_child_junction_hold'; Pass = $true })

    $rSyncAlias = & pwsh -NoProfile -File $SyncScript -ActivePath $existingViaAlias -LegacyPath $legacy -RepoUrl $remote -Branch main -Upstream origin/main -FetchRetries 1 -FetchRetryDelaySeconds 1 2>&1
    $tSyncAlias = @($rSyncAlias | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tSyncAlias -match '(?m)^RESULT=HOLD\s*$') "existing-child junction Sync expected HOLD`n$tSyncAlias"
    Assert-True ($tSyncAlias -notmatch 'git fetch') "existing-child junction Sync must not fetch`n$tSyncAlias"
    Assert-True ((Get-LegacySignature -Path $legacy) -eq $legacyBefore) 'Sync must not change the Legacy tree via junction'
    $results.Add([pscustomobject]@{ Test = 'sync_existing_child_junction_hold'; Pass = $true })

    $rNewAlias = & pwsh -NoProfile -File $NewWtScript -BranchName 'codex/kmc-junction-hold' -WorktreePath $existingViaAlias -ActivePath $activeSibling -LegacyPath $legacy -RepoUrl $remote 2>&1
    $tNewAlias = @($rNewAlias | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tNewAlias -match '(?m)^RESULT=HOLD\s*$') "existing-child junction New-worktree expected HOLD`n$tNewAlias"
    Assert-True ($tNewAlias -notmatch 'git fetch') "existing-child junction New-worktree must not fetch`n$tNewAlias"
    Assert-True (-not (Test-Path -LiteralPath $activeSibling)) 'New-worktree must not create the sibling while the junction path is held'
    Assert-True ((Get-LegacySignature -Path $legacy) -eq $legacyBefore) 'New-worktree must not change the Legacy tree via junction'
    $results.Add([pscustomobject]@{ Test = 'new_worktree_existing_child_junction_hold'; Pass = $true })

    $rBroken = & pwsh -NoProfile -File $EnsureScript -ActivePath $brokenAlias -LegacyPath $legacy -RepoUrl $remote -Branch main -Upstream origin/main 2>&1
    $tBroken = @($rBroken | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tBroken -match '(?m)^RESULT=HOLD\s*$') "broken junction Ensure expected HOLD`n$tBroken"
    Assert-True ($tBroken -match 'ambiguous or broken') "broken junction Ensure missing fail-closed reason`n$tBroken"
    Assert-True ($tBroken -notmatch 'ls-remote') "broken junction Ensure must not reach ls-remote`n$tBroken"
    Assert-True (-not (Test-Path -LiteralPath $brokenTarget)) 'broken junction Ensure must not create the missing target'
    $results.Add([pscustomobject]@{ Test = 'ensure_broken_junction_hold'; Pass = $true })

    $rCycle = & pwsh -NoProfile -File $EnsureScript -ActivePath $cycleA -LegacyPath $legacy -RepoUrl $remote -Branch main -Upstream origin/main 2>&1
    $tCycle = @($rCycle | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tCycle -match '(?m)^RESULT=HOLD\s*$') "cycle junction Ensure expected HOLD`n$tCycle"
    Assert-True ($tCycle -match 'ambiguous or broken') "cycle junction Ensure missing fail-closed reason`n$tCycle"
    Assert-True ($tCycle -notmatch 'ls-remote') "cycle junction Ensure must not reach ls-remote`n$tCycle"
    $results.Add([pscustomobject]@{ Test = 'ensure_cycle_junction_hold'; Pass = $true })

    $legacySigBeforeRoot = Get-LegacySignature -Path $legacy
    $rEnsureBrokenLegacy = & pwsh -NoProfile -File $EnsureScript -ActivePath $existingChild -LegacyPath $brokenLegacy -RepoUrl $remote -Branch main -Upstream origin/main 2>&1
    $tEnsureBrokenLegacy = @($rEnsureBrokenLegacy | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tEnsureBrokenLegacy -match '(?m)^RESULT=HOLD\s*$') "broken LegacyPath Ensure expected HOLD`n$tEnsureBrokenLegacy"
    Assert-True ($tEnsureBrokenLegacy -match 'ambiguous or broken') "broken LegacyPath Ensure missing fail-closed reason`n$tEnsureBrokenLegacy"
    Assert-True ($tEnsureBrokenLegacy -notmatch 'ls-remote') "broken LegacyPath Ensure must not reach ls-remote`n$tEnsureBrokenLegacy"
    Assert-True (-not (Test-Path -LiteralPath (Join-Path $legacy '.git'))) 'broken LegacyPath Ensure must not create Legacy .git'
    Assert-True ((Get-LegacySignature -Path $legacy) -eq $legacySigBeforeRoot) 'broken LegacyPath Ensure must not change Legacy'
    $results.Add([pscustomobject]@{ Test = 'ensure_broken_legacy_root_hold'; Pass = $true })

    $rEnsureSiblingBoundary = & pwsh -NoProfile -File $EnsureScript -ActivePath $activeSibling -LegacyPath $brokenLegacy -RepoUrl $remote -Branch main -Upstream origin/main 2>&1
    $tEnsureSiblingBoundary = @($rEnsureSiblingBoundary | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tEnsureSiblingBoundary -match '(?m)^RESULT=HOLD\s*$') "unclear Legacy boundary Ensure expected HOLD`n$tEnsureSiblingBoundary"
    Assert-True ($tEnsureSiblingBoundary -match 'ambiguous or broken') "unclear Legacy boundary Ensure missing fail-closed reason`n$tEnsureSiblingBoundary"
    Assert-True ($tEnsureSiblingBoundary -notmatch 'ls-remote') "unclear Legacy boundary Ensure must not reach ls-remote`n$tEnsureSiblingBoundary"
    Assert-True (-not (Test-Path -LiteralPath $activeSibling)) 'unclear Legacy boundary must not create the sibling Active path'
    $results.Add([pscustomobject]@{ Test = 'ensure_unclear_legacy_boundary_hold'; Pass = $true })

    $rSyncBrokenLegacy = & pwsh -NoProfile -File $SyncScript -ActivePath $existingChild -LegacyPath $brokenLegacy -RepoUrl $remote -Branch main -Upstream origin/main -FetchRetries 1 -FetchRetryDelaySeconds 1 2>&1
    $tSyncBrokenLegacy = @($rSyncBrokenLegacy | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tSyncBrokenLegacy -match '(?m)^RESULT=HOLD\s*$') "broken LegacyPath Sync expected HOLD`n$tSyncBrokenLegacy"
    Assert-True ($tSyncBrokenLegacy -match 'ambiguous or broken') "broken LegacyPath Sync missing fail-closed reason`n$tSyncBrokenLegacy"
    Assert-True ($tSyncBrokenLegacy -notmatch 'ls-remote') "broken LegacyPath Sync must not reach ls-remote`n$tSyncBrokenLegacy"
    Assert-True ($tSyncBrokenLegacy -notmatch 'git fetch') "broken LegacyPath Sync must not fetch`n$tSyncBrokenLegacy"
    Assert-True ((Get-LegacySignature -Path $legacy) -eq $legacySigBeforeRoot) 'broken LegacyPath Sync must not change Legacy'
    $results.Add([pscustomobject]@{ Test = 'sync_broken_legacy_root_hold'; Pass = $true })

    $wtBrokenLegacy = Join-Path $root 'wt-legacy-root-hold'
    $rNewBrokenLegacy = & pwsh -NoProfile -File $NewWtScript -BranchName 'codex/kmc-legacy-root-hold' -WorktreePath $wtBrokenLegacy -ActivePath $activeSibling -LegacyPath $brokenLegacy -RepoUrl $remote 2>&1
    $tNewBrokenLegacy = @($rNewBrokenLegacy | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tNewBrokenLegacy -match '(?m)^RESULT=HOLD\s*$') "broken LegacyPath New-worktree expected HOLD`n$tNewBrokenLegacy"
    Assert-True ($tNewBrokenLegacy -match 'ambiguous or broken') "broken LegacyPath New-worktree missing fail-closed reason`n$tNewBrokenLegacy"
    Assert-True ($tNewBrokenLegacy -notmatch 'git fetch') "broken LegacyPath New-worktree must not fetch`n$tNewBrokenLegacy"
    Assert-True ($tNewBrokenLegacy -notmatch 'worktree add') "broken LegacyPath New-worktree must not add a worktree`n$tNewBrokenLegacy"
    Assert-True (-not (Test-Path -LiteralPath $wtBrokenLegacy)) 'broken LegacyPath New-worktree must not create the worktree path'
    Assert-True (-not (Test-Path -LiteralPath $activeSibling)) 'broken LegacyPath New-worktree must not create Active'
    $results.Add([pscustomobject]@{ Test = 'new_worktree_broken_legacy_root_hold'; Pass = $true })

    $rRemoveBrokenLegacy = & pwsh -NoProfile -File $RemoveScript -WorktreePath $existingChild -ActivePath $activeSibling -LegacyPath $brokenLegacy -ConfirmYes 2>&1
    $tRemoveBrokenLegacy = @($rRemoveBrokenLegacy | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tRemoveBrokenLegacy -match '(?m)^RESULT=HOLD\s*$') "broken LegacyPath Remove expected HOLD`n$tRemoveBrokenLegacy"
    Assert-True ($tRemoveBrokenLegacy -match 'ambiguous or broken') "broken LegacyPath Remove missing fail-closed reason`n$tRemoveBrokenLegacy"
    Assert-True ($tRemoveBrokenLegacy -notmatch 'worktree remove') "broken LegacyPath Remove must not remove a worktree`n$tRemoveBrokenLegacy"
    Assert-True (Test-Path -LiteralPath (Join-Path $existingChild 'keep.txt')) 'broken LegacyPath Remove must leave the Legacy child in place'
    Assert-True ((Get-LegacySignature -Path $legacy) -eq $legacySigBeforeRoot) 'broken LegacyPath Remove must not change Legacy'
    $results.Add([pscustomobject]@{ Test = 'remove_broken_legacy_root_hold'; Pass = $true })

    $rPreflightBrokenLegacy = & pwsh -NoProfile -File $PreflightScript -RepoPath $legacy -ActivePath $activeSibling -LegacyPath $brokenLegacy -RepoUrl $remote 2>&1
    $tPreflightBrokenLegacy = @($rPreflightBrokenLegacy | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tPreflightBrokenLegacy -match '(?m)^RESULT=HOLD\s*$') "broken LegacyPath Preflight expected HOLD`n$tPreflightBrokenLegacy"
    Assert-True ($tPreflightBrokenLegacy -match 'ambiguous or broken') "broken LegacyPath Preflight missing fail-closed reason`n$tPreflightBrokenLegacy"
    Assert-True ($tPreflightBrokenLegacy -notmatch 'ls-remote') "broken LegacyPath Preflight must not reach ls-remote`n$tPreflightBrokenLegacy"
    Assert-True ($tPreflightBrokenLegacy -notmatch 'git fetch') "broken LegacyPath Preflight must not fetch`n$tPreflightBrokenLegacy"
    Assert-True ((Get-LegacySignature -Path $legacy) -eq $legacySigBeforeRoot) 'broken LegacyPath Preflight must not change Legacy'
    $results.Add([pscustomobject]@{ Test = 'preflight_broken_legacy_root_hold'; Pass = $true })

    $rEnsureCycleLegacy = & pwsh -NoProfile -File $EnsureScript -ActivePath $existingChild -LegacyPath $cycleA -RepoUrl $remote -Branch main -Upstream origin/main 2>&1
    $tEnsureCycleLegacy = @($rEnsureCycleLegacy | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tEnsureCycleLegacy -match '(?m)^RESULT=HOLD\s*$') "cyclic LegacyPath Ensure expected HOLD`n$tEnsureCycleLegacy"
    Assert-True ($tEnsureCycleLegacy -match 'ambiguous or broken') "cyclic LegacyPath Ensure missing fail-closed reason`n$tEnsureCycleLegacy"
    Assert-True ($tEnsureCycleLegacy -notmatch 'ls-remote') "cyclic LegacyPath Ensure must not reach ls-remote`n$tEnsureCycleLegacy"
    Assert-True ((Get-LegacySignature -Path $legacy) -eq $legacySigBeforeRoot) 'cyclic LegacyPath Ensure must not change Legacy'
    $results.Add([pscustomobject]@{ Test = 'ensure_cyclic_legacy_root_hold'; Pass = $true })

    # Seed bare remote
    & git init -b main --bare $remote | Out-Null
    & git init -b main $seed | Out-Null
    Set-Content -LiteralPath (Join-Path $seed 'README.md') -Value 'kmc-safety-v1' -Encoding utf8
    & git -C $seed add README.md | Out-Null
    & git -C $seed -c user.name='KMC' -c user.email='kmc@example.local' commit -m 'seed' | Out-Null
    & git -C $seed remote add origin $remote | Out-Null
    & git -C $seed push -u origin main | Out-Null

    # Ensure: Legacy exact -> HOLD, no create
    $rExact = & pwsh -NoProfile -File $EnsureScript -ActivePath $legacy -LegacyPath $legacy -RepoUrl $remote -Branch main -Upstream origin/main 2>&1
    $tExact = @($rExact | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tExact -match '(?m)^RESULT=HOLD\s*$') "legacy exact Ensure expected HOLD`n$tExact"
    Assert-True ($tExact -match 'Legacy') "legacy exact Ensure missing Legacy reason`n$tExact"
    Assert-True (-not (Test-Path -LiteralPath (Join-Path $legacy '.git'))) 'Ensure must not create inside Legacy exact'
    $results.Add([pscustomobject]@{ Test = 'ensure_legacy_exact_hold'; Pass = $true })

    # Ensure: Legacy child -> HOLD, no create
    $rChild = & pwsh -NoProfile -File $EnsureScript -ActivePath $legacyChild -LegacyPath $legacy -RepoUrl $remote -Branch main -Upstream origin/main 2>&1
    $tChild = @($rChild | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tChild -match '(?m)^RESULT=HOLD\s*$') "legacy child Ensure expected HOLD`n$tChild"
    Assert-True (-not (Test-Path -LiteralPath $legacyChild)) 'Ensure must not create Legacy child path'
    $results.Add([pscustomobject]@{ Test = 'ensure_legacy_child_hold'; Pass = $true })

    # Ensure: safe sibling Active -> CREATED
    $rSib = & pwsh -NoProfile -File $EnsureScript -ActivePath $activeSibling -LegacyPath $legacy -RepoUrl $remote -Branch main -Upstream origin/main 2>&1
    $tSib = @($rSib | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tSib -match '(?m)^RESULT=CREATED\s*$') "sibling Active Ensure expected CREATED`n$tSib"
    Assert-True (Test-Path -LiteralPath (Join-Path $activeSibling '.git') -PathType Container) 'sibling Active missing .git'
    $results.Add([pscustomobject]@{ Test = 'ensure_safe_sibling_created'; Pass = $true })

    # Sync: Legacy child ActivePath -> HOLD (no fetch)
    $rSyncChild = & pwsh -NoProfile -File $SyncScript -ActivePath $legacyChild -LegacyPath $legacy -RepoUrl $remote -Branch main -Upstream origin/main -FetchRetries 1 -FetchRetryDelaySeconds 1 2>&1
    $tSyncChild = @($rSyncChild | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tSyncChild -match '(?m)^RESULT=HOLD\s*$') "sync legacy child expected HOLD`n$tSyncChild"
    Assert-True ($tSyncChild -match 'Legacy') "sync legacy child missing Legacy reason`n$tSyncChild"
    $results.Add([pscustomobject]@{ Test = 'sync_legacy_child_hold'; Pass = $true })

    # New-worktree DryRun: sibling Active path must not be rejected as Legacy prefix
    # and FetchFirst message must not include --prune
    $dry = & pwsh -NoProfile -File $NewWtScript `
        -BranchName 'codex/kmc-safety-dry' `
        -WorktreePath (Join-Path $root 'wt-dry') `
        -ActivePath $activeSibling `
        -LegacyPath $legacy `
        -RepoUrl $remote `
        -FetchFirst `
        -DryRun `
        2>&1
    $dryText = @($dry | ForEach-Object { "$_" }) -join [Environment]::NewLine
    # DryRun still requires Active preflight PASS; Active is at tip so should PASS
    Assert-True ($dryText -match 'would git fetch --no-prune origin') "FetchFirst dry-run must use fetch --no-prune origin`n$dryText"
    Assert-True ($dryText -notmatch 'fetch --prune(?!\S)') "FetchFirst must not use prune-enabling fetch`n$dryText"
    $results.Add([pscustomobject]@{ Test = 'new_worktree_no_prune_dryrun'; Pass = $true })

    # New-worktree: path under Legacy -> HOLD
    $wtLegacy = Join-Path $legacy 'task-wt'
    $rWt = & pwsh -NoProfile -File $NewWtScript `
        -BranchName 'codex/kmc-safety-legacy-wt' `
        -WorktreePath $wtLegacy `
        -ActivePath $activeSibling `
        -LegacyPath $legacy `
        -RepoUrl $remote `
        -DryRun `
        2>&1
    $tWt = @($rWt | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tWt -match '(?m)^RESULT=HOLD\s*$') "worktree under Legacy expected HOLD`n$tWt"
    $results.Add([pscustomobject]@{ Test = 'new_worktree_legacy_child_hold'; Pass = $true })

    # Sync --no-prune: stale remote-tracking ref must survive even when
    # local fetch.prune=true would otherwise prune it.
    & git -C $activeSibling config fetch.prune true
    $pruneCfg = (& git -C $activeSibling config --get fetch.prune).Trim()
    Assert-True ($pruneCfg -eq 'true') 'failed to enable fetch.prune=true for regression'
    & git -C $activeSibling update-ref refs/remotes/origin/stale-gone HEAD
    & git -C $activeSibling show-ref --verify --quiet refs/remotes/origin/stale-gone
    Assert-True ($LASTEXITCODE -eq 0) 'failed to plant stale remote-tracking ref'
    Set-Content -LiteralPath (Join-Path $seed 'README.md') -Value 'kmc-safety-v2' -Encoding utf8
    & git -C $seed add README.md | Out-Null
    & git -C $seed -c user.name='KMC' -c user.email='kmc@example.local' commit -m 'seed-v2' | Out-Null
    & git -C $seed push origin main | Out-Null
    $rSync = & pwsh -NoProfile -File $SyncScript -ActivePath $activeSibling -LegacyPath $legacy -RepoUrl $remote -Branch main -Upstream origin/main -FetchRetries 2 -FetchRetryDelaySeconds 1 2>&1
    $tSync = @($rSync | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tSync -match '(?m)^RESULT=SYNCED\s*$') "expected SYNCED after remote advance`n$tSync"
    & git -C $activeSibling show-ref --verify --quiet refs/remotes/origin/stale-gone
    $staleCode = $LASTEXITCODE
    Assert-True ($staleCode -eq 0) 'stale refs/remotes/origin/stale-gone was pruned despite fetch.prune=true; Sync must use --no-prune'
    $results.Add([pscustomobject]@{ Test = 'sync_preserves_stale_remote_ref_with_fetch_prune_true'; Pass = $true })

    # Remove preflight gate: ROLE=TASK_WORKTREE alone must not authorize removal.
    $stubDir = Join-Path $root 'pf-stubs'
    New-Item -ItemType Directory -Path $stubDir -Force | Out-Null
    $wtStubTarget = Join-Path $root 'wt-remove-stub-target'
    New-Item -ItemType Directory -Path $wtStubTarget -Force | Out-Null
    Set-Content -LiteralPath (Join-Path $wtStubTarget 'keep.txt') -Value 'do-not-remove' -Encoding utf8

    $stubHoldRole = Join-Path $stubDir 'preflight-hold-task.ps1'
    Set-Content -LiteralPath $stubHoldRole -Value @'
Write-Host 'ROLE=TASK_WORKTREE'
Write-Host 'RESULT=HOLD'
exit 2
'@ -Encoding utf8
    $rRmHold = & pwsh -NoProfile -File $RemoveScript `
        -WorktreePath $wtStubTarget `
        -ActivePath $activeSibling `
        -LegacyPath $legacy `
        -PreflightScript $stubHoldRole `
        -ConfirmYes `
        2>&1
    $tRmHold = @($rRmHold | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tRmHold -match '(?m)^RESULT=HOLD\s*$') "Remove ROLE=TASK_WORKTREE+RESULT=HOLD expected HOLD`n$tRmHold"
    Assert-True ($tRmHold -match 'Preflight did not PASS') "Remove HOLD missing fail-closed detail`n$tRmHold"
    Assert-True ($tRmHold -notmatch 'worktree remove') "Remove must not reach worktree remove on HOLD preflight`n$tRmHold"
    Assert-True (Test-Path -LiteralPath (Join-Path $wtStubTarget 'keep.txt')) 'Remove HOLD must leave target intact'
    $results.Add([pscustomobject]@{ Test = 'remove_preflight_hold_with_task_role'; Pass = $true })

    $stubExitFail = Join-Path $stubDir 'preflight-exit-fail.ps1'
    Set-Content -LiteralPath $stubExitFail -Value @'
Write-Host 'ROLE=TASK_WORKTREE'
Write-Host 'RESULT=PASS'
exit 1
'@ -Encoding utf8
    $rRmExit = & pwsh -NoProfile -File $RemoveScript `
        -WorktreePath $wtStubTarget `
        -ActivePath $activeSibling `
        -LegacyPath $legacy `
        -PreflightScript $stubExitFail `
        -ConfirmYes `
        2>&1
    $tRmExit = @($rRmExit | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tRmExit -match '(?m)^RESULT=HOLD\s*$') "Remove nonzero preflight exit expected HOLD`n$tRmExit"
    Assert-True ($tRmExit -notmatch 'worktree remove') "Remove must not remove on nonzero preflight exit`n$tRmExit"
    Assert-True (Test-Path -LiteralPath (Join-Path $wtStubTarget 'keep.txt')) 'Remove exit-fail must leave target intact'
    $results.Add([pscustomobject]@{ Test = 'remove_preflight_nonzero_exit_hold'; Pass = $true })

    $stubWrongRole = Join-Path $stubDir 'preflight-wrong-role.ps1'
    Set-Content -LiteralPath $stubWrongRole -Value @'
Write-Host 'ROLE=ACTIVE'
Write-Host 'RESULT=PASS'
exit 0
'@ -Encoding utf8
    $rRmRole = & pwsh -NoProfile -File $RemoveScript `
        -WorktreePath $wtStubTarget `
        -ActivePath $activeSibling `
        -LegacyPath $legacy `
        -PreflightScript $stubWrongRole `
        -ConfirmYes `
        2>&1
    $tRmRole = @($rRmRole | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tRmRole -match '(?m)^RESULT=HOLD\s*$') "Remove wrong ROLE expected HOLD`n$tRmRole"
    Assert-True ($tRmRole -notmatch 'worktree remove') "Remove must not remove on wrong ROLE`n$tRmRole"
    $results.Add([pscustomobject]@{ Test = 'remove_preflight_wrong_role_hold'; Pass = $true })

    $stubPassTask = Join-Path $stubDir 'preflight-pass-task.ps1'
    Set-Content -LiteralPath $stubPassTask -Value @'
Write-Host 'ROLE=TASK_WORKTREE'
Write-Host 'RESULT=PASS'
exit 0
'@ -Encoding utf8

    # Owned clean worktree: DryRun shows remove path; no side effects.
    # Stub PASS preflight: harness remotes intentionally differ from production origin.
    $wtOwned = Join-Path $root 'wt-remove-owned'
    $newOwned = & pwsh -NoProfile -File $NewWtScript `
        -BranchName 'chat1/kmc-remove-dry' `
        -WorktreePath $wtOwned `
        -ActivePath $activeSibling `
        -LegacyPath $legacy `
        -RepoUrl $remote `
        2>&1
    $tNewOwned = @($newOwned | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tNewOwned -match '(?m)^RESULT=CREATED\s*$') "owned worktree create expected CREATED`n$tNewOwned"
    Assert-True (Test-Path -LiteralPath $wtOwned) 'owned worktree path missing after create'
    $rRmDry = & pwsh -NoProfile -File $RemoveScript `
        -WorktreePath $wtOwned `
        -ActivePath $activeSibling `
        -LegacyPath $legacy `
        -PreflightScript $stubPassTask `
        -ConfirmYes `
        -DeleteBranch `
        -DryRun `
        2>&1
    $tRmDry = @($rRmDry | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tRmDry -match '(?m)^RESULT=DRY_RUN\s*$') "owned Remove DryRun expected DRY_RUN`n$tRmDry"
    Assert-True ($tRmDry -match 'would git -C Active worktree remove') "DryRun missing worktree remove plan`n$tRmDry"
    Assert-True ($tRmDry -match 'would git branch -d --') "DryRun DeleteBranch must use branch -d --`n$tRmDry"
    Assert-True (Test-Path -LiteralPath $wtOwned) 'DryRun must leave owned worktree in place'
    $results.Add([pscustomobject]@{ Test = 'remove_owned_dryrun_deletebranch'; Pass = $true })

    # Real preflight can HOLD with ROLE=TASK_WORKTREE (origin mismatch in harness):
    # Remove must still refuse removal — the exact C2 fail-open scenario.
    $rRmRealHold = & pwsh -NoProfile -File $RemoveScript `
        -WorktreePath $wtOwned `
        -ActivePath $activeSibling `
        -LegacyPath $legacy `
        -ConfirmYes `
        -DeleteBranch `
        2>&1
    $tRmRealHold = @($rRmRealHold | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tRmRealHold -match '(?m)^ROLE=TASK_WORKTREE\s*$') "real preflight should still classify TASK_WORKTREE`n$tRmRealHold"
    Assert-True ($tRmRealHold -match '(?m)^RESULT=HOLD\s*$') "real preflight HOLD must stop Remove`n$tRmRealHold"
    Assert-True ($tRmRealHold -match 'Preflight did not PASS') "real preflight HOLD missing fail-closed detail`n$tRmRealHold"
    Assert-True (Test-Path -LiteralPath $wtOwned) 'real preflight HOLD must leave owned worktree'
    $results.Add([pscustomobject]@{ Test = 'remove_real_preflight_hold_keeps_worktree'; Pass = $true })

    # Positive live remove in isolated temp git only (Chat 5 P2).
    $rRmLive = & pwsh -NoProfile -File $RemoveScript `
        -WorktreePath $wtOwned `
        -ActivePath $activeSibling `
        -LegacyPath $legacy `
        -PreflightScript $stubPassTask `
        -ConfirmYes `
        -DeleteBranch `
        2>&1
    $tRmLive = @($rRmLive | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tRmLive -match '(?m)^RESULT=REMOVED\s*$') "owned live Remove expected REMOVED`n$tRmLive"
    Assert-True (-not (Test-Path -LiteralPath $wtOwned)) 'live Remove must delete owned worktree path'
    & git -C $activeSibling show-ref --verify --quiet refs/heads/chat1/kmc-remove-dry
    Assert-True ($LASTEXITCODE -ne 0) 'live Remove -DeleteBranch must delete owned branch'
    $results.Add([pscustomobject]@{ Test = 'remove_owned_live_deletebranch'; Pass = $true })

    # -DeleteBranch refused for non-owned branch before worktree remove.
    $wtBadBranch = Join-Path $root 'wt-remove-bad-branch'
    & git -C $activeSibling worktree add -b 'feature/not-tool-owned' $wtBadBranch | Out-Null
    Assert-True (Test-Path -LiteralPath $wtBadBranch) 'bad-branch worktree was not created'
    $rRmBad = & pwsh -NoProfile -File $RemoveScript `
        -WorktreePath $wtBadBranch `
        -ActivePath $activeSibling `
        -LegacyPath $legacy `
        -PreflightScript $stubPassTask `
        -ConfirmYes `
        -DeleteBranch `
        2>&1
    $tRmBad = @($rRmBad | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($tRmBad -match '(?m)^RESULT=HOLD\s*$') "DeleteBranch namespace refuse expected HOLD`n$tRmBad"
    Assert-True ($tRmBad -match 'DeleteBranch namespace refused') "missing DeleteBranch namespace HOLD detail`n$tRmBad"
    Assert-True ($tRmBad -notmatch 'would git -C Active worktree remove') "DeleteBranch refuse must not plan worktree remove`n$tRmBad"
    Assert-True (Test-Path -LiteralPath $wtBadBranch) 'DeleteBranch refuse must leave worktree path'
    & git -C $activeSibling show-ref --verify --quiet refs/heads/feature/not-tool-owned
    Assert-True ($LASTEXITCODE -eq 0) 'DeleteBranch refuse must keep non-owned branch'
    $results.Add([pscustomobject]@{ Test = 'remove_deletebranch_namespace_hold'; Pass = $true })

    # Preflight: Active + feature branch -> HOLD (not PASS ROLE=ACTIVE)
    & git -C $activeSibling checkout -b feature/kmc-safety-hold | Out-Null
    $pf = & pwsh -NoProfile -File $PreflightScript -RepoPath $activeSibling -ActivePath $activeSibling -LegacyPath $legacy -RepoUrl $remote 2>&1
    $pfText = @($pf | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($pfText -match '(?m)^RESULT=HOLD\s*$') "Active feature branch expected HOLD`n$pfText"
    Assert-True ($pfText -match '(?m)^ROLE=ACTIVE\s*$') "role should still classify ACTIVE but not PASS`n$pfText"
    Assert-True ($pfText -match "ExpectedMainBranch|must be on 'main'|found 'feature/kmc-safety-hold'") `
        "missing fail-closed branch reason`n$pfText"
    Assert-True ($pfText -notmatch '(?m)^RESULT=PASS\s*$') 'Active feature branch must not PASS'
    $results.Add([pscustomobject]@{ Test = 'preflight_active_feature_hold'; Pass = $true })

    Write-Host ''
    Write-Host 'HARNESS_RESULT=PASS'
    $results | Format-Table -AutoSize | Out-String | Write-Host
    Write-Host "HarnessRoot=$root"
} catch {
    Write-Host ''
    Write-Host 'HARNESS_RESULT=FAIL'
    Write-Host $_.Exception.Message
    if ($results.Count -gt 0) { $results | Format-Table -AutoSize | Out-String | Write-Host }
    Write-Host "HarnessRoot=$root"
    exit 1
}
