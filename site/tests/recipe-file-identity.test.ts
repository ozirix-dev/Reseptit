import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parseMarkdown } from "../src/content/markdown";
import { recipeFrontmatterSchema } from "../src/content/schema";
import { RECIPE_FILE_STEMS } from "../scripts/recipe-file-identity";
import { sourceCategories } from "../scripts/translation-audit";
import { changedRecipeIds } from "../scripts/translation-batch-ci-report";
import { partitionFromLedger } from "../scripts/translation-batch-partition";
import { readEvidenceEntries, runDerivedEvidenceReport } from "../scripts/translation-derived-evidence-cli";
import { loadSemanticEvidence } from "../scripts/translation-semantic-review";

const root = path.resolve(fileURLToPath(new URL("../..", import.meta.url)));

test("file-name exceptions are exactly the published FI recipes that need one", async () => {
  const actual: Record<string, string> = {};
  for (const category of sourceCategories) {
    for (const name of await readdir(path.join(root, "reseptit", category))) {
      if (!name.endsWith(".md")) continue;
      const parsed = parseMarkdown(await readFile(path.join(root, "reseptit", category, name), "utf8"));
      if (!parsed) continue;
      const result = recipeFrontmatterSchema.safeParse(parsed.data);
      if (!result.success || result.data.status !== "published") continue;
      const stem = name.slice(0, -3);
      if (result.data.recipe_id !== stem) actual[result.data.recipe_id] = stem;
    }
  }
  assert.deepEqual(actual, {...RECIPE_FILE_STEMS});
});

test("changed files of a renamed recipe resolve to one recipe_id and its real evidence", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "recipe-file-identity-"));
  try {
    const changedPaths = Object.values(RECIPE_FILE_STEMS).flatMap(stem =>
      ["reseptit", "kaannokset/en", "kaannokset/sv", "kaannokset/th"].map(base => `${base}/paaruoat/${stem}.md`)).join("\n");
    const ids = Object.keys(RECIPE_FILE_STEMS).sort();
    assert.deepEqual(changedRecipeIds(changedPaths), ids);
    const report = await runDerivedEvidenceReport({
      projectRoot: root, changedPaths, outputBase: path.join(dir, "current"),
    });
    for (const id of ids) {
      const row = report.decisions.find(decision => decision.recipe_id === id);
      assert.notEqual(row?.source_hash, null);
      for (const status of Object.values(row!.semantic_review)) assert.notEqual(status, "NOT REVIEWED");
      assert.equal(report.recipes[id]?.publish_authorized, false);
    }
    // Without FI source approval the queue must hold for that reason, not for a missing file.
    const queues = await partitionFromLedger(root, report, await loadSemanticEvidence(root), {});
    assert.deepEqual(queues.source_hold.map(row => row.recipe_id).sort(), ids);
    for (const row of queues.source_hold) assert.doesNotMatch(row.reasons.join(" "), /missing, duplicated|does not match/);
  } finally {
    await rm(dir, {recursive: true, force: true});
  }
});

test("an unlisted file name and recipe_id mismatch is still rejected", async () => {
  await assert.rejects(readEvidenceEntries(root, ["pyttipannu-vhh"]), /FI identity mismatch/);
});
