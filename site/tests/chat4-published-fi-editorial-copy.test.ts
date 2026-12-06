import assert from "node:assert/strict";
import { reviewedTranslationLocales, starterSnapshotText } from "./reviewed-translation-test-source";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { auditTranslations } from "../scripts/translation-audit";
import { parseMarkdown } from "../src/content/markdown";
import { recipeFrontmatterSchema } from "../src/content/schema";

const ids = [
  "suolasienisalaatti-sipulilla",
  "lasimestarin-silli",
  "uunissa-paistetut-silakkarullat",
  "savupororullat-kantarelleilla",
  "pienet-kantarellipiiraat",
  "punajuuricarpaccio-vuohenjuustolla",
  "sillikaviaari-ruisnapeilla",
  "nokkosletut-puolukoilla",
] as const;

const reviewedDraftSources: Readonly<Record<string, { blob: string; reference: string } | undefined>> = {
  "suolasienisalaatti-sipulilla": {
    blob: "d1bb5cf483666de8daf6d7413371a79e3d0e2fee",
    reference: "https://github.com/ozirix-dev/ReportHub/blob/2f8a886c0f1bf3302b619a8172ea9c7eb157f5a5/reports/active/2026-11-29-recipavo-tuotannon-reseptimaara.md#L497",
  },
  "lasimestarin-silli": {
    blob: "398a2e97d24f26f15320d2ae01e7bc8fde391f2d",
    reference: "https://github.com/ozirix-dev/ReportHub/blob/ecc55124b4e560126a56e4313d5cd6ba89ecb876/reports/active/2026-11-29-recipavo-tuotannon-reseptimaara.md#L497",
  },
  "sillikaviaari-ruisnapeilla": {
    blob: "20d118bfe63c0291cc39b6935902e798838e76e3",
    reference: "https://github.com/ozirix-dev/ReportHub/blob/1d03578590fab84dc4a3ee8c3eac3ae660a151eb/reports/active/2026-11-29-recipavo-tuotannon-reseptimaara.md#L501",
  },
  "pienet-kantarellipiiraat": {
    blob: "a7286d19756a63be5b43b0c843121f02a391ac29",
    reference: "https://github.com/ozirix-dev/ReportHub/blob/cc50b7b4fc845acc688d249f40d64a73d84e2f45/reports/active/2026-11-29-recipavo-tuotannon-reseptimaara.md#L505",
  },
  "uunissa-paistetut-silakkarullat": {
    blob: "19683cf7a1d29005a7879ac3634466f5f6c462a3",
    reference: "https://github.com/ozirix-dev/ReportHub/blob/75afc37e813b567d5a7e368c6c58835a17e4e7f7/reports/active/2026-11-29-recipavo-tuotannon-reseptimaara.md#L507",
  },
};

