param(
  [Parameter(Mandatory = $true)] [string]$ExpectedHead
)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
$previous = @{}
foreach ($name in 'RECIPAVO_QA_HEAD','RECIPAVO_PLAYWRIGHT_CORE','BOOK_TEST_SERVICE','BOOK_TEST_SERVICE_ROLE_JWT') {
    $previous[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}
try {
    if ((git rev-parse HEAD).Trim() -ne $ExpectedHead) { throw 'HEAD mismatch' }
    $playwright = Join-Path $PSScriptRoot 'site/node_modules/playwright-core'
    if (-not (Test-Path -LiteralPath (Join-Path $playwright 'package.json') -PathType Leaf)) {
        throw 'Pinned local Playwright missing'
    }
    $raw = npx.cmd --no-install supabase status -o json
    if ($LASTEXITCODE -ne 0) { throw 'Local Supabase unavailable' }
    $local = ($raw -join [Environment]::NewLine) | ConvertFrom-Json
    if ($local.API_URL -notmatch '^http://(127\.0\.0\.1|localhost):58521/?$') { throw 'Unsafe Supabase endpoint' }
    $env:BOOK_TEST_SERVICE = $local.SECRET_KEY
    $env:BOOK_TEST_SERVICE_ROLE_JWT = $local.SERVICE_ROLE_KEY
    $env:RECIPAVO_PLAYWRIGHT_CORE = $playwright
    $env:RECIPAVO_QA_HEAD = $ExpectedHead
    & node (Join-Path $PSScriptRoot 'supabase/tests/recipe-book-native-brave-200.cjs')
    if ($LASTEXITCODE -ne 0) { throw 'Native Brave 200% QA FAIL/BLOCKED; see the runtime receipt' }
} finally {
    foreach ($name in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($name, $previous[$name], 'Process')
    }
    Pop-Location
}