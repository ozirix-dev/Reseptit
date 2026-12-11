# Recipavo – P0 Windows-QA:n ajolohko

- Päivä: 10.12.2026. Kirjoittaja: Claude (Ossin pyynnöstä).
- Peruste: [julkaisusuunnitelman](recipavo-release-polish-20261209.md) luku 2.
- Pin: main `91327756db04a8c244e6c4bcda1619e0868e04fa`.
- Tila: korjausehdokkaan synteettiset vastakokeet on ajettu. Varsinainen Windows-QA
  on edelleen **NOT VERIFIED**.

## Mitä lohko tekee

1. Varmistaa Windowsin ja PowerShell 7:n sekä eristetyn KMC QA -kloonin polun,
   originin, main-haaran, puhtaan työpuun ja näkyvän Git-indeksin.
2. Jos paikallinen HEAD poikkeaa pinnistä, tarkistaa ensin etämainin täsmä-SHA:n
   ja Repo Guardin tunnistuksen. Fetchin jälkeen tarkistaa haetun SHA:n ja tekee
   vain fast-forward-päivityksen. Jo pinnattu checkout ei tarvitse Git-päivitystä.
3. Vertaa ajettavien skriptien SHA-256-summia pinnattuihin LF- ja CRLF-arvoihin.
4. Ajaa Inspectin samalla HEAD-odotteella. Ajovirhe, puuttuva Inspect-näyttö tai
   ajoa estävä diagnostiikka keskeyttää jonon. Puuttuva kuvajuuri ja pelkät
   Repairin hyväksyntäodotteet näkyvät yhteenvedossa erillisinä.
5. Ajaa status-, pages-safety- ja nutrition-tehtävät tässä järjestyksessä.
   Status tuottaa CHECKED-kuitin. Molemmat testit tarvitsevat oman PASS-rivin
   sekä oikeaan HEADiin ja SHA-256-tiivisteeseen sidotun kuitin.
   Ensimmäinen FAIL tai BLOCKED pysäyttää jonon.
6. Tallentaa tarkistetut tiedostot yksilölliseen kansioon KMC:n qa-results-
   hakemiston alle. SHA256SUMS.txt ja summary.json syntyvät samaan kansioon.

Aja vain omalla, vapaaksi varmennetulla QA-vuorolla. Lohko ei asenna
riippuvuuksia, aja Repairia eikä julkaise. Kuvajuurta vaativat koonnit,
glycemic sekä varsinaiset Pages-, integraatio- ja selaintestit ajetaan erikseen
niiden omilla edellytyksillä.

## Lohko

Liitä koko lohko PowerShell 7 -ikkunaan.

