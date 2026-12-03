import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { EventEmitter } from "node:events";
import { createRequire } from "node:module";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, posix } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { assertLocalQaBuildCheckout, writeLocalQaBuildEvidence } from "../scripts/write-local-qa-build-evidence.mjs";

const require = createRequire(import.meta.url);
const { observePreviewBuild, observeUncachedPreviewBuild } = require("../../supabase/tests/recipe-book-qa-preview.cjs");
const { createRecordedRuntimeProposal, recordRuntimeRecovery } = require("../../supabase/tests/recipe-book-runtime-report.cjs");
const origin = "http://127.0.0.1:4173";
const head = "1".repeat(40);
const html = "<!doctype html><script type=module src=/assets/index.js></script>";
const js = "export const build = 'current';";

test("Windows QA is triggered by its launcher, runtime and build evidence inputs", async () => {
  const workflow = new URL("../../.github/workflows/recipavo-qa-launcher.yml", import.meta.url);
  const { on } = parse(await readFile(workflow, "utf8"));
  const paths: string[] = on.pull_request.paths;
  assert.deepEqual(on.push.paths, paths);
  const pathsInPriorityOrder = [...paths].reverse();
  const triggersQa = (file: string) => {
    const lastMatch = pathsInPriorityOrder.find(pattern => posix.matchesGlob(file, pattern.replace(/^!/, "")));
    return lastMatch !== undefined && !lastMatch.startsWith("!");
  };

  for (const file of [
    "recipavo-qa-local.ps1",
    "recipavo-qa-recipe-book.ps1",
    "recipavo-qa-pages-runtime.ps1",
    "recipavo-qa-editorial.ps1",
    "recipavo-qa-pagination.ps1",
    "recipavo-qa-native-brave.ps1",
    "site/tests/recipavo-qa-launcher.test.ps1",
    "supabase/tests/recipe-book-fail-closed.test.cjs",
    "supabase/tests/recipe-book-pages-runtime.cjs",
    "supabase/tests/recipe-book-editorial-browser.cjs",
    "supabase/tests/recipe-book-pagination-browser.cjs",
    "supabase/tests/recipe-book-native-brave-200.cjs",
    "supabase/tests/recipe-book-qa-fixtures.cjs",
    "supabase/tests/recipe-book-qa-preview.cjs",
    "supabase/tests/recipe-book-runtime-report.cjs",
    "supabase/tests/recipe-book-browser.playwright.js",
    "site/functions/api/recipe-book-check.ts",
    "site/scripts/write-local-qa-build-evidence.mjs",
    "site/scripts/write-local-qa-build-evidence.d.mts",
    "site/tests/recipe-book-qa-evidence.test.ts",
    "site/package.json",
    "site/package-lock.json",
    ".github/workflows/recipavo-qa-launcher.yml",
    ".gitignore",
  ]) assert.equal(triggersQa(file), true, file);

  for (const file of ["docs/recipe-book-shared-qa.md", "supabase/tests/other.test.cjs"]) {
    assert.equal(triggersQa(file), false, file);
  }
});

function serve(page: EventEmitter, url: string, type: string, body: string) {
  page.emit("response", {
    url: () => origin + url,
    request: () => ({ resourceType: () => type }),
    status: () => 200,
    ok: () => true,
    body: async () => Buffer.from(body),
  });
}

