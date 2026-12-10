import assert from "node:assert/strict";
import { reviewedTranslationLocales, starterSnapshotText } from "./reviewed-translation-test-source";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { auditTranslations } from "../scripts/translation-audit";
import { changedSemanticReviewErrors, loadSemanticEvidence } from "../scripts/translation-semantic-review";

const root = new URL("../../", import.meta.url);
const inventory = JSON.parse(readFileSync(new URL("docs/reviews/new-recipes/chat4-eight-starters-translation-snapshot.json", root), "utf8"));
const allowedPublished = new Set(["punajuuricarpaccio-vuohenjuustolla", "nokkosletut-puolukoilla"]);
const localeSet = ["fi", "en", "sv", "th"] as const;
// Independently reviewed FI sources and their three still-draft translations.
const pinnedDraftGroups: Readonly<Record<string, readonly string[] | undefined>> = {
  "suolasienisalaatti-sipulilla": [
    "d1bb5cf483666de8daf6d7413371a79e3d0e2fee",
    "035b16b506fd6e13f40867a6c360b6d901e9e0ec",
    "99455213a261c0ca3521fc9d0e42627e25f05b5f",
    "d476073a84a3c417e14fa17bb1d62084b42bd148",
  ],
  "lasimestarin-silli": [
    "398a2e97d24f26f15320d2ae01e7bc8fde391f2d",
    "d7a83b0c36572dcad4c6db651ebf2a6316123d27",
    "ea0c238c9aaff294e0f38be5530d2d7af9939b5a",
    "403eab92b68345755e52ef5f9b35289bfb63f889",
  ],
  "sillikaviaari-ruisnapeilla": [
    "20d118bfe63c0291cc39b6935902e798838e76e3",
    "1d49d30c38321507cec0e693c08f8d52081bf0e8",
    "07612424acf003bf9d9ed6ed9253074219a1ea8e",
    "ca7bb8fbf9bcea350dd1c5f07ac341d8046f7446",
  ],
  "pienet-kantarellipiiraat": [
    "a7286d19756a63be5b43b0c843121f02a391ac29",
    "33f97a089ab788ea550211c77c7f6af052851dd5",
    "f29e6edffe3361f9ffec05c46b31412f7cb185b7",
    "51a4c3c2afe0b828ea009b22742f9c0995f07113",
  ],
  "uunissa-paistetut-silakkarullat": [
    "19683cf7a1d29005a7879ac3634466f5f6c462a3",
    "19a2b58cbe75827bf3f35fb744f3574f582f0c66",
    "ef9474e8f6d0f4012f9d1900eb900db31b6f0038",
    "909caa14c825c4cf1bc7bcb9fa39d9a931ea8d26",
  ],
};

function gitBlobSha(bytes: Buffer): string {
  return createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
}

test("Chat-4 eight published Finnish starters retain draft translation gates and exact inventory", async () => {
  assert.equal(inventory.inventory_purpose, "snapshot_only_not_semantic_approval");
  assert.equal(inventory.publication_authorized_for_translations, false);
  assert.equal(inventory.independent_semantic_approval, false);
  assert.equal(inventory.physical_recipe_testing, false);
  assert.equal(inventory.recipes.length, 8);
  assert.equal(new Set(inventory.recipes).size, 8);
  assert.equal(Object.keys(inventory.files).length, 32);
  for (const id of inventory.recipes as string[]) {
    const sourcePath = "reseptit/alkuruoat/" + id + ".md";
    let published: readonly string[] = allowedPublished.has(id) ? reviewedTranslationLocales(id, sourcePath) : [];
    if (id === "savupororullat-kantarelleilla") {
      const result = await auditTranslations([id]);
      assert.deepEqual(result.errors, []);
      published = result.rows.map(row => row.locale).sort();
      if (published.length > 0) {
        const index = JSON.parse(readFileSync(new URL("meta/kaannokset/published-translation-pairs.json", root), "utf8"));
        const row = index.sources.find((entry: { recipe_id: string }) => entry.recipe_id === id);
        assert.deepEqual(row?.draftPromotion?.locales.toSorted(), ["en", "sv", "th"]);
        assert.deepEqual(published, ["en", "sv", "th"]);
        const paths = new Set(published.map(locale => `kaannokset/${locale}/alkuruoat/${id}.md`));
        const evidence = await loadSemanticEvidence(fileURLToPath(root));
        assert.deepEqual(changedSemanticReviewErrors(result, paths, evidence), []);
      }
    }
    assert.ok(published.length === 0 || published.length === 3, id + ": complete reviewed promotion");
    const pinnedDraftGroup = pinnedDraftGroups[id];
    const historicalGroup: string[] = [];
    const currentGroup: string[] = [];
    for (const lang of localeSet) {
      const path = lang === "fi" ? `reseptit/alkuruoat/${id}.md` : `kaannokset/${lang}/alkuruoat/${id}.md`;
      const record = inventory.files[path];
      assert.ok(record, path + ": inventory entry missing");
      const bytes = Buffer.from(starterSnapshotText(path));
      const sha = gitBlobSha(bytes);
      assert.equal(sha, record.git_blob_sha1, path + ": content changed, inventory requires new review");
      const raw = bytes.toString("utf8");
      const current = readFileSync(new URL(path, root), "utf8");
      if (pinnedDraftGroup) {
        if (lang === "fi") assert.match(current, /^status: published$/m, path);
        historicalGroup.push(sha);
        currentGroup.push(gitBlobSha(Buffer.from(current)));
      } else if (published.length === 0) {
        assert.equal(current, raw, path + ": current draft group remains pinned");
      }
      if (lang !== "fi") {
        const status = published.includes(lang) ? "published" : "draft";
        assert.match(current, new RegExp("^status: " + status + "$", "m"), path);
      }
      const expected = lang === "fi" ? "published" : "draft";
      assert.match(raw, new RegExp(`^status: ${expected}$`, "m"), path + ": no accidental publication state change");
      assert.equal(record.expected_status, expected);
      assert.match(raw, new RegExp(`^recipe_id: ${id}$`, "m"), path + ": recipe ID mismatch");
    }
    if (pinnedDraftGroup) {
      const historical = currentGroup.every((sha, index) => sha === historicalGroup[index]);
      const pinned = currentGroup.every((sha, index) => sha === pinnedDraftGroup[index]);
      assert.ok(historical || pinned, id + ": FI and three drafts must match one complete pinned group");
    }
  }
});
