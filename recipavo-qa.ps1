param(
  [Parameter(Mandatory=$true)]
  [ValidateSet("native-zoom","pagination","editorial","pages-runtime","all-safe")]
  [string]$Task,
  [string]$ExpectedHead,
  [switch]$List,
  [switch]$CheckOnly
)
$ErrorActionPreference="Stop"
Set-Location $PSScriptRoot
$head=(git rev-parse HEAD).Trim()
if ($LASTEXITCODE -ne 0) { throw "Git HEAD unavailable" }
if ($ExpectedHead -and $head -ne $ExpectedHead) { throw "HEAD mismatch: $head" }
$tasks=[ordered]@{
  "native-zoom"="recipavo-qa-native-brave.ps1"
  "pagination"="recipavo-qa-pagination.ps1"
  "editorial"="recipavo-qa-editorial.ps1"
  "pages-runtime"="recipavo-qa-pages-runtime.ps1"
}
if ($List) { $tasks.GetEnumerator() | ForEach-Object { "$($_.Key): $($_.Value)" }; return }
$chosen=if($Task -eq "all-safe"){@("native-zoom","pagination")}else{@($Task)}
foreach($name in $chosen) {
  $file=Join-Path $PSScriptRoot $tasks[$name]
  if (-not (Test-Path $file)) { throw "Runner missing: $file" }
}
if($CheckOnly) {
  Write-Host "QA preflight PASS | HEAD $head | selected $($chosen -join ', ')"
  return
}
$reports=Join-Path $PSScriptRoot "qa-results"
New-Item -ItemType Directory -Force -Path $reports | Out-Null
$started=(Get-Date).ToUniversalTime().ToString("o")
$results=@()
foreach($name in $chosen) {
  $status="PASS";$failure=$null
  try {
    & (Join-Path $PSScriptRoot $tasks[$name]) -ExpectedHead $head
    if ($LASTEXITCODE -ne 0) { throw "Runner exit code $LASTEXITCODE" }
  } catch {
    $status="FAIL";$failure=$_.Exception.Message
  }
  $results+=@{task=$name;status=$status;error=$failure}
  if($status -ne "PASS"){break}
}
$stamp=(Get-Date).ToUniversalTime().ToString("yyyyMMdd-HHmmss")
$out=Join-Path $reports "shared-qa-$stamp.json"
$payload=@{
  schemaVersion=1;head=$head;startedAt=$started;
  finishedAt=(Get-Date).ToUniversalTime().ToString("o");
  tasks=$results;overall=if(@($results|Where-Object {$_.status -ne "PASS"}).Count){"FAIL"}else{"PASS"}
}
$payload | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $out -Encoding utf8
$hash=(Get-FileHash -LiteralPath $out -Algorithm SHA256).Hash
Write-Host "QA REPORT: $out"
Write-Host "SHA-256: $hash"
Write-Host "HEAD: $head"
Write-Host "OVERALL: $($payload.overall)"
if($payload.overall -ne "PASS"){throw "QA FAIL: see report"}