test("QA evidence requires the pinned clean source tree before and after a build", async (t) => {
  const repo = await mkdtemp(join(tmpdir(), "recipavo-qa-clean-source-"));
  t.after(() => rm(repo, { recursive: true, force: true }));
  const git = (...args: string[]) => execFileSync("git", args, { cwd: repo, encoding: "utf8" });
  git("init", "--quiet");
  await writeFile(join(repo, "app.js"), "export const clean = true;\n");
  await mkdir(join(repo, "site", "scripts"), { recursive: true });
  const script = join(repo, "site", "scripts", "write-local-qa-build-evidence.mjs");
  await copyFile(new URL("../scripts/write-local-qa-build-evidence.mjs", import.meta.url), script);
  await copyFile(new URL("../../.gitignore", import.meta.url), join(repo, ".gitignore"));
  const builder = join(repo, "test-npm.cjs");
  await writeFile(builder, [
    'const fs = require("node:fs");',
    'fs.mkdirSync("dist/data", { recursive: true });',
    'fs.writeFileSync("dist/data/recipe-book-corpus.json", JSON.stringify({ revision: process.env.RECIPAVO_BOOK_RELEASE_SHA }));',
    'fs.writeFileSync("../app.js", "export const dirty = true;");',
    'fs.writeFileSync("dist/index.html", "<!doctype html>");',
    'fs.writeFileSync("dist/app.js", fs.readFileSync("../app.js"));',
  ].join("\n"));
  git("add", ".");
  git("-c", "user.name=QA", "-c", "user.email=qa@example.test", "commit", "-qm", "QA fixture");
  const pinned = git("rev-parse", "HEAD").trim();
  assertLocalQaBuildCheckout(repo, pinned);
  await writeFile(join(repo, "app.js"), "export const clean = false;\n");
  assert.throws(() => assertLocalQaBuildCheckout(repo, pinned), /clean checkout/);
  git("update-index", "--assume-unchanged", "app.js");
  assert.throws(() => assertLocalQaBuildCheckout(repo, pinned), /visible source files/);
  git("update-index", "--no-assume-unchanged", "app.js");
  await writeFile(join(repo, "app.js"), "export const clean = true;\n");
  assert.throws(() => assertLocalQaBuildCheckout(repo, "3".repeat(40)), /HEAD does not match/);
  assertLocalQaBuildCheckout(repo, pinned);
  const simulatedBuild = spawnSync(process.execPath, [script], { cwd: repo, encoding: "utf8", env: {
    ...process.env, npm_lifecycle_event: "build:qa", npm_execpath: builder,
    VITE_RECIPAVO_BOOK_LOCAL_TEST: "true", VITE_RECIPAVO_BOOK_ENABLED: "true",
    RECIPAVO_BOOK_RELEASE_SHA: pinned,
  } });
  assert.equal(simulatedBuild.status, 1, simulatedBuild.stderr);
  assert.match(simulatedBuild.stderr, /clean checkout/);
  await writeFile(join(repo, "app.js"), "export const clean = true;\n");
  assertLocalQaBuildCheckout(repo, pinned);
  await assert.rejects(observePreviewBuild(new EventEmitter(), origin, pinned, join(repo, "site", "dist")),
    /receipt does not match the tested HEAD/);

  await writeFile(join(repo, "untracked-source.js"), "export const injected = true;\n");
  assert.throws(() => assertLocalQaBuildCheckout(repo, pinned), /clean checkout/);
});

test("browser build evidence binds the document, entry script and later loaded app assets", async (t) => {
  const workspace = await mkdtemp(join(tmpdir(), "recipavo-qa-build-"));
  const dist = join(workspace, "dist");
  t.after(() => rm(workspace, { recursive: true, force: true }));
  await mkdir(dist);
  await mkdir(join(dist, "data"));
  await mkdir(join(dist, "assets"));
  await writeFile(join(dist, "data", "recipe-book-corpus.json"), JSON.stringify({ revision: head }));
  await writeFile(join(dist, "index.html"), html);
  await writeFile(join(dist, "assets", "index.js"), js);
  await writeFile(join(dist, "assets", "dialog.js"), "export const loaded = true;");
  await writeFile(join(dist, "assets", "style.css"), "body{}");
  await writeLocalQaBuildEvidence(dist, head);

  let matchedPreview = false;
  const page = Object.assign(new EventEmitter(), {
    async route(matches: (url: URL) => boolean, handle: (route: { fallback(): Promise<void> }) => Promise<void>) {
      assert.equal(matches(new URL(origin + "/assets/index.js")), true);
      assert.equal(matches(new URL("http://127.0.0.1:4174/assets/index.js")), false);
      await handle({ async fallback() { matchedPreview = true; } });
    },
  });
  const verify = await observeUncachedPreviewBuild(page, origin, head, dist);
  assert.equal(matchedPreview, true);
  serve(page, "/", "document", html);
  serve(page, "/assets/index.js", "script", js);
  serve(page, "/assets/style.css", "stylesheet", "body{}");
  await verify();

  // This response was observed before the checkpoint, even if its body resolves later.
  serve(page, "/assets/index.js", "script", js);
  const verifySecondNavigation = verify.checkpoint();
  await assert.rejects(verifySecondNavigation, /Missing browser document or script/);
  serve(page, "/", "document", html);
  await assert.rejects(verifySecondNavigation, /Missing browser document or script/);
  serve(page, "/assets/index.js", "script", js);
  await verifySecondNavigation();

  serve(page, "/assets/dialog.js", "script", "export const loaded = false;");
  await assert.rejects(verify, /body differs.*dialog\.js/);
  const verifyAfterBadAsset = verify.checkpoint();
  serve(page, "/", "document", html);
  serve(page, "/assets/index.js", "script", js);
  await assert.rejects(verifyAfterBadAsset, /body differs.*dialog\.js/);

  const stale = new EventEmitter();
  const verifyStale = await observePreviewBuild(stale, origin, head, dist);
  serve(stale, "/", "document", html);
  serve(stale, "/assets/index.js", "script", "export const build = 'stale';");
  await assert.rejects(verifyStale, /body differs.*index\.js/);

  const staleDocument = new EventEmitter();
  const verifyDocument = await observePreviewBuild(staleDocument, origin, head, dist);
  serve(staleDocument, "/", "document", "<!doctype html><main>Old build</main>");
  serve(staleDocument, "/assets/index.js", "script", js);
  await assert.rejects(verifyDocument, /body differs/);

  const absent = new EventEmitter();
  const verifyAbsent = await observePreviewBuild(absent, origin, head, dist);
  serve(absent, "/", "document", html);
  await assert.rejects(verifyAbsent, /Missing browser document or script/);

  // The live origin and disk can match a mixed directory while the corpus
  // still has the current HEAD. The original build receipt rejects it.
  const oldHtml = "<!doctype html><script type=module src=/assets/index.js></script><!-- old -->";
  const oldJs = "export const build = 'stale';";
  await writeFile(join(dist, "index.html"), oldHtml);
  await writeFile(join(dist, "assets", "index.js"), oldJs);
  const mixed = new EventEmitter();
  const verifyMixed = await observePreviewBuild(mixed, origin, head, dist);
  serve(mixed, "/", "document", oldHtml);
  serve(mixed, "/assets/index.js", "script", oldJs);
  await assert.rejects(verifyMixed, /body differs from the recorded build/);
  await assert.rejects(observePreviewBuild(new EventEmitter(), origin, "2".repeat(40), dist),
    /receipt does not match the tested HEAD/);
});

