param([Parameter(Mandatory=$true)][string]$ExpectedHead)
$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
if ((git rev-parse HEAD).Trim() -ne $ExpectedHead) { throw "HEAD mismatch" }
if (-not $env:RECIPAVO_PLAYWRIGHT_CORE) {
  $root=Join-Path $env:LOCALAPPDATA "npm-cache\_npx"
  $found=@(Get-ChildItem $root -Directory -Filter "playwright-core" -Recurse -ErrorAction SilentlyContinue)
  if ($found.Count -eq 0) { throw "Existing playwright-core not found" }
  $env:RECIPAVO_PLAYWRIGHT_CORE=$found[0].FullName
}
if (-not $env:BRAVE_PATH) {
  $env:BRAVE_PATH=Join-Path $env:ProgramFiles "BraveSoftware\Brave-Browser\Application\brave.exe"
}
if (-not (Test-Path $env:BRAVE_PATH)) { throw "Brave not found" }
$raw=npx --no-install supabase status -o json
if ($LASTEXITCODE -ne 0) { throw "Local Supabase status failed" }
$cfg=($raw -join [Environment]::NewLine) | ConvertFrom-Json
try {
  if ($cfg.API_URL -notmatch '^http://(127\.0\.0\.1|localhost):58521/?$') {
    throw "Not the approved local Supabase endpoint"
  }
  $env:BOOK_TEST_PUBLISHABLE=if($cfg.PUBLISHABLE_KEY){$cfg.PUBLISHABLE_KEY}else{$cfg.ANON_KEY}
  $env:BOOK_TEST_SERVICE=if($cfg.SECRET_KEY){$cfg.SECRET_KEY}else{$cfg.SERVICE_ROLE_KEY}
  if (-not $env:BOOK_TEST_PUBLISHABLE -or -not $env:BOOK_TEST_SERVICE) {
    throw "Local test keys missing"
  }
  $env:RECIPAVO_QA_HEAD=$ExpectedHead
  node (Join-Path $PSScriptRoot "supabase\tests\recipe-book-editorial-browser.cjs")
  if ($LASTEXITCODE -ne 0) { throw "Editorial QA FAIL/BLOCKED; inspect qa-results/editorial-*.json" }
} finally {
  Remove-Item Env:BOOK_TEST_PUBLISHABLE -ErrorAction SilentlyContinue
  Remove-Item Env:BOOK_TEST_SERVICE -ErrorAction SilentlyContinue
  Remove-Item Env:RECIPAVO_QA_HEAD -ErrorAction SilentlyContinue
}
