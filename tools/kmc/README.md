# KMC — Reseptit ACTIVE bootstrap

GitHub-first local tooling for Recipavo / `ozirix-dev/Reseptit`.

## Paths

| Role | Path |
| --- | --- |
| ACTIVE | `D:\Projects\Products\Reseptit-Active` |
| LEGACY | `D:\Projects\Products\Reseptit` (read-only; do not reset/sync) |
| Scripts | `D:\Projects\Staging\KMC\` |

## Scripts

| Script | Purpose |
| --- | --- |
| `ReseptitPathSafety.ps1` | Shared Legacy-tree rejection (component boundary, case-insensitive, junction follow) |
| `Ensure-ReseptitActive.ps1` | Read-check or create independent Active clone. No fetch/pull. Rejects Legacy tree. `ALREADY_OK` / `CREATED` / `HOLD` |
| `Sync-ReseptitActive.ps1` | Explicit `fetch --no-prune origin` + `merge --ff-only` when clean. Rejects Legacy tree. `ALREADY_OK` / `SYNCED` / `HOLD` |
| `Invoke-ReseptitKmcPreflight.ps1` | Identity gate. ACTIVE root fail-closed on `main` + tip. `PASS`/`HOLD`, `ROLE=ACTIVE`/`TASK_WORKTREE`/`REJECT_LEGACY` |
| `New-ReseptitTaskWorktree.ps1` | Create task worktree from Active; refuses Legacy paths; fetch without prune |
| `Remove-ReseptitTaskWorktree.ps1` | Remove Active task worktree (`-ConfirmYes` required) |
| `Test-Ensure-ReseptitActive.ps1` | Isolated Ensure harness |
| `Test-Sync-ReseptitActive.ps1` | Isolated Sync harness |
| `Test-ReseptitKmcSafety.ps1` | Legacy / no-prune / ACTIVE feature-branch regressions |

## Typical chain

```powershell
pwsh -NoProfile -File D:\Projects\Staging\KMC\Ensure-ReseptitActive.ps1
pwsh -NoProfile -File D:\Projects\Staging\KMC\Sync-ReseptitActive.ps1
pwsh -NoProfile -File D:\Projects\Staging\KMC\Invoke-ReseptitKmcPreflight.ps1
```

## Deferred ports (not in phase 2)

### 2E — Legacy inventory

Read-only inventory of Legacy `git worktree list` (~178 entries): path, branch,
dirty, PR linkage → `KEEP` / `REVIEW` / `CANDIDATE`. No deletions without a
separate owner **Kyllä**. Does not block ChatGPT PR work on Active.

### 2F — Master generalization

Promote the same Ensure / Sync / Preflight pattern to other Products repos only
after the Reseptit pilot is stable. Out of scope for this phase.

## Ownership

- ChatGPT: PR, CI, release coordination on GitHub
- KMC: local Active identity, sync, and worktree helpers
- Codex: task branches / worktrees from Active only
