[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)][string]$RepoPath,
    [Parameter(Mandatory)][ValidatePattern('^[0-9a-f]{40}$')][string]$ExpectedHead,
    [ValidateSet('status','pages-safety','pages','integration','browser','nutrition','glycemic','all')]
    [string]$Task = 'status',
    [ValidateRange(1,2147483647)][int]$PrNumber,
    [string]$ImageRoot,
    [switch]$Publish
)

$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$project = 'ozirix-dev/Reseptit'
$guard = Join-Path $env:USERPROFILE '.codex/repo-guard/repo_guard.py'
$tasks = [ordered]@{
    'pages-safety' = @{ file = 'supabase/tests/recipe-book-fail-closed.test.cjs'; dependency = 'site/node_modules/esbuild' }
    'pages' = @{ file = 'recipavo-qa-pages-runtime.ps1'; runtime = 'pages-supabase-runtime'; prefix = 'pages-runtime'; passes = @('runtime','auth','isolation','noStore','requestFailClosed','failClosed','cleanup','authCleanup','proposalCleanup','workerCleanup','faultWorkerCleanup','portCleanup','varsCleanup') }
    'integration' = @{ file = 'recipavo-qa-editorial.ps1'; runtime = 'recipe-book-editorial-browser'; prefix = 'editorial'; brave = $true; passes = @('editorial','decisions','appBuild','cleanup','authCleanup','editorGrantCleanup') }
    'browser' = @{ file = 'recipavo-qa-pagination.ps1'; runtime = 'recipe-book-browser-pagination'; prefix = 'pagination'; brave = $true; passes = @('recipes','proposals','appBuild','cleanup','authCleanup') }
    'nutrition' = @{ file = 'site/package.json'; dependency = 'site/node_modules/tsx'; npm = 'test:nutrition' }
    'glycemic' = @{ file = 'site/package.json'; dependency = 'site/node_modules/tsx'; npm = 'test:glycemic' }
}

$selected = switch ($Task) {
    'status' {}
    'all' { $tasks.Keys }
    default { $Task }
}
$receipt = [ordered]@{
    schemaVersion = 2
    runId = [Guid]::NewGuid().ToString('N')
    repository = $project
    expectedHead = $ExpectedHead.ToLowerInvariant()
    head = $null
    pr = if ($PrNumber) { $PrNumber } else { $null }
    task = $Task
    powershell = $PSVersionTable.PSVersion.ToString()
    environment = 'local-qa'
    startedUtc = [DateTime]::UtcNow.ToString('o')
    finishedUtc = $null
    checks = @()
    overall = 'BLOCKED'
    reason = $null
    publicationUrl = $null
    publication = if ($Publish) { 'BLOCKED' } else { 'NOT_REQUESTED' }
}
foreach ($name in $selected) {
    $receipt.checks += [ordered]@{task = $name; status = 'NOT_RUN'; sourceSha256 = $null; durationMs = $null; command = $null; exitCode = $null; reportFile = $null; reportSha256 = $null; recovery = $null}
}


function Assert-LocalOrigin {
    foreach ($mode in @('--no-push','--push')) {
        $urls = @(& git -C $root remote get-url --all $mode origin 2>$null)
        if ($LASTEXITCODE -ne 0 -or $urls.Count -ne 1 -or $urls[0] -notmatch '^(?:https://github\.com/|git@github\.com:|ssh://git@github\.com/)ozirix-dev/Reseptit(?:\.git)?$') {
            throw 'REPOSITORY_ORIGIN_MISMATCH'
        }
    }
}

