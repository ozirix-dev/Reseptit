#Requires -Version 7.0
<#
.SYNOPSIS
  Inspect or recover an npm EPERM failure in the isolated Recipavo QA clone.
.DESCRIPTION
  Inspect is the default and does not install, build or terminate processes.
  Repair requires an explicitly approved HEAD, tool versions and -ApproveNpmCi.
  A matching preview or inaccessible process/locked binding blocks Repair.
  No process is terminated by this script: stop the owned QA launcher normally
  and inspect again. npm ci replaces node_modules and can run lifecycle scripts;
  npm/build may also write caches and generated output. No reset, clean or deploy.
  SelfTest uses only disposable fixtures and simulated install/build callbacks.
#>
[CmdletBinding(SupportsShouldProcess=$true, ConfirmImpact='High')]
param(
    [ValidateSet('Inspect','Repair')][string]$Mode = 'Inspect',
    [string]$RepoPath = 'D:\Projects\Staging\KMC\Reseptit-QA',
    [string]$ExpectedHead,
    [string]$ExpectedNodeVersion,
    [string]$ExpectedNpmVersion,
    [switch]$ApproveNpmCi,
    [switch]$SelfTest
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
if (-not $IsWindows) { throw 'HOLD: Windows PS7 required' }

function Assert-PlainPath([string]$Path) {
    $full = [IO.Path]::GetFullPath($Path)
    $cursor = $full
    while ($cursor) {
        $item = Get-Item -LiteralPath $cursor -Force -ErrorAction Stop
        if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
            throw 'HOLD: reparse point in QA path'
        }
        $parent = [IO.Directory]::GetParent($cursor)
        $cursor = if ($parent) { $parent.FullName } else { $null }
    }
    return $full.TrimEnd('\')
}

function Assert-QaRoot([string]$Path) {
    $allowed = 'D:\Projects\Staging\KMC\Reseptit-QA'
    $full = [IO.Path]::GetFullPath($Path).TrimEnd('\')
    if (-not [string]::Equals($full,$allowed,[StringComparison]::OrdinalIgnoreCase)) {
        throw 'HOLD: only the isolated KMC QA clone is allowed'
    }
    $resolved = Assert-PlainPath $full
    if (-not [IO.Directory]::Exists($resolved)) { throw 'HOLD: QA root is not a directory' }
    return $resolved
}

function Assert-PlainTree([string]$Root) {
    $null = Assert-PlainPath $Root
    $pending = [System.Collections.Generic.Stack[string]]::new()
    $pending.Push($Root)
    while ($pending.Count -gt 0) {
        foreach ($item in Get-ChildItem -LiteralPath ($pending.Pop()) -Force -ErrorAction Stop) {
            if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
                throw 'HOLD: reparse point in QA site tree'
            }
            if ($item.PSIsContainer) { $pending.Push($item.FullName) }
        }
    }
}

function Invoke-CheckedOutput([string]$File, [string[]]$Arguments, [string]$Label) {
    $output = @(& $File @Arguments 2>&1)
    $code = $LASTEXITCODE
    if ($code -ne 0) { throw "HOLD: $Label failed (exit $code)" }
    return @($output | ForEach-Object { [string]$_ })
}

function Get-SingleLine([object[]]$Lines, [string]$Label) {
    if ($Lines.Count -ne 1 -or [string]::IsNullOrWhiteSpace([string]$Lines[0])) {
        throw "HOLD: unexpected $Label output"
    }
    return ([string]$Lines[0]).Trim()
}

function Invoke-QaGit([string]$Repo, [string[]]$Arguments) {
    $git = Join-Path $env:ProgramFiles 'Git\cmd\git.exe'
    if (-not [IO.File]::Exists($git)) { throw 'HOLD: trusted Git for Windows missing' }
    $saved = @{}
    foreach ($item in Get-ChildItem Env:GIT_*) { $saved[$item.Name] = $item.Value }
    try {
        foreach ($name in $saved.Keys) { [Environment]::SetEnvironmentVariable($name,$null,'Process') }
        $env:GIT_CONFIG_NOSYSTEM = '1'
        $env:GIT_CONFIG_GLOBAL = 'NUL'
        $env:GIT_TERMINAL_PROMPT = '0'
        $env:GIT_NO_LAZY_FETCH = '1'
        $argsForGit = @('-C',$Repo,'--no-optional-locks','-c','protocol.allow=never',
            '-c','core.fsmonitor=false','-c','core.untrackedCache=false','-c','core.attributesFile=NUL') + $Arguments
        return @(Invoke-CheckedOutput $git $argsForGit "git $($Arguments[0])")
    } finally {
        foreach ($item in Get-ChildItem Env:GIT_*) {
            [Environment]::SetEnvironmentVariable($item.Name,$null,'Process')
        }
        foreach ($name in $saved.Keys) {
            [Environment]::SetEnvironmentVariable($name,$saved[$name],'Process')
        }
    }
}

function Get-QaSnapshot([string]$Repo) {
    $gitDir = Join-Path $Repo '.git'
    $null = Assert-PlainPath $gitDir
    if (-not [IO.Directory]::Exists($gitDir)) { throw 'HOLD: independent QA clone required' }
    $config = Join-Path $gitDir 'config'
    $null = Assert-PlainPath $config
    foreach ($rel in @('commondir','config.worktree','objects\info\alternates','objects\info\http-alternates')) {
        if (Test-Path -LiteralPath (Join-Path $gitDir $rel)) { throw 'HOLD: external Git metadata' }
    }
    foreach ($rel in @('HEAD','objects','index')) {
        $p = Join-Path $gitDir $rel
        if (Test-Path -LiteralPath $p) { $null = Assert-PlainPath $p }
    }
    # Read the file itself from a trusted directory before using repository config.
    $keys = @(Invoke-QaGit $env:SystemRoot @('config','--file',$config,'--no-includes','--name-only','--list'))
    if ($keys | Where-Object { $_ -match '^(include|includeif|filter|extensions)\.' -or $_ -match '^core\.(worktree|hookspath)$' }) {
        throw 'HOLD: unsupported Git execution or external config'
    }
    $format = @(Invoke-QaGit $env:SystemRoot @('config','--file',$config,'--no-includes','--get-all','core.repositoryformatversion'))
    if ($format.Count -ne 1 -or $format[0] -cne '0') { throw 'HOLD: unsupported Git repository format' }
    $origins = @(Invoke-QaGit $env:SystemRoot @('config','--file',$config,'--no-includes','--get-all','remote.origin.url'))
    $originOK = ($origins.Count -eq 1 -and $origins[0] -cmatch '^https://github\.com/ozirix-dev/Reseptit(?:\.git)?$')
    $top = Get-SingleLine @(Invoke-QaGit $Repo @('rev-parse','--show-toplevel')) 'Git root'
    $topOK = [string]::Equals([IO.Path]::GetFullPath($top).TrimEnd('\'),$Repo,[StringComparison]::OrdinalIgnoreCase)
    if (-not $originOK -or -not $topOK) {
        return [pscustomobject]@{ OriginOK=$originOK; TopLevelOK=$topOK; Branch='NOT CHECKED'; Head='NOT CHECKED'; DirtyCount=-1; HiddenTrackedCount=-1 }
    }
    $branchName = Get-SingleLine @(Invoke-QaGit $Repo @('rev-parse','--abbrev-ref','HEAD')) 'branch'
    $headSha = Get-SingleLine @(Invoke-QaGit $Repo @('rev-parse','--verify','HEAD')) 'HEAD'
    if ($headSha -cnotmatch '^[0-9a-f]{40}$') { throw 'HOLD: invalid HEAD output' }
    $changes = @(Invoke-QaGit $Repo @('status','--porcelain=v1','--untracked-files=normal','--ignore-submodules=none'))
    # Reuse the existing QA launcher's index check: status can hide modified
    # tracked files marked assume-unchanged or skip-worktree.
    $indexed = @(Invoke-QaGit $Repo @('ls-files','-v','-z'))
    $hidden = @((($indexed -join "`n") -split [char]0) | Where-Object { $_ -cmatch '^[a-zS] ' })
    return [pscustomobject]@{ OriginOK=$true; TopLevelOK=$true; Branch=$branchName; Head=$headSha; DirtyCount=$changes.Count; HiddenTrackedCount=$hidden.Count }
}

function Get-QaPreviewCandidates([object[]]$Processes, [string]$Site) {
    $vite = [regex]::Escape((Join-Path $Site 'node_modules\vite\bin\vite.js').Replace('/','\'))
    $pattern = '(?i)(?:^|[ \t])(?:"' + $vite + '"|' + $vite + ')[ \t]+preview(?=[ \t]|$)'
    foreach ($p in $Processes) {
        if ($p.Name -ine 'node.exe' -or [string]::IsNullOrWhiteSpace([string]$p.CommandLine)) { continue }
        if ([string]$p.CommandLine.Replace('/','\') -match $pattern) {
            [pscustomobject]@{ ProcessId=$p.ProcessId; CreationDate=$p.CreationDate }
        }
    }
}

function Get-BindingState([string]$Path) {
    if (-not (Test-Path -LiteralPath $Path)) { return 'MISSING' }
    try {
        $null = Assert-PlainPath $Path
        $stream = [IO.File]::Open($Path,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::None)
        try { return 'EXCLUSIVE_READ_OK' } finally { $stream.Dispose() }
    } catch { return 'LOCKED_OR_UNREADABLE' }
}

function Get-RepairBlockers($Snapshot, $Diag, [string]$Head, [string]$Node, [string]$Npm, [bool]$Approved) {
    if (-not $Snapshot.OriginOK -or -not $Snapshot.TopLevelOK) { 'REPOSITORY_IDENTITY' }
    if ($Snapshot.Branch -cne 'main') { 'NOT_MAIN' }
    if ($Snapshot.DirtyCount -ne 0) { 'DIRTY_OR_UNKNOWN' }
    if ($Snapshot.HiddenTrackedCount -ne 0) { 'HIDDEN_TRACKED_FILES_OR_UNKNOWN' }
    if ($Head -cnotmatch '^[0-9a-f]{40}$' -or $Snapshot.Head -cne $Head) { 'EXPECTED_HEAD_REQUIRED_OR_MISMATCH' }
    if ($Node -cnotmatch '^v[0-9]+\.[0-9]+\.[0-9]+$' -or $Diag.Node -cne $Node) { 'EXPECTED_NODE_REQUIRED_OR_MISMATCH' }
    if ($Npm -cnotmatch '^[0-9]+\.[0-9]+\.[0-9]+$' -or $Diag.Npm -cne $Npm) { 'EXPECTED_NPM_REQUIRED_OR_MISMATCH' }
    if (-not $Approved) { 'NPM_CI_APPROVAL_REQUIRED' }
    if (-not $Diag.ProcessScanOK -or $Diag.UnknownNodeCount -gt 0 -or $Diag.PreviewCount -gt 0) { 'PREVIEW_OR_PROCESS_IDENTITY_UNCERTAIN' }
    if ($Diag.BindingState -notin @('MISSING','EXCLUSIVE_READ_OK')) { 'ROLLDOWN_LOCKED_OR_UNREADABLE' }
    if (-not $Diag.LockfileOK) { 'PACKAGE_LOCK_MISSING_OR_UNREADABLE' }
}

function Invoke-QANpmStages {
    [CmdletBinding(SupportsShouldProcess=$true,ConfirmImpact='High')]
    param([string]$Target, [scriptblock]$Install, [scriptblock]$Build)
    if (-not $PSCmdlet.ShouldProcess($Target,'Replace node_modules with npm ci, then npm run build')) {
        if ($WhatIfPreference) { return 'WHATIF' }
        return 'DECLINED'
    }
    & $Install
    & $Build
    return 'PASS'
}

function Invoke-NativeStage([string]$File,[string[]]$Arguments,[string]$Label) {
    & $File @Arguments | Out-Host
    $code = $LASTEXITCODE
    if ($code -ne 0) { throw "HOLD: $Label failed (exit $code)" }
}

function Assert-Test([bool]$Condition,[string]$Name) {
    if (-not $Condition) { throw "SELFTEST FAILED: $Name" }
}

if ($SelfTest) {
    if ($Mode -ne 'Inspect' -or $ApproveNpmCi) { throw 'SelfTest cannot be combined with Repair' }
    $siteFixture = 'D:\Projects\Staging\KMC\Reseptit-QA\site'
    $viteFixture = Join-Path $siteFixture 'node_modules\vite\bin\vite.js'
    $processes = @(
        [pscustomobject]@{Name='node.exe';CommandLine='"C:\node.exe" "'+$viteFixture+'" preview --host 127.0.0.1';ProcessId=101;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='node.exe';CommandLine='"C:\node.exe" "'+$viteFixture.Replace('Reseptit-QA','Reseptit-QA-other')+'" preview';ProcessId=102;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='node.exe';CommandLine='node D:\Projects\Products\Reseptit-Active\site\node_modules\vite\bin\vite.js preview';ProcessId=103;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='node.exe';CommandLine='node D:\Projects\Products\Reseptit\site\node_modules\vite\bin\vite.js preview';ProcessId=104;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='node.exe';CommandLine='node "'+$viteFixture+'" build';ProcessId=105;CreationDate=[datetime]::UtcNow}
    )
    $found = @(Get-QaPreviewCandidates $processes $siteFixture)
    Assert-Test ($found.Count -eq 1 -and $found[0].ProcessId -eq 101) 'exact QA Vite token; Active/Legacy/suffix/build excluded'
    Assert-Test (@(Get-QaPreviewCandidates @() $siteFixture).Count -eq 0) 'no match'
    $caught = $false
    try { $null = Assert-QaRoot 'D:\Projects\Products\Reseptit-Active' } catch { $caught=$true }
    Assert-Test $caught 'wrong path refused'
    $fixtureHead = 'a' * 40
    $snap = [pscustomobject]@{OriginOK=$true;TopLevelOK=$true;Branch='main';Head=$fixtureHead;DirtyCount=0;HiddenTrackedCount=0}
    $diag = [pscustomobject]@{Node='v22.1.0';Npm='10.1.0';ProcessScanOK=$true;UnknownNodeCount=0;PreviewCount=0;BindingState='MISSING';LockfileOK=$true}
    Assert-Test (@(Get-RepairBlockers $snap $diag $fixtureHead 'v22.1.0' '10.1.0' $true).Count -eq 0) 'clean repair gates'
    foreach ($case in @(
        @{Field='OriginOK';Value=$false;Code='REPOSITORY_IDENTITY'},
        @{Field='Branch';Value='other';Code='NOT_MAIN'},
        @{Field='DirtyCount';Value=1;Code='DIRTY_OR_UNKNOWN'},
        @{Field='HiddenTrackedCount';Value=1;Code='HIDDEN_TRACKED_FILES_OR_UNKNOWN'}
    )) {
        $old=$snap.($case.Field); $snap.($case.Field)=$case.Value
        Assert-Test (@(Get-RepairBlockers $snap $diag $fixtureHead 'v22.1.0' '10.1.0' $true) -contains $case.Code) $case.Code
        $snap.($case.Field)=$old
    }
    foreach ($case in @(
        @{Field='PreviewCount';Value=1;Code='PREVIEW_OR_PROCESS_IDENTITY_UNCERTAIN'},
        @{Field='UnknownNodeCount';Value=1;Code='PREVIEW_OR_PROCESS_IDENTITY_UNCERTAIN'},
        @{Field='BindingState';Value='LOCKED_OR_UNREADABLE';Code='ROLLDOWN_LOCKED_OR_UNREADABLE'},
        @{Field='LockfileOK';Value=$false;Code='PACKAGE_LOCK_MISSING_OR_UNREADABLE'}
    )) {
        $old=$diag.($case.Field); $diag.($case.Field)=$case.Value
        Assert-Test (@(Get-RepairBlockers $snap $diag $fixtureHead 'v22.1.0' '10.1.0' $true) -contains $case.Code) $case.Code
        $diag.($case.Field)=$old
    }
    Assert-Test (@(Get-RepairBlockers $snap $diag ('b'*40) 'v22.2.0' '10.2.0' $false).Count -eq 4) 'explicit HEAD, versions and approval'
    $script:installed=0; $script:built=0
    $install={ $script:installed++ }; $build={ $script:built++ }
    Assert-Test ((Invoke-QANpmStages 'fixture' $install $build -WhatIf) -eq 'WHATIF') 'WhatIf result'
    Assert-Test ($script:installed -eq 0 -and $script:built -eq 0) 'WhatIf no side effects'
    $caught=$false
    try { $null=Invoke-QANpmStages 'fixture' { throw 'install failure' } $build -Confirm:$false } catch { $caught=$true }
    Assert-Test ($caught -and $script:built -eq 0) 'install failure skips build'
    $caught=$false
    try { $null=Invoke-QANpmStages 'fixture' $install { throw 'build failure' } -Confirm:$false } catch { $caught=$true }
    Assert-Test ($caught -and $script:installed -eq 1) 'build failure not PASS'
    Assert-Test ((Invoke-QANpmStages 'fixture' $install $build -Confirm:$false) -eq 'PASS') 'successful stages'
    $caught=$false
    try { $null=Invoke-CheckedOutput (Join-Path $PSHOME 'pwsh.exe') @('-NoProfile','-Command','exit 7') 'fixture command' } catch { $caught=$_.Exception.Message -like '*exit 7*' }
    Assert-Test $caught 'native command exit code'
    $temp=[IO.Path]::Combine([IO.Path]::GetTempPath(),('kmc-qa-lock-'+[guid]::NewGuid().ToString('N')+'.node'))
    [IO.File]::WriteAllText($temp,'fixture')
    try {
        $stream=[IO.File]::Open($temp,[IO.FileMode]::Open,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
        try { Assert-Test ((Get-BindingState $temp) -eq 'LOCKED_OR_UNREADABLE') 'exclusive file lock' }
        finally { $stream.Dispose() }
        Assert-Test ((Get-BindingState $temp) -eq 'EXCLUSIVE_READ_OK') 'released lock'
    } finally { [IO.File]::Delete($temp) }
    # Exercise the real read-only Git snapshot against a disposable local clone-shaped repo.
    $fixtureRepo=[IO.Path]::Combine([IO.Path]::GetTempPath(),('kmc-qa-git-'+[guid]::NewGuid().ToString('N')))
    [void][IO.Directory]::CreateDirectory($fixtureRepo)
    try {
        $null=Invoke-QaGit $fixtureRepo @('init','-q','-b','main')
        [IO.File]::WriteAllText((Join-Path $fixtureRepo 'tracked.txt'),'fixture')
        $null=Invoke-QaGit $fixtureRepo @('add','--','tracked.txt')
        $null=Invoke-QaGit $fixtureRepo @('-c','user.name=KMC fixture','-c','user.email=kmc@example.invalid','-c','commit.gpgsign=false','commit','-qm','fixture')
        $null=Invoke-QaGit $fixtureRepo @('remote','add','origin','https://github.com/ozirix-dev/Reseptit.git')
        $clean=Get-QaSnapshot $fixtureRepo
        Assert-Test ($clean.OriginOK -and $clean.TopLevelOK -and $clean.Branch -ceq 'main' -and $clean.DirtyCount -eq 0 -and $clean.HiddenTrackedCount -eq 0) 'real clean Git snapshot'
        foreach ($flag in @('assume-unchanged','skip-worktree')) {
            $null=Invoke-QaGit $fixtureRepo @('update-index',"--$flag",'--','tracked.txt')
            [IO.File]::WriteAllText((Join-Path $fixtureRepo 'tracked.txt'),'modified fixture')
            $hidden=Get-QaSnapshot $fixtureRepo
            Assert-Test ($hidden.HiddenTrackedCount -eq 1) "real hidden tracked file: $flag"
            Assert-Test (@(Get-RepairBlockers $hidden $diag $hidden.Head 'v22.1.0' '10.1.0' $true) -contains 'HIDDEN_TRACKED_FILES_OR_UNKNOWN') "repair blocks hidden tracked file: $flag"
            [IO.File]::WriteAllText((Join-Path $fixtureRepo 'tracked.txt'),'fixture')
            $null=Invoke-QaGit $fixtureRepo @('update-index',"--no-$flag",'--','tracked.txt')
        }
        Assert-Test ((Get-QaSnapshot $fixtureRepo).HiddenTrackedCount -eq 0) 'index flags cleared in disposable fixture'
        [IO.File]::WriteAllText((Join-Path $fixtureRepo 'untracked.txt'),'fixture')
        $dirty=Get-QaSnapshot $fixtureRepo
        Assert-Test ($dirty.DirtyCount -eq 1 -and $dirty.Head -ceq $clean.Head) 'real dirty Git snapshot remains inspectable'
        $null=Invoke-QaGit $fixtureRepo @('checkout','-qb','fixture-branch')
        $wrongBranch=Get-QaSnapshot $fixtureRepo
        Assert-Test ($wrongBranch.Branch -ceq 'fixture-branch' -and $wrongBranch.DirtyCount -eq 1) 'real wrong branch remains inspectable'
        $null=Invoke-QaGit $fixtureRepo @('config','--local','remote.origin.url','https://example.invalid/fixture.git')
        $wrongOrigin=Get-QaSnapshot $fixtureRepo
        Assert-Test (-not $wrongOrigin.OriginOK -and $wrongOrigin.Branch -ceq 'NOT CHECKED') 'real wrong origin refused'
        $caught=$false
        try { $null=Invoke-QaGit $fixtureRepo @('rev-parse','--verify','refs/heads/not-present') } catch { $caught=$_.Exception.Message -like 'HOLD: git rev-parse failed*' }
        Assert-Test $caught 'real failed Git command'
    } finally {
        # Git objects can have the Windows read-only attribute. This directory
        # was created by this SelfTest with a unique random name; never clean a real checkout.
        Remove-Item -LiteralPath $fixtureRepo -Recurse -Force -ErrorAction Stop
    }
    Write-Output 'KMC QA NPM RECOVERY SELFTEST PASS (isolated fixtures; no real QA repair)'
    return
}

$repo=Assert-QaRoot $RepoPath
$snapshot=Get-QaSnapshot $repo
Write-Host "QA_REPO=$repo"
Write-Host "ORIGIN_OK=$($snapshot.OriginOK) TOP_LEVEL_OK=$($snapshot.TopLevelOK)"
Write-Host "BRANCH=$($snapshot.Branch) HEAD=$($snapshot.Head) DIRTY=$($snapshot.DirtyCount) HIDDEN_TRACKED=$($snapshot.HiddenTrackedCount)"
if (-not $snapshot.OriginOK -or -not $snapshot.TopLevelOK) { throw 'HOLD: repository identity mismatch' }
$site=Join-Path $repo 'site'
$null=Assert-PlainPath $site
$lockfile=Join-Path $site 'package-lock.json'
$package=Join-Path $site 'package.json'
$binding=Join-Path $site 'node_modules\@rolldown\binding-win32-x64-msvc\rolldown-binding.win32-x64-msvc.node'
$lockHash=$null
$packageHash=$null
try {
    $null=Assert-PlainPath $lockfile
    $null=Assert-PlainPath $package
    $lockHash=(Get-FileHash -LiteralPath $lockfile -Algorithm SHA256).Hash
    $packageHash=(Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash
} catch { Write-Host 'LOCKFILE_OR_PACKAGE=UNAVAILABLE' }
$nodeVersion='UNKNOWN'; $npmVersion='UNKNOWN'; $npmFile=$null
try {
    $nodeFile=(Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    $nodeVersion=Get-SingleLine @(Invoke-CheckedOutput $nodeFile @('--version') 'node version') 'node version'
} catch { Write-Host 'NODE_VERSION=UNAVAILABLE' }
try {
    $npmFile=(Get-Command npm.cmd -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    $npmVersion=Get-SingleLine @(Invoke-CheckedOutput $npmFile @('--version') 'npm version') 'npm version'
} catch { Write-Host 'NPM_VERSION=UNAVAILABLE' }
$scanOK=$false; $unknown=0; $preview=@()
try {
    $nodes=@(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction Stop)
    $unknown=@($nodes | Where-Object { [string]::IsNullOrWhiteSpace([string]$_.CommandLine) }).Count
    $preview=@(Get-QaPreviewCandidates $nodes $site)
    $scanOK=$true
} catch { Write-Host 'PROCESS_SCAN=UNAVAILABLE' }
foreach ($p in $preview) { Write-Host "QA_VITE_CANDIDATE_PID=$($p.ProcessId) CREATED=$($p.CreationDate)" }
$diag=[pscustomobject]@{
    Node=$nodeVersion;Npm=$npmVersion;ProcessScanOK=$scanOK;UnknownNodeCount=$unknown
    PreviewCount=$preview.Count;BindingState=(Get-BindingState $binding);LockfileOK=($null -ne $lockHash -and $null -ne $packageHash)
}
$diag | Format-List | Out-Host
$blockers=@(Get-RepairBlockers $snapshot $diag $ExpectedHead $ExpectedNodeVersion $ExpectedNpmVersion ([bool]$ApproveNpmCi))
if ($Mode -eq 'Inspect') {
    Write-Host "REPAIR_BLOCKERS=$($blockers -join ',')"
    Write-Host 'RESULT=INSPECT_ONLY; no process terminated, no npm ci/build'
    return
}
if ($blockers.Count -gt 0) { throw "HOLD: $($blockers -join ',')" }
# Revalidate after confirmation, immediately before the destructive install.
function Assert-QaRepairSnapshot {
    $fresh=Get-QaSnapshot $repo
    if (-not $fresh.OriginOK -or -not $fresh.TopLevelOK -or $fresh.Branch -cne 'main' -or
        $fresh.Head -cne $ExpectedHead -or $fresh.DirtyCount -ne 0 -or $fresh.HiddenTrackedCount -ne 0) {
        throw 'HOLD: Git state changed or tracked changes hidden before Repair'
    }
    if ((Get-FileHash -LiteralPath $lockfile -Algorithm SHA256).Hash -cne $lockHash -or
        (Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash -cne $packageHash) {
        throw 'HOLD: package or lockfile changed'
    }
}
function Assert-QaRepairPreflight {
    # Never follow redirected site contents during the check.
    Assert-PlainTree $site
    Assert-QaRepairSnapshot
    $nodes=@(Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction Stop)
    if (@($nodes | Where-Object { [string]::IsNullOrWhiteSpace([string]$_.CommandLine) }).Count -gt 0 -or
        @(Get-QaPreviewCandidates $nodes $site).Count -gt 0 -or
        (Get-BindingState $binding) -notin @('MISSING','EXCLUSIVE_READ_OK')) {
        throw 'HOLD: preview/process/lock state changed; no process will be stopped'
    }
    if ((Get-SingleLine @(Invoke-CheckedOutput $nodeFile @('--version') 'node version') 'node version') -cne $ExpectedNodeVersion -or
        (Get-SingleLine @(Invoke-CheckedOutput $npmFile @('--version') 'npm version') 'npm version') -cne $ExpectedNpmVersion) {
        throw 'HOLD: approved tool version changed'
    }
}
Push-Location -LiteralPath $site
try {
    $result=Invoke-QANpmStages $site {
        Assert-QaRepairPreflight
        Invoke-NativeStage $npmFile @('ci','--no-fund','--no-audit') 'npm ci'
        Assert-QaRepairSnapshot
    } {
        Invoke-NativeStage $npmFile @('run','build') 'npm run build'
    }
    if ($result -eq 'PASS') {
        $after=Get-QaSnapshot $repo
        if (-not $after.OriginOK -or -not $after.TopLevelOK -or $after.Head -cne $ExpectedHead -or $after.Branch -cne 'main' -or
            $after.DirtyCount -ne 0 -or $after.HiddenTrackedCount -ne 0) { throw 'HOLD: Git identity or tracked/untracked state changed during Repair; no reset performed' }
        Write-Host "RESULT=PASS QA_HEAD=$($after.Head) POST_BUILD_DIRTY=$($after.DirtyCount)"
    } else { Write-Host "RESULT=$result" }
} finally { Pop-Location }
