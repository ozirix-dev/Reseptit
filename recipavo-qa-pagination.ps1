param([Parameter(Mandatory=$true)][string]$ExpectedHead)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$actual = (git rev-parse HEAD).Trim()
if ($actual -ne $ExpectedHead) { throw "HEAD mismatch: $actual" }
if (-not $env:RECIPAVO_PLAYWRIGHT_CORE) {
  $root = Join-Path $env:LOCALAPPDATA "npm-cache\_npx"
  $found = @(Get-ChildItem $root -Directory -Filter "playwright-core" -Recurse -ErrorAction SilentlyContinue)
  if ($found.Count -eq 0) { throw "Existing playwright-core not found" }
  $env:RECIPAVO_PLAYWRIGHT_CORE = $found[0].FullName
}
if (-not $env:BRAVE_PATH) {
  $env:BRAVE_PATH = Join-Path $env:ProgramFiles "BraveSoftware\Brave-Browser\Application\brave.exe"
}
if (-not (Test-Path $env:BRAVE_PATH)) { throw "Brave not found" }
$raw = npx --no-install supabase status -o json
if ($LASTEXITCODE -ne 0) { throw "Local Supabase status failed" }
$cfg = ($raw -join "`n") | ConvertFrom-Json
try {
  if ($cfg.API_URL -notmatch '^http://(127\.0\.0\.1|localhost):58521/?$') {
    throw "Not the approved local Supabase endpoint"
  }
  $env:BOOK_TEST_PUBLISHABLE = if ($cfg.PUBLISHABLE_KEY) { $cfg.PUBLISHABLE_KEY } else { $cfg.ANON_KEY }
  if (-not $env:BOOK_TEST_PUBLISHABLE) { throw "Local publishable key missing" }
  $env:RECIPAVO_QA_HEAD = $ExpectedHead
  node (Join-Path $PSScriptRoot "supabase\tests\recipe-book-pagination-browser.cjs")
  if ($LASTEXITCODE -ne 0) { throw "Pagination QA FAIL; see qa-results/pagination-*.json" }
} finally {
  Remove-Item Env:BOOK_TEST_PUBLISHABLE -ErrorAction SilentlyContinue
  Remove-Item Env:RECIPAVO_QA_HEAD -ErrorAction SilentlyContinue
  Remove-Variable raw,cfg -ErrorAction SilentlyContinue
}
