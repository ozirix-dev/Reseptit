#Requires -Version 7.0
<#
.SYNOPSIS
  Inspect or recover an npm EPERM failure in the isolated Recipavo QA clone.
.DESCRIPTION
  Inspect is the default and does not install, build or terminate processes.
  Inspect reads the standard Program Files Node installation without executing it.
  Repair requires an explicitly approved HEAD, static and actual tool versions,
  the full installed runtime-tree SHA-256, and -ApproveNpmCi.
  Nonstandard runtimes, ambient Node/npm/proxy overrides and project npmrc or
  shrinkwrap overrides and Vite dotenv inputs block Repair. Child npm receives an explicit environment
  and fresh empty user/global config files, cache and home in a unique scratch
  directory. No user config, credentials, feature flags or ambient image-root
  overrides are inherited. An explicit -ImageRoot may name the verified KMC
  staging image root. Both image manifests are read from the exact QA HEAD;
  all approved input paths, lengths and SHA-256 values must match before install
  and build. Only the build child receives PROJECT_IMAGE_ROOT. No image download,
  copy into Git, or deletion is performed. Scratch files are retained. This is not an OS
  sandbox: approved npm lifecycle/build code can still have side effects.
  A trusted OS installation and exclusive QA use are prerequisites.
  A QA process, unknown relevant runtime identity or locked/unreadable native
  dependency binary blocks Repair. Exclusive-read probes can briefly contend
  with another opener; they do not prove future delete access or exclude races.
  Exclusive QA use remains required; no processes are terminated.
  No process is terminated by this script: stop the owned QA launcher normally
  and inspect again. npm ci replaces node_modules and can run lifecycle scripts;
  npm/build may also write caches and generated output. No reset, clean or deploy.
  SelfTest uses disposable fixtures, simulated stage callbacks, and an offline
  dependency-free npm child-process fixture; never the actual QA clone.
