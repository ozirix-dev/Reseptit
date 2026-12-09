param([string]$RepoPath, [string]$ExpectedHead)
$ErrorActionPreference = 'Stop'
$launch = Join-Path $PSScriptRoot '../../recipavo-qa-local.ps1'
$global:qa_realGit = (Get-Command git.exe).Source
$global:qa_realNode = (Get-Command node.exe).Source
$global:qa_testHead = $ExpectedHead
$global:qa_fail = $false
$global:qa_fixtureMode = 'valid'
$global:qa_runtimeOutcome = 'success'
$global:qa_wrongOrigin = $false
$global:qa_hiddenPathFlag = $null
$global:qa_indexProbeFails = $false
$global:qa_mockApplyStatus = $null
$global:qa_missing = $false
$global:qa_missingSupabaseCli = $false
$global:qa_noNpxCommand = $false
$global:qa_supabaseCliOutput = 'Supabase CLI version 3.4.0'
$global:qa_npxProbeCalls = 0
$global:qa_changeDuring = 0
$global:qa_lookupCount = 0
$global:qa_guardCalls = [Collections.Generic.List[string]]::new()
$global:qa_expectedPr = 41
function git {
    if ($global:qa_wrongOrigin -and $args -contains 'get-url') {
        $global:LASTEXITCODE = 0
        return 'https://github.com/ozirix-dev/Other.git'
    }
    if ($args -contains 'ls-files' -and $args -contains '-v') {
        if ($global:qa_indexProbeFails) { $global:LASTEXITCODE = 2; return }
        if ($global:qa_hiddenPathFlag) {
            $global:LASTEXITCODE = 0
            return "H README.md$([char]0)$global:qa_hiddenPathFlag supabase/tests/recipe-book-fail-closed.test.cjs$([char]0)"
        }
    }
    if ($args -contains 'symbolic-ref') { $global:LASTEXITCODE = 0; return 'test/qa-synthetic' }
    & $global:qa_realGit @args
    $global:LASTEXITCODE = $LASTEXITCODE
}
function gh {
    if ($args.Count -ne 4 -or $args[0] -ne 'api' -or $args[2] -ne '--hostname' -or $args[3] -ne 'github.com' -or $args[1] -notmatch '^repos/ozirix-dev/Reseptit/pulls/([0-9]+)$') { throw 'Unexpected mocked gh call' }
    $global:qa_lookupCount++
    $prHead = if ($global:qa_changeDuring -and $global:qa_lookupCount -ge $global:qa_changeDuring) { '8' * 40 } else { $global:qa_testHead }
    @{
        number = $global:qa_expectedPr; state = 'open'
        head = @{sha = $prHead; ref = 'test/qa-synthetic'; repo = @{full_name = 'ozirix-dev/Reseptit'}}
        base = @{ref = 'main'; repo = @{full_name = 'ozirix-dev/Reseptit'}}
    } | ConvertTo-Json -Depth 4 -Compress
    $global:LASTEXITCODE = 0
}
function python {
    if ($args -contains '--apply') {
        if (-not $global:qa_mockApplyStatus) { throw 'Unexpected mocked apply' }
        $global:qa_guardCalls.Add('mock-apply')
        @{status=$global:qa_mockApplyStatus; url='https://github.com/ozirix-dev/Reseptit/issues/1081#issuecomment-1'} | ConvertTo-Json -Compress
        $global:LASTEXITCODE = 0
        return
    }
    if ($args -contains 'check') {
        $global:qa_guardCalls.Add('check')
    } elseif ($args -contains 'issue-comment') {
        $global:qa_guardCalls.Add('issue-comment')
        $bodyPath = $args[[Array]::IndexOf($args, '--body-file') + 1]
        $body = [IO.File]::ReadAllText($bodyPath)
        if (-not $body.Contains("PR #41 at $ExpectedHead") -or $body.Contains('SYNTHETIC_SECRET_SHOULD_STAY_PRIVATE')) {
            throw 'Unexpected mocked publication body'
        }
    } else { throw 'Unexpected mocked Repo Guard route' }
    $global:LASTEXITCODE = 0
}
function node {
    if ($global:qa_fail) {
        Write-Output 'SYNTHETIC_SECRET_SHOULD_STAY_PRIVATE'
        $global:LASTEXITCODE = 17
    } else {
        & $global:qa_realNode @args
        $global:LASTEXITCODE = $LASTEXITCODE
    }
}
function Test-Path {
    param([string]$LiteralPath, [string]$PathType)
    # CI intentionally runs without a Repo Guard installation. The python
    # mock above handles the simulated guard operations and validates writes.
    $mockGuard = Join-Path $env:USERPROFILE '.codex/repo-guard/repo_guard.py'
    if ($LiteralPath -eq $mockGuard -and $PathType -eq 'Leaf') { return $true }
    if ($global:qa_missing -and $LiteralPath -match '[/\\]node_modules[/\\]esbuild$') { return $false }
    if ($LiteralPath -like '*BraveSoftware*brave.exe') { return $true }
    if ($PathType) { Microsoft.PowerShell.Management\Test-Path -LiteralPath $LiteralPath -PathType $PathType }
    else { Microsoft.PowerShell.Management\Test-Path -LiteralPath $LiteralPath }
}

