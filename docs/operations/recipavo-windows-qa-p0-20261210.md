# Recipavo – P0 Windows-QA:n ajolohko

- Päivä: 10.12.2026. Kirjoittaja: Claude (Ossin pyynnöstä).
- Peruste: [julkaisusuunnitelman](recipavo-release-polish-20261209.md) luku 2.
- Pin: main `91327756db04a8c244e6c4bcda1619e0868e04fa`.
- Tila: valmis ajettavaksi. Ajon tulosta ei ole vielä, joten Windows-QA on
  edelleen **NOT VERIFIED**.

## Mitä lohko tekee

1. Varmistaa Windowsin ja PowerShell 7:n, hylkää LEGACY-polun ja tarkistaa
   QA-kloonin (`D:\Projects\Staging\KMC\Reseptit-QA`) originin.
2. Pysähtyy (HOLD) muuttamatta mitään, jos kloonissa on muutoksia tai se ei ole
   `main`-haarassa. Muuten `fetch --no-prune` ja `merge --ff-only` pin-committiin.
3. Vertaa ajettavien skriptien SHA-256-summia pinnattuihin arvoihin (LF ja CRLF).
4. Ajaa `Invoke-ReseptitQaNpmRecovery.ps1 -Mode Inspect` (vain luku) sekä
   `recipavo-qa-local.ps1`:n tehtävät `status`, `pages-safety` ja `nutrition`.
   Ensimmäinen FAIL tai BLOCKED pysäyttää ajon.
5. Kerää kuitit ja yhteenvedon kansioon `D:\Projects\Staging\KMC\qa-results\recipavo-<UTC>`,
   kirjoittaa `SHA256SUMS.txt`:n ja kopioi yhteenvedon leikepöydälle.

Ei `npm ci`:tä, Repair-tilaa, julkaisua, salaisuuksia, latauksia eikä poistoja.
`pages`, `integration`, `browser` ja `glycemic` vaativat paikallisen Supabasen,
Brave-esikatselun tai varmennetun kuvajuuren, joten ne ajetaan erikseen
vasta tämän lohkon PASSin jälkeen.

## Lohko

Liitä koko lohko PowerShell 7 -ikkunaan.

