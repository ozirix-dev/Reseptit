#Requires -Version 7
<#
.SYNOPSIS
  Isolated harness for Sync-ReseptitActive.ps1
#>
[CmdletBinding()]
param(
    [string] $SyncScript = (Join-Path $PSScriptRoot 'Sync-ReseptitActive.ps1'),
    [string] $EnsureScript = (Join-Path $PSScriptRoot 'Ensure-ReseptitActive.ps1')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Assert-True {
    param([bool] $Condition, [string] $Message)
    if (-not $Condition) { throw "ASSERT: $Message" }
}

function Invoke-Sync {
    param(
        [Parameter(Mandatory)][string] $ActivePath,
        [Parameter(Mandatory)][string] $RepoUrl,
        [string] $LegacyPath
    )
    if (-not $LegacyPath) {
        $LegacyPath = Join-Path (Split-Path -Parent $ActivePath) 'Reseptit-Legacy-Unused'
    }
    $out = & pwsh -NoProfile -File $SyncScript `
        -ActivePath $ActivePath `
        -LegacyPath $LegacyPath `
        -RepoUrl $RepoUrl `
        -Branch main `
        -Upstream origin/main `
        -FetchRetries 2 `
        -FetchRetryDelaySeconds 1 `
        2>&1
    $code = $LASTEXITCODE
    $text = @($out | ForEach-Object { "$_" }) -join [Environment]::NewLine
    $result = $null
    if ($text -match '(?m)^RESULT=(ALREADY_OK|SYNCED|HOLD)\s*$') {
        $result = $Matches[1]
    }
    return [pscustomobject]@{ ExitCode = $code; Result = $result; Text = $text }
}

$root = Join-Path ([System.IO.Path]::GetTempPath()) ("kmc-sync-reseptit-active-" + [Guid]::NewGuid().ToString('N'))
$remote = Join-Path $root 'remote.git'
$seed = Join-Path $root 'seed'
$active = Join-Path $root 'Reseptit-Active'
$legacyUnused = Join-Path $root 'Reseptit'
$results = [System.Collections.Generic.List[object]]::new()

Write-Host "Harness root: $root"
New-Item -ItemType Directory -Path $root -Force | Out-Null

try {
    & git init -b main --bare $remote | Out-Null
    & git init -b main $seed | Out-Null
    Set-Content -LiteralPath (Join-Path $seed 'README.md') -Value 'kmc-sync-harness-v1' -Encoding utf8
    & git -C $seed add README.md | Out-Null
    & git -C $seed -c user.name='KMC' -c user.email='kmc@example.local' commit -m 'seed-v1' | Out-Null
    & git -C $seed remote add origin $remote | Out-Null
    & git -C $seed push -u origin main | Out-Null

    # Bootstrap Active via Ensure
    $ensureOut = & pwsh -NoProfile -File $EnsureScript -ActivePath $active -RepoUrl $remote -Branch main -Upstream origin/main 2>&1
    $ensureText = @($ensureOut | ForEach-Object { "$_" }) -join [Environment]::NewLine
    Assert-True ($ensureText -match '(?m)^RESULT=CREATED\s*$') "Ensure bootstrap failed:`n$ensureText"

    # Advance remote so Active is behind
    Set-Content -LiteralPath (Join-Path $seed 'README.md') -Value 'kmc-sync-harness-v2' -Encoding utf8
    & git -C $seed add README.md | Out-Null
    & git -C $seed -c user.name='KMC' -c user.email='kmc@example.local' commit -m 'seed-v2' | Out-Null
    & git -C $seed push origin main | Out-Null
    $remoteTip = ((& git -C $remote rev-parse main) | Select-Object -First 1).ToString().Trim()

    # 1) behind -> SYNCED
    $r1 = Invoke-Sync -ActivePath $active -RepoUrl $remote -LegacyPath $legacyUnused
    Assert-True ($r1.Result -eq 'SYNCED') "expected SYNCED, got $($r1.Result)`n$($r1.Text)"
    $head1 = ((& git -C $active rev-parse HEAD) | Select-Object -First 1).ToString().Trim()
    Assert-True ($head1 -eq $remoteTip) "SYNCED HEAD $head1 != remote tip $remoteTip"
    $results.Add([pscustomobject]@{ Test = 'behind_to_synced'; Result = $r1.Result; ExitCode = $r1.ExitCode; Pass = $true })

    # 2) already tip -> ALREADY_OK
    $r2 = Invoke-Sync -ActivePath $active -RepoUrl $remote -LegacyPath $legacyUnused
    Assert-True ($r2.Result -eq 'ALREADY_OK') "expected ALREADY_OK, got $($r2.Result)`n$($r2.Text)"
    $results.Add([pscustomobject]@{ Test = 'already_tip'; Result = $r2.Result; ExitCode = $r2.ExitCode; Pass = $true })

    # 3) dirty -> HOLD + preserve
    $tracked = Join-Path $active 'README.md'
    $beforeHash = (Get-FileHash -LiteralPath $tracked -Algorithm SHA256).Hash
    Add-Content -LiteralPath $tracked -Value "`nsync-dirty" -Encoding utf8
    $extra = Join-Path $active 'keep-untracked-sync.txt'
    Set-Content -LiteralPath $extra -Value 'untracked-preserve' -Encoding utf8
    $stagedFile = Join-Path $active 'staged-preserve-sync.txt'
    Set-Content -LiteralPath $stagedFile -Value 'staged-preserve' -Encoding utf8
    & git -C $active add $stagedFile | Out-Null
    $statusBefore = @(& git -C $active status --porcelain=v1 -uall) -join "`n"

    $r3 = Invoke-Sync -ActivePath $active -RepoUrl $remote -LegacyPath $legacyUnused
    Assert-True ($r3.Result -eq 'HOLD') "expected HOLD for dirty, got $($r3.Result)`n$($r3.Text)"
    $statusAfter = @(& git -C $active status --porcelain=v1 -uall) -join "`n"
    $afterHash = (Get-FileHash -LiteralPath $tracked -Algorithm SHA256).Hash
    Assert-True ($beforeHash -ne $afterHash) 'unstaged edit lost'
    Assert-True ((Get-Content -LiteralPath $extra -Raw).Trim() -eq 'untracked-preserve') 'untracked lost'
    Assert-True ((Get-Content -LiteralPath $stagedFile -Raw).Trim() -eq 'staged-preserve') 'staged lost'
    Assert-True ($statusBefore -eq $statusAfter) "dirty status changed`nBEFORE:`n$statusBefore`nAFTER:`n$statusAfter"
    $results.Add([pscustomobject]@{ Test = 'dirty_hold_preserved'; Result = $r3.Result; ExitCode = $r3.ExitCode; Pass = $true })

    # 4) network -> HOLD
    $r4 = Invoke-Sync -ActivePath $active -RepoUrl 'https://127.0.0.1:1/ozirix-dev/Reseptit.git' -LegacyPath $legacyUnused
    Assert-True ($r4.Result -eq 'HOLD') "expected network HOLD, got $($r4.Result)`n$($r4.Text)"
    Assert-True ($r4.Text -match 'ls-remote|Network|unable to access|Failed to connect|Connection refused|timed out|Could not connect') `
        "network HOLD missing signal`n$($r4.Text)"
    $results.Add([pscustomobject]@{ Test = 'network_error'; Result = $r4.Result; ExitCode = $r4.ExitCode; Pass = $true })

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