function Test-Connection {
    param($TargetName, $TcpPort, $TimeoutSeconds, [switch]$Quiet, $ErrorAction)
    if ($TargetName -ne '127.0.0.1' -or $TcpPort -notin @(58521,4173,58524) -or -not $Quiet) {
        throw 'Unexpected mocked connection probe'
    }
    return $true
}
function Invoke-RestMethod {
    param($Uri, $TimeoutSec, $MaximumRedirection, [switch]$NoProxy)
    if ($Uri -ne 'http://127.0.0.1:4173/data/recipe-book-corpus.json' -or
        $TimeoutSec -ne 3 -or $MaximumRedirection -ne 0 -or -not $NoProxy) {
        throw 'Unexpected mocked preview probe'
    }
    $global:qa_previewCalls++
    $revision = if ($global:qa_wrongPreview -eq 'before' -or
        ($global:qa_wrongPreview -eq 'during' -and $global:qa_runtimeCalls -gt 0)) {
        '9' * 40
    } else { $global:qa_testHead }
    @{ revision = $revision }
}
function New-Object {
    param([string]$TypeName)
    if ($TypeName -cne 'System.Diagnostics.Process') { throw 'Unexpected mocked object type' }
    $process = [pscustomobject]@{
        StartInfo = [Diagnostics.ProcessStartInfo]::new()
        StandardOutput = @{BaseStream=[IO.Stream]::Null}
        StandardError = @{BaseStream=[IO.Stream]::Null}
        ExitCode = if ($global:qa_runtimeOutcome -eq 'nonzero') { 19 } else { 0 }
    }
    if ($global:qa_runtimeOutcome -eq 'drain-timeout') {
        # The process exits, but one output pipe never reaches EOF.
        $stream = [pscustomobject]@{}
        $stream | Add-Member ScriptMethod CopyToAsync {
            param($Destination)
            return [Threading.Tasks.Task]::Delay(-1)
        }
        $process.StandardOutput.BaseStream = $stream
    }
    $process | Add-Member ScriptMethod Start {
        $childArgs = $this.StartInfo.ArgumentList
        Invoke-SyntheticChild @childArgs
        return $true
    }
    $process | Add-Member ScriptMethod WaitForExit {
        param($Timeout)
        if ($Timeout -notin @(300000,5000)) { throw 'Unexpected runtime deadline' }
        return ($Timeout -eq 5000 -or $global:qa_runtimeOutcome -ne 'timeout')
    }
    $process | Add-Member ScriptMethod Kill {
        param($EntireTree)
        if (-not $EntireTree) { throw 'Expected owned process tree termination' }
        $global:qa_timeoutTerminated = $true
    }
    $process | Add-Member ScriptMethod Dispose {}
    return $process
}
function Invoke-SyntheticChild {
    $expectedPath = Join-Path $RepoPath $global:qa_runtimeFile
    $expectedPlaywright = Join-Path $RepoPath 'site/node_modules/playwright-core'
    if ($args.Count -ne 5 -or $args[0] -ne '-NoProfile' -or $args[1] -ne '-File' -or
        $args[2] -ne $expectedPath -or $args[3] -ne '-ExpectedHead' -or
        $args[4] -ne $global:qa_testHead -or $env:RECIPAVO_PLAYWRIGHT_CORE -ne $expectedPlaywright) {
        throw 'Unexpected mocked runtime dispatch'
    }
    if ($global:qa_previewCalls -ne 1) { throw 'Preview was not checked before runtime dispatch' }
    $global:qa_runtimeCalls++
    $global:LASTEXITCODE = 0
    if ($global:qa_runtimeOutcome -ne 'success' -and $global:qa_fixtureMode -ne 'missing') {
        $ledgerPath = $env:RECIPAVO_QA_CHILD_REPORT + '.recovery.jsonl'
        if ($global:qa_fixtureMode -eq 'ledger-is-directory') {
            $null = [IO.Directory]::CreateDirectory($ledgerPath)
        } else {
            $record = @{at=[DateTimeOffset]::UtcNow.ToString('o'); runId=$env:RECIPAVO_QA_RUN_ID; kind='auth-request'; identity='qa-fixture@example.test'}
            [IO.File]::WriteAllText($ledgerPath, ($record | ConvertTo-Json -Compress))
        }
    }
    if ($global:qa_fixtureMode -in @('missing','ledger-only')) { return }
    $test = if ($global:qa_runtimeFile -eq 'recipavo-qa-pagination.ps1') { 'recipe-book-browser-pagination' } else { 'recipe-book-editorial-browser' }
    $now = [DateTimeOffset]::UtcNow
    $report = [ordered]@{
        test=$test; head=$global:qa_testHead; runId=$env:RECIPAVO_QA_RUN_ID
        startedAt=$now.ToString('o'); finishedAt=$now.ToString('o')
        recipes='PASS'; proposals='PASS'; appBuild='PASS'; cleanup='PASS'
        editorial='PASS'; decisions='PASS'; editorGrantCleanup='PASS'; authCleanup='PASS'
        ignoredSecret='SYNTHETIC_SECRET_SHOULD_STAY_PRIVATE'
    }
    switch ($global:qa_fixtureMode) {
        'invalid' {
            [IO.File]::WriteAllText($env:RECIPAVO_QA_CHILD_REPORT, '{ broken JSON')
            return
        }
        'old' {
            $report.startedAt=$now.AddDays(-1).ToString('o')
            $report.finishedAt=$now.AddDays(-1).ToString('o')
        }
        'wrong-id' { $report.runId = '9'*32 }
        'wrong-head' { $report.head = '8'*40 }
        'wrong-test' { $report.test = 'foreign-child' }
        'root-array' {
            [IO.File]::WriteAllText($env:RECIPAVO_QA_CHILD_REPORT, (ConvertTo-Json -InputObject @($report) -Compress))
            return
        }
        'array-id' { $report.runId = @($report.runId) }
        'empty-head' { $report.head = @() }
        'empty-cleanup' { $report.cleanup = @() }
        'array-cleanup' { $report.cleanup = @('PASS') }
        'wrong-app-build' { $report.appBuild = 'FAIL' }
        'cleanup-fail' { $report.cleanup = 'FAIL' }
        'auth-cleanup-fail' { $report.authCleanup = 'FAIL' }
    }
    [IO.File]::WriteAllText($env:RECIPAVO_QA_CHILD_REPORT, ($report | ConvertTo-Json -Compress))
}
function Get-Command {
    if (($args -contains 'npx.cmd') -and $global:qa_noNpxCommand) { return $null }
    Microsoft.PowerShell.Core\Get-Command @args
}
function npx.cmd {
    if (($args -join ' ') -cne '--no-install supabase --version') { throw 'Unexpected Supabase CLI preflight arguments' }
    $global:qa_npxProbeCalls++
    if ($global:qa_missingSupabaseCli) {
        $global:LASTEXITCODE = 1
        return
    }
    Write-Output $global:qa_supabaseCliOutput
    $global:LASTEXITCODE = 0
}
function Check-Case {
    param($Name, $Overall, $Publication, $Reason, $ExitCode, $ExpectedGuardCalls, $Extra)
    $global:qa_guardCalls.Clear()
    $global:qa_lookupCount = 0
    $global:LASTEXITCODE = 0
    $arguments = @{RepoPath=$RepoPath; ExpectedHead=$ExpectedHead; Task='pages-safety'}
    foreach ($key in $Extra.Keys) { $arguments[$key] = $Extra[$key] }
    $output = @(& $launch @arguments)
    $exitCodeSeen = $LASTEXITCODE
    $line = ($output | Select-Object -Last 1) -split ' \| '
    if ($line.Count -ne 4) { throw "$Name missing receipt: $output" }
    $raw = [IO.File]::ReadAllText($line[2])
    $receipt = $raw | ConvertFrom-Json
    if ($receipt.overall -ne $Overall -or $receipt.publication -ne $Publication -or
        $receipt.reason -ne $Reason -or $exitCodeSeen -ne $ExitCode -or
        ($global:qa_guardCalls -join ',') -ne $ExpectedGuardCalls -or
        ($Overall -eq 'CHECKED' -and @($receipt.checks | Where-Object status -ne 'NOT_RUN').Count) -or
        $raw.Contains('SYNTHETIC_SECRET_SHOULD_STAY_PRIVATE')) {
        throw "$Name mismatch, exit $exitCodeSeen, guard $global:qa_guardCalls, receipt $raw"
    }
    if ($Name -eq 'all-missing-image-root') {
        $blocked = @($receipt.checks | Where-Object status -ne 'NOT_RUN')
        if ($blocked.Count -ne 1 -or $blocked[0].task -ne 'glycemic' -or $blocked[0].status -ne 'BLOCKED' -or
            @($receipt.checks | Where-Object { $null -ne $_.command }).Count) {
            throw 'All must reject a missing image root before dispatching any check'
        }
    }
    if ($Name -like 'runtime-*-missing-supabase-cli') {
        $blocked = @($receipt.checks | Where-Object status -ne 'NOT_RUN')
        if ($blocked.Count -ne 1 -or $blocked[0].task -cne $Extra.Task -or
            $blocked[0].status -ne 'BLOCKED' -or $global:qa_npxProbeCalls -ne 1 -or
            $global:qa_runtimeCalls -ne 0 -or $global:qa_previewCalls -ne 0 -or
            $null -ne $blocked[0].command) {
            throw 'Missing Supabase CLI must block every runtime task before dispatch'
        }
    }
    if ($Name -like 'runtime-*-npx-command-not-found') {
        $blocked = @($receipt.checks | Where-Object status -ne 'NOT_RUN')
        if ($blocked.Count -ne 1 -or $blocked[0].task -cne $Extra.Task -or
            $blocked[0].status -ne 'BLOCKED' -or $global:qa_npxProbeCalls -ne 0 -or
            $global:qa_runtimeCalls -ne 0 -or $global:qa_previewCalls -ne 0 -or
            $null -ne $blocked[0].command) {
            throw 'Unresolvable npx.cmd must block without invoking the CLI probe or runtime'
        }
    }
    if ($Name -like 'runtime-*-invalid-supabase-cli-output') {
        $blocked = @($receipt.checks | Where-Object status -ne 'NOT_RUN')
        if ($blocked.Count -ne 1 -or $blocked[0].task -cne $Extra.Task -or
            $blocked[0].status -ne 'BLOCKED' -or $global:qa_npxProbeCalls -ne 1 -or
            $global:qa_runtimeCalls -ne 0 -or $global:qa_previewCalls -ne 0 -or
            $null -ne $blocked[0].command) {
            throw 'Invalid Supabase CLI version output must block before runtime dispatch'
        }
    }
    if ($global:qa_runtimeOutcome -ne 'success') {
        $check = $receipt.checks[0]
        $directory = Split-Path -Parent $line[2]
        $reportName = "pagination-$($receipt.runId).json"
        $expectedCode = if ($global:qa_runtimeOutcome -eq 'nonzero') { 19 } else { $null }
        if ($check.status -cne 'FAIL' -or $check.exitCode -ne $expectedCode -or
            $check.reportFile -cne $reportName -or $check.recovery.status -cne 'UNVERIFIED') {
            throw "$Name did not preserve the failed process outcome and unverified cleanup"
        }
        $reportHash = $null
        if ($global:qa_fixtureMode -in @('valid','cleanup-fail','ledger-is-directory')) {
            $reportHash = (Get-FileHash -LiteralPath (Join-Path $directory $reportName) -Algorithm SHA256).Hash.ToLowerInvariant()
        }
        if ($check.reportSha256 -cne $reportHash) {
            throw "$Name did not bind the expected child report"
        }
        $ledgerName = $null
        $ledgerHash = $null
        if ($global:qa_fixtureMode -notin @('missing','ledger-is-directory')) {
            $ledgerName = $reportName + '.recovery.jsonl'
            $ledgerHash = (Get-FileHash -LiteralPath (Join-Path $directory $ledgerName) -Algorithm SHA256).Hash.ToLowerInvariant()
        }
        if ($check.recovery.file -cne $ledgerName -or $check.recovery.sha256 -cne $ledgerHash -or
            $raw.Contains('qa-fixture@example.test')) {
            throw "$Name did not preserve the expected private ledger reference"
        }
    }
    "$Name PASS"
}
Check-Case default PASS NOT_REQUESTED $null 0 '' @{}
Check-Case whatif CHECKED NOT_RUN $null 0 'check' @{Publish=$true; PrNumber=41; WhatIf=$true}
Check-Case wrong-head BLOCKED BLOCKED HEAD_MISMATCH 1 'check' @{Publish=$true; PrNumber=41; WhatIf=$true; ExpectedHead=('0'*40)}
$global:qa_hiddenPathFlag = 'h'
Check-Case assume-unchanged BLOCKED BLOCKED CHECKOUT_HIDDEN_TRACKED_FILES 1 'check' @{Publish=$true; PrNumber=41; Confirm=$false}
$global:qa_hiddenPathFlag = 'S'
Check-Case skip-worktree BLOCKED BLOCKED CHECKOUT_HIDDEN_TRACKED_FILES 1 'check' @{Publish=$true; PrNumber=41; Confirm=$false}
$global:qa_hiddenPathFlag = $null
$global:qa_indexProbeFails = $true
Check-Case index-unavailable BLOCKED BLOCKED CHECKOUT_INDEX_UNVERIFIED 1 'check' @{Publish=$true; PrNumber=41; Confirm=$false}
$global:qa_indexProbeFails = $false
Check-Case wrong-pr BLOCKED BLOCKED PR_IDENTITY_MISMATCH 1 'check' @{Publish=$true; PrNumber=42; WhatIf=$true}
Check-Case no-pr BLOCKED BLOCKED PUBLISH_REQUIRES_PR_AND_TEST 1 'check' @{Publish=$true; WhatIf=$true}
Check-Case no-test BLOCKED BLOCKED PUBLISH_REQUIRES_PR_AND_TEST 1 'check' @{Task='status'; Publish=$true; PrNumber=41; WhatIf=$true}
$global:qa_fail = $true
Check-Case failed-test FAIL BLOCKED TEST_EXIT_17 1 'check' @{Publish=$true; PrNumber=41; Confirm=$false}
$global:qa_fail = $false
$global:qa_missing = $true
Check-Case blocked-dependency BLOCKED BLOCKED LOCAL_DEPENDENCY_MISSING 1 'check' @{Publish=$true; PrNumber=41; Confirm=$false}
$global:qa_missing = $false
$global:qa_changeDuring = 2
Check-Case changed-pr BLOCKED BLOCKED PR_IDENTITY_MISMATCH 1 'check' @{Publish=$true; PrNumber=41; Confirm=$false}
$global:qa_changeDuring = 3
Check-Case changed-pr-after-preflight BLOCKED BLOCKED PR_IDENTITY_MISMATCH 1 'check,issue-comment' @{Publish=$true; PrNumber=41; Confirm=$false}
$global:qa_changeDuring = 0
Check-Case post-failure-run PASS NOT_REQUESTED $null 0 '' @{}