#>
[CmdletBinding(SupportsShouldProcess=$true, ConfirmImpact='High')]
param(
    [ValidateSet('Inspect','Repair')][string]$Mode = 'Inspect',
    [string]$RepoPath = 'D:\Projects\Staging\KMC\Reseptit-QA',
    [string]$ExpectedHead,
    [string]$ExpectedNodeVersion,
    [string]$ExpectedNpmVersion,
    [string]$ExpectedRuntimeSha256,
    [string]$ImageRoot,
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

# Runtime identity is derived from the OS known folder, never PATH. Inspect
# performs static reads only; it cannot start a PATH shim or NODE_OPTIONS preload.
function Get-PlainTreeDigest([string]$Root) {
    $rootPath=Assert-PlainPath $Root
    Assert-PlainTree $rootPath
    $paths=[string[]]@(Get-ChildItem -LiteralPath $rootPath -File -Recurse -Force -ErrorAction Stop |
        ForEach-Object { [IO.Path]::GetRelativePath($rootPath,$_.FullName) })
    if ($paths.Count -eq 0) { throw 'HOLD: empty runtime tree' }
    [Array]::Sort($paths,[StringComparer]::Ordinal)
    $records=foreach ($rel in $paths) {
        $file=Assert-PlainPath (Join-Path $rootPath $rel)
        $hash=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash.ToLowerInvariant()
        $rel.Replace('\','/') + ' ' + $hash
    }
    $sha=[Security.Cryptography.SHA256]::Create()
    try {
        $bytes=[Text.Encoding]::UTF8.GetBytes(($records -join "`n") + "`n")
        return [BitConverter]::ToString($sha.ComputeHash($bytes)).Replace('-','').ToLowerInvariant()
    } finally { $sha.Dispose() }
}

function Get-QaRuntimeIdentity {
    if (-not [Environment]::Is64BitProcess) { throw 'HOLD: 64-bit PS7 required' }
    $programFiles=[Environment]::GetFolderPath([Environment+SpecialFolder]::ProgramFiles)
    if ([string]::IsNullOrWhiteSpace($programFiles)) { throw 'HOLD: Program Files unavailable' }
    $root=Assert-PlainPath (Join-Path $programFiles 'nodejs')
    $node=Join-Path $root 'node.exe'
    $cli=Join-Path $root 'node_modules\npm\bin\npm-cli.js'
    $manifest=Join-Path $root 'node_modules\npm\package.json'
    foreach ($file in @($node,$cli,$manifest,(Join-Path $root 'npm.cmd'))) {
        $null=Assert-PlainPath $file
        if (-not [IO.File]::Exists($file)) { throw 'HOLD: standard Node/npm installation incomplete' }
    }
    $version=[string][Diagnostics.FileVersionInfo]::GetVersionInfo($node).ProductVersion
    if ($version -notmatch '^v?([0-9]+\.[0-9]+\.[0-9]+)(?:\.0)?$') {
        throw 'HOLD: Node static version unavailable'
    }
    $nodeVersion='v'+$Matches[1]
    $npmManifest=Get-Content -LiteralPath $manifest -Raw -ErrorAction Stop | ConvertFrom-Json -ErrorAction Stop
    if ($npmManifest.name -cne 'npm' -or [string]$npmManifest.version -cnotmatch '^[0-9]+\.[0-9]+\.[0-9]+$') {
        throw 'HOLD: npm static version unavailable'
    }
    return [pscustomobject]@{
        Root=$root; NodeFile=$node; NpmCli=$cli; NodeVersion=$nodeVersion
        NpmVersion=[string]$npmManifest.version; Digest=(Get-PlainTreeDigest $root)
    }
}

function Get-QaRuntimeEnvironmentBlockers([string[]]$Names) {
    # Never inspect or print values. Reject execution/configuration overrides;
    # all other inherited variables are dropped from the actual npm child.
    if (@($Names | Where-Object {
        $_ -match '^(NODE(?:_|$)|NPM(?:_|$)|COREPACK_|NVM_|VOLTA_|(?:HTTP|HTTPS|ALL|NO)_PROXY$|SSL_CERT_(?:FILE|DIR)$|CURL_CA_BUNDLE$)'
    }).Count -gt 0) { 'RUNTIME_ENVIRONMENT_OVERRIDE' }
}

function Get-QaRuntimeConfigBlockers([string]$Repo,[string]$Site) {
    foreach ($dir in @($Repo,$Site)) {
        if (Test-Path -LiteralPath (Join-Path $dir '.npmrc') -ErrorAction Stop) {
            'PROJECT_NPMRC_PRESENT'
        }
        # Vite build defaults to production mode and loads these files even
        # when the child process inherits no VITE_* environment variables.
        foreach ($name in @('.env','.env.local','.env.production','.env.production.local')) {
            if (Test-Path -LiteralPath (Join-Path $dir $name) -ErrorAction Stop) {
                'PROJECT_DOTENV_PRESENT'
            }
        }
    }
    if (Test-Path -LiteralPath (Join-Path $Site 'npm-shrinkwrap.json') -ErrorAction Stop) {
        'UNAPPROVED_SHRINKWRAP_PRESENT'
    }
}

function Assert-QaRuntimeApproval($Runtime,[string]$Digest,[string]$Node,[string]$Npm) {
    if ($null -eq $Runtime -or $Digest -cnotmatch '^[a-f0-9]{64}$' -or $Runtime.Digest -cne $Digest -or
        $Runtime.NodeVersion -cne $Node -or $Runtime.NpmVersion -cne $Npm) {
        throw 'HOLD: approved runtime identity or static versions differ'
    }
}

function New-QaNpmSandbox {
    $local=[Environment]::GetFolderPath([Environment+SpecialFolder]::LocalApplicationData)
    if ([string]::IsNullOrWhiteSpace($local)) { throw 'HOLD: local app data unavailable' }
    $parent=Assert-PlainPath (Join-Path $local 'Temp')
    $root=Join-Path $parent ('kmc-qa-npm-recovery-'+[guid]::NewGuid().ToString('N'))
    if (Test-Path -LiteralPath $root) { throw 'HOLD: scratch collision' }
    [void][IO.Directory]::CreateDirectory($root)
    $null=Assert-PlainPath $root
    foreach ($dir in @('home','appdata','localappdata','temp','cache')) {
        [void][IO.Directory]::CreateDirectory((Join-Path $root $dir))
    }
    foreach ($name in @('user.npmrc','global.npmrc')) {
        $stream=[IO.File]::Open((Join-Path $root $name),[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
        $stream.Dispose()
    }
    return $root
}

function New-QaNodeStartInfo($Runtime,[string]$Scratch,[string]$Site,[string[]]$Arguments,[bool]$Capture,[string]$ApprovedImageRoot) {
    $windows=[Environment]::GetFolderPath([Environment+SpecialFolder]::Windows)
    $system=[Environment]::SystemDirectory
    $programFiles=[Environment]::GetFolderPath([Environment+SpecialFolder]::ProgramFiles)
    $cmd=Assert-PlainPath (Join-Path $system 'cmd.exe')
    $psi=[Diagnostics.ProcessStartInfo]::new()
    $psi.FileName=$Runtime.NodeFile
    $psi.WorkingDirectory=$Site
    $psi.UseShellExecute=$false
    $psi.RedirectStandardOutput=$Capture
    $psi.RedirectStandardError=$Capture
    $psi.Environment.Clear()
    # Allowlist only; npm's lifecycle scripts inherit this controlled context.
    $values=@{
        SystemRoot=$windows; windir=$windows; SystemDrive=([IO.Path]::GetPathRoot($windows).TrimEnd('\'))
        ProgramFiles=$programFiles; ComSpec=$cmd; Path=($Runtime.Root+';'+$system+';'+$windows)
        PATHEXT='.COM;.EXE;.BAT;.CMD'; NoDefaultCurrentDirectoryInExePath='1'
        USERPROFILE=(Join-Path $Scratch 'home'); HOME=(Join-Path $Scratch 'home')
        APPDATA=(Join-Path $Scratch 'appdata'); LOCALAPPDATA=(Join-Path $Scratch 'localappdata')
        TEMP=(Join-Path $Scratch 'temp'); TMP=(Join-Path $Scratch 'temp')
        NPM_CONFIG_USERCONFIG=(Join-Path $Scratch 'user.npmrc')
        NPM_CONFIG_GLOBALCONFIG=(Join-Path $Scratch 'global.npmrc')
        NPM_CONFIG_CACHE=(Join-Path $Scratch 'cache')
        NPM_CONFIG_SCRIPT_SHELL=$cmd; NPM_CONFIG_GLOBAL='false'
        NPM_CONFIG_REGISTRY='https://registry.npmjs.org/'; NPM_CONFIG_STRICT_SSL='true'
        NPM_CONFIG_AUDIT='false'; NPM_CONFIG_FUND='false'
    }
    foreach ($name in $values.Keys) { $psi.Environment[$name]=[string]$values[$name] }
    if (-not [string]::IsNullOrWhiteSpace($ApprovedImageRoot)) {
        $psi.Environment['PROJECT_IMAGE_ROOT']=$ApprovedImageRoot
    }
    foreach ($arg in $Arguments) { [void]$psi.ArgumentList.Add($arg) }
    return $psi
}

function Invoke-QaControlledNode($Runtime,[string]$Scratch,[string]$Site,[string[]]$Arguments,[string]$Label,[bool]$Capture=$false,[string]$ApprovedImageRoot) {
    $psi=New-QaNodeStartInfo $Runtime $Scratch $Site $Arguments $Capture $ApprovedImageRoot
    $proc=[Diagnostics.Process]::Start($psi)
    try {
        if ($Capture) {
            $out=$proc.StandardOutput.ReadToEndAsync()
            $err=$proc.StandardError.ReadToEndAsync()
        }
        $proc.WaitForExit()
        if ($proc.ExitCode -ne 0) { throw "HOLD: $Label failed (exit $($proc.ExitCode))" }
        if ($Capture) {
            if (-not [string]::IsNullOrWhiteSpace($err.GetAwaiter().GetResult())) { throw "HOLD: unexpected $Label stderr" }
            return $out.GetAwaiter().GetResult().Trim()
        }
    } finally { $proc.Dispose() }
}

function Invoke-QaGit([string]$Repo, [string[]]$Arguments) {
    $programFiles=[Environment]::GetFolderPath([Environment+SpecialFolder]::ProgramFiles)
    $git = Join-Path $programFiles 'Git\cmd\git.exe'
    $null=Assert-PlainPath $git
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

# Reuse the two CI manifests as authority. No image transport is implemented here.
function New-QaImagePlan($Manifest,$Overlay) {
    if ($Manifest.schemaVersion -ne 1 -or $Manifest.repository -cne 'ozirix-dev/Reseptit' -or
        $Manifest.migrationBlocked -ne $false -or $Overlay.schema_version -ne 1 -or
        $Overlay.repository -cne 'ozirix-dev/Reseptit') { throw 'HOLD: image manifest identity or migration state' }
    $primary=@(foreach ($item in $Manifest.files) {
        if ($item.build -isnot [bool] -or $item.approved -isnot [bool] -or -not $item.approved) {
            throw 'HOLD: invalid image build or approval flag'
        }
        if ($item.build) {
            if ($item.role -cne 'production-source') { throw 'HOLD: unsupported image input role' }
            $item
        }
    })
    $overlays=@($Overlay.files)
    if ($primary.Count -eq 0 -or $overlays.Count -eq 0) { throw 'HOLD: empty image input manifest' }
    foreach ($item in $overlays) {
        if ($item.source -cne 'git-tracked' -or $item.approved -isnot [bool] -or -not $item.approved) {
            throw 'HOLD: unapproved image overlay'
        }
    }
    $entries=[System.Collections.Generic.Dictionary[string,object]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($item in ($primary + $overlays)) {
        $rel=[string]$item.path
        if ($rel -cnotmatch '^[a-z0-9][a-z0-9_/-]*\.webp$' -or $rel.Contains('//') -or
            ($rel -split '/' | Where-Object { $_ -match '^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)' })) {
            throw 'HOLD: unsafe image input path'
        }
        if (($item.bytes -isnot [int] -and $item.bytes -isnot [long]) -or $item.bytes -le 0 -or
            [string]$item.sha256 -cnotmatch '^[0-9a-f]{64}$') { throw 'HOLD: invalid image input size or hash' }
        if (-not $entries.TryAdd($rel.Replace('/','\'),$item)) { throw 'HOLD: duplicate image input path' }
    }
    return [pscustomobject]@{Entries=$entries;Count=$entries.Count}
}

function Get-QaImagePlan([string]$Repo,[string]$Head) {
    if ($Head -cnotmatch '^[0-9a-f]{40}$') { throw 'HOLD: invalid image manifest source revision' }
    # Read committed blobs, not checkout files subject to CRLF conversion.
    $primary=(Invoke-QaGit $Repo @('show',"${Head}:assets/images.manifest.json")) -join [char]10
    $overlay=(Invoke-QaGit $Repo @('show',"${Head}:assets/images.tracked-overlays.json")) -join [char]10
    $primaryData=ConvertFrom-Json -InputObject $primary -AsHashtable -Depth 100
    $overlayData=ConvertFrom-Json -InputObject $overlay -AsHashtable -Depth 100
    return (New-QaImagePlan $primaryData $overlayData)
}

function Get-QaImageRootCandidate([string]$Repo,[string]$Requested) {
    if ([string]::IsNullOrWhiteSpace($Requested)) { return (Join-Path $Repo 'kuvat') }
    if (-not [IO.Path]::IsPathFullyQualified($Requested)) { throw 'HOLD: absolute image root required' }
    $full=[IO.Path]::GetFullPath($Requested).TrimEnd('\')
    $local=Join-Path $Repo 'kuvat'
    if ([string]::Equals($full,$local,[StringComparison]::OrdinalIgnoreCase)) { return $full }
    # Only the existing isolated KMC restoration layout is accepted.
    if ($full -notmatch '\AD:\\Projects\\Staging\\KMC\\Recipavo-Images-Verified\\image-inputs-[a-z0-9_-]+\\images\z') {
        throw 'HOLD: image root outside approved KMC staging'
    }
    return $full
}

function Assert-QaVerifiedImageRoot([string]$Root,$Plan) {
    $rootPath=Assert-PlainPath $Root
    if (-not [IO.Directory]::Exists($rootPath)) { throw 'HOLD: image root unavailable' }
    Assert-PlainTree $rootPath
    $actual=@(Get-ChildItem -LiteralPath $rootPath -File -Recurse -Force -ErrorAction Stop)
    if ($actual.Count -ne $Plan.Count) { throw 'HOLD: image input file set differs from manifests' }
    foreach ($entry in $Plan.Entries.GetEnumerator()) {
        $file=Assert-PlainPath (Join-Path $rootPath $entry.Key)
        $item=Get-Item -LiteralPath $file -Force -ErrorAction Stop
        if ($item.PSIsContainer -or $item.Length -ne $entry.Value.bytes -or
            (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ine $entry.Value.sha256) {
            throw 'HOLD: image input size or SHA-256 mismatch'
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

# Compare full path tokens, not arbitrary substrings or process names.
# Normalization covers npm's .bin\..\vite shim and forward-slash spelling.
function Test-QaSitePath([string]$Path,[string]$SitePrefix) {
    if ([string]::IsNullOrWhiteSpace($Path)) { return $false }
    try {
        $value=$Path.Replace('/','\')
        if (-not [IO.Path]::IsPathFullyQualified($value)) { return $false }
        $full=[IO.Path]::GetFullPath($value).TrimEnd('\')
        return [string]::Equals($full,$SitePrefix.TrimEnd('\'),[StringComparison]::OrdinalIgnoreCase) -or
            $full.StartsWith($SitePrefix,[StringComparison]::OrdinalIgnoreCase)
    } catch { return $false }
}

function Get-QaProcessCandidates([object[]]$Processes,[string]$Site) {
    $prefix=[IO.Path]::GetFullPath($Site).TrimEnd('\') + '\'
    foreach ($p in $Processes) {
        $match=Test-QaSitePath ([string]$p.ExecutablePath) $prefix
        if (-not $match) {
            # Treat quoted arguments and unquoted whitespace-delimited tokens
            # separately. Never execute, expand or print the command line.
            foreach ($m in [regex]::Matches([string]$p.CommandLine,'"([^"]*)"|([^\s"]+)')) {
                $token=if ($m.Groups[1].Success) { $m.Groups[1].Value } else { $m.Groups[2].Value }
                if ($token -match '^--?[^=]+=') { $token=$token.Substring($token.IndexOf('=')+1) }
                if (Test-QaSitePath $token $prefix) { $match=$true; break }
            }
        }
        if ($match) { [pscustomobject]@{ProcessId=$p.ProcessId;CreationDate=$p.CreationDate;Name=$p.Name} }
    }
}

function Get-QaUnknownProcessCount([object[]]$Processes) {
    # Protected unrelated OS processes can hide metadata. Unknown identity
    # for the relevant runtimes is a blocker; native-file probes also cover
    # lockers that do not expose a site path in their command line.
    return @($Processes | Where-Object {
        $_.Name -in @('node.exe','workerd.exe','esbuild.exe','wrangler.exe','vite.exe','npm.exe') -and
        ([string]::IsNullOrWhiteSpace([string]$_.CommandLine) -or
         [string]::IsNullOrWhiteSpace([string]$_.ExecutablePath))
    }).Count
}

function Get-BindingState([string]$Path) {
    if (-not (Test-Path -LiteralPath $Path)) { return 'MISSING' }
    try {
        $null = Assert-PlainPath $Path
        $stream = [IO.File]::Open($Path,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::None)
        try { return 'EXCLUSIVE_READ_OK' } finally { $stream.Dispose() }
    } catch { return 'LOCKED_OR_UNREADABLE' }
}

# Inspect native binaries throughout the dependency tree without following
# reparse points. Enumeration or probe failure is never a clean result.
function Get-QaNativeLockState([string]$Site) {
    $checked=0; $blocked=0
    try {
        $root=Join-Path $Site 'node_modules'
        $null=Assert-PlainPath $Site
        if (-not (Test-Path -LiteralPath $root -ErrorAction Stop)) {
            return [pscustomobject]@{State='MISSING';Checked=0;Blocked=0}
        }
        $null=Assert-PlainPath $root
        if (-not [IO.Directory]::Exists($root)) { throw 'Dependency root is not a directory' }
        $pending=[System.Collections.Generic.Stack[string]]::new()
        $pending.Push($root)
        while ($pending.Count -gt 0) {
            foreach ($item in Get-ChildItem -LiteralPath ($pending.Pop()) -Force -ErrorAction Stop) {
                if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Redirected dependency path' }
                if ($item.PSIsContainer) { $pending.Push($item.FullName); continue }
                if ($item.Extension -notin @('.node','.exe')) { continue }
                $checked++
                if ((Get-BindingState $item.FullName) -ne 'EXCLUSIVE_READ_OK') { $blocked++ }
            }
        }
        $state=if ($blocked -eq 0) { 'EXCLUSIVE_READ_OK' } else { 'LOCKED_OR_UNREADABLE' }
        return [pscustomobject]@{State=$state;Checked=$checked;Blocked=$blocked}
    } catch {
        return [pscustomobject]@{State='LOCKED_OR_UNREADABLE';Checked=$checked;Blocked=($blocked+1)}
    }
}

function Get-RepairBlockers($Snapshot, $Diag, [string]$Head, [string]$Node, [string]$Npm, [bool]$Approved, [string]$RuntimeSha) {
    if (-not $Snapshot.OriginOK -or -not $Snapshot.TopLevelOK) { 'REPOSITORY_IDENTITY' }
    if ($Snapshot.Branch -cne 'main') { 'NOT_MAIN' }
    if ($Snapshot.DirtyCount -ne 0) { 'DIRTY_OR_UNKNOWN' }
    if ($Snapshot.HiddenTrackedCount -ne 0) { 'HIDDEN_TRACKED_FILES_OR_UNKNOWN' }
    if ($Head -cnotmatch '^[0-9a-f]{40}$' -or $Snapshot.Head -cne $Head) { 'EXPECTED_HEAD_REQUIRED_OR_MISMATCH' }
    if ($Node -cnotmatch '^v[0-9]+\.[0-9]+\.[0-9]+$' -or $Diag.Node -cne $Node) { 'EXPECTED_NODE_REQUIRED_OR_MISMATCH' }
    if ($Npm -cnotmatch '^[0-9]+\.[0-9]+\.[0-9]+$' -or $Diag.Npm -cne $Npm) { 'EXPECTED_NPM_REQUIRED_OR_MISMATCH' }
    if (-not $Approved) { 'NPM_CI_APPROVAL_REQUIRED' }
    if (-not $Diag.RuntimeOK -or $RuntimeSha -cnotmatch '^[a-f0-9]{64}$' -or $Diag.RuntimeDigest -cne $RuntimeSha) { 'APPROVED_RUNTIME_REQUIRED_OR_MISMATCH' }
    if (-not $Diag.RuntimeConfigOK) { 'RUNTIME_CONFIGURATION_BLOCKED' }
    if (-not $Diag.ProcessScanOK -or $Diag.UnknownProcessCount -gt 0 -or $Diag.QaProcessCount -gt 0) { 'PREVIEW_OR_PROCESS_IDENTITY_UNCERTAIN' }
    if ($Diag.NativeLockState -notin @('MISSING','EXCLUSIVE_READ_OK')) { 'NATIVE_DEPENDENCY_LOCKED_OR_UNREADABLE' }
    if (-not $Diag.LockfileOK) { 'PACKAGE_LOCK_MISSING_OR_UNREADABLE' }
    if (-not $Diag.ImageInputsOK) { 'VERIFIED_IMAGE_INPUTS_REQUIRED' }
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

function Assert-Test([bool]$Condition,[string]$Name) {
    if (-not $Condition) { throw "SELFTEST FAILED: $Name" }
}

if ($SelfTest) {
    if ($Mode -ne 'Inspect' -or $ApproveNpmCi) { throw 'SelfTest cannot be combined with Repair' }
    $siteFixture = 'D:\Projects\Staging\KMC\Reseptit-QA\site'
    $viteFixture = Join-Path $siteFixture 'node_modules\vite\bin\vite.js'
    $shimFixture=Join-Path $siteFixture 'node_modules\.bin\\..\vite\bin\vite.js'
    $workerFixture=Join-Path $siteFixture 'node_modules\@cloudflare\workerd-windows-64\bin\workerd.exe'
    $processes = @(
        [pscustomobject]@{Name='node.exe';ExecutablePath='C:\node.exe';CommandLine='"C:\node.exe" "'+$viteFixture+'" preview';ProcessId=101;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='node.exe';ExecutablePath='C:\node.exe';CommandLine='"C:\node.exe" "'+$viteFixture.Replace('Reseptit-QA','Reseptit-QA-other')+'" preview';ProcessId=102;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='node.exe';ExecutablePath='C:\node.exe';CommandLine='node D:\Projects\Products\Reseptit-Active\site\node_modules\vite\bin\vite.js preview';ProcessId=103;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='node.exe';ExecutablePath='C:\node.exe';CommandLine='node D:\Projects\Products\Reseptit\site\node_modules\vite\bin\vite.js preview';ProcessId=104;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='node.exe';ExecutablePath='C:\node.exe';CommandLine='node "'+$viteFixture+'" build';ProcessId=105;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='node.exe';ExecutablePath='C:\node.exe';CommandLine='node "'+$shimFixture+'" preview';ProcessId=106;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='workerd.exe';ExecutablePath=$workerFixture;CommandLine='workerd serve';ProcessId=107;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='esbuild.exe';ExecutablePath='C:\esbuild.exe';CommandLine='esbuild "'+(Join-Path $siteFixture 'node_modules\@esbuild\win32-x64\esbuild.exe')+'"';ProcessId=108;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='other.exe';ExecutablePath='C:\other.exe';CommandLine='other --prefix="'+$siteFixture.Replace('\','/')+'"';ProcessId=109;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='workerd.exe';ExecutablePath=$null;CommandLine=$null;ProcessId=110;CreationDate=[datetime]::UtcNow},
        [pscustomobject]@{Name='system.exe';ExecutablePath=$null;CommandLine=$null;ProcessId=111;CreationDate=[datetime]::UtcNow}
    )
    $found = @(Get-QaProcessCandidates $processes $siteFixture)
    Assert-Test (($found.ProcessId -join ',') -ceq '101,105,106,107,108,109') 'QA direct, shim, build, workerd, esbuild and path tokens; Active/Legacy/suffix excluded'
    Assert-Test ((Get-QaUnknownProcessCount $processes) -eq 1) 'unknown relevant runtime blocks'
    Assert-Test (@(Get-QaProcessCandidates @() $siteFixture).Count -eq 0) 'no match'
    $caught = $false
    try { $null = Assert-QaRoot 'D:\Projects\Products\Reseptit-Active' } catch { $caught=$true }
    Assert-Test $caught 'wrong path refused'
    $fixtureHead = 'a' * 40
    $fixtureRuntimeSha = 'c' * 64
    $snap = [pscustomobject]@{OriginOK=$true;TopLevelOK=$true;Branch='main';Head=$fixtureHead;DirtyCount=0;HiddenTrackedCount=0}
    $diag = [pscustomobject]@{Node='v22.1.0';Npm='10.1.0';ProcessScanOK=$true;UnknownProcessCount=0;QaProcessCount=0;NativeLockState='MISSING';LockfileOK=$true;ImageInputsOK=$true;RuntimeOK=$true;RuntimeConfigOK=$true;RuntimeDigest=$fixtureRuntimeSha}
    Assert-Test (@(Get-RepairBlockers $snap $diag $fixtureHead 'v22.1.0' '10.1.0' $true $fixtureRuntimeSha).Count -eq 0) 'clean repair gates'
    foreach ($case in @(
        @{Field='OriginOK';Value=$false;Code='REPOSITORY_IDENTITY'},
        @{Field='Branch';Value='other';Code='NOT_MAIN'},
        @{Field='DirtyCount';Value=1;Code='DIRTY_OR_UNKNOWN'},
        @{Field='HiddenTrackedCount';Value=1;Code='HIDDEN_TRACKED_FILES_OR_UNKNOWN'}
    )) {
        $old=$snap.($case.Field); $snap.($case.Field)=$case.Value
        Assert-Test (@(Get-RepairBlockers $snap $diag $fixtureHead 'v22.1.0' '10.1.0' $true $fixtureRuntimeSha) -contains $case.Code) $case.Code
        $snap.($case.Field)=$old
    }
    foreach ($case in @(
        @{Field='QaProcessCount';Value=1;Code='PREVIEW_OR_PROCESS_IDENTITY_UNCERTAIN'},
        @{Field='UnknownProcessCount';Value=1;Code='PREVIEW_OR_PROCESS_IDENTITY_UNCERTAIN'},
        @{Field='NativeLockState';Value='LOCKED_OR_UNREADABLE';Code='NATIVE_DEPENDENCY_LOCKED_OR_UNREADABLE'},
        @{Field='LockfileOK';Value=$false;Code='PACKAGE_LOCK_MISSING_OR_UNREADABLE'},
        @{Field='ImageInputsOK';Value=$false;Code='VERIFIED_IMAGE_INPUTS_REQUIRED'},
        @{Field='RuntimeOK';Value=$false;Code='APPROVED_RUNTIME_REQUIRED_OR_MISMATCH'},
        @{Field='RuntimeConfigOK';Value=$false;Code='RUNTIME_CONFIGURATION_BLOCKED'}
    )) {
        $old=$diag.($case.Field); $diag.($case.Field)=$case.Value
        Assert-Test (@(Get-RepairBlockers $snap $diag $fixtureHead 'v22.1.0' '10.1.0' $true $fixtureRuntimeSha) -contains $case.Code) $case.Code
        $diag.($case.Field)=$old
    }
    Assert-Test (@(Get-RepairBlockers $snap $diag ('b'*40) 'v22.2.0' '10.2.0' $false $fixtureRuntimeSha).Count -eq 4) 'explicit HEAD, versions and approval'
    Assert-Test (@(Get-RepairBlockers $snap $diag $fixtureHead 'v22.1.0' '10.1.0' $true ('d'*64)) -contains 'APPROVED_RUNTIME_REQUIRED_OR_MISMATCH') 'runtime digest mismatch blocks'
    foreach ($name in @('NODE_OPTIONS','node_path','npm_config_script_shell','NPM_CONFIG_USERCONFIG','HTTPS_PROXY','SSL_CERT_FILE')) {
        Assert-Test (@(Get-QaRuntimeEnvironmentBlockers @($name)) -contains 'RUNTIME_ENVIRONMENT_OVERRIDE') "ambient override blocked: $name"
    }
    Assert-Test (@(Get-QaRuntimeEnvironmentBlockers @('Path','USERNAME')).Count -eq 0) 'ordinary ambient names not blockers'
    $fixtureRuntime=[pscustomobject]@{Root=$siteFixture;NodeFile=(Join-Path $siteFixture 'node.exe');NpmCli=(Join-Path $siteFixture 'npm-cli.js');NodeVersion='v22.1.0';NpmVersion='10.1.0';Digest=$fixtureRuntimeSha}
    Assert-QaRuntimeApproval $fixtureRuntime $fixtureRuntimeSha 'v22.1.0' '10.1.0'
    $caught=$false
    try { Assert-QaRuntimeApproval $fixtureRuntime ('d'*64) 'v22.1.0' '10.1.0' } catch { $caught=$true }
    Assert-Test $caught 'wrong runtime denied before child construction'
    $psi=New-QaNodeStartInfo $fixtureRuntime $siteFixture $siteFixture @('--version') $true
    Assert-Test ($psi.FileName -ceq $fixtureRuntime.NodeFile -and -not $psi.UseShellExecute) 'no PATH lookup or shell for Node'
    Assert-Test (-not $psi.Environment.ContainsKey('PROJECT_IMAGE_ROOT') -and
        -not $psi.Environment.ContainsKey('NODE_OPTIONS') -and -not $psi.Environment.ContainsKey('NODE_PATH') -and
        -not $psi.Environment.ContainsKey('RECIPE_SOURCE_ROOT') -and -not $psi.Environment.ContainsKey('VITE_RECIPAVO_BOOK_ENABLED') -and
        $psi.Environment['NPM_CONFIG_USERCONFIG'] -ceq (Join-Path $siteFixture 'user.npmrc') -and
        $psi.Environment['NPM_CONFIG_GLOBALCONFIG'] -ceq (Join-Path $siteFixture 'global.npmrc') -and
        $psi.Environment['NPM_CONFIG_SCRIPT_SHELL'] -ceq (Join-Path ([Environment]::SystemDirectory) 'cmd.exe')) 'controlled child config'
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
    # Real file-sharing regressions, including a non-Rolldown native addon.
    $lockFixture=Join-Path ([IO.Path]::GetTempPath()) ('kmc-native-lock-'+[guid]::NewGuid().ToString('N'))
    [void][IO.Directory]::CreateDirectory($lockFixture)
    try {
        Assert-Test ((Get-QaNativeLockState $lockFixture).State -ceq 'MISSING') 'absent dependency tree'
        $nativeDir=Join-Path $lockFixture 'node_modules\fixture\bin'
        [void][IO.Directory]::CreateDirectory($nativeDir)
        $worker=Join-Path $nativeDir 'workerd.exe'
        $addon=Join-Path $nativeDir 'other.node'
        [IO.File]::WriteAllText($worker,'fixture, never executed')
        [IO.File]::WriteAllText($addon,'fixture, never executed')
        foreach ($file in @($worker,$addon)) {
            $stream=[IO.File]::Open($file,[IO.FileMode]::Open,[IO.FileAccess]::ReadWrite,[IO.FileShare]::None)
            try {
                $evidence=Get-QaNativeLockState $lockFixture
                Assert-Test ($evidence.State -ceq 'LOCKED_OR_UNREADABLE' -and $evidence.Checked -eq 2 -and $evidence.Blocked -eq 1) 'locked dependency binary blocks'
            } finally { $stream.Dispose() }
        }
        $evidence=Get-QaNativeLockState $lockFixture
        Assert-Test ($evidence.State -ceq 'EXCLUSIVE_READ_OK' -and $evidence.Checked -eq 2 -and $evidence.Blocked -eq 0) 'released dependency binaries'
    } finally { Remove-Item -LiteralPath $lockFixture -Recurse -Force -ErrorAction Stop }
    # Exercise the real read-only Git snapshot against a disposable local clone-shaped repo.
    $fixtureRepo=[IO.Path]::Combine([IO.Path]::GetTempPath(),('kmc-qa-git-'+[guid]::NewGuid().ToString('N')))
    [void][IO.Directory]::CreateDirectory($fixtureRepo)
    try {
        $null=Invoke-QaGit $fixtureRepo @('init','-q','-b','main')
        $runtimeFixture=Join-Path $fixtureRepo 'runtime-fixture'
        [void][IO.Directory]::CreateDirectory($runtimeFixture)
        [IO.File]::WriteAllText((Join-Path $runtimeFixture 'node.exe'),'fixture only, never executed')
        [IO.File]::WriteAllText((Join-Path $runtimeFixture 'npm-cli.js'),'fixture only')
        $digest1=Get-PlainTreeDigest $runtimeFixture
        Assert-Test ($digest1 -cmatch '^[a-f0-9]{64}$' -and (Get-PlainTreeDigest $runtimeFixture) -ceq $digest1) 'stable runtime tree digest'
        [IO.File]::WriteAllText((Join-Path $runtimeFixture 'npm-cli.js'),'changed fixture')
        Assert-Test ((Get-PlainTreeDigest $runtimeFixture) -cne $digest1) 'runtime module change invalidates digest'
        [IO.File]::WriteAllText((Join-Path $runtimeFixture '.npmrc'),'script-shell=unapproved.exe')
        Assert-Test (@(Get-QaRuntimeConfigBlockers $fixtureRepo $runtimeFixture) -contains 'PROJECT_NPMRC_PRESENT') 'project npmrc refused'
        [IO.File]::WriteAllText((Join-Path $runtimeFixture 'npm-shrinkwrap.json'),'{}')
        Assert-Test (@(Get-QaRuntimeConfigBlockers $fixtureRepo $runtimeFixture) -contains 'UNAPPROVED_SHRINKWRAP_PRESENT') 'shrinkwrap refused'
        foreach ($dir in @($fixtureRepo,$runtimeFixture)) {
            foreach ($name in @('.env','.env.local','.env.production','.env.production.local')) {
                $dotenv=Join-Path $dir $name
                [IO.File]::WriteAllText($dotenv,'VITE_RECIPAVO_BOOK_ENABLED=true')
                Assert-Test (@(Get-QaRuntimeConfigBlockers $fixtureRepo $runtimeFixture) -contains 'PROJECT_DOTENV_PRESENT') "dotenv refused: $name"
                [IO.File]::Delete($dotenv)
            }
        }
        [IO.File]::WriteAllText((Join-Path $runtimeFixture '.env.example'),'example only')
        Assert-Test (@(Get-QaRuntimeConfigBlockers $fixtureRepo $runtimeFixture) -notcontains 'PROJECT_DOTENV_PRESENT') 'example dotenv is not loaded by Vite'
        Remove-Item -LiteralPath $runtimeFixture -Recurse -Force -ErrorAction Stop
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
            Assert-Test (@(Get-RepairBlockers $hidden $diag $hidden.Head 'v22.1.0' '10.1.0' $true $fixtureRuntimeSha) -contains 'HIDDEN_TRACKED_FILES_OR_UNKNOWN') "repair blocks hidden tracked file: $flag"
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

        # Disposable fixture: manifest approval, exact file set and real SHA-256.
        $fixtureImages=Join-Path $fixtureRepo 'image-input-fixture'
        $imgDir=Join-Path $fixtureImages 'aamupalat'
        [void][IO.Directory]::CreateDirectory($imgDir)
        $imgA=Join-Path $imgDir 'a.webp'; $imgB=Join-Path $imgDir 'b.webp'
        [IO.File]::WriteAllText($imgA,'a fixture')
        [IO.File]::WriteAllText($imgB,'b fixture')
        $entryA=@{path='aamupalat/a.webp';approved=$true;build=$true;role='production-source';
            bytes=(Get-Item -LiteralPath $imgA).Length;sha256=(Get-FileHash -LiteralPath $imgA -Algorithm SHA256).Hash.ToLowerInvariant()}
        $entryB=@{path='aamupalat/b.webp';approved=$true;source='git-tracked';
            bytes=(Get-Item -LiteralPath $imgB).Length;sha256=(Get-FileHash -LiteralPath $imgB -Algorithm SHA256).Hash.ToLowerInvariant()}
        $primary=@{schemaVersion=1;repository='ozirix-dev/Reseptit';migrationBlocked=$false;files=@($entryA)}
        $overlay=@{schema_version=1;repository='ozirix-dev/Reseptit';files=@($entryB)}
        $assets=Join-Path $fixtureRepo 'assets'
        [void][IO.Directory]::CreateDirectory($assets)
        $primaryFile=Join-Path $assets 'images.manifest.json'
        [IO.File]::WriteAllText($primaryFile,($primary | ConvertTo-Json -Depth 10))
        [IO.File]::WriteAllText((Join-Path $assets 'images.tracked-overlays.json'),($overlay | ConvertTo-Json -Depth 10))
        $null=Invoke-QaGit $fixtureRepo @('add','--','assets/images.manifest.json','assets/images.tracked-overlays.json')
        $null=Invoke-QaGit $fixtureRepo @('-c','user.name=KMC fixture','-c','user.email=kmc@example.invalid','-c','commit.gpgsign=false','commit','-qm','image fixture')
        $manifestHead=Get-SingleLine (Invoke-QaGit $fixtureRepo @('rev-parse','HEAD')) 'fixture HEAD'
        [IO.File]::WriteAllText($primaryFile,'local changed manifest, must not be used')
        $plan=Get-QaImagePlan $fixtureRepo $manifestHead
        Assert-QaVerifiedImageRoot $fixtureImages $plan
        Assert-Test ($plan.Count -eq 2) 'exact two committed image manifests, checkout alteration ignored'
        foreach ($kind in @('changed','missing','extra')) {
            switch ($kind) {
                'changed' { [IO.File]::WriteAllText($imgA,'z fixture') }
                'missing' { [IO.File]::Move($imgA,(Join-Path $fixtureRepo 'fixture-hold.webp')) }
                'extra' { [IO.File]::WriteAllText((Join-Path $imgDir 'extra.webp'),'fixture') }
            }
            $caught=$false
            try { Assert-QaVerifiedImageRoot $fixtureImages $plan } catch { $caught=$true }
            Assert-Test $caught "image gate rejects $kind"
            switch ($kind) {
                'changed' { [IO.File]::WriteAllText($imgA,'a fixture') }
                'missing' { [IO.File]::Move((Join-Path $fixtureRepo 'fixture-hold.webp'),$imgA) }
                'extra' { [IO.File]::Delete((Join-Path $imgDir 'extra.webp')) }
            }
        }
        $oldPath=$entryB.path
        foreach ($bad in @('aamupalat/a.webp','../escape.webp','aamupalat//b.webp','nul.webp')) {
            $entryB.path=$bad
            $caught=$false
            try { $null=New-QaImagePlan $primary $overlay } catch { $caught=$true }
            Assert-Test $caught 'duplicate or unsafe image path rejected'
        }
        $entryB.path=$oldPath
        $entryB.approved=$false
        $caught=$false
        try { $null=New-QaImagePlan $primary $overlay } catch { $caught=$true }
        Assert-Test $caught 'unapproved image rejected'
        $entryB.approved=$true
        $allowedRoot='D:\Projects\Staging\KMC\Recipavo-Images-Verified\image-inputs-fixture\images'
        Assert-Test ((Get-QaImageRootCandidate 'D:\Projects\Staging\KMC\Reseptit-QA' $allowedRoot) -ceq $allowedRoot) 'isolated image root accepted'
        foreach ($badRoot in @('D:\Projects\Products\Reseptit-Active\kuvat','D:\Projects\Staging\KMC\Reseptit-QA\site\public\kuvat','relative\images')) {
            $caught=$false
            try { $null=Get-QaImageRootCandidate 'D:\Projects\Staging\KMC\Reseptit-QA' $badRoot } catch { $caught=$true }
            Assert-Test $caught 'unapproved image root rejected'
        }

        # Real controlled npm process, restricted to a dependency-free,
        # disposable offline fixture. PATH discovery is test-only; the actual
        # Repair path still requires the approved standard runtime digest.
        $testNode=(Get-Command node.exe -CommandType Application -ErrorAction Stop).Source
        $testNode=Assert-PlainPath $testNode
        $testRoot=Split-Path -Parent $testNode
        $testCli=Assert-PlainPath (Join-Path $testRoot 'node_modules\npm\bin\npm-cli.js')
        $testRuntime=[pscustomobject]@{Root=$testRoot;NodeFile=$testNode;NpmCli=$testCli}
        $testSite=Join-Path $fixtureRepo 'npm-child-site'
        $testScratch=Join-Path $fixtureRepo 'npm-child-scratch'
        [void][IO.Directory]::CreateDirectory($testSite)
        [void][IO.Directory]::CreateDirectory($testScratch)
        foreach ($dir in @('home','appdata','localappdata','temp','cache')) {
            [void][IO.Directory]::CreateDirectory((Join-Path $testScratch $dir))
        }
        foreach ($name in @('user.npmrc','global.npmrc')) {
            [IO.File]::WriteAllText((Join-Path $testScratch $name),'')
        }
        [IO.File]::WriteAllText((Join-Path $testSite 'package.json'),
            '{"name":"kmc-offline-fixture","version":"1.0.0","private":true,"scripts":{"build":"node fixture-build.cjs"}}')
        [IO.File]::WriteAllText((Join-Path $testSite 'package-lock.json'),
            '{"name":"kmc-offline-fixture","version":"1.0.0","lockfileVersion":3,"requires":true,"packages":{"":{"name":"kmc-offline-fixture","version":"1.0.0"}}}')
        [IO.File]::WriteAllText((Join-Path $testSite 'fixture-build.cjs'),
            'if (process.env.NODE_OPTIONS !== undefined || process.env.VITE_RECIPAVO_BOOK_ENABLED !== undefined || process.env.PROJECT_IMAGE_ROOT !== require("node:path").resolve(process.cwd(),"..","image-input-fixture")) process.exit(19); require("node:fs").writeFileSync("build-marker.txt","controlled-child-ok");')
        $savedNodeOptions=[Environment]::GetEnvironmentVariable('NODE_OPTIONS','Process')
        $savedBookFlag=[Environment]::GetEnvironmentVariable('VITE_RECIPAVO_BOOK_ENABLED','Process')
        $savedImageRoot=[Environment]::GetEnvironmentVariable('PROJECT_IMAGE_ROOT','Process')
        try {
            [Environment]::SetEnvironmentVariable('NODE_OPTIONS','--kmc-invalid-fixture-option','Process')
            [Environment]::SetEnvironmentVariable('VITE_RECIPAVO_BOOK_ENABLED','true','Process')
            [Environment]::SetEnvironmentVariable('PROJECT_IMAGE_ROOT','C:\unapproved-images','Process')
            $installPsi=New-QaNodeStartInfo $testRuntime $testScratch $testSite @('ci') $false
            Assert-Test (-not $installPsi.Environment.ContainsKey('PROJECT_IMAGE_ROOT')) 'install does not inherit image root'
            $actual=Invoke-QaControlledNode $testRuntime $testScratch $testSite @('--version') 'fixture node version' $true
            Assert-Test ($actual -match '^v[0-9]+\.[0-9]+\.[0-9]+$') 'real controlled Node process'
            Invoke-QaControlledNode $testRuntime $testScratch $testSite @($testCli,'--prefix',$testSite,'ci','--offline','--no-fund','--no-audit') 'offline fixture npm ci'
            Invoke-QaControlledNode $testRuntime $testScratch $testSite @($testCli,'--prefix',$testSite,'run','build','--offline') 'offline fixture npm build' -ApprovedImageRoot $fixtureImages
            Assert-Test ([IO.File]::ReadAllText((Join-Path $testSite 'build-marker.txt')) -ceq 'controlled-child-ok') 'real npm lifecycle child and isolated environment'
        } finally {
            [Environment]::SetEnvironmentVariable('NODE_OPTIONS',$savedNodeOptions,'Process')
            [Environment]::SetEnvironmentVariable('VITE_RECIPAVO_BOOK_ENABLED',$savedBookFlag,'Process')
            [Environment]::SetEnvironmentVariable('PROJECT_IMAGE_ROOT',$savedImageRoot,'Process')
        }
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
$lockHash=$null
$packageHash=$null
try {
    $null=Assert-PlainPath $lockfile
    $null=Assert-PlainPath $package
    $lockHash=(Get-FileHash -LiteralPath $lockfile -Algorithm SHA256).Hash
    $packageHash=(Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash
} catch { Write-Host 'LOCKFILE_OR_PACKAGE=UNAVAILABLE' }
$nodeVersion='UNKNOWN'; $npmVersion='UNKNOWN'; $runtime=$null; $runtimeDigest='UNKNOWN'
try {
    $runtime=Get-QaRuntimeIdentity
    $nodeVersion=$runtime.NodeVersion; $npmVersion=$runtime.NpmVersion; $runtimeDigest=$runtime.Digest
    Write-Host "RUNTIME_ROOT=$($runtime.Root)"
} catch { Write-Host 'RUNTIME_IDENTITY=UNAVAILABLE_OR_UNSUPPORTED' }
$runtimeConfigBlockers=@(Get-QaRuntimeEnvironmentBlockers @([Environment]::GetEnvironmentVariables('Process').Keys)) +
    @(Get-QaRuntimeConfigBlockers $repo $site)
Write-Host "RUNTIME_STATIC_SHA256=$runtimeDigest"
Write-Host "RUNTIME_CONFIGURATION_BLOCKERS=$($runtimeConfigBlockers -join ',')"
Write-Host 'RUNTIME_VERSION_SOURCE=STATIC; no Node/npm executable invoked during Inspect'
$scanOK=$false; $unknown=0; $candidates=@()
try {
    $processes=@(Get-CimInstance Win32_Process -ErrorAction Stop)
    $unknown=Get-QaUnknownProcessCount $processes
    $candidates=@(Get-QaProcessCandidates $processes $site)
    $scanOK=$true
} catch { Write-Host 'PROCESS_SCAN=UNAVAILABLE' }
foreach ($p in $candidates) { Write-Host "QA_PROCESS_CANDIDATE_PID=$($p.ProcessId) NAME=$($p.Name) CREATED=$($p.CreationDate)" }
$nativeLocks=Get-QaNativeLockState $site
$imageInputsOK=$false; $imagePlan=$null; $verifiedImageRoot=$null
try {
    $verifiedImageRoot=Get-QaImageRootCandidate $repo $ImageRoot
    $imagePlan=Get-QaImagePlan $repo $snapshot.Head
    Assert-QaVerifiedImageRoot $verifiedImageRoot $imagePlan
    $imageInputsOK=$true
    Write-Host "IMAGE_INPUTS=PASS COUNT=$($imagePlan.Count)"
} catch { Write-Host 'IMAGE_INPUTS=HOLD; root or committed manifests not verified' }
$diag=[pscustomobject]@{
    Node=$nodeVersion;Npm=$npmVersion;ProcessScanOK=$scanOK;UnknownProcessCount=$unknown
    QaProcessCount=$candidates.Count;NativeLockState=$nativeLocks.State
    NativeFilesChecked=$nativeLocks.Checked;NativeFilesBlocked=$nativeLocks.Blocked
    LockfileOK=($null -ne $lockHash -and $null -ne $packageHash)
    RuntimeOK=($null -ne $runtime);RuntimeDigest=$runtimeDigest;RuntimeConfigOK=($runtimeConfigBlockers.Count -eq 0)
    ImageInputsOK=$imageInputsOK
}
$diag | Format-List | Out-Host
$blockers=@(Get-RepairBlockers $snapshot $diag $ExpectedHead $ExpectedNodeVersion $ExpectedNpmVersion ([bool]$ApproveNpmCi) $ExpectedRuntimeSha256)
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
    Assert-QaVerifiedImageRoot $verifiedImageRoot $imagePlan
    $processes=@(Get-CimInstance Win32_Process -ErrorAction Stop)
    $nativeLocks=Get-QaNativeLockState $site
    if ((Get-QaUnknownProcessCount $processes) -gt 0 -or
        @(Get-QaProcessCandidates $processes $site).Count -gt 0 -or
        $nativeLocks.State -notin @('MISSING','EXCLUSIVE_READ_OK')) {
        throw 'HOLD: QA process or native dependency lock state changed; no process will be stopped'
    }
    $configBlockers=@(Get-QaRuntimeEnvironmentBlockers @([Environment]::GetEnvironmentVariables('Process').Keys)) +
        @(Get-QaRuntimeConfigBlockers $repo $site)
    if ($configBlockers.Count -ne 0) { throw "HOLD: $($configBlockers -join ',')" }
    $currentRuntime=Get-QaRuntimeIdentity
    Assert-QaRuntimeApproval $currentRuntime $ExpectedRuntimeSha256 $ExpectedNodeVersion $ExpectedNpmVersion
    return $currentRuntime
}
$session=[pscustomobject]@{Runtime=$null;Scratch=$null}
$result=Invoke-QANpmStages $site {
    $session.Runtime=Assert-QaRepairPreflight
    $session.Scratch=New-QaNpmSandbox
    Write-Host "REPAIR_SCRATCH=$($session.Scratch)"
    $nodeActual=Invoke-QaControlledNode $session.Runtime $session.Scratch $site @('--version') 'node version' $true
    $npmActual=Invoke-QaControlledNode $session.Runtime $session.Scratch $site @($session.Runtime.NpmCli,'--version') 'npm version' $true
    if ($nodeActual -cne $ExpectedNodeVersion -or $npmActual -cne $ExpectedNpmVersion) { throw 'HOLD: runtime version probe mismatch' }
    Invoke-QaControlledNode $session.Runtime $session.Scratch $site @($session.Runtime.NpmCli,'--prefix',$site,'ci','--no-fund','--no-audit') 'npm ci'
    Assert-QaRepairSnapshot
} {
    $session.Runtime=Assert-QaRepairPreflight
    # npm ci may have changed its scratch configuration. User/global config must
    # remain the empty files we created, with no redirection.
    foreach ($name in @('user.npmrc','global.npmrc')) {
        $configPath=Assert-PlainPath (Join-Path $session.Scratch $name)
        if ((Get-Item -LiteralPath $configPath -Force).Length -ne 0) { throw 'HOLD: isolated npm config changed' }
    }
    Invoke-QaControlledNode $session.Runtime $session.Scratch $site @($session.Runtime.NpmCli,'--prefix',$site,'run','build') 'npm run build' -ApprovedImageRoot $verifiedImageRoot
    Assert-QaVerifiedImageRoot $verifiedImageRoot $imagePlan
}
if ($result -eq 'PASS') {
    $after=Get-QaSnapshot $repo
    if (-not $after.OriginOK -or -not $after.TopLevelOK -or $after.Head -cne $ExpectedHead -or $after.Branch -cne 'main' -or
        $after.DirtyCount -ne 0 -or $after.HiddenTrackedCount -ne 0) { throw 'HOLD: Git identity or tracked/untracked state changed during Repair; no reset performed' }
    Write-Host "RESULT=PASS QA_HEAD=$($after.Head) POST_BUILD_DIRTY=$($after.DirtyCount)"
} else { Write-Host "RESULT=$result" }
