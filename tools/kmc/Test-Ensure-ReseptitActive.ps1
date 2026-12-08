#Requires -Version 7
<#
.SYNOPSIS
  Isolated harness for Ensure-ReseptitActive.ps1
#>
[CmdletBinding()]
param(
    [string] $ScriptPath = (Join-Path $PSScriptRoot 'Ensure-ReseptitActive.ps1')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Assert-True {
    param([bool] $Condition, [string] $Message)
    if (-not $Condition) { throw "ASSERT: $Message" }
}

function Invoke-Ensure {
    param(
        [Parameter(Mandatory)][string] $ActivePath,
        [Parameter(Mandatory)][string] $RepoUrl
    )

    $out = & pwsh -NoProfile -File $ScriptPath -ActivePath $ActivePath -RepoUrl $RepoUrl -Branch main -Upstream origin/main 2>&1
    $code = $LASTEXITCODE
    $text = @($out | ForEach-Object { "$_" }) -join [Environment]::NewLine
    $result = $null
    if ($text -match '(?m)^RESULT=(ALREADY_OK|CREATED|HOLD)\s*$') {
        $result = $Matches[1]
    }
    return [pscustomobject]@{
        ExitCode = $code
        Result   = $result
        Text     = $text
    }
}

$root = Join-Path ([System.IO.Path]::GetTempPath()) ("kmc-ensure-reseptit-active-" + [Guid]::NewGuid().ToString('N'))
$remote = Join-Path $root 'remote.git'
$seed = Join-Path $root 'seed'
$active = Join-Path $root 'Reseptit-Active'
$results = [System.Collections.Generic.List[object]]::new()

Write-Host "Harness root: $root"
New-Item -ItemType Directory -Path $root -Force | Out-Null

try {
    # Seed a tiny local remote that mimics origin/main
    & git init -b main --bare $remote | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'bare init failed' }

    & git init -b main $seed | Out-Null
    Set-Content -LiteralPath (Join-Path $seed 'README.md') -Value 'kmc-ensure-harness' -Encoding utf8
    & git -C $seed add README.md | Out-Null
    & git -C $seed -c user.name='KMC' -c user.email='kmc@example.local' commit -m 'seed' | Out-Null
    & git -C $seed remote add origin $remote | Out-Null
    & git -C $seed push -u origin main | Out-Null

    # 1) Missing target -> CREATED
    $r1 = Invoke-Ensure -ActivePath $active -RepoUrl $remote
    Assert-True ($r1.Result -eq 'CREATED') "expected CREATED, got $($r1.Result)`n$($r1.Text)"
    Assert-True (Test-Path -LiteralPath (Join-Path $active '.git') -PathType Container) 'CREATED clone missing .git directory'
    $results.Add([pscustomobject]@{ Test = 'missing_target'; Result = $r1.Result; ExitCode = $r1.ExitCode; Pass = $true })

    # 2) Second run -> ALREADY_OK
    $r2 = Invoke-Ensure -ActivePath $active -RepoUrl $remote
    Assert-True ($r2.Result -eq 'ALREADY_OK') "expected ALREADY_OK, got $($r2.Result)`n$($r2.Text)"
    $results.Add([pscustomobject]@{ Test = 'second_run'; Result = $r2.Result; ExitCode = $r2.ExitCode; Pass = $true })

    # 3) Dirty worktree -> HOLD, preserve staged + unstaged + untracked
    $tracked = Join-Path $active 'README.md'
    $beforeHash = (Get-FileHash -LiteralPath $tracked -Algorithm SHA256).Hash
    Add-Content -LiteralPath $tracked -Value "`nunsaged-edit" -Encoding utf8
    $extra = Join-Path $active 'keep-me-untracked.txt'
    Set-Content -LiteralPath $extra -Value 'untracked-preserve' -Encoding utf8
    $stagedFile = Join-Path $active 'staged-preserve.txt'
    Set-Content -LiteralPath $stagedFile -Value 'staged-preserve' -Encoding utf8
    & git -C $active add $stagedFile | Out-Null

    $statusBefore = @(& git -C $active status --porcelain=v1 -uall) -join "`n"
    $r3 = Invoke-Ensure -ActivePath $active -RepoUrl $remote
    Assert-True ($r3.Result -eq 'HOLD') "expected HOLD for dirty tree, got $($r3.Result)`n$($r3.Text)"
    $statusAfter = @(& git -C $active status --porcelain=v1 -uall) -join "`n"
    $afterHash = (Get-FileHash -LiteralPath $tracked -Algorithm SHA256).Hash
    $extraAfter = Get-Content -LiteralPath $extra -Raw
    $stagedAfter = Get-Content -LiteralPath $stagedFile -Raw

    Assert-True ($beforeHash -ne $afterHash) 'unstaged edit should still be present in README'
    Assert-True ($extraAfter.Trim() -eq 'untracked-preserve') 'untracked file was altered/removed'
    Assert-True ($stagedAfter.Trim() -eq 'staged-preserve') 'staged file was altered/removed'
    Assert-True ($statusBefore -eq $statusAfter) "dirty status changed by script`nBEFORE:`n$statusBefore`nAFTER:`n$statusAfter"
    $results.Add([pscustomobject]@{ Test = 'dirty_worktree_preserved'; Result = $r3.Result; ExitCode = $r3.ExitCode; Pass = $true })

    # 4) Network/ls-remote failure -> HOLD
    $bogusActive = Join-Path $root 'Reseptit-Active-Network'
    $r4 = Invoke-Ensure -ActivePath $bogusActive -RepoUrl 'https://127.0.0.1:1/ozirix-dev/Reseptit.git'
    Assert-True ($r4.Result -eq 'HOLD') "expected HOLD for network failure, got $($r4.Result)`n$($r4.Text)"
    Assert-True ($r4.Text -match 'ls-remote|Network|unable to access|Failed to connect|Connection refused|timed out|Could not connect') `
        "network HOLD text missing failure signal`n$($r4.Text)"
    Assert-True (-not (Test-Path -LiteralPath $bogusActive)) 'network failure must not create Active path'
    $results.Add([pscustomobject]@{ Test = 'network_error'; Result = $r4.Result; ExitCode = $r4.ExitCode; Pass = $true })

    Write-Host ''
    Write-Host 'HARNESS_RESULT=PASS'
    $results | Format-Table -AutoSize | Out-String | Write-Host
    Write-Host "HarnessRoot=$root"
} catch {
    Write-Host ''
    Write-Host 'HARNESS_RESULT=FAIL'
    Write-Host $_.Exception.Message
    if ($results.Count -gt 0) {
        $results | Format-Table -AutoSize | Out-String | Write-Host
    }
    Write-Host "HarnessRoot=$root"
    exit 1
}
