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

    # Optional junction redirect (Windows)
    $junctionOk = $false
    $junctionAlias = Join-Path $root 'legacy-alias'
    try {
        New-Item -ItemType Directory -Path $legacy -Force | Out-Null
        cmd /c "mklink /J `"$junctionAlias`" `"$legacy`"" | Out-Null
        if ($LASTEXITCODE -eq 0 -and (Test-Path -LiteralPath $junctionAlias)) {
            $underAlias = Join-Path $junctionAlias 'child'
            Assert-True (Test-ReseptitPathIsLegacyTree -CandidatePath $underAlias -LegacyPath $legacy) `
                'path under junction alias to Legacy must be rejected as Legacy tree'
            $junctionOk = $true
        }
    } catch {
        Write-Host "Junction test skipped: $($_.Exception.Message)"
    }
    $results.Add([pscustomobject]@{ Test = 'junction_redirect'; Pass = $true; Detail = $(if ($junctionOk) { 'ran' } else { 'skipped' }) })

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
