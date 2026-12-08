#Requires -Version 7
<#
.SYNOPSIS
  Recipavo isolated QA clone: inspect or recover npm EPERM from running preview.
.DESCRIPTION
  Default read-only. -Repair stops only preview processes whose command lines
  point to this exact QA clone, then runs npm ci and npm run build.
  Never touches Active/Legacy, resets Git, removes node_modules or deploys.
#>
[CmdletBinding(SupportsShouldProcess=$true)]
param(
    [ValidateSet('Inspect','Repair')][string]$Mode = 'Inspect',
    [string]$RepoPath = 'D:\Projects\Staging\KMC\Reseptit-QA'
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$repo = [IO.Path]::GetFullPath($RepoPath).TrimEnd('\')
$allowed = [IO.Path]::GetFullPath('D:\Projects\Staging\KMC\Reseptit-QA').TrimEnd('\')
if (-not [string]::Equals($repo,$allowed,[StringComparison]::OrdinalIgnoreCase)) { throw 'HOLD: Only the isolated KMC QA clone is allowed' }
if (-not (Test-Path -LiteralPath (Join-Path $repo 'site\package-lock.json'))) { throw 'HOLD: QA site/package-lock.json missing' }
$origin = (& git -C $repo remote get-url origin)
if ($LASTEXITCODE -ne 0 -or ($origin.Trim().TrimEnd('/') -replace '\.git$','') -cne 'https://github.com/ozirix-dev/Reseptit') { throw 'HOLD: Repository identity mismatch' }
$branch = (& git -C $repo branch --show-current).Trim()
$head = (& git -C $repo rev-parse HEAD).Trim()
$status = @(& git -C $repo status --porcelain=v1 -uall | Where-Object { $_ })
if ($LASTEXITCODE -ne 0) { throw 'HOLD: git status failed' }
Write-Host "QA_REPO=$repo"
Write-Host "BRANCH=$branch HEAD=$head DIRTY=$($status.Count)"
if ($branch -ne 'main' -or $status.Count -gt 0) { throw 'HOLD: QA clone must be clean on main; no automatic checkout/clean/reset' }
$preview = @(Get-CimInstance Win32_Process | Where-Object {
    $_.Name -ieq 'node.exe' -and $_.CommandLine -and
    $_.CommandLine.Contains($repo,[StringComparison]::OrdinalIgnoreCase) -and
    $_.CommandLine -match '(?i)[\\/]vite[\\/]bin[\\/]vite\.js' -and
    $_.CommandLine -match '(?i)\bpreview\b'
})
Write-Host "QA_VITE_PREVIEW_COUNT=$($preview.Count)"
foreach ($p in $preview) { Write-Host "QA_VITE_PID=$($p.ProcessId)" }
Write-Host "NODE=$(& node --version) NPM=$(& npm.cmd --version)"
$binding = Join-Path $repo 'site\node_modules\@rolldown\binding-win32-x64-msvc\rolldown-binding.win32-x64-msvc.node'
Write-Host "ROLLDOWN_PRESENT=$(Test-Path -LiteralPath $binding)"
if ($Mode -eq 'Inspect') { Write-Host 'RESULT=INSPECT_ONLY'; return }
if ($preview.Count -eq 0) { Write-Host 'NO_MATCHING_QA_PREVIEW: npm install may still be blocked by another process' }
foreach ($p in $preview) {
    $fresh = Get-CimInstance Win32_Process -Filter "ProcessId=$($p.ProcessId)"
    if (-not $fresh -or -not $fresh.CommandLine -or
        -not $fresh.CommandLine.Contains($repo,[StringComparison]::OrdinalIgnoreCase) -or
        $fresh.CommandLine -notmatch '(?i)[\\/]vite[\\/]bin[\\/]vite\.js' -or
        $fresh.CommandLine -notmatch '(?i)\bpreview\b') { throw 'HOLD: preview PID changed during verification' }
    if ($PSCmdlet.ShouldProcess("QA Vite PID $($p.ProcessId)",'Stop isolated preview before npm ci')) {
        Stop-Process -Id $p.ProcessId -ErrorAction Stop
    }
}
if ($WhatIfPreference) { Write-Host 'RESULT=WHATIF'; return }
Push-Location (Join-Path $repo 'site')
try {
    & npm.cmd ci --no-fund --no-audit
    if ($LASTEXITCODE -ne 0) { throw "HOLD: npm ci failed ($LASTEXITCODE)" }
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw "HOLD: npm run build failed ($LASTEXITCODE)" }
    Write-Host "RESULT=PASS QA_HEAD=$head"
} finally { Pop-Location }
