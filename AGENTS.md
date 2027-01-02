# Repository routing

- Recipe creation, drafts and recipe nutrition calculations belong to
  `ozirix-dev/Reseptit` (local **ACTIVE** checkout: `D:\Projects\Products\Reseptit-Active`).
- `D:\Projects\Products\Reseptit` is the **LEGACY** checkout: read-only anchor for
  historical worktrees. Do not reset, sync, or start new Codex/KMC work there.
- Before editing, committing or opening a recipe PR, verify `git remote get-url origin`.
  Do not infer repository identity from the Codex project label or current directory.
  Prefer KMC preflight (`Invoke-ReseptitKmcPreflight.ps1`) so ROLE is `ACTIVE` or
  `TASK_WORKTREE`, never `REJECT_LEGACY`.
- `ozirix-dev/Ravinto` is a separate repository. A Codex project named Reseptit
  may incorrectly point there; use the verified Active checkout or its worktree.
- Keep unfinished recipes as `status: draft` and follow the README and recipe schema.

## Mandatory task initialization — GitHub-first and KMC

- Before starting each new task or scheduled work cycle, read the current
  repository's [AGENTS.md on GitHub main](https://github.com/ozirix-dev/Reseptit/blob/main/AGENTS.md)
  and the canonical [Master AGENTS.md on GitHub main](https://github.com/ozirix-dev/Master/blob/main/AGENTS.md).
  Read applicable path-specific instructions and current task/PR decisions
  before changing files. Resolve and retain the actual revisions read; do not
  rely solely on cached instructions or conversation history. A local Master
  checkout may be used for working context but does not replace checking the
  current canonical policy.
- Use GitHub-native preflight as the primary route: repository identity, current
  main, open PRs and overlapping paths, actual owner and single writer, remote
  HEAD, PR stage, required CI, reviews and applicable HOLDs. Reuse unchanged
  evidence. Follow the repository write policy below. Do not introduce new MCP
  bridges or local workaround scripts. ChatGPT retains integration and release coordination.
- Apply **KMC — NO MANUAL DOWNLOAD** in all work: complete authorized work
  directly whenever possible. Do not require the user to download files in a
  browser, locate Downloads files or manually extract archives. When a genuine
  Windows-only operation remains, use the common
  [no-manual-download skill](https://github.com/ozirix-dev/codex/tree/main/skills/local/no-manual-download)
  after its approved implementation is available and verified. Do not copy
  the receiver into this repository or build a parallel implementation.
- Prepare the reviewed work package and authorized HTTPS transfer, independently
  pin its SHA-256, and provide one PowerShell 7 command where possible for
  verified retrieval, safe extraction, authorized execution and validation.
  Execute code only with an explicitly reviewed entrypoint bound to the target
  repository, branch and HEAD. Never put secrets or signed transfer URLs in
  Git. Check completed stages first; resume safely or report ALREADY DONE
  without repeating side effects. Preserve local changes and synchronize a
  clean local main by fast-forward only after authorized integration; never
  reset or overwrite active work.
- If the required policy, shared skill or transfer is unavailable, state the
  specific limitation. Continue independent safe, authorized work; do not
  perform actions that depend on missing instructions or bypass a technical
  denial. Do not substitute manual downloads or an unverified launcher.
  A manual fallback would require a separate explicit user exception.
  A Draft PR is not proof of installed or adopted tooling.
- Preserve all project-specific safety, quality, privacy, nutrition/GK/F25,
  translation, image, CI, ownership and production release requirements.
  Record relevant policy revisions and material blockers in the existing task
  evidence, without adding a separate approval gate or per-task report.

## Repository writes and retired Repo Guard

Repo Guard was retired on 2026-12-17 under the
[canonical Master policy](https://github.com/ozirix-dev/Master/blob/831e23598095c784a3dadd0289ee6dff760f928e/AGENTS.md).
Do not invoke, install, restore or require it. The earlier suspension in
[PR #1087](https://github.com/ozirix-dev/Reseptit/pull/1087) and dated reviews,
approval records and reports are historical evidence, not current tool prerequisites.
This policy supersedes obsolete tool instructions in older linked plans and records.
Do not rewrite historical PASS/HOLD evidence or infer a new approval.
Preserve the frozen GK149 baseline verbatim, including older instructions and
scripts pinned by that baseline; the current policy overrides their obsolete
Repo Guard references without changing the historical files.

- Use the authorized GitHub connector, CLI or API within its existing permissions.
  Before writing, verify the repository and destination, current main and
  overlapping open PRs, the single branch owner/writer, remote HEAD and PR stage.
  Use the expected HEAD for branch updates and merging; read back remote state.
  Local changes use the verified Active/task worktree and Master worktree policy.
- Keep required CI, exact-HEAD/base independent review, branch protection,
  food safety, nutrition/GK/F25/translation/image approvals, user HOLD/PAUSE
  and protected production release gates. Master requires case-specific owner
  authorization for merge, production, publication and destructive deletion.
  A role, tool or green CI does not itself grant authority.
- Explicit access denial or a missing mandatory system approval stops that
  operation. Do not change tool or identity to bypass it. A retired tool is
  not a substitute for repository identity, one-writer coordination or CI.

## Autonomous Task Completion

- Follow the Autonomous Execution policy in the canonical Master AGENTS.md
  read during mandatory task initialization above. Continue safe, authorized
  implementation, review, testing
  and integration until the delegated objective is complete. A completed PR,
  test or report may be an intermediate checkpoint.
- Record blockers and continue independent, authorized work. Preserve the
  approved scope, required CI, branch and worktree ownership,
  F25/GK approvals and deployment boundaries.

## RECIPAVO-AUTONOMIA-V1

- The owner has authorized routine Recipavo development within the existing
  role, scope and ownership rules. Do not ask the user again for routine
  branch work, authorized writes, commits, pushes, PRs, tests, CI or reviews
  covered by the [standing decision](https://github.com/ozirix-dev/Reseptit/issues/969#issuecomment-7212803624).
- ChatGPT coordinates one main integration at a time and prepares routine Ready,
  merge and release decisions. A delegated ChatGPT or Codex operator executes
  authorized steps within the recorded authority and available tools.
  Obtain the owner's explicit case-specific authorization for merge, production
  and publication as required by Master; standing routine development authority
  does not grant those decisions. Only publish an approved revision through the
  existing release process.
  An explicit user HOLD or prohibition remains in force until its documented
  resolution. Read the current decision from the relevant PR or issue.
- Merge PRs as soon as the required reviews and CI pass for the exact HEAD
  and current base, the owner has explicitly authorized this merge, and all other
  merge gates are satisfied. Follow ChatGPT coordination and the repository
  write policy above.
- Prefer smaller production release batches. ChatGPT records the release
  decision for the exact revision under the owner's explicit case-specific
  authorization; do not ask the owner to repeat authorization already given
  for that exact action.
  Every production deployment still uses the protected release process.
  Any approval required by GitHub Environment must be granted by an authorized
  environment reviewer; a ChatGPT comment does not satisfy that technical gate.
- Keep repository identity, one writer per branch,
  risk-based independent review, revision-bound evidence, required CI,
  food safety, publication approvals and production verification. Reuse
  evidence for unchanged content and review material deltas. Verify both
  the content and the resulting Git blob if line endings are normalized.
- A mandatory system approval or denied technical gate still controls the
  operation. Stop the affected action and continue independent work.
  Do not switch tools, identities or execution routes to get around a denial.
  User decisions outside normal scope follow section 4 of the standing decision.
- GitHub holds decisions, ownership and queue status. ReportHub is a parallel
  view. If a work cycle is scheduled, carry this decision into its existing
  instructions and record any management-tool blocker in the work queue.

## ChatGPT and Codex — owner decision 2027-01-02

- Use two unnumbered project actor names: **ChatGPT** and **Codex**.
  Do not assign or ask for numbered Chat/Codex sessions. This replaces the
  previous numbered and temporary continuity arrangements for new work.
  Their [historical decision](docs/operations/recipavo-chat0-chat1-continuity-20261208.md)
  remains evidence, not an active model.
- ChatGPT normally handles planning, research, content, coordination and
  independent review; Codex normally handles technical implementation,
  tests and corrections. Either may perform authorized scoped work.
  ChatGPT coordinates one main integration at a time; Codex may execute
  delegated integration steps only within recorded authorization and all
  existing gates. Owner-only decisions under Master remain owner-only.
- Use the [shared feature delivery model](docs/architecture/recipavo-feature-delivery-model-v2.md)
  for impact-based review, evidence reuse and delivery states. Product,
  independent quality/security/privacy, content/nutrition/GK, engineering
  and UX/accessibility are competence areas, not separate numbered actors
  or mandatory handoff stages. Do not reactivate archived conversations.
- Identify the actual environment, task/PR, branch/worktree, scope and
  current writer. Exactly one writer owns each PR branch and worktree.
  A reviewer must be competent and independent of the reviewed work;
  changing an actor name or using another conversation alone does not make
  self-review independent.
- For new PRs use `[ChatGPT]` / `Työn omistaja: ChatGPT` or
  `[Codex]` / `Työn omistaja: Codex`; prefer `chatgpt/` or `codex/`
  respectively. A task identifier distinguishes concurrent assignments,
  not a session number. See the [ownership guide](docs/rinnakkaisten-chatien-omistajuus.md).
- Preserve existing PR titles, historical names, branches, evidence and
  actual write ownership (including earlier Chat-numbered and Kokki-Codex
  work). Do not rename, transfer, reopen or restart them automatically.
  If ownership genuinely changes, stop the old writer and record explicit
  handoff, receipt, scope and exact HEAD. Legacy metadata compatibility
  provides no authority to open new numbered work.
- Before writes, verify the intended repository, current main, open PRs,
  overlapping paths, exact remote HEAD and PR stage. Unexpected change or
  a writer conflict stops writes to that branch.
- Local Codex work keeps separate worktrees, branches and bounded paths.
  Follow the [Codex worktree guide](docs/rinnakkaiset-codex-ajot.md).
  Establish runtime, dependencies, data, image and test prerequisites;
  clean Git status alone does not establish generated output freshness.
- Exchange decisions and evidence in the existing PR/issue. Keep a single
  current description and link original revision-bound evidence. Report
  actual merged/deployed/enabled stages. A PR comment does not automatically
  start another conversation; only its recipient can acknowledge receipt.
- A message beginning with `#CODEX` is work traffic interpreted in context.
  It does not by itself authorize a new prompt, parallel work or GitHub
  mutation. Do not restart running work.
- All existing safety, privacy, independent review, CI, nutrition/GK/F25,
  translation, image and publication gates, HOLD/PAUSE and user decisions
  remain unchanged. An actor name does not grant authorization.

## Continuous Repository Hygiene

- Keep repository hygiene part of ongoing recipe, translation and feature
  development. Before a separate cleanup task, inspect the latest `main`,
  active PRs and file ownership. Coordinate with the existing owners.
- As part of each task, perform a read-only check for cleanup needs in the
  touched area, such as generated artifacts, temporary outputs and worktrees.
  Record findings outside the task scope for separate follow-up.
- Make cleanup changes in separate, narrowly scoped, auditable tasks.
  Preserve recipe data, F25 gates, GK evidence and history, nutrition
  calculations, existing approvals, and review and publication safeguards.
- A clean Git status alone never proves a worktree safe to remove. Check tracked,
  untracked and ignored files, locks, active use, open PRs and the relevant
  `main` ancestry. Missing or uncertain evidence means `KEEP`.
  `MANUAL_REVIEW` is a suggestion for separate verification and carries no
  deletion authority.
- Scheduled GitHub hygiene and local worktree inventories are **read-only**.
  Do not automatically delete branches/worktrees, use force deletion, rewrite
  history or clear caches containing uncertain local state. Any deletion needs
  separate explicit authorization, ownership checks and a guarded procedure.
  Follow the [worktree lifecycle](docs/worktree-lifecycle.md).
- CI optimizations must preserve the required `Recipe site / build`, tested-SHA
  verification, and applicable F25, GK, nutrition, translation and publication
  safeguards. Measure timings for equivalent check sets.

## Riskiperusteinen PR-katselmointi – yksi riittävä tarkistus

- Noudata [yhteisen mallin vaikutusluokkia](docs/architecture/recipavo-feature-delivery-model-v2.md#4-katselmoinnin-laajuus).
  Pieni dokumentti on kevyt vain, kun se ei muuta merkitystä, toimintaa,
  turvallisuutta, hyväksyntää tai julkaisua. Normatiivinen ohjemuutos kuuluu
  luokkaan C. Luokan ratkaisee todellinen vaikutus, ei tiedoston pääte.
- Yksi pätevä, tekijästä riippumaton arvio riittää tavalliseen muutokseen;
  lisäarvioita tarvitaan vain vaikutusalueiden mukaan. Arvio voi olla
  GitHub-katselmointi tai PR-kommentti, jossa näkyvät revisio, alue, näyttö,
  päätös ja löydökset. Botin ”no findings” tai vihreä CI ei yksin ole
  sisältökatselmointi. Laskentamuistiossa erottele laskun oikeellisuus
  ulkoisten lähteiden itsenäisestä varmentamisesta.
- ChatGPT käyttää kelvollista aiempaa arviota ja tarkistaa muuttuneen sisällön,
  riippuvuudet, HEAD/base-tilan ja nykyiset portit mallin luvun 6 mukaan.
  GitHubin vaatima muodollinen APPROVE tarvitaan, jos sääntö sitä vaatii;
  puuttuvaa vaatimusta ei lisätä omana hyväksyntäportaana.
- Ruokaturvallisuus-, allergeeni-, ravinto-, GI/GK-, F25-, karanteeni-,
  lähde-, käännös- ja julkaisu-/CI-porttien todelliset riippumattomat
  näyttö- ja hyväksyntävaatimukset säilyvät. Muutosta koskeva P0/P1,
  vanhentunut tarpeellinen näyttö tai ratkaisematon lähderistiriita pitää
  sitä edellyttävän vaiheen HOLDissa. FI-lähdekatselmoinnin erillinen
  riippumaton päätösvaatimus (#369) säilyy.
- Kirjaa yksi päätös ja jäljellä olevat HOLDit samaan PR:ään. Rajaa
  uusintatarkistus korjaukseen ja sen vaikutuksiin. Vaadittu nykyisen HEADin
  CI, GitHubin suojaukset ja sovellettavat julkaisuhyväksynnät säilyvät.

## Recipe review without an in-house test kitchen

- An in-house test kitchen is not available. Do **not** make the author's own
  physical cooking trial a blanket condition for publication. A recipe may
  advance on documented independent published preparation evidence, preferably
  a tested recipe by an identified cook/author, with quantities, ingredient
  states, timing and method independently cross-checked against food-safety
  guidance where relevant.
- Record the recipe author's/source's tested claim separately from Recipavo's
  editorial adaptation: **never** claim Recipavo prepared, tasted, weighed or
  laboratory-tested a dish without that evidence. Distinguish source-backed
  steps from newly invented proportions or changed cooking methods.
- A missing in-house test is **not by itself** a HOLD. Materially unsupported
  quantities, unsafe handling, unverified fermentation, incompatibility between
  method and source, or unsupported nutrition/GK remain HOLD; do not bypass
  quarantine, translation, image, evidence or protected release gates.
- For issue #404's five held drafts, follow the source-evidence review and
  explicit discrepancies in
  `docs/reviews/issue404-b-five-draft-recipes/source-review-without-kitchen.md`.

## Recipe translation quality

- Publish recipe translations after automated checks and a competent,
  author-independent ChatGPT or Codex comparison against the Finnish source pass,
  with no known material error.
- Require human review only if material safety or content uncertainty remains
  unresolved. Triage reported errors and correct them by risk.
- Review new published translations and refresh the review for substantive
  changes to either language file. Save the two semantic hashes, review date,
  reference and findings in `meta/kaannokset/codex-review-evidence.json`.
  The reference identifies the actual reviewer and evidence. Existing registry
  and field names remain compatible; a ChatGPT review is not Codex or human work.
- Start with unresolved P0/P1 findings and changed pairs. Use the existing
  review queue and continue from its recorded state.
- Record the checked scope and results. Follow the
  [translation review policy](docs/translation-review-policy.md) for checks,
  severity levels and feedback handling.
## Web/UI visual guidance

- Read [Reseptit UI and accessibility guidance](docs/ulkoasu-ja-kaytettavyys.md) before changing layout, typography, content hierarchy or site-wide visuals.
- Use the private `ozirix-dev/Ossi` web-design foundation as **background guidance**, not this project's source of truth; consult only relevant topics and do not copy Ossi research or assets into this public repository.
- Preserve the site's existing styling by default; fix observed issues with narrowly scoped changes. Check concurrent PR file ownership before starting.

## Named GI/GK batch work: laskeGK

- A user instruction `laskeGK N` (N = 1–30, default 10) selects the reusable
  project skill [`laske-gk`](.agents/skills/laske-gk/SKILL.md).
  In Codex, explicitly invoke it with `$laske-gk N`. The number is a maximum
  count of distinct current **original-recipe identities** to review in one
  batch, not a quota of numerical GK results or CI runs.
- Reuse current review queues and evidence, batch similar cases, test targeted
  changes locally before pushing, and update ReportHub once per completed
  stage. Resume from the owned branch/committed evidence after interruption.
- Keep all GK/F25/nutrition/history/review/translation controls and the
  existing one-writer-per-branch rule. A batch command never grants merge,
  deployment or ownership of another session's active PR.

## Data PR

- Data PR -tallennus noudattaa Masterin standardia: https://github.com/ozirix-dev/Master/blob/main/handbook/data-pr.md