```powershell
# Recipavo P0 Windows-QA, 10.12.2026. Vain tarkistukset ja testit: ei npm ci:tä, Repairia, julkaisua eikä poistoja.
& {
$ErrorActionPreference = 'Stop'
$qa  = 'D:\Projects\Staging\KMC\Reseptit-QA'
$pin = '91327756db04a8c244e6c4bcda1619e0868e04fa'
$sha = @{  # SHA-256 sekä LF- että CRLF-muodossa (core.autocrlf voi muuttaa rivinvaihdot)
  'recipavo-qa-local.ps1' = @('fd2a024306a1c5dfc34123d8e0a348d398177751cb3aea94dc0ff55f13edc1b1','f6b9501ee37150802730a4285589e500dff958a9b766b1728106cd6909c501a1')
  'tools/kmc/Invoke-ReseptitQaNpmRecovery.ps1' = @('047e27e31a20be66793405034835bbab92f249427db1d2315eddacdf379c32a4','b486276fb5a36fc89d9892910922e57965c2974de23b024dbcbeb59da42a9ab8')
}
$out = Join-Path 'D:\Projects\Staging\KMC\qa-results' ('recipavo-' + [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss'))
$null = New-Item -ItemType Directory -Force -Path $out
$log = [ordered]@{ pin = $pin; qaPath = $qa; pwsh = $PSVersionTable.PSVersion.ToString(); startedUtc = [DateTime]::UtcNow.ToString('o'); result = 'BLOCKED'; steps = [ordered]@{} }
try {
  if (-not $IsWindows -or $PSVersionTable.PSVersion.Major -lt 7) { throw 'HOLD: Windows + PowerShell 7 vaaditaan' }
  $root = [IO.Path]::GetFullPath($qa).TrimEnd('\')
  if ($root -ieq 'D:\Projects\Products\Reseptit') { throw 'HOLD: LEGACY-klooni' }
  if (-not (Test-Path -LiteralPath (Join-Path $root '.git'))) { throw "HOLD: QA-kloonia ei löydy: $root" }
  $origin = git -C $root remote get-url origin
  if ($origin -notmatch '^(https://github\.com/|git@github\.com:)ozirix-dev/Reseptit(\.git)?$') { throw "HOLD: väärä origin $origin" }
  $dirty = @(git -C $root status --porcelain)
  if ($dirty.Count) { $log.steps.dirty = $dirty; throw 'HOLD: QA-kloonissa on muutoksia, mitään ei muutettu' }
  $log.headBefore = git -C $root rev-parse HEAD
  git -C $root fetch --no-prune origin main 2>&1 | Out-Null
  git -C $root cat-file -e "$pin^{commit}" 2>$null
  if ($LASTEXITCODE) { throw 'HOLD: pin-commit puuttuu fetchin jälkeen' }
  $branch = git -C $root branch --show-current
  if ($branch -cne 'main') { throw "HOLD: QA-klooni ei ole main-haarassa ($branch)" }
  if ($log.headBefore -ne $pin) { git -C $root merge --ff-only $pin 2>&1 | Out-Null; if ($LASTEXITCODE) { throw 'HOLD: fast-forward pin-committiin ei onnistu' } }
  $log.head = git -C $root rev-parse HEAD
  if ($log.head -ne $pin) { throw 'HOLD: HEAD ei vastaa pin-committia' }
  foreach ($f in $sha.Keys) {
    $h = (Get-FileHash -LiteralPath (Join-Path $root $f) -Algorithm SHA256).Hash.ToLowerInvariant()
    $log.steps["sha256:$f"] = $h
    if ($sha[$f] -notcontains $h) { throw "HOLD: tarkistussumma ei täsmää: $f" }
  }
  $insp = @(pwsh -NoProfile -File (Join-Path $root 'tools/kmc/Invoke-ReseptitQaNpmRecovery.ps1') -Mode Inspect -RepoPath $root *>&1 | ForEach-Object { "$_" })
  $insp | Set-Content -LiteralPath (Join-Path $out 'npm-inspect.txt') -Encoding utf8
  $log.steps.npmInspect = [ordered]@{ exit = $LASTEXITCODE; tail = ($insp | Select-Object -Last 4) }
  $allOk = $LASTEXITCODE -eq 0
  foreach ($t in 'status', 'pages-safety', 'nutrition') {
    $lines = @(pwsh -NoProfile -File (Join-Path $root 'recipavo-qa-local.ps1') -RepoPath $root -ExpectedHead $pin -Task $t *>&1 | ForEach-Object { "$_" })
    $rc = $LASTEXITCODE; $last = $lines | Select-Object -Last 1
    if ($last -match '\| (.+receipt\.json) \| SHA-256') { Copy-Item -LiteralPath $Matches[1] -Destination (Join-Path $out "receipt-$t.json") }
    $log.steps[$t] = [ordered]@{ exit = $rc; result = $last }
    if ($rc -ne 0) { $allOk = $false; break }
  }
  $log.result = if ($allOk) { 'PASS (npm Inspect, status, pages-safety, nutrition)' } else { 'FAIL tai BLOCKED, katso steps' }
} catch {
  $log.reason = "$($_.Exception.Message)"
} finally {
  $log.finishedUtc = [DateTime]::UtcNow.ToString('o')
  $json = $log | ConvertTo-Json -Depth 6
  $json | Set-Content -LiteralPath (Join-Path $out 'summary.json') -Encoding utf8
  Get-ChildItem -LiteralPath $out -File | Where-Object Name -ne 'SHA256SUMS.txt' | ForEach-Object { '{0}  {1}' -f (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash, $_.Name } | Set-Content -LiteralPath (Join-Path $out 'SHA256SUMS.txt') -Encoding utf8
  $json | Set-Clipboard
  Write-Host "`nTulos: $($log.result) $($log.reason)`nKansio: $out`nYhteenveto on leikepöydällä: liitä se Clauden ketjuun." -ForegroundColor Cyan
}
}
```

Kun main etenee, pin ja tarkistussummat päivitetään tähän dokumenttiin ennen
seuraavaa ajoa. Summat on laskettu Git-blobeista
`6c04921c…` (`recipavo-qa-local.ps1`) ja `6dfd2d0d…`
(`Invoke-ReseptitQaNpmRecovery.ps1`).