$global:qa_mockApplyStatus = 'created'
Check-Case mock-apply PASS APPLIED $null 0 'check,issue-comment,mock-apply' @{Publish=$true; PrNumber=41; Confirm=$false}
$global:qa_mockApplyStatus = 'unexpected'
Check-Case mock-unconfirmed PASS UNCONFIRMED REPO_GUARD_PUBLICATION_UNCONFIRMED 1 'check,issue-comment,mock-apply' @{Publish=$true; PrNumber=41; Confirm=$false}

$originalPlaywright = $env:RECIPAVO_PLAYWRIGHT_CORE
try {
    foreach ($task in 'browser','integration') {
        $global:qa_runtimeFile = if ($task -eq 'browser') { 'recipavo-qa-pagination.ps1' } else { 'recipavo-qa-editorial.ps1' }
        $env:RECIPAVO_PLAYWRIGHT_CORE = if ($task -eq 'browser') { 'synthetic-parent-playwright' } else { $null }
        $expectedParent = $env:RECIPAVO_PLAYWRIGHT_CORE
        foreach ($mode in 'before','during','match') {
            $global:qa_wrongPreview = $mode
            $global:qa_previewCalls = 0
            $global:qa_runtimeCalls = 0
            if ($mode -eq 'match') {
                Check-Case "$task-matching-preview" PASS NOT_REQUESTED $null 0 '' @{Task=$task}
            } else {
                Check-Case "$task-wrong-preview-$mode" BLOCKED NOT_REQUESTED BROWSER_PREVIEW_REVISION_UNVERIFIED 1 '' @{Task=$task}
            }
            $expectedCalls = if ($mode -eq 'before') { 0 } else { 1 }
            if ($global:qa_runtimeCalls -ne $expectedCalls -or $global:qa_previewCalls -ne ($expectedCalls + 1)) {
                throw "$task/$mode unexpected runtime or preview probe call count"
            }
            if ($env:RECIPAVO_PLAYWRIGHT_CORE -cne $expectedParent) {
                throw "$task/$mode parent Playwright path leaked"
            }
        }
    }
} finally {
    $env:RECIPAVO_PLAYWRIGHT_CORE = $originalPlaywright
}
'playwright-environment-restored PASS'