function Read-RuntimeReport($check, $step, [DateTimeOffset]$started) {
    $file = Join-Path $directory $check.reportFile
    if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw 'RUNTIME_REPORT_MISSING' }
    try {
        if ((Get-Item -LiteralPath $directory -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Invalid directory' }
        $item = Get-Item -LiteralPath $file -Force
        if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $item.Length -gt 1MB) { throw 'Invalid file' }
        $bytes = [IO.File]::ReadAllBytes($file)
        $child = [Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json -AsHashtable -NoEnumerate
        if ($child -isnot [System.Collections.IDictionary]) { throw 'Expected report object' }
        foreach ($dateField in 'startedAt','finishedAt') {
            $value = $child[$dateField]
            if ($value -isnot [string] -and $value -isnot [DateTime] -and $value -isnot [DateTimeOffset]) {
                throw 'Expected scalar report timestamp'
            }
        }
        $first = [DateTimeOffset]$child.startedAt
        $last = [DateTimeOffset]$child.finishedAt
    } catch { throw 'RUNTIME_REPORT_INVALID' }
    $identity = @{test=$step.runtime; head=$receipt.expectedHead; runId=$receipt.runId}
    foreach ($field in $identity.Keys) {
        if ($child[$field] -isnot [string] -or $child[$field] -cne $identity[$field]) {
            throw 'RUNTIME_REPORT_IDENTITY_MISMATCH'
        }
    }
    if ($first -lt $started.AddMilliseconds(-1) -or $last -lt $first -or $last -gt [DateTimeOffset]::UtcNow) {
        throw 'RUNTIME_REPORT_STALE'
    }
    $check.reportSha256 = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes)).ToLowerInvariant()
    return $child
}

function Assert-RuntimeReport($check, $step, [DateTimeOffset]$started) {
    $child = Read-RuntimeReport $check $step $started
    foreach ($field in $step.passes) {
        if ($child[$field] -isnot [string] -or $child[$field] -cne 'PASS') {
            throw 'RUNTIME_REPORT_CHECK_FAILED'
        }
    }
    if ($check.task -eq 'pages') {
        $cases = $child.failClosedCases
        if ($cases -isnot [System.Collections.IDictionary]) { throw 'RUNTIME_REPORT_CHECK_FAILED' }
        foreach ($field in 'requestValidation','bindings','releaseRevision','corpus','supabaseOutage') {
            if ($cases[$field] -isnot [string] -or $cases[$field] -cne 'PASS') {
                throw 'RUNTIME_REPORT_CHECK_FAILED'
            }
        }
    }
}

