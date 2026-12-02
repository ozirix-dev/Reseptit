import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { createRequire } from "node:module";

const site = path.resolve(import.meta.dirname, "..");
const require = createRequire(import.meta.url);
test("changed similarity CLI includes FI drafts and rejects missing coverage", () => {
  const root = mkdtempSync(path.join(tmpdir(), "similarity-coverage-"));
  try {
    const fixtureSite = path.join(root, "site");
    mkdirSync(fixtureSite);
    mkdirSync(path.join(fixtureSite, "scripts"));
    cpSync(path.join(site, "scripts", "recipe-similarity-report.ts"), path.join(fixtureSite, "scripts", "recipe-similarity-report.ts"), { recursive: false });
    mkdirSync(path.join(fixtureSite, "src"));
    cpSync(path.join(site, "src", "content"), path.join(fixtureSite, "src", "content"), { recursive: true });
    symlinkSync(path.join(site, "node_modules"), path.join(fixtureSite, "node_modules"), "junction");
    writeFileSync(path.join(fixtureSite, "package.json"), '{"type":"module"}');
    const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
    git("init"); git("config", "user.email", "fixture@example.invalid"); git("config", "user.name", "Fixture");
    const dir = path.join(root, "reseptit", "leivonnaiset");
    mkdirSync(dir, { recursive: true });
    const recipe = (id: string, status: string, language = "fi") => [
      "---", "recipe_id: " + id, "title: Pehmeä sämpylä", "status: " + status,
      "language: " + language, "servings: 4", "ingredients:",
      "  - {item: vehnäjauhoa, amount: 400, unit: g}",
      "  - {item: maitoa, amount: 200, unit: ml}",
      "  - {item: voita, amount: 40, unit: g}", "---", "## Valmistus", "Paista uunissa.", "",
    ].join("\n");
    writeFileSync(path.join(dir, "published.md"), recipe("published", "published"));
    const malformed = (id: string, language = "fi") => recipe(id, "draft", language)
      .replace(/ingredients:\n[\s\S]*?\n---/, "ingredients: [null]\n---");
    writeFileSync(path.join(dir, "unrelated.md"), malformed("unrelated"));
    git("add", "reseptit"); git("commit", "-m", "base");
    const base = git("rev-parse", "HEAD");
    const run = (mode = "--changed") => spawnSync(process.execPath, [require.resolve("tsx/cli"), path.join(fixtureSite, "scripts", "recipe-similarity-report.ts"), mode], {
      cwd: fixtureSite, encoding: "utf8", env: { ...process.env, BASE_SHA: base, HEAD_SHA: "HEAD" },
    });
    writeFileSync(path.join(root, "README.md"), "docs");
    git("add", "README.md"); git("commit", "-m", "docs");
    const docs = run(); assert.equal(docs.status, 0, docs.stderr); assert.match(docs.stdout, /0 candidates/);
    writeFileSync(path.join(dir, "draft-a.md"), recipe("draft-a", "draft"));
    writeFileSync(path.join(dir, "draft-b.md"), recipe("draft-b", "draft"));
    writeFileSync(path.join(dir, "draft-a.en.md"), recipe("draft-a", "draft", "en"));
    writeFileSync(path.join(dir, "malformed.en.md"), malformed("malformed", "en"));
    git("add", "reseptit"); git("commit", "-m", "drafts");
    const drafts = run(); assert.equal(drafts.status, 0, drafts.stderr);
    assert.match(drafts.stdout, /2 candidates, 2 flagged/);
    assert.match(drafts.stdout, /published\.md/);
    assert.match(drafts.stdout, /draft-b\.md/);
    const all = run("--all"); assert.equal(all.status, 0, all.stderr); assert.match(all.stdout, /1 candidates/);
    const submission = run("--submission=" + path.join(dir, "draft-a.md"));
    assert.equal(submission.status, 0, submission.stderr); assert.match(submission.stdout, /1 candidates/);
    // Preserve the existing non-published FI status semantics in this advisory CLI.
    writeFileSync(path.join(dir, "quarantined.md"), recipe("quarantined", "quarantined"));
    git("add", "reseptit"); git("commit", "-m", "quarantined control");
    const quarantined = run(); assert.equal(quarantined.status, 0, quarantined.stderr);
    assert.match(quarantined.stdout, /3 candidates/);
    writeFileSync(path.join(dir, "unrelated.md"), malformed("unrelated") + "\nChanged malformed FI draft\n");
    git("add", "reseptit"); git("commit", "-m", "changed malformed FI");
    const malformedFi = run(); assert.notEqual(malformedFi.status, 0);
    writeFileSync(path.join(dir, "unrelated.md"), malformed("unrelated"));
    git("add", "reseptit"); git("commit", "-m", "restore fixture bytes");
    writeFileSync(path.join(dir, "invalid.md"), "---\nlanguage: fi\n---\n");
    git("add", "reseptit"); git("commit", "-m", "invalid");
    const invalid = run(); assert.notEqual(invalid.status, 0); assert.match(invalid.stderr, /missing FI candidate/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