test("private timeout evidence records managed fixture identities without accepting arbitrary text", async (t) => {
  const scratch = await mkdtemp(join(tmpdir(), "recipavo-qa-recovery-test-"));
  const id = "1".repeat(32);
  const scope = join(scratch, "recipavo-qa-" + id);
  const target = join(scope, "pagination-" + id + ".json");
  const previous = {
    run: process.env.RECIPAVO_QA_RUN_ID,
    file: process.env.RECIPAVO_QA_CHILD_REPORT,
  };
  t.after(async () => {
    if (previous.run === undefined) delete process.env.RECIPAVO_QA_RUN_ID;
    else process.env.RECIPAVO_QA_RUN_ID = previous.run;
    if (previous.file === undefined) delete process.env.RECIPAVO_QA_CHILD_REPORT;
    else process.env.RECIPAVO_QA_CHILD_REPORT = previous.file;
    await rm(scratch, { recursive: true, force: true });
  });
  await mkdir(scope);
  process.env.RECIPAVO_QA_RUN_ID = id;
  process.env.RECIPAVO_QA_CHILD_REPORT = target;
  recordRuntimeRecovery("auth-request", "qa-fixture@example.test");
  recordRuntimeRecovery("auth-user", "f9acec01-4dc9-4bf8-9838-e976192d40af");
  assert.throws(() => recordRuntimeRecovery("auth-user", "arbitrary opaque text"), /Invalid QA recovery identity/);
  const proposals = ["effea945-1a34-486a-98d2-8b881d5075db", "c15c9907-4e06-48bf-b7fb-59bd15764b12"];
  for (const [index, proposal] of proposals.entries()) {
    await assert.rejects(async () => {
      await createRecordedRuntimeProposal(async () => ({ id: proposal }));
      throw new Error("The following network check timed out");
    }, /network check timed out/);
    const written = (await readFile(target + ".recovery.jsonl", "utf8")).trim().split("\n").map(line => JSON.parse(line));
    assert.deepEqual(written.filter(row => row.kind === "proposal").map(row => row.identity),
      proposals.slice(0, index + 1));
  }
  const rows = (await readFile(target + ".recovery.jsonl", "utf8")).trim().split("\n").map(line => JSON.parse(line));
  assert.deepEqual(rows.map(({ runId, kind, identity }) => [runId, kind, identity]), [
    [id, "auth-request", "qa-fixture@example.test"],
    [id, "auth-user", "f9acec01-4dc9-4bf8-9838-e976192d40af"],
    ...proposals.map(proposal => [id, "proposal", proposal]),
  ]);
});
