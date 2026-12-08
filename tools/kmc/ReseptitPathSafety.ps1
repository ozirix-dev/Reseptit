#Requires -Version 7
<#
.SYNOPSIS
  Shared path canonicalization and Legacy-tree rejection for KMC Reseptit tools.

.DESCRIPTION
  Dot-source from Ensure / Sync / New-worktree / Preflight.
  Rejects the Legacy root and every path under it using normalized component
  boundaries (not raw StartsWith prefix). Case-insensitive on Windows.
  When a path exists, follows junction/symlink targets to the final location.
#>

Set-StrictMode -Version Latest

function Get-ReseptitCanonicalPath {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $Path,
        [switch] $AllowMissing
    )

    if ([string]::IsNullOrWhiteSpace($Path)) {
        throw 'Path is empty.'
    }

    $full = [System.IO.Path]::GetFullPath($Path)

    if (-not (Test-Path -LiteralPath $full)) {
        if (-not $AllowMissing) {
            throw "Path does not exist: $full"
        }
        # Resolve as far as an existing ancestor, then append the remainder.
        $remainder = [System.Collections.Generic.List[string]]::new()
        $cursor = $full
        while ($cursor -and -not (Test-Path -LiteralPath $cursor)) {
            $remainder.Insert(0, (Split-Path -Leaf $cursor))
            $parent = Split-Path -Parent $cursor
            if (-not $parent -or $parent -eq $cursor) { break }
            $cursor = $parent
        }
        if ($cursor -and (Test-Path -LiteralPath $cursor)) {
            $resolvedAncestor = Get-ReseptitCanonicalPath -Path $cursor
            foreach ($part in $remainder) {
                $resolvedAncestor = [System.IO.Path]::GetFullPath((Join-Path $resolvedAncestor $part))
            }
            return $resolvedAncestor.TrimEnd('\')
        }
        return $full.TrimEnd('\')
    }

    $current = Get-Item -LiteralPath $full -Force
    $guard = 0
    while ($guard -lt 32) {
        $guard++
        $linkTarget = $null
        try { $linkTarget = $current.LinkTarget } catch { $linkTarget = $null }
        if ([string]::IsNullOrWhiteSpace($linkTarget)) { break }

        $targetPath = "$linkTarget"
        if (-not [System.IO.Path]::IsPathRooted($targetPath)) {
            $baseDir = if ($current.PSIsContainer) { $current.FullName } else { Split-Path -Parent $current.FullName }
            $targetPath = Join-Path $baseDir $targetPath
        }
        $targetFull = [System.IO.Path]::GetFullPath($targetPath)
        if (-not (Test-Path -LiteralPath $targetFull)) { break }
        $current = Get-Item -LiteralPath $targetFull -Force
    }

    return ([System.IO.Path]::GetFullPath($current.FullName)).TrimEnd('\')
}

function Test-ReseptitPathEquals {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $Left,
        [Parameter(Mandatory)][string] $Right
    )
    return [string]::Equals($Left, $Right, [System.StringComparison]::OrdinalIgnoreCase)
}

function Test-ReseptitPathIsSameOrUnder {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string] $Candidate,
        [Parameter(Mandatory)][string] $Root
    )

    $candidateCanon = Get-ReseptitCanonicalPath -Path $Candidate -AllowMissing
    $rootCanon = Get-ReseptitCanonicalPath -Path $Root -AllowMissing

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
        return (Test-ReseptitPathIsSameOrUnder -Candidate $CandidatePath -Root $LegacyPath)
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
        return $true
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

    $candidateCanon = Get-ReseptitCanonicalPath -Path $CandidatePath -AllowMissing
    $legacyCanon = Get-ReseptitCanonicalPath -Path $LegacyPath -AllowMissing
    if (Test-ReseptitPathEquals -Left $candidateCanon -Right $legacyCanon) {
        return "$Label is Legacy root ($legacyCanon). Refusing."
    }
    return "$Label is under Legacy root ($legacyCanon): $candidateCanon. Refusing."
}
