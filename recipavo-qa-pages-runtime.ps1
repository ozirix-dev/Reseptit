param([Parameter(Mandatory=$true)][string]$ExpectedHead)
$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
if ((git rev-parse HEAD).Trim() -ne $ExpectedHead) { throw "HEAD mismatch" }
$raw=npx --no-install supabase status -o json
if ($LASTEXITCODE -ne 0) { throw "Local Supabase unavailable" }
$cfg=($raw -join [Environment]::NewLine) | ConvertFrom-Json
try {
  if ($cfg.API_URL -notmatch '^http://(127\.0\.0\.1|localhost):58521/?$') { throw "Unsafe Supabase endpoint" }
  if (-not (Test-Path "site\dist\data\recipe-book-corpus.json")) { throw "Prebuilt site/dist corpus missing" }
  $env:BOOK_TEST_PUBLISHABLE=if($cfg.PUBLISHABLE_KEY){$cfg.PUBLISHABLE_KEY}else{$cfg.ANON_KEY}
  $env:BOOK_TEST_SERVICE=if($cfg.SECRET_KEY){$cfg.SECRET_KEY}else{$cfg.SERVICE_ROLE_KEY}
  $env:BOOK_TEST_SERVICE_ROLE_JWT=$cfg.SERVICE_ROLE_KEY
  $env:RECIPAVO_QA_HEAD=$ExpectedHead
  node (Join-Path $PSScriptRoot "supabase\tests\recipe-book-pages-runtime.cjs")
  if ($LASTEXITCODE -ne 0) { throw "Pages runtime QA FAIL/BLOCKED; inspect qa-results/pages-runtime-*.json" }
} finally {
  Remove-Item Env:BOOK_TEST_PUBLISHABLE -ErrorAction SilentlyContinue
  Remove-Item Env:BOOK_TEST_SERVICE -ErrorAction SilentlyContinue
  Remove-Item Env:BOOK_TEST_SERVICE_ROLE_JWT -ErrorAction SilentlyContinue
  Remove-Item Env:RECIPAVO_QA_HEAD -ErrorAction SilentlyContinue
}
