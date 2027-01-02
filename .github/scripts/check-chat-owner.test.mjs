import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { checkChatOwner, LEGACY_LAST_PR } from "./check-chat-owner.mjs";

const pr = (number, title, body, ref) => ({
  number, title, body, head: { ref },
});

test("Chat 1, Chat 12 and Chat 100 all pass the same ownership rules", () => {
  for (const n of [1, 12, 100]) {
    const result = checkChatOwner(pr(792, "[Chat " + n + "] docs: own task",
      "Työn omistaja: Chat " + n + "\n\nTehtävä: documented",
      "chat" + n + "/own-task-20261121"));
    assert.deepEqual(result, { status: "pass", errors: [], warnings: [] });
  }
});

test("legacy open PRs remain exempt after this check is merged", () => {
  assert.equal(LEGACY_LAST_PR, 791);
  assert.equal(checkChatOwner(pr(784, "Old recipe", "", "chat4/recipe-draft")).status, "legacy");
  assert.equal(checkChatOwner(pr(791, "[Chat 1] old rule", "", "chat1/old-rule")).status, "legacy");
});

test("a missing or empty owner declaration gets a generic warning", () => {
  for (const body of ["", "Työn omistaja:", "Työn omistaja:   ", "**Työn omistaja:**", "**Työn omistaja: **"]) {
    const result = checkChatOwner(pr(792, "Maintenance", body, "fix/maintenance"));
    assert.equal(result.status, "warning");
    assert.equal(result.errors.length, 0);
    assert.match(result.warnings.join(" "), /No owner declaration found/u);
    assert.ok(!result.warnings.join(" ").includes("ChatGPT"));
  }
});

test("one named owner is accepted without requiring a Chat identity", () => {
  for (const owner of ["Reseptit Preflight", "Codex 2", "Kokki-Codex", "Human"]) {
    const result = checkChatOwner(pr(1094, "Maintenance",
      "Työn omistaja: " + owner, "preflight/sardiinileipa-draft-20261201"));
    assert.deepEqual(result, { status: "pass", errors: [], warnings: [] });
  }
});

test("unnumbered ChatGPT and Codex work uses the existing named-owner path", () => {
  for (const [owner, prefix] of [["ChatGPT", "chatgpt"], ["Codex", "codex"]]) {
    const value = pr(1270, "[" + owner + "] own task",
      "Työn omistaja: " + owner + "\nTyövuoro: scoped task",
      prefix + "/own-task-20270102");
    assert.deepEqual(checkChatOwner(value), { status: "pass", errors: [], warnings: [] });
    const multiple = { ...value, body: value.body + "\nTyön omistaja: Codex" };
    assert.equal(checkChatOwner(multiple).status, "fail");
    assert.equal(checkChatOwner({ ...value, head: { ref: "chat1/legacy" } }).status, "fail");
  }
});

test("PR 1094's recorded Preflight metadata passes", () => {
  const result = checkChatOwner(pr(1094,
    "[Reseptit Preflight] Lisää lähdetarkistettu sardiinileivän FI-luonnos",
    "## Työn omistajuus\n\nTyön omistaja: Reseptit Preflight\n\nYksi kirjoittaja omistaa tämän PR:n.",
    "preflight/sardiinileipa-draft-20261201"));
  assert.deepEqual(result, { status: "pass", errors: [], warnings: [] });
});

test("named owners support bold declarations and case-insensitive field labels", () => {
  for (const body of [
    "**Työn omistaja:** Reseptit Preflight",
    "**Työn omistaja: Reseptit Preflight**",
    "työn omistaja: Reseptit Preflight",
    "TYÖN OMISTAJA: Reseptit Preflight",
  ]) {
    assert.equal(checkChatOwner(pr(1094, "Preflight task", body, "preflight/task")).status, "pass");
  }
});

test("a named owner cannot hide a Chat claim in the title or branch", () => {
  for (const value of [
    pr(1094, "[Chat 1] task", "Työn omistaja: Reseptit Preflight", "preflight/task"),
    pr(1094, "[Reseptit Preflight] task", "Työn omistaja: Reseptit Preflight", "chat1/task"),
    pr(1094, "[Chat N] task", "Työn omistaja: Reseptit Preflight", "preflight/task"),
  ]) {
    assert.equal(checkChatOwner(value).status, "fail");
  }
});

test("multiple named or mixed owner declarations fail", () => {
  for (const body of [
    "Työn omistaja: Reseptit Preflight\nTyön omistaja: Reseptit Preflight",
    "Työn omistaja: Reseptit Preflight\nTyön omistaja: Codex 2",
    "Työn omistaja: Reseptit Preflight\nTyön omistaja: Chat 1",
    "Työn omistaja: Chat 1\nTyön omistaja: Reseptit Preflight",
  ]) {
    const result = checkChatOwner(pr(1094, "Preflight task", body, "preflight/task"));
    assert.equal(result.status, "fail");
    assert.match(result.errors.join(" "), /multiple owner declarations/u);
  }
});

test("a declared Chat owner on a pre-existing non-chat branch is allowed with a warning", () => {
  const result = checkChatOwner(pr(793,
    "[Chat 4] continue an owned branch",
    "Työn omistaja: Chat 4",
    "recipe/older-branch"));
  assert.equal(result.status, "warning");
  assert.equal(result.errors.length, 0);
});

test("title/description Chat numbers must agree", () => {
  const result = checkChatOwner(pr(792, "[Chat 3] update",
    "Työn omistaja: Chat 4", "chat3/own-task"));
  assert.equal(result.status, "fail");
  assert.match(result.errors.join(" "), /title and owner declaration must match/u);
});