```powershell
# Recipavo P0 Windows-QA. Aja vain omalla, vapaaksi varmennetulla KMC QA -vuorolla.
& {
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$pin = '91327756db04a8c244e6c4bcda1619e0868e04fa'
$root = 'D:\Projects\Staging\KMC\Reseptit-QA'
$inspectPath = 'tools/kmc/Invoke-ReseptitQaNpmRecovery.ps1'
$launcherPath = 'recipavo-qa-local.ps1'
$scriptHashes = @{
  $launcherPath = @('fd2a024306a1c5dfc34123d8e0a348d398177751cb3aea94dc0ff55f13edc1b1','f6b9501ee37150802730a4285589e500dff958a9b766b1728106cd6909c501a1')
  $inspectPath = @('047e27e31a20be66793405034835bbab92f249427db1d2315eddacdf379c32a4','b486276fb5a36fc89d9892910922e57965c2974de23b024dbcbeb59da42a9ab8')
}

function Get-QaInspectValue([string[]]$Lines, [string]$Key) {
  $prefix = "$Key="
  $matching = @($Lines | Where-Object { $_.StartsWith($prefix, [StringComparison]::Ordinal) })
  if ($matching.Count -ne 1) { throw "INSPECT_EVIDENCE_MISSING_OR_AMBIGUOUS: $Key" }
  return $matching[0].Substring($prefix.Length)
}

function Assert-QaInspect($Inspect, [string]$Pin) {
  if ($Inspect.ExitCode -ne 0) { throw "INSPECT_EXIT_$($Inspect.ExitCode)" }
  if ((Get-QaInspectValue $Inspect.Lines 'RESULT') -cne 'INSPECT_ONLY; no process terminated, no npm ci/build') {
    throw 'INSPECT_RESULT_INVALID'
  }
  $configuration = Get-QaInspectValue $Inspect.Lines 'RUNTIME_CONFIGURATION_BLOCKERS'
  if ($configuration -cne '') { throw "INSPECT_RUNTIME_CONFIGURATION_BLOCKED: $configuration" }
  if ((Get-QaInspectValue $Inspect.Lines 'ORIGIN_OK') -cne 'True TOP_LEVEL_OK=True' -or
      (Get-QaInspectValue $Inspect.Lines 'BRANCH') -cne "main HEAD=$Pin DIRTY=0 HIDDEN_TRACKED=0") {
    throw 'INSPECT_CHECKOUT_IDENTITY_MISMATCH'
  }
  if ((Get-QaInspectValue $Inspect.Lines 'RUNTIME_STATIC_SHA256') -notmatch '^[a-f0-9]{64}$') {
    throw 'INSPECT_RUNTIME_IDENTITY_UNVERIFIED'
  }
  $imageState = Get-QaInspectValue $Inspect.Lines 'IMAGE_INPUTS'
  $repair = Get-QaInspectValue $Inspect.Lines 'REPAIR_BLOCKERS'
  $blockers = @()
  if ($repair -ne '') { $blockers = @($repair -split ',') }
  $repairOnly = @(
    'EXPECTED_NODE_REQUIRED_OR_MISMATCH', 'EXPECTED_NPM_REQUIRED_OR_MISMATCH',
    'NPM_CI_APPROVAL_REQUIRED', 'APPROVED_RUNTIME_REQUIRED_OR_MISMATCH'
  )
  $imageBlocker = 'VERIFIED_IMAGE_INPUTS_REQUIRED'
  $blocking = @($blockers | Where-Object { $_ -cne $imageBlocker -and $_ -cnotin $repairOnly })
  if ($blocking.Count) { throw "INSPECT_BLOCKED: $($blocking -join ',')" }
  $imageBlocked = $imageBlocker -cin $blockers
  if (($imageBlocked -and $imageState -cne 'HOLD; root or committed manifests not verified') -or
      (-not $imageBlocked -and $imageState -cnotmatch '^PASS COUNT=[1-9][0-9]*$')) {
    throw 'INSPECT_IMAGE_EVIDENCE_INCONSISTENT'
  }
  return [pscustomobject]@{
    result = 'INSPECT_ONLY'
    repairOnly = @($blockers | Where-Object { $_ -cin $repairOnly })
    image = if ($imageBlocked) { $imageBlocker } else { 'VERIFIED' }
  }
}

function Read-QaTaskReceipt($Run, [string]$Task, [string]$Pin, [string]$ReceiptRoot, [string]$OutputPath) {
  $pattern = '^(?<state>PASS|CHECKED|FAIL|BLOCKED) \| publication=NOT_REQUESTED \| (?<path>[^|\r\n]+[\\/]receipt\.json) \| SHA-256 (?<hash>[A-Fa-f0-9]{64})$'
  $last = [string]($Run.Lines | Where-Object { $_ -match '\S' } | Select-Object -Last 1)
  $parsed = [regex]::Match($last, $pattern)
  if (-not $parsed.Success) { throw "RECEIPT_LINE_INVALID: $Task (exit $($Run.ExitCode))" }

  $path = $parsed.Groups['path'].Value
  if (-not [IO.Path]::IsPathFullyQualified($path)) { throw "RECEIPT_PATH_INVALID: $Task" }
  $path = [IO.Path]::GetFullPath($path)
  $directory = Split-Path -Parent $path
  if (-not [string]::Equals((Split-Path -Parent $directory), [IO.Path]::GetFullPath($ReceiptRoot).TrimEnd('\'),
      [StringComparison]::OrdinalIgnoreCase) -or
      (Split-Path -Leaf $directory) -cnotmatch '^recipavo-qa-[a-f0-9]{32}$') {
    throw "RECEIPT_PATH_OUTSIDE_LAUNCHER_OUTPUT: $Task"
  }
  foreach ($entry in $directory, $path) {
    if ((Get-Item -LiteralPath $entry -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) {
      throw "RECEIPT_REDIRECTED: $Task"
    }
  }
  $bytes = [IO.File]::ReadAllBytes($path)
  $hash = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes)).ToLowerInvariant()
  if ($hash -cne $parsed.Groups['hash'].Value.ToLowerInvariant()) { throw "RECEIPT_SHA256_MISMATCH: $Task" }

  $json = [Text.UTF8Encoding]::new($false, $true).GetString($bytes) | ConvertFrom-Json -AsHashtable
  if ($json -isnot [System.Collections.IDictionary] -or $json.schemaVersion -ne 2 -or
      $json.repository -cne 'ozirix-dev/Reseptit' -or $json.environment -cne 'local-qa' -or
      $json.task -cne $Task -or $json.expectedHead -cne $Pin -or $json.head -cne $Pin -or
      $json.runId -cnotmatch '^[a-f0-9]{32}$' -or (Split-Path -Leaf $directory) -cne "recipavo-qa-$($json.runId)" -or
      $json.overall -cne $parsed.Groups['state'].Value -or $json.publication -cne 'NOT_REQUESTED' -or
      $json.checks -isnot [array]) {
    throw "RECEIPT_IDENTITY_MISMATCH: $Task"
  }
  if ($Run.ExitCode -eq 0) {
    if ($Task -ceq 'status') {
      $valid = $json.overall -ceq 'CHECKED' -and $json.checks.Count -eq 0
    } else {
      $valid = $json.overall -ceq 'PASS' -and $json.checks.Count -eq 1 -and
        $json.checks[0].task -ceq $Task -and $json.checks[0].status -ceq 'PASS' -and
        $null -ne $json.checks[0].exitCode -and $json.checks[0].exitCode -eq 0
    }
    if (-not $valid -or $null -ne $json.reason) { throw "RECEIPT_SUCCESS_EVIDENCE_MISSING: $Task" }
  } elseif ($json.overall -cnotin @('FAIL', 'BLOCKED')) {
    throw "RECEIPT_EXIT_MISMATCH: $Task"
  }
  # Keep the exact verified bytes even if the source subsequently changes.
  [IO.File]::WriteAllBytes($OutputPath, $bytes)
  return [pscustomobject]@{ result = $json.overall; exit = $Run.ExitCode; reason = $json.reason; sha256 = $hash; head = $json.head }
}

function Invoke-QaTaskSequence($Inspect, [scriptblock]$RunTask, [string]$Pin, [string]$ReceiptRoot, [string]$OutputRoot, $Log) {
  $Log.steps.npmInspect = [ordered]@{ exit = $Inspect.ExitCode }
  $Log.steps.npmInspect.evidence = Assert-QaInspect $Inspect $Pin
  foreach ($task in 'status', 'pages-safety', 'nutrition') {
    $run = & $RunTask $task
    $Log.steps[$task] = [ordered]@{ exit = $run.ExitCode }
    $Log.steps[$task] = Read-QaTaskReceipt $run $task $Pin $ReceiptRoot (Join-Path $OutputRoot "receipt-$task.json")
    if ($run.ExitCode -ne 0) {
      $Log.result = $Log.steps[$task].result
      throw "QA_TASK_STOPPED: $task (exit $($run.ExitCode))"
    }
  }
  $Log.result = 'PASS'
}


function Invoke-QaGit([string]$Root, [string[]]$Arguments) {
  $lines = @(& git -C $Root @Arguments 2>&1)
  $code = $LASTEXITCODE
  if ($code -ne 0) { throw "QA_GIT_FAILED: $($Arguments[0]) (exit $code)" }
  return $lines
}

function Get-QaCheckoutHead([string]$Root) {
  $top = @(Invoke-QaGit $Root @('rev-parse', '--show-toplevel'))
  if ($top.Count -ne 1 -or -not [string]::Equals([IO.Path]::GetFullPath($top[0]), $Root, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'QA_REPOSITORY_ROOT_MISMATCH'
  }
  foreach ($direction in '--no-push', '--push') {
    $urls = @(Invoke-QaGit $Root @('remote', 'get-url', '--all', $direction, 'origin'))
    if ($urls.Count -ne 1 -or $urls[0] -notmatch '^(?:https://github\.com/|git@github\.com:|ssh://git@github\.com/)ozirix-dev/Reseptit(?:\.git)?$') {
      throw 'QA_REPOSITORY_ORIGIN_MISMATCH'
    }
  }
  if ((Invoke-QaGit $Root @('branch', '--show-current')) -cne 'main') { throw 'QA_NOT_MAIN' }
  if (@(Invoke-QaGit $Root @('status', '--porcelain', '--untracked-files=all')).Count -ne 0) { throw 'QA_DIRTY' }

  # Ask Git about index flags that can hide tracked changes from git status.
  if (@(Invoke-QaGit $Root @('ls-files', '-v') | Where-Object { $_ -cmatch '^(?:S|[a-z]) ' }).Count -ne 0) {
    throw 'QA_HIDDEN_TRACKED_FILES'
  }
  $head = @(Invoke-QaGit $Root @('rev-parse', 'HEAD'))
  if ($head.Count -ne 1 -or $head[0] -cnotmatch '^[a-f0-9]{40}$') { throw 'QA_HEAD_UNVERIFIED' }
  return $head[0]
}

function Assert-QaUpdateGuard([string]$Root) {
  $guard = Join-Path $env:USERPROFILE '.codex/repo-guard/repo_guard.py'
  if (-not (Test-Path -LiteralPath $guard -PathType Leaf)) { throw 'QA_REPO_GUARD_MISSING' }
  $probe = @(& python $guard --project ozirix-dev/Reseptit --path $Root check 2>&1)
  $probeExit = $LASTEXITCODE
  if ($probeExit -ne 0) { throw "QA_REPO_GUARD_EXIT_$probeExit" }
  $identity = ($probe -join [Environment]::NewLine) | ConvertFrom-Json -AsHashtable
  if ($identity.result -cne 'PASS' -or $identity.expected -cne 'ozirix-dev/reseptit' -or
      -not [string]::Equals($identity.git_root, $Root, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'QA_REPO_GUARD_IDENTITY_MISMATCH'
  }
}

function Sync-QaPinnedCheckout([string]$Root, [string]$Pin, [string]$Before) {
  if ($Before -ceq $Pin) { return }
  $remote = @(Invoke-QaGit $Root @('ls-remote', '--exit-code', 'origin', 'refs/heads/main'))
  $expectedRef = "$Pin" + [char]9 + 'refs/heads/main'
  if ($remote.Count -ne 1 -or $remote[0] -cne $expectedRef) { throw 'QA_REMOTE_MAIN_PIN_MISMATCH' }

  # An already pinned checkout does not need a Git update. A checkout update
  # must first pass Repo Guard and retain the same clean, verified checkout.
  Assert-QaUpdateGuard $Root
  if ((Get-QaCheckoutHead $Root) -cne $Before) { throw 'QA_CHECKOUT_CHANGED_BEFORE_FETCH' }
  $null = Invoke-QaGit $Root @('fetch', '--no-prune', '--no-tags', '--no-recurse-submodules', 'origin', 'refs/heads/main')
  if ((Invoke-QaGit $Root @('rev-parse', 'FETCH_HEAD')) -cne $Pin) { throw 'QA_FETCHED_PIN_MISMATCH' }
  if ((Get-QaCheckoutHead $Root) -cne $Before) { throw 'QA_CHECKOUT_CHANGED_BEFORE_MERGE' }
  $null = Invoke-QaGit $Root @('merge-base', '--is-ancestor', $Before, $Pin)
  $null = Invoke-QaGit $Root @('merge', '--ff-only', $Pin)
}

function Invoke-QaProcess([string]$Executable, [string[]]$Arguments) {
  $lines = @(& $Executable @Arguments *>&1)
  $code = $LASTEXITCODE
  return [pscustomobject]@{ ExitCode = $code; Lines = @($lines | ForEach-Object { [string]$_ }) }
}

if (-not $IsWindows -or $PSVersionTable.PSVersion.Major -lt 7) { throw 'Windows ja PowerShell 7 vaaditaan.' }
$out = Join-Path 'D:\Projects\Staging\KMC\qa-results' ('recipavo-' + [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss') + '-' + [Guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $out
$log = [ordered]@{ pin = $pin; qaPath = $root; startedUtc = [DateTime]::UtcNow.ToString('o'); result = 'BLOCKED'; steps = [ordered]@{} }
try {
  $entry = Get-Item -LiteralPath $root -Force
  while ($null -ne $entry) {
    if (-not $entry.PSIsContainer -or ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
      throw 'QA_REDIRECTED_OR_INVALID_ROOT'
    }
    $entry = $entry.Parent
  }
  $log.headBefore = Get-QaCheckoutHead $root
  Sync-QaPinnedCheckout $root $pin $log.headBefore
  $log.head = Get-QaCheckoutHead $root
  if ($log.head -cne $pin) { throw 'QA_FINAL_HEAD_MISMATCH' }
  foreach ($relative in $scriptHashes.Keys) {
    $file = Get-Item -LiteralPath (Join-Path $root $relative) -Force
    if ($file.PSIsContainer -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw "QA_SCRIPT_INVALID: $relative" }
    $hash = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    $log.steps["sha256:$relative"] = $hash
    if ($scriptHashes[$relative] -cnotcontains $hash) { throw "QA_SCRIPT_SHA256_MISMATCH: $relative" }
  }

  $ps = Join-Path $PSHOME 'pwsh.exe'
  $inspect = Invoke-QaProcess $ps @('-NoProfile', '-File', (Join-Path $root $inspectPath),
    '-Mode', 'Inspect', '-RepoPath', $root, '-ExpectedHead', $pin)
  $inspect.Lines | Set-Content -LiteralPath (Join-Path $out 'npm-inspect.txt') -Encoding utf8
  Invoke-QaTaskSequence $inspect {
    param($task)
    Invoke-QaProcess $ps @('-NoProfile', '-File', (Join-Path $root $launcherPath),
      '-RepoPath', $root, '-ExpectedHead', $pin, '-Task', $task)
  } $pin ([IO.Path]::GetTempPath()) $out $log
  if ((Get-QaCheckoutHead $root) -cne $pin) { $log.result = 'BLOCKED'; throw 'QA_HEAD_CHANGED_DURING_RUN' }
} catch {
  if ($log.result -cne 'FAIL') { $log.result = 'BLOCKED' }
  $log.reason = $_.Exception.Message
} finally {
  $log.finishedUtc = [DateTime]::UtcNow.ToString('o')
  $summary = $log | ConvertTo-Json -Depth 7
  $summary | Set-Content -LiteralPath (Join-Path $out 'summary.json') -Encoding utf8
  Get-ChildItem -LiteralPath $out -File | Sort-Object Name | ForEach-Object {
    '{0}  {1}' -f (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash, $_.Name
  } | Set-Content -LiteralPath (Join-Path $out 'SHA256SUMS.txt') -Encoding utf8
  Write-Host "Tulos: $($log.result) $($log.reason)"
  Write-Host "Kuitit: $out"
  try {
    Set-Clipboard -Value $summary -ErrorAction Stop
    Write-Host 'Yhteenveto on leikepöydällä.'
  } catch {
    Write-Warning 'Yhteenveto on summary.json-tiedostossa. Leikepöytä ei ollut käytettävissä.'
  }
}
if ($log.result -cne 'PASS') { throw "Windows-QA: $($log.result)" }
}
```

Kun main etenee, pin ja tarkistussummat päivitetään tähän dokumenttiin ennen
seuraavaa ajoa. Summat on laskettu Git-blobeista
`6c04921c…` (`recipavo-qa-local.ps1`) ja `6dfd2d0d…`
(`Invoke-ReseptitQaNpmRecovery.ps1`).
