#Requires -Version 7
<#
.SYNOPSIS
  Shared path canonicalization and Legacy-tree rejection for KMC Reseptit tools.

.DESCRIPTION
  Dot-source from Ensure / Sync / New-worktree / Preflight.
  Rejects the Legacy root and every path under it using normalized component
  boundaries (not raw StartsWith prefix). Case-insensitive on Windows.
  Walks every existing path component and follows absolute or relative
  junction/symlink targets. Broken links, cycles, and unclear targets fail
  closed: with -AllowMissing the path is recorded as unresolved.
  Test-ReseptitPathIsLegacyTree and Test-ReseptitPathIsSameOrUnder treat an
  unresolved Candidate or an unresolved Root/LegacyPath as a boundary failure.
  A later successful resolution of a different path does not inherit that mark.
#>

Set-StrictMode -Version Latest

$script:ReseptitPathResolutionFailures = [System.Collections.Generic.HashSet[string]]::new(
    [System.StringComparer]::OrdinalIgnoreCase
)

function ConvertTo-ReseptitNormalizedPath {
    [CmdletBinding()]
    param([Parameter(Mandatory)][string] $Path)

    return ([System.IO.Path]::GetFullPath($Path)).TrimEnd('\')
}

function Test-ReseptitPathResolutionFailed {
    [CmdletBinding()]
    param([Parameter(Mandatory)][string] $Path)

    $normalized = ConvertTo-ReseptitNormalizedPath -Path $Path
    return $script:ReseptitPathResolutionFailures.Contains($normalized)
}

function Resolve-ReseptitLinkTargetPath {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $LinkFullName,
        [Parameter(Mandatory)][string] $RawTarget
    )

    $raw = $RawTarget.Trim()
    if ($raw.StartsWith('\\?\')) { $raw = $raw.Substring(4) }
    if ($raw.StartsWith('\??\')) { $raw = $raw.Substring(4) }
    if (-not [System.IO.Path]::IsPathRooted($raw)) {
        $parent = Split-Path -Parent $LinkFullName
        if ([string]::IsNullOrWhiteSpace($parent)) {
            throw "Relative link has no parent: $LinkFullName"
        }
        $raw = Join-Path $parent $raw
    }
    return ConvertTo-ReseptitNormalizedPath -Path $raw
}

function Get-ReseptitReparseTarget {
    [CmdletBinding()]
    param([Parameter(Mandatory)] $Item)

    $raw = $null
    try { $raw = $Item.LinkTarget } catch { $raw = $null }
    if ([string]::IsNullOrWhiteSpace([string]$raw)) {
        try {
            $targets = @($Item.Target)
            if ($targets.Count -gt 0 -and -not [string]::IsNullOrWhiteSpace([string]$targets[0])) {
                $raw = $targets[0]
            }
        } catch {
            $raw = $null
        }
    }
    if ([string]::IsNullOrWhiteSpace([string]$raw)) { return $null }
    return [string]$raw
}

function Resolve-ReseptitCanonicalPathCore {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $Path,
        [switch] $AllowMissing,
        [Parameter(Mandatory)][hashtable] $State
    )

    $full = [System.IO.Path]::GetFullPath($Path)
    $root = [System.IO.Path]::GetPathRoot($full)
    $relative = ''
    if ($full.Length -gt $root.Length) {
        $relative = $full.Substring($root.Length)
    }
    $parts = @()
    if (-not [string]::IsNullOrEmpty($relative)) {
        $parts = @($relative.Split('\', [System.StringSplitOptions]::RemoveEmptyEntries))
    }

    $cursor = $root
    for ($i = 0; $i -lt $parts.Count; $i++) {
        $State.Guard++
        if ($State.Guard -gt 32) {
            throw "Path resolution exceeded the link guard: $full"
        }

        $next = [System.IO.Path]::GetFullPath((Join-Path $cursor $parts[$i]))
        $item = $null
        try {
            $item = Get-Item -LiteralPath $next -Force -ErrorAction Stop
        } catch {
            $item = $null
        }

        if (-not $item) {
            if (-not $AllowMissing) {
                throw "Path does not exist: $full"
            }
            $built = $cursor
            for ($j = $i; $j -lt $parts.Count; $j++) {
                $built = Join-Path $built $parts[$j]
            }
            return ConvertTo-ReseptitNormalizedPath -Path $built
        }

        $linkType = ''
        try { $linkType = [string]$item.LinkType } catch { $linkType = '' }
        $rawTarget = Get-ReseptitReparseTarget -Item $item
        $isReparse = $linkType -in @('Junction', 'SymbolicLink')
        if ($isReparse -and [string]::IsNullOrWhiteSpace($rawTarget)) {
            throw "Unclear reparse target: $($item.FullName)"
        }
        if ($isReparse) {
            $linkKey = ConvertTo-ReseptitNormalizedPath -Path $item.FullName
            if (-not $State.Seen.Add($linkKey)) {
                throw "Path resolution cycle: $linkKey"
            }
            $targetFull = Resolve-ReseptitLinkTargetPath -LinkFullName $item.FullName -RawTarget $rawTarget
            if (-not (Test-Path -LiteralPath $targetFull)) {
                throw "Broken link target: $linkKey -> $targetFull"
            }
            $rejoined = $targetFull
            for ($j = $i + 1; $j -lt $parts.Count; $j++) {
                $rejoined = Join-Path $rejoined $parts[$j]
            }
            return Resolve-ReseptitCanonicalPathCore -Path $rejoined -AllowMissing:$AllowMissing -State $State
        }

        $cursor = [System.IO.Path]::GetFullPath($item.FullName)
    }

    return $cursor.TrimEnd('\')
}

function Get-ReseptitCanonicalPath {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $Path,
        [switch] $AllowMissing
    )

    if ([string]::IsNullOrWhiteSpace($Path)) {
        throw 'Path is empty.'
    }

    $normalizedInput = ConvertTo-ReseptitNormalizedPath -Path $Path
    try {
        $state = @{
            Guard = 0
            Seen  = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
        }
        $resolved = Resolve-ReseptitCanonicalPathCore -Path $normalizedInput -AllowMissing:$AllowMissing -State $state
        [void]$script:ReseptitPathResolutionFailures.Remove($normalizedInput)
        return $resolved
    } catch {
        if ($AllowMissing) {
            [void]$script:ReseptitPathResolutionFailures.Add($normalizedInput)
            return $normalizedInput
        }
        throw
    }
}

function Test-ReseptitPathEquals {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $Left,
        [Parameter(Mandatory)][string] $Right
    )
    return [string]::Equals($Left, $Right, [System.StringComparison]::OrdinalIgnoreCase)
}

function Test-ReseptitSuppliedPathUnclear {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $Original,
        [string] $Canonical
    )

    if (Test-ReseptitPathResolutionFailed -Path $Original) {
        return $true
    }
    if (-not [string]::IsNullOrWhiteSpace($Canonical) -and (Test-ReseptitPathResolutionFailed -Path $Canonical)) {
        return $true
    }
    return $false
}

function Test-ReseptitPathIsSameOrUnder {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $Candidate,
        [Parameter(Mandatory)][string] $Root
    )

    $candidateCanon = Get-ReseptitCanonicalPath -Path $Candidate -AllowMissing
    $rootCanon = Get-ReseptitCanonicalPath -Path $Root -AllowMissing
    if ((Test-ReseptitSuppliedPathUnclear -Original $Candidate -Canonical $candidateCanon) -or
        (Test-ReseptitSuppliedPathUnclear -Original $Root -Canonical $rootCanon)) {
        # An unresolved root must not become a raw string that misses the real tree.
        return $true
    }

    if (Test-ReseptitPathEquals -Left $candidateCanon -Right $rootCanon) {
        return $true
    }

    # Component boundary: require root + '\' (or '/') so Reseptit-Active is not
    # treated as under Reseptit.
    $prefix = $rootCanon.TrimEnd('\') + '\'
    return $candidateCanon.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase)
}

function Test-ReseptitPathIsLegacyTree {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $CandidatePath,
        [Parameter(Mandatory)][string] $LegacyPath
    )
    try {
        $candidateCanon = Get-ReseptitCanonicalPath -Path $CandidatePath -AllowMissing
        $legacyCanon = Get-ReseptitCanonicalPath -Path $LegacyPath -AllowMissing
        if ((Test-ReseptitSuppliedPathUnclear -Original $CandidatePath -Canonical $candidateCanon) -or
            (Test-ReseptitSuppliedPathUnclear -Original $LegacyPath -Canonical $legacyCanon)) {
            return $true
        }
        return (Test-ReseptitPathIsSameOrUnder -Candidate $candidateCanon -Root $legacyCanon)
    } catch {
        # Fail closed: ambiguous resolution is treated as Legacy conflict.
        return $true
    }
}

function Test-ReseptitPathResolutionClear {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $Path
    )
    try {
        $null = Get-ReseptitCanonicalPath -Path $Path -AllowMissing
        return -not (Test-ReseptitPathResolutionFailed -Path $Path)
    } catch {
        return $false
    }
}

function Get-ReseptitLegacyTreeHoldReason {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $CandidatePath,
        [Parameter(Mandatory)][string] $LegacyPath,
        [string] $Label = 'Path'
    )

    try {
        $candidateCanon = Get-ReseptitCanonicalPath -Path $CandidatePath -AllowMissing
        $legacyCanon = Get-ReseptitCanonicalPath -Path $LegacyPath -AllowMissing
        if ((Test-ReseptitSuppliedPathUnclear -Original $CandidatePath -Canonical $candidateCanon) -or
            (Test-ReseptitSuppliedPathUnclear -Original $LegacyPath -Canonical $legacyCanon)) {
            return "$Label path resolution is ambiguous or broken. Refusing."
        }
        if (Test-ReseptitPathEquals -Left $candidateCanon -Right $legacyCanon) {
            return "$Label is Legacy root ($legacyCanon). Refusing."
        }
        return "$Label is under Legacy root ($legacyCanon): $candidateCanon. Refusing."
    } catch {
        return "$Label path resolution is ambiguous or broken. Refusing."
    }
}
