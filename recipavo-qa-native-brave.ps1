param(
  [string]$ExpectedHead = "b102de8d3341c8dad4b401ce239847fed4cc4abe"
)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
$head = (git rev-parse HEAD).Trim()
if ($head -ne $ExpectedHead) { throw "HEAD mismatch: $head (expected $ExpectedHead)" }
if (-not $env:BRAVE_PATH) {
  $env:BRAVE_PATH = Join-Path $env:ProgramFiles "BraveSoftware\Brave-Browser\Application\brave.exe"
}
if (-not (Test-Path $env:BRAVE_PATH)) { throw "Brave executable not found" }
if (-not $env:RECIPAVO_PLAYWRIGHT_CORE) {
  $matches = @(Get-ChildItem (Join-Path $env:LOCALAPPDATA "npm-cache\_npx") -Directory -Filter "playwright-core" -Recurse -ErrorAction SilentlyContinue)
  if ($matches.Count -eq 0) { throw "playwright-core not found in existing npm cache; no installation attempted" }
  $env:RECIPAVO_PLAYWRIGHT_CORE = $matches[0].FullName
}
node (Join-Path $PSScriptRoot "supabase\tests\recipe-book-native-brave-200.cjs")
if ($LASTEXITCODE -ne 0) { throw "Native Brave 200% QA FAIL/BLOCKED (exit $LASTEXITCODE); see qa-results report" }