test("branch Chat number must agree with both PR markers", () => {
  const result = checkChatOwner(pr(792, "[Chat 3] update",
    "Työn omistaja: Chat 3", "chat4/other-chat"));
  assert.equal(result.status, "fail");
  assert.match(result.errors.join(" "), /branch prefix/u);
});

test("one-sided declarations are a failed check, not a silent default", () => {
  for (const value of [
    pr(792, "[Chat 7] task", "", "chat7/task"),
    pr(792, "task", "Työn omistaja: Chat 7", "other/task"),
    pr(792, "task", "", "chat7/task"),
  ]) {
    assert.equal(checkChatOwner(value).status, "fail");
  }
});

test("temporary Chat 0 requires all three matching markers; rollback restores rejection", () => {
  const valid = pr(1158, "[Chat 0] KMC recovery", "Työn omistaja: Chat 0", "chat0/kmc-recovery");
  assert.deepEqual(checkChatOwner(valid), { status: "pass", errors: [], warnings: [] });
  assert.equal(checkChatOwner(valid, { allowChatZero: false }).status, "fail");
  for (const value of [
    pr(1158, "[Chat 0] task", "Työn omistaja: Chat 1", "chat0/task"),
    pr(1158, "[Chat 1] task", "Työn omistaja: Chat 0", "chat1/task"),
    pr(1158, "[Chat 0] task", "Työn omistaja: Chat 0", "chat1/task"),
    pr(1158, "[Chat 0] task", "Työn omistaja: Chat 0", "other/task"),
    pr(1158, "[Chat 0] task", "", "chat0/task"),
    pr(1158, "[Chat 0] task", "Työn omistaja: Chat 0", "chat0/"),
    pr(1158, "[Chat 4 review] task", "Työn omistaja: Chat 0", "chat0/task"),
    pr(1158, "Maintenance", "Työn omistaja: Human", "chat0/task"),
  ]) assert.equal(checkChatOwner(value).status, "fail");
  assert.equal(checkChatOwner(pr(1157, "[Chat 1] coordination",
    "Työn omistaja: Chat 1\nKirjoittaja: Chat 0", "chat1/coordination")).status, "pass");
});

test("leading zeros, placeholders and huge integers are rejected", () => {
  for (const marker of ["00", "01", "N", "99999999999999999999999999"]) {
    const result = checkChatOwner(pr(792,
      "[Chat " + marker + "] task", "Työn omistaja: Chat " + marker,
      "chat" + marker + "/task"));
    assert.equal(result.status, "fail", marker);
  }
});

test("multiple or malformed body declarations fail", () => {
  const a = checkChatOwner(pr(792, "[Chat 5] task",
    "Työn omistaja: Chat 5\nTyön omistaja: Chat 5", "chat5/task"));
  assert.equal(a.status, "fail");
  assert.match(a.errors.join(" "), /multiple owner declarations/u);
  assert.equal(checkChatOwner(pr(792, "[Chat 5] task",
    "Työn omistaja: Chat N", "chat5/task")).status, "fail");
});

test("Markdown-bold owner declaration is accepted", () => {
  const result = checkChatOwner(pr(792, "[Chat 16] task",
    "**Työn omistaja:** Chat 16", "chat16/task"));
  assert.equal(result.status, "pass");
});

test("malformed or absent GitHub event data fails closed", () => {
  for (const x of [null, {}, { number: 792, title: "test" },
    { number: "792", title: "test", head: { ref: "task" } },
    { number: 0, title: "", head: { ref: "task" } }]) {
    assert.equal(checkChatOwner(x).status, "fail");
  }
});

function cliEvent(event) {
  const root = mkdtempSync(join(tmpdir(), "recipavo-chat-owner-"));
  try {
    const eventPath = join(root, "event.json");
    const summaryPath = join(root, "summary.md");
    writeFileSync(eventPath, JSON.stringify({ pull_request: event }));
    const r = spawnSync(process.execPath,
      [fileURLToPath(new URL("./check-chat-owner.mjs", import.meta.url))],
      {
        encoding: "utf8",
        env: { ...process.env, GITHUB_EVENT_PATH: eventPath, GITHUB_STEP_SUMMARY: summaryPath },
      });
    return { status: r.status, stderr: r.stderr, stdout: r.stdout,
      summary: readFileSync(summaryPath, "utf8") };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("workflow CLI succeeds and writes a metadata-only summary", () => {
  const run = cliEvent(pr(792, "[Chat 12] verify",
    "Työn omistaja: Chat 12\nPrivate example: should-not-be-logged",
    "chat12/task"));
  assert.equal(run.status, 0);
  assert.match(run.summary, /PASS/u);
  assert.ok(!run.summary.includes("should-not-be-logged"));
});

test("workflow CLI emits a static action error and fails on mismatched owner", () => {
  const run = cliEvent(pr(792, "[Chat 3] mismatch\n::warning::injected",
    "Työn omistaja: Chat 4", "chat3/task"));
  assert.equal(run.status, 1);
  assert.match(run.stderr, /::error::/u);
  assert.ok(!run.stderr.includes("injected"));
  assert.ok(!run.summary.includes("injected"));
});

test("workflow CLI accepts a named owner without logging arbitrary names", () => {
  const owner = "Reseptit Preflight ::warning::should-not-be-logged";
  const run = cliEvent(pr(1094, "[Reseptit Preflight] verify",
    "Työn omistaja: " + owner, "preflight/task"));
  assert.equal(run.status, 0);
  assert.match(run.stdout, /ownership check: PASS/u);
  assert.match(run.summary, /Result: PASS/u);
  assert.ok(!run.stdout.includes("::warning::"));
  for (const output of [run.stdout, run.stderr, run.summary]) {
    assert.ok(!output.includes("should-not-be-logged"));
  }
});