test("eight published Chat-4 FI appetizers have current public copy and source approval pins", async () => {
  for (const id of ids) {
    const recipePath = "reseptit/alkuruoat/" + id + ".md";
    const source = starterSnapshotText(recipePath);
    const parsed = parseMarkdown(source);
    assert.ok(parsed, recipePath + ": Markdown exists");
    const data = recipeFrontmatterSchema.parse(parsed.data);
    assert.equal(data.status, "published", id);
    assert.equal(data.language, "fi", id);
    assert.ok(!source.includes("on toimituksellinen suomalainen alkuruokaluonnos"), id);
    assert.ok(!source.includes("Kuva on tarkistettava ennen julkaisua"), id);
    assert.ok(!source.includes("ovat Chat-4:n Draft-haarassa"), id);
    assert.match(source, /Suomenkielinen resepti julkaistu/);
    assert.match(source, /EN\/SV\/TH ovat luonnoksia/);
    const reviewPath = "docs/reviews/new-recipes/" + id + ".json";
    const review = JSON.parse(starterSnapshotText(reviewPath));
    assert.equal(review.recipe_id, id);
    assert.equal(review.source_path, recipePath);
    assert.equal(review.decision, "approved");
    const digest = createHash("sha256").update(source.replaceAll("\r\n", "\n")).digest("hex");
    assert.equal(review.source_sha256, digest, id + ": archived FI source approval stays exact");

    const current = readFileSync(new URL("../../" + recipePath, import.meta.url), "utf8");
    const currentReview = JSON.parse(readFileSync(new URL("../../" + reviewPath, import.meta.url), "utf8"));
    assert.equal(currentReview.decision, "approved", id);
    assert.equal(currentReview.source_path, recipePath, id);
    assert.equal(currentReview.source_sha256, createHash("sha256").update(current.replaceAll("\r\n", "\n")).digest("hex"), id);

    const reviewedDraftSource = reviewedDraftSources[id];
    if (reviewedDraftSource && current !== source) {
      const bytes = Buffer.from(current.replaceAll("\r\n", "\n"), "utf8");
      const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
      assert.equal(blob, reviewedDraftSource.blob, id + ": independently reviewed FI blob");
      const reconciliation = currentReview.source_revision_reconciliation;
      assert.equal(reconciliation?.previous_reviewed_source_sha256, digest, id);
      assert.equal(reconciliation?.current_reviewed_source_sha256, currentReview.source_sha256, id);
      assert.equal(reconciliation?.reference,
        reviewedDraftSource.reference, id + ": permanent FI delta review");
      const release = await auditTranslations([id]);
      assert.deepEqual(release.errors, [], id);
      assert.deepEqual(release.rows, [], id + ": translations remain Draft");
      continue;
    }

    if (id === "savupororullat-kantarelleilla" && current !== source) {
      const release = await auditTranslations([id]);
      assert.deepEqual(release.errors, [], id);
      assert.deepEqual(release.rows.map(row => row.locale).sort(), ["en", "sv", "th"], id + ": reviewed language promotion");

      const bytes = Buffer.from(current.replaceAll("\r\n", "\n"), "utf8");
      const blob = createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
      assert.equal(blob, "5ce3b487c441da49ea753e4d3cb5929a6717a94d", id + ": independently reviewed FI blob");
      assert.equal(currentReview.source_revision_reconciliation?.previous_reviewed_source_sha256, digest, id);
      assert.equal(currentReview.source_revision_reconciliation?.current_reviewed_source_sha256, currentReview.source_sha256, id);
      assert.equal(currentReview.source_revision_reconciliation?.reference,
        "https://github.com/ozirix-dev/ReportHub/pull/261#issuecomment-7258438872", id + ": permanent FI delta review");
      continue;
    }

    if (id !== "punajuuricarpaccio-vuohenjuustolla" && id !== "nokkosletut-puolukoilla") {
      assert.equal(current, source, id + ": FI approval remains exact");
      continue;
    }
    const published = reviewedTranslationLocales(id, recipePath);
    if (published.length === 0) {
      assert.equal(current, source, id + ": FI approval remains exact before language publication");
      continue;
    }
    assert.equal(published.length, 3, id);
    const promoted = parseMarkdown(current);
    assert.ok(promoted, id);
    const currentData = recipeFrontmatterSchema.parse(promoted.data);
    assert.deepEqual({...currentData, translation_status: data.translation_status}, data, id + ": no FI recipe-field drift");
    const expectedBody = parsed.content
      .replace("- **Tila:** Suomenkielinen resepti julkaistu. Englannin-, ruotsin- ja thaikieliset versiot ovat luonnoksia.\n",
        id === "nokkosletut-puolukoilla" ? "**Allergeenit:** Sisältää vehnää (gluteenia), maitoa ja kananmunaa. Tarkista käytettävien tuotteiden pakkausmerkinnät mahdollisten muiden allergeenien varalta.\n\n" : "")
      .replace(id === "nokkosletut-puolukoilla"
        ? " EN/SV/TH ovat luonnoksia; virallinen kielikohtainen julkaisuhyväksyntä puuttuu."
        : "- **Kuva ja käännökset:** 720 × 720 WebP on tekoälyn luoma havainnekuva, ei valmistetun annoksen valokuva. Kuva on Git-versionhallinnassa ja SHA-256 kirjattu kuvamanifestiin. EN/SV/TH ovat luonnoksia; virallinen kielikohtainen julkaisuhyväksyntä puuttuu.",
        id === "nokkosletut-puolukoilla" ? ""
          : "- **Kuva:** 720 × 720 WebP on tekoälyn luoma havainnekuva, ei valmistetun annoksen valokuva. Kuvan SHA-256 on kirjattu Git-kuvarekisteriin.");
    assert.equal(promoted.content, expectedBody, id + ": only independently reviewed FI editorial changes");
  }
});
