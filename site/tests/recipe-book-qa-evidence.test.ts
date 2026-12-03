import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { createRequire } from "node:module";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const require = createRequire(import.meta.url);
const { observePreviewBuild } = require("../../supabase/tests/recipe-book-qa-preview.cjs");
const { recordRuntimeRecovery } = require("../../supabase/tests/recipe-book-runtime-report.cjs");
const origin = "http://127.0.0.1:4173";
const head = "1".repeat(40);
const html = "<!doctype html><script type=module src=/assets/index.js></script>";
const js = "export const build = 'current';";

function serve(page: EventEmitter, url: string, type: string, body: string) {
  page.emit("response", {
    url: () => origin + url,
    request: () => ({ resourceType: () => type }),
    status: () => 200,
    ok: () => true,
    body: async () => Buffer.from(body),
  });
}

test("browser build evidence binds the document, entry script and later loaded app assets", async (t) => {
  const dist = await mkdtemp(join(tmpdir(), "recipavo-qa-build-"));
  t.after(() => rm(dist, { recursive: true, force: true }));
  await mkdir(join(dist, "data"));
  await mkdir(join(dist, "assets"));
  await writeFile(join(dist, "data", "recipe-book-corpus.json"), JSON.stringify({ revision: head }));
  await writeFile(join(dist, "index.html"), html);
  await writeFile(join(dist, "assets", "index.js"), js);
  await writeFile(join(dist, "assets", "dialog.js"), "export const loaded = true;");
  await writeFile(join(dist, "assets", "style.css"), "body{}");

  const page = new EventEmitter();
  const verify = await observePreviewBuild(page, origin, head, dist);
  serve(page, "/", "document", html);
  serve(page, "/assets/index.js", "script", js);
  serve(page, "/assets/style.css", "stylesheet", "body{}");
  await verify();
  serve(page, "/assets/dialog.js", "script", "export const loaded = false;");
  await assert.rejects(verify, /body differs.*dialog\.js/);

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
  const rows = (await readFile(target + ".recovery.jsonl", "utf8")).trim().split("\n").map(line => JSON.parse(line));
  assert.deepEqual(rows.map(({ runId, kind, identity }) => [runId, kind, identity]), [
    [id, "auth-request", "qa-fixture@example.test"],
    [id, "auth-user", "f9acec01-4dc9-4bf8-9838-e976192d40af"],
  ]);
});
