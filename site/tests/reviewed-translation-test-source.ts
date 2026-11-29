import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseMarkdown } from "../src/content/markdown";
import { recipeFrontmatterSchema } from "../src/content/schema";
import { semanticEvidenceSchema, semanticHash, semanticStatus } from "../scripts/translation-semantic-review";
import { overlayTranslationPublicationIndex } from "../scripts/translation-publication-index";

const root = new URL("../../", import.meta.url);
const starterReleaseSnapshot = "234c83edb56200d215fb8b002e7890fc1bb4e8b7";
const registryPath = "meta/kaannokset/codex-review-evidence.json";
const publicationIndex = JSON.parse(readFileSync(new URL("meta/kaannokset/published-translation-pairs.json", root), "utf8"));
const registry = semanticEvidenceSchema.parse(JSON.parse(readFileSync(new URL(registryPath, root), "utf8")));
const locales = ["en", "sv", "th"] as const;

export function starterSnapshotText(relative: string): string {
  return execFileSync("git", ["show", starterReleaseSnapshot + ":" + relative], {
    cwd: fileURLToPath(root), encoding: "utf8",
  });
}

function currentMarkdown(relative: string) {
  const raw = readFileSync(new URL(relative, root), "utf8");
  const parsed = parseMarkdown(raw);
  assert.ok(parsed, relative);
  return {path: relative, data: recipeFrontmatterSchema.parse(parsed.data), content: parsed.content};
}

export function reviewedTranslationLocales(recipeId: string, sourcePath: string): string[] {
  const source = currentMarkdown(sourcePath);
  assert.equal(source.data.recipe_id, recipeId, sourcePath);
  assert.equal(source.data.language, "fi", sourcePath);
  assert.equal(source.data.status, "published", sourcePath);
  const [effective] = overlayTranslationPublicationIndex([source], publicationIndex, new Set([recipeId]));
  return locales.filter(locale => {
    if (effective.data.translation_status?.[locale] !== "published") return false;
    assert.ok(effective.data.translation_languages?.includes(locale), sourcePath);
    const targetPath = sourcePath.replace(/^reseptit\//, "kaannokset/" + locale + "/");
    const target = currentMarkdown(targetPath);
    assert.equal(target.data.recipe_id, recipeId, targetPath);
    assert.equal(target.data.language, locale, targetPath);
    assert.equal(target.data.status, "published", targetPath);
    assert.equal(target.data.source_recipe, sourcePath, targetPath);
    assert.equal(target.data.source_language, "fi", targetPath);
    assert.equal(target.data.translation_of, recipeId, targetPath);
    const outcome = semanticStatus(semanticHash(source), semanticHash(target), true, registry[recipeId + ":" + locale]);
    assert.equal(outcome, "REVIEW CURRENT", targetPath);
    return true;
  });
}