$global:qa_wrongOrigin = $true
Check-Case wrong-repo BLOCKED NOT_REQUESTED REPOSITORY_ORIGIN_MISMATCH 1 '' @{}
$global:qa_wrongOrigin = $false
$global:qa_runtimeFile = 'recipavo-qa-pagination.ps1'
$global:qa_runtimeCalls = 0
$global:qa_previewCalls = 0
Check-Case whatif-no-runtime CHECKED NOT_REQUESTED $null 0 '' @{Task='browser';WhatIf=$true}
Check-Case whatif-no-content-preparation CHECKED NOT_REQUESTED $null 0 '' @{Task='glycemic';WhatIf=$true}
Check-Case all-missing-image-root BLOCKED NOT_REQUESTED VERIFIED_IMAGE_ROOT_REQUIRED 1 '' @{Task='all'}
$global:qa_missingSupabaseCli = $true
foreach ($task in 'pages','integration','browser') {
    $global:qa_npxProbeCalls = 0
    $global:qa_runtimeCalls = 0
    $global:qa_previewCalls = 0
    Check-Case "runtime-$task-missing-supabase-cli" BLOCKED NOT_REQUESTED LOCAL_SUPABASE_CLI_UNAVAILABLE 1 '' @{Task=$task}
}
$global:qa_missingSupabaseCli = $false
$global:qa_noNpxCommand = $true
foreach ($task in 'pages','integration','browser') {
    $global:qa_npxProbeCalls = 0
    $global:qa_runtimeCalls = 0
    $global:qa_previewCalls = 0
    Check-Case "runtime-$task-npx-command-not-found" BLOCKED NOT_REQUESTED LOCAL_SUPABASE_CLI_UNAVAILABLE 1 '' @{Task=$task}
}
$global:qa_noNpxCommand = $false
foreach ($badOutput in @('', 'not a Supabase CLI version')) {
    $global:qa_supabaseCliOutput = $badOutput
    foreach ($task in 'pages','integration','browser') {
        $global:qa_npxProbeCalls = 0
        $global:qa_runtimeCalls = 0
        $global:qa_previewCalls = 0
        Check-Case "runtime-$task-invalid-supabase-cli-output" BLOCKED NOT_REQUESTED LOCAL_SUPABASE_CLI_UNAVAILABLE 1 '' @{Task=$task}
    }
}
$global:qa_supabaseCliOutput = 'Supabase CLI version 3.4.0'
if ($global:qa_runtimeCalls -ne 0 -or $global:qa_previewCalls -ne 0) { throw 'WhatIf dispatched runtime work' }
foreach ($fixture in @(
    @{mode='missing'; reason='RUNTIME_REPORT_MISSING'},
    @{mode='invalid'; reason='RUNTIME_REPORT_INVALID'},
    @{mode='old'; reason='RUNTIME_REPORT_STALE'},
    @{mode='wrong-id'; reason='RUNTIME_REPORT_IDENTITY_MISMATCH'},
    @{mode='wrong-head'; reason='RUNTIME_REPORT_IDENTITY_MISMATCH'},
    @{mode='wrong-test'; reason='RUNTIME_REPORT_IDENTITY_MISMATCH'},
    @{mode='root-array'; reason='RUNTIME_REPORT_INVALID'},
    @{mode='array-id'; reason='RUNTIME_REPORT_IDENTITY_MISMATCH'},
    @{mode='empty-head'; reason='RUNTIME_REPORT_IDENTITY_MISMATCH'},
    @{mode='empty-cleanup'; reason='RUNTIME_REPORT_CHECK_FAILED'},
    @{mode='array-cleanup'; reason='RUNTIME_REPORT_CHECK_FAILED'},
    @{mode='wrong-app-build'; reason='RUNTIME_REPORT_CHECK_FAILED'},
    @{mode='cleanup-fail'; reason='RUNTIME_REPORT_CHECK_FAILED'},
    @{mode='auth-cleanup-fail'; reason='RUNTIME_REPORT_CHECK_FAILED'}
)) {
    $global:qa_fixtureMode = $fixture.mode
    $global:qa_previewCalls = 0
    $global:qa_runtimeCalls = 0
    Check-Case "runtime-$($fixture.mode)" FAIL BLOCKED $fixture.reason 1 'check' @{Task='browser';Publish=$true;PrNumber=41;Confirm=$false}
}

foreach ($outcome in @(
    @{process='nonzero'; reason='TEST_EXIT_19'; modes=@('valid','cleanup-fail','missing','wrong-id','wrong-head','wrong-test','invalid','old','ledger-is-directory')},
    @{process='timeout'; reason='RUNTIME_PROCESS_TIMEOUT_CLEANUP_UNVERIFIED'; modes=@('cleanup-fail','ledger-only')},
    @{process='drain-timeout'; reason='RUNTIME_PROCESS_OUTPUT_DRAIN_TIMEOUT'; modes=@('cleanup-fail')}
)) {
    $global:qa_runtimeOutcome = $outcome.process
    foreach ($mode in $outcome.modes) {
        $global:qa_fixtureMode = $mode
        $global:qa_previewCalls = 0
        $global:qa_runtimeCalls = 0
        Check-Case "runtime-$($outcome.process)-$mode" FAIL BLOCKED $outcome.reason 1 'check' @{Task='browser';Publish=$true;PrNumber=41;Confirm=$false}
    }
}

if (-not $global:qa_timeoutTerminated) { throw "Runtime timeout did not terminate its owned process tree" }

exit 0