function Set-RuntimeFailureEvidence($check, $step, [DateTimeOffset]$started) {
    # A digest identifies the child's report. Only the success path evaluates its PASS fields.
    try { $null = Read-RuntimeReport $check $step $started }
    catch { $check.reportSha256 = $null }

    $recovery = [ordered]@{status='UNVERIFIED'; file=$null; sha256=$null}
    $check.recovery = $recovery
    try {
        if ((Get-Item -LiteralPath $directory -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { return }
        $ledger = Get-Item -LiteralPath (Join-Path $directory ($check.reportFile + '.recovery.jsonl')) -Force -ErrorAction Stop
        if ($ledger.PSIsContainer -or ($ledger.Attributes -band [IO.FileAttributes]::ReparsePoint) -or $ledger.Length -gt 1MB) { return }
        $digest = Get-FileHash -LiteralPath $ledger.FullName -Algorithm SHA256 -ErrorAction Stop
        $recovery.sha256 = $digest.Hash.ToLowerInvariant()
        $recovery.file = $ledger.Name
    } catch {
        # An absent or unreadable ledger must not replace the process failure.
    }
}

function Invoke-RuntimeChild([string]$Source, [string]$Head) {
    $process = New-Object System.Diagnostics.Process
    try {
        $info = $process.StartInfo
        $info.FileName = Join-Path $PSHOME 'pwsh.exe'
        $info.WorkingDirectory = $root
        $info.UseShellExecute = $false
        $info.RedirectStandardOutput = $true
        $info.RedirectStandardError = $true
        foreach ($argument in @('-NoProfile', '-File', $Source, '-ExpectedHead', $Head)) {
            $info.ArgumentList.Add($argument)
        }
        if (-not $process.Start()) { throw 'RUNTIME_PROCESS_START_FAILED' }
        $stdout = $process.StandardOutput.BaseStream.CopyToAsync([IO.Stream]::Null)
        $stderr = $process.StandardError.BaseStream.CopyToAsync([IO.Stream]::Null)
        $drains = [Threading.Tasks.Task[]]@($stdout, $stderr)
        if (-not $process.WaitForExit(300000)) {
            try {
                $process.Kill($true)
                $null = $process.WaitForExit(5000)
            } catch {
                # The child can exit during termination. Fixture cleanup still requires verification.
            }
            throw 'RUNTIME_PROCESS_TIMEOUT_CLEANUP_UNVERIFIED'
        }
        if (-not [Threading.Tasks.Task]::WaitAll($drains, 5000)) {
            throw 'RUNTIME_PROCESS_OUTPUT_DRAIN_TIMEOUT'
        }
        return $process.ExitCode
    } finally {
        $process.Dispose()
    }
}

function Assert-Checkout {
    $receipt.head = [string](& git -C $root rev-parse HEAD 2>$null)
    if ($LASTEXITCODE -ne 0 -or $receipt.head -cne $receipt.expectedHead) { throw 'HEAD_MISMATCH' }
    $tracked = & git -C $root status --porcelain --untracked-files=no 2>$null
    if ($LASTEXITCODE -ne 0 -or $tracked) { throw 'CHECKOUT_NOT_CLEAN' }
    $indexed = & git -C $root ls-files -v -z 2>$null
    if ($LASTEXITCODE -ne 0) { throw 'CHECKOUT_INDEX_UNVERIFIED' }
    if ((($indexed -join "`n") -split [char]0) -cmatch '^[a-zS] ') {
        throw 'CHECKOUT_HIDDEN_TRACKED_FILES'
    }
    # Existing runtime runners write these private local summaries in the checkout.
    $untracked = & git -C $root ls-files --others --exclude-standard -- . `
        ':(exclude,glob)qa-results/pages-runtime-*.json' `
        ':(exclude,glob)qa-results/editorial-*.json' `
        ':(exclude,glob)qa-results/pagination-*.json' 2>$null
    if ($LASTEXITCODE -ne 0 -or $untracked) { throw 'CHECKOUT_NOT_CLEAN' }
}

function Assert-BrowserPreview {
    try {
        $corpus = Invoke-RestMethod -Uri 'http://127.0.0.1:4173/data/recipe-book-corpus.json' -TimeoutSec 3 -MaximumRedirection 0 -NoProxy
        if ($corpus.revision -cne $receipt.expectedHead) { throw 'Preview revision differs' }
    } catch { throw 'BROWSER_PREVIEW_REVISION_UNVERIFIED' }
}

function Assert-Pr {
    $branch = & git -C $root symbolic-ref --quiet --short HEAD 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $branch) { throw 'PR_REQUIRES_NAMED_BRANCH' }
    $raw = & gh api "repos/$project/pulls/$PrNumber" --hostname github.com 2>$null
    if ($LASTEXITCODE -ne 0) { throw 'PR_LOOKUP_FAILED' }
    try { $pr = ($raw -join [Environment]::NewLine) | ConvertFrom-Json }
    catch { throw 'PR_LOOKUP_FAILED' }
    if ($pr.number -ne $PrNumber -or $pr.state -ne 'open' -or
        $pr.head.sha -cne $receipt.expectedHead -or $pr.head.ref -cne $branch -or
        $pr.head.repo.full_name -ne $project -or $pr.base.repo.full_name -ne $project -or
        $pr.base.ref -cne 'main') {
        throw 'PR_IDENTITY_MISMATCH'
    }
}

$mutex = [Threading.Mutex]::new($false, 'Local\Recipavo.QA')
$locked = $false
$directory = Join-Path ([IO.Path]::GetTempPath()) ('recipavo-qa-' + $receipt.runId)
$originalImageRoot = $env:PROJECT_IMAGE_ROOT
$originalRecipeRoot = $env:RECIPE_SOURCE_ROOT
$originalBrave = $env:BRAVE_PATH
$originalPlaywright = $env:RECIPAVO_PLAYWRIGHT_CORE
$originalRunId = $env:RECIPAVO_QA_RUN_ID
$originalReport = $env:RECIPAVO_QA_CHILD_REPORT
try {
    try { $locked = $mutex.WaitOne(0) }
    catch [Threading.AbandonedMutexException] {
        $locked = $true
        throw 'PREVIOUS_QA_INTERRUPTED_CHECK_FIXTURE_CLEANUP'
    }
    if (-not $locked) { throw 'QA_ALREADY_RUNNING' }

    $root = (Resolve-Path -LiteralPath $RepoPath).ProviderPath
    $gitRoot = [string](& git -C $root rev-parse --show-toplevel 2>$null)
    if ($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath($gitRoot) -ne $root) { throw 'NOT_REPOSITORY_ROOT' }
    Assert-LocalOrigin
    if ($Publish) {
        if (-not (Test-Path -LiteralPath $guard -PathType Leaf)) { throw 'REPO_GUARD_MISSING' }
        & python $guard --project $project --path $root check *> $null
        if ($LASTEXITCODE -ne 0) { throw 'REPO_GUARD_CHECK_FAILED' }
    }
    Assert-Checkout
    if ($Publish -and (!$PrNumber -or $Task -eq 'status')) { throw 'PUBLISH_REQUIRES_PR_AND_TEST' }
    if ($PrNumber) { Assert-Pr }
    if ($WhatIfPreference) {
        $receipt.overall = 'CHECKED'
        if ($Publish) { $receipt.publication = 'NOT_RUN' }
        return
    }

    $glycemic = $receipt.checks | Where-Object task -eq 'glycemic'
    if ($glycemic -and (-not $ImageRoot -or -not (Test-Path -LiteralPath $ImageRoot -PathType Container))) {
        $glycemic.status = 'BLOCKED'
        throw 'VERIFIED_IMAGE_ROOT_REQUIRED'
    }

    foreach ($check in $receipt.checks) {
        $step = $tasks[$check.task]
        $source = Join-Path $root $step.file
        $null = & git -C $root ls-files --error-unmatch -- $step.file 2>$null
        if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $source -PathType Leaf)) {
            $check.status = 'BLOCKED'
            throw 'TRACKED_TEST_SOURCE_MISSING'
        }
        $check.sourceSha256 = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash.ToLowerInvariant()
        if (-not (Get-Command node -CommandType Application -ErrorAction SilentlyContinue) -or
            ($step.dependency -and -not (Test-Path -LiteralPath (Join-Path $root $step.dependency))) -or
            ($step.npm -and -not (Get-Command npm.cmd -ErrorAction SilentlyContinue))) {
            $check.status = 'BLOCKED'
            throw 'LOCAL_DEPENDENCY_MISSING'
        }
        if ($step.runtime) {
            # Runtime children invoke this exact command from the repository root.
            # Resolve it here so a missing CLI is a preflight BLOCKED result, not a test FAIL.
            if (-not (Get-Command npx.cmd -ErrorAction SilentlyContinue)) {
                $check.status = 'BLOCKED'
                throw 'LOCAL_SUPABASE_CLI_UNAVAILABLE'
            }
            $cliExit = 1
            $cliOutput = ''
            Push-Location -LiteralPath $root
            try {
                # Keep the version probe output in memory only; never put raw command output in receipts.
                $cliLines = @(& npx.cmd --no-install supabase --version 2>&1)
                $cliExit = $LASTEXITCODE
                $cliOutput = [string]::Join([Environment]::NewLine, @($cliLines | ForEach-Object { [string]$_ }))
            } catch {
                $cliExit = 1
                $cliOutput = ''
            } finally {
                Pop-Location
            }
            # Accept a semantic version, optionally with the standard Supabase CLI label.
            # Do not pin a specific release: the preflight verifies command identity, not a version policy.
            $versionPattern = '(?im)^\s*(?:Supabase CLI version\s+)?v?\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?\s*\z'
            if ($cliExit -ne 0 -or $cliOutput -notmatch $versionPattern) {
                $check.status = 'BLOCKED'
                throw 'LOCAL_SUPABASE_CLI_UNAVAILABLE'
            }
        }
        if ($check.task -eq 'glycemic') {
            $env:PROJECT_IMAGE_ROOT = (Resolve-Path -LiteralPath $ImageRoot).ProviderPath
            $env:RECIPE_SOURCE_ROOT = $null
            & python (Join-Path $root 'site/scripts/restore-image-inputs.py') --manifest (Join-Path $root 'assets/images.manifest.json') --project $project --verify-root $env:PROJECT_IMAGE_ROOT *> $null
            if ($LASTEXITCODE -ne 0) {
                $check.status = 'BLOCKED'
                throw 'IMAGE_MANIFEST_VERIFICATION_FAILED'
            }
            # content:sync recreates site/public/data. Refuse redirected output.
            $dataDir = [IO.Path]::GetFullPath((Join-Path $root 'site/public/data'))
            for ($item = [IO.DirectoryInfo]::new($dataDir); $item; $item = $item.Parent) {
                if ($item.Exists -and ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                    $check.status = 'BLOCKED'
                    throw 'GENERATED_OUTPUT_PATH_REDIRECTED'
                }
            }
        }
        if ($check.task -eq 'pages' -and -not (Test-Path -LiteralPath (Join-Path $root 'site/dist/data/recipe-book-corpus.json') -PathType Leaf)) {
            $check.status = 'BLOCKED'
            throw 'PINNED_PAGES_BUILD_MISSING'
        }
        if ($step.runtime) {
            $ports = if ($step.brave) { 58521, 4173, 58524 } else { 58521 }
            foreach ($port in $ports) {
                if (-not (Test-Connection -TargetName '127.0.0.1' -TcpPort $port -TimeoutSeconds 1 -Quiet -ErrorAction SilentlyContinue)) {
                    $check.status = 'BLOCKED'
                    throw "LOCAL_SERVICE_UNAVAILABLE_$port"
                }
            }
        }
        if ($step.brave) {
            $brave = Join-Path $env:ProgramFiles 'BraveSoftware/Brave-Browser/Application/brave.exe'
            if (-not (Test-Path -LiteralPath $brave -PathType Leaf)) {
                $check.status = 'BLOCKED'
                throw 'INSTALLED_BRAVE_MISSING'
            }
            $playwright = Join-Path $root 'site/node_modules/playwright-core'
            if (-not (Test-Path -LiteralPath (Join-Path $playwright 'package.json') -PathType Leaf)) {
                $check.status = 'BLOCKED'
                throw 'LOCAL_PLAYWRIGHT_MISSING'
            }
            $env:RECIPAVO_PLAYWRIGHT_CORE = $playwright
            $env:BRAVE_PATH = $brave
        }

        Assert-Checkout
        $check.command = if ($step.npm) { "npm run $($step.npm)" } else { $step.file }
        $started = [DateTimeOffset]::UtcNow
        $timer = [Diagnostics.Stopwatch]::StartNew()
        Push-Location -LiteralPath $root
        try {
            # Runtime wrappers check local Supabase and clean up their synthetic fixtures.
            # Raw child output can contain credentials. Keep only the exit status here.
            if ($step.runtime) {
                if ($step.brave) {
                    try { Assert-BrowserPreview }
                    catch { $check.status = 'BLOCKED'; throw }
                }
                $null = [IO.Directory]::CreateDirectory($directory)
                $check.reportFile = "$($step.prefix)-$($receipt.runId).json"
                $env:RECIPAVO_QA_RUN_ID = $receipt.runId
                $env:RECIPAVO_QA_CHILD_REPORT = Join-Path $directory $check.reportFile
                try { $runtimeExit = Invoke-RuntimeChild $source $receipt.expectedHead }
                catch {
                    $check.status = 'FAIL'
                    $receipt.overall = 'FAIL'
                    if ($_.Exception.Message -cin @('RUNTIME_PROCESS_TIMEOUT_CLEANUP_UNVERIFIED','RUNTIME_PROCESS_OUTPUT_DRAIN_TIMEOUT')) {
                        Set-RuntimeFailureEvidence $check $step $started
                    }
                    throw
                }
            } elseif ($step.npm) {
                if ($check.task -eq 'glycemic') {
                    foreach ($command in @(
                        @('content:sync'),
                        @('audit:nutrition','--','--strict'),
                        @('audit:glycemic-load')
                    )) {
                        & npm.cmd --prefix site run @command *> $null
                        if ($LASTEXITCODE -ne 0) {
                            $check.status = 'FAIL'
                            $receipt.overall = 'FAIL'
                            throw 'GLYCEMIC_PREPARATION_FAILED'
                        }
                    }
                    Assert-Checkout
                }
                & npm.cmd --prefix site run $step.npm *> $null
            } else {
                & node --test $source *> $null
            }
            $code = if ($step.runtime) { $runtimeExit } else { $LASTEXITCODE }
            $check.exitCode = $code
        } finally {
            Pop-Location
            $check.durationMs = $timer.ElapsedMilliseconds
        }
        if ($code -ne 0) {
            $check.status = 'FAIL'
            $receipt.overall = 'FAIL'
            if ($step.runtime) { Set-RuntimeFailureEvidence $check $step $started }
            throw "TEST_EXIT_$code"
        }
        if ($step.brave) {
            try { Assert-BrowserPreview }
            catch { $check.status = 'BLOCKED'; throw }
        }
        if ($step.runtime) {
            try { Assert-RuntimeReport $check $step $started }
            catch { $check.status = 'FAIL'; $receipt.overall = 'FAIL'; throw }
        }
        $check.status = 'PASS'
    }

    Assert-Checkout
    if ($PrNumber) { Assert-Pr }
    $receipt.overall = if ($receipt.checks.Count) { 'PASS' } else { 'CHECKED' }
    if ($Publish) {
        $null = [IO.Directory]::CreateDirectory($directory)
        $body = Join-Path $directory 'issue-comment.md'
        $lines = @("Local QA PASS for PR #$PrNumber at $($receipt.expectedHead)", '')
        $lines += $receipt.checks | ForEach-Object { '- {0} PASS ({1} ms)' -f $_.task, $_.durationMs }
        [IO.File]::WriteAllLines($body, [string[]]$lines)
        $guardArgs = @($guard, '--project', $project, '--path', $root, 'issue-comment',
            '--issue-url', "https://github.com/$project/issues/1081", '--body-file', $body)
        & python @guardArgs *> $null
        if ($LASTEXITCODE -ne 0) { throw 'REPO_GUARD_PUBLICATION_PREFLIGHT_FAILED' }
        if ($PSCmdlet.ShouldProcess("#1081, QA result for PR #$PrNumber", 'Publish through Repo Guard')) {
            Assert-Checkout
            Assert-Pr
            $receipt.publication = 'UNCONFIRMED'
            $publicationResult = & python @guardArgs --apply 2>$null
            if ($LASTEXITCODE -ne 0) { throw 'REPO_GUARD_PUBLICATION_UNCONFIRMED' }
            $publication = (($publicationResult -join [Environment]::NewLine) | ConvertFrom-Json)
            if ($publication.status -notin @('created','exists') -or
                $publication.url -notmatch '^https://github\.com/ozirix-dev/Reseptit/issues/1081#issuecomment-[1-9][0-9]*$') {
                throw 'REPO_GUARD_PUBLICATION_UNCONFIRMED'
            }
            $receipt.publicationUrl = $publication.url
            $receipt.publication = 'APPLIED'
        } else {
            $receipt.publication = 'SIMULATED'
        }
    }
} catch {
    $message = $_.Exception.Message
    $receipt.reason = if ($message -cmatch '^(?:[A-Z]+_)+[A-Z0-9_]+$') { $message } else { 'UNEXPECTED_QA_ERROR' }
    if ($receipt.overall -ne 'FAIL' -and $receipt.publication -ne 'UNCONFIRMED') { $receipt.overall = 'BLOCKED' }
} finally {
    $env:PROJECT_IMAGE_ROOT = $originalImageRoot
    $env:RECIPE_SOURCE_ROOT = $originalRecipeRoot
    $env:BRAVE_PATH = $originalBrave
    $env:RECIPAVO_PLAYWRIGHT_CORE = $originalPlaywright
    $env:RECIPAVO_QA_RUN_ID = $originalRunId
    $env:RECIPAVO_QA_CHILD_REPORT = $originalReport
    try {
        $receipt.finishedUtc = [DateTime]::UtcNow.ToString('o')
        $null = [IO.Directory]::CreateDirectory($directory)
        $out = Join-Path $directory 'receipt.json'
        [IO.File]::WriteAllText($out, ($receipt | ConvertTo-Json -Depth 6))
        $sha = (Get-FileHash -LiteralPath $out -Algorithm SHA256).Hash
        Write-Output "$($receipt.overall) | publication=$($receipt.publication) | $out | SHA-256 $sha"
    } finally {
        if ($locked) { $mutex.ReleaseMutex() }
        $mutex.Dispose()
    }
}
if ($receipt.reason) { exit 1 }
            if ($cliExit -ne 0 -or $cliOutput -notmatch $versionPattern) {
                $check.status = 'BLOCKED'
                throw 'LOCAL_SUPABASE_CLI_UNAVAILABLE'
            }
        }
        if ($check.task -eq 'glycemic') {
            $env:PROJECT_IMAGE_ROOT = (Resolve-Path -LiteralPath $ImageRoot).ProviderPath
            $env:RECIPE_SOURCE_ROOT = $null
            & python (Join-Path $root 'site/scripts/restore-image-inputs.py') --manifest (Join-Path $root 'assets/images.manifest.json') --project $project --verify-root $env:PROJECT_IMAGE_ROOT *> $null
            if ($LASTEXITCODE -ne 0) {
                $check.status = 'BLOCKED'
                throw 'IMAGE_MANIFEST_VERIFICATION_FAILED'
            }
            # content:sync recreates site/public/data. Refuse redirected output.
            $dataDir = [IO.Path]::GetFullPath((Join-Path $root 'site/public/data'))
            for ($item = [IO.DirectoryInfo]::new($dataDir); $item; $item = $item.Parent) {
                if ($item.Exists -and ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                    $check.status = 'BLOCKED'
                    throw 'GENERATED_OUTPUT_PATH_REDIRECTED'
                }
            }
        }
        if ($check.task -eq 'pages' -and -not (Test-Path -LiteralPath (Join-Path $root 'site/dist/data/recipe-book-corpus.json') -PathType Leaf)) {
            $check.status = 'BLOCKED'
            throw 'PINNED_PAGES_BUILD_MISSING'
        }
        if ($step.runtime) {
            $ports = if ($step.brave) { 58521, 4173, 58524 } else { 58521 }
            foreach ($port in $ports) {
                if (-not (Test-Connection -TargetName '127.0.0.1' -TcpPort $port -TimeoutSeconds 1 -Quiet -ErrorAction SilentlyContinue)) {
                    $check.status = 'BLOCKED'
                    throw "LOCAL_SERVICE_UNAVAILABLE_$port"
                }
            }
        }
        if ($step.brave) {
            $brave = Join-Path $env:ProgramFiles 'BraveSoftware/Brave-Browser/Application/brave.exe'
            if (-not (Test-Path -LiteralPath $brave -PathType Leaf)) {
                $check.status = 'BLOCKED'
                throw 'INSTALLED_BRAVE_MISSING'
            }
            $playwright = Join-Path $root 'site/node_modules/playwright-core'
            if (-not (Test-Path -LiteralPath (Join-Path $playwright 'package.json') -PathType Leaf)) {
                $check.status = 'BLOCKED'
                throw 'LOCAL_PLAYWRIGHT_MISSING'
            }
            $env:RECIPAVO_PLAYWRIGHT_CORE = $playwright
            $env:BRAVE_PATH = $brave
        }

        Assert-Checkout
        $check.command = if ($step.npm) { "npm run $($step.npm)" } else { $step.file }
        $started = [DateTimeOffset]::UtcNow
        $timer = [Diagnostics.Stopwatch]::StartNew()
        Push-Location -LiteralPath $root
        try {
            # Runtime wrappers check local Supabase and clean up their synthetic fixtures.
            # Raw child output can contain credentials. Keep only the exit status here.
            if ($step.runtime) {
                if ($step.brave) {
                    try { Assert-BrowserPreview }
                    catch { $check.status = 'BLOCKED'; throw }
                }
                $null = [IO.Directory]::CreateDirectory($directory)
                $check.reportFile = "$($step.prefix)-$($receipt.runId).json"
                $env:RECIPAVO_QA_RUN_ID = $receipt.runId
                $env:RECIPAVO_QA_CHILD_REPORT = Join-Path $directory $check.reportFile
                try { $runtimeExit = Invoke-RuntimeChild $source $receipt.expectedHead }
                catch {
                    $check.status = 'FAIL'
                    $receipt.overall = 'FAIL'
                    if ($_.Exception.Message -cin @('RUNTIME_PROCESS_TIMEOUT_CLEANUP_UNVERIFIED','RUNTIME_PROCESS_OUTPUT_DRAIN_TIMEOUT')) {
                        Set-RuntimeFailureEvidence $check $step $started
                    }
                    throw
                }
            } elseif ($step.npm) {
                if ($check.task -eq 'glycemic') {
                    foreach ($command in @(
                        @('content:sync'),
                        @('audit:nutrition','--','--strict'),
                        @('audit:glycemic-load')
                    )) {
                        & npm.cmd --prefix site run @command *> $null
                        if ($LASTEXITCODE -ne 0) {
                            $check.status = 'FAIL'
                            $receipt.overall = 'FAIL'
                            throw 'GLYCEMIC_PREPARATION_FAILED'
                        }
                    }
                    Assert-Checkout
                }
                & npm.cmd --prefix site run $step.npm *> $null
            } else {
                & node --test $source *> $null
            }
            $code = if ($step.runtime) { $runtimeExit } else { $LASTEXITCODE }
            $check.exitCode = $code
        } finally {
            Pop-Location
            $check.durationMs = $timer.ElapsedMilliseconds
        }
        if ($code -ne 0) {
            $check.status = 'FAIL'
            $receipt.overall = 'FAIL'
            if ($step.runtime) { Set-RuntimeFailureEvidence $check $step $started }
            throw "TEST_EXIT_$code"
        }
        if ($step.brave) {
            try { Assert-BrowserPreview }
            catch { $check.status = 'BLOCKED'; throw }
        }
        if ($step.runtime) {
            try { Assert-RuntimeReport $check $step $started }
            catch { $check.status = 'FAIL'; $receipt.overall = 'FAIL'; throw }
        }
        $check.status = 'PASS'
    }

    Assert-Checkout
    if ($PrNumber) { Assert-Pr }
    $receipt.overall = if ($receipt.checks.Count) { 'PASS' } else { 'CHECKED' }
    if ($Publish) {
        $null = [IO.Directory]::CreateDirectory($directory)
        $body = Join-Path $directory 'issue-comment.md'
        $lines = @("Local QA PASS for PR #$PrNumber at $($receipt.expectedHead)", '')
        $lines += $receipt.checks | ForEach-Object { '- {0} PASS ({1} ms)' -f $_.task, $_.durationMs }
        [IO.File]::WriteAllLines($body, [string[]]$lines)
        $guardArgs = @($guard, '--project', $project, '--path', $root, 'issue-comment',
            '--issue-url', "https://github.com/$project/issues/1081", '--body-file', $body)
        & python @guardArgs *> $null
        if ($LASTEXITCODE -ne 0) { throw 'REPO_GUARD_PUBLICATION_PREFLIGHT_FAILED' }
        if ($PSCmdlet.ShouldProcess("#1081, QA result for PR #$PrNumber", 'Publish through Repo Guard')) {
            Assert-Checkout
            Assert-Pr
            $receipt.publication = 'UNCONFIRMED'
            $publicationResult = & python @guardArgs --apply 2>$null
            if ($LASTEXITCODE -ne 0) { throw 'REPO_GUARD_PUBLICATION_UNCONFIRMED' }
            $publication = (($publicationResult -join [Environment]::NewLine) | ConvertFrom-Json)
            if ($publication.status -notin @('created','exists') -or
                $publication.url -notmatch '^https://github\.com/ozirix-dev/Reseptit/issues/1081#issuecomment-[1-9][0-9]*$') {
                throw 'REPO_GUARD_PUBLICATION_UNCONFIRMED'
            }
            $receipt.publicationUrl = $publication.url
            $receipt.publication = 'APPLIED'
        } else {
            $receipt.publication = 'SIMULATED'
        }
    }
} catch {
    $message = $_.Exception.Message
    $receipt.reason = if ($message -cmatch '^(?:[A-Z]+_)+[A-Z0-9_]+$') { $message } else { 'UNEXPECTED_QA_ERROR' }
    if ($receipt.overall -ne 'FAIL' -and $receipt.publication -ne 'UNCONFIRMED') { $receipt.overall = 'BLOCKED' }
} finally {
    $env:PROJECT_IMAGE_ROOT = $originalImageRoot
    $env:RECIPE_SOURCE_ROOT = $originalRecipeRoot
    $env:BRAVE_PATH = $originalBrave
    $env:RECIPAVO_PLAYWRIGHT_CORE = $originalPlaywright
    $env:RECIPAVO_QA_RUN_ID = $originalRunId
    $env:RECIPAVO_QA_CHILD_REPORT = $originalReport
    try {
        $receipt.finishedUtc = [DateTime]::UtcNow.ToString('o')
        $null = [IO.Directory]::CreateDirectory($directory)
        $out = Join-Path $directory 'receipt.json'
        [IO.File]::WriteAllText($out, ($receipt | ConvertTo-Json -Depth 6))
        $sha = (Get-FileHash -LiteralPath $out -Algorithm SHA256).Hash
        Write-Output "$($receipt.overall) | publication=$($receipt.publication) | $out | SHA-256 $sha"
    } finally {
        if ($locked) { $mutex.ReleaseMutex() }
        $mutex.Dispose()
    }
}
if ($receipt.reason) { exit 1 }