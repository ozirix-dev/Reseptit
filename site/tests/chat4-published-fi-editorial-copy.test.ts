import assert from "node:assert/strict";
import { reviewedTranslationLocales, starterSnapshotText } from "./reviewed-translation-test-source";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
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

test("eight published Chat-4 FI appetizers have current public copy and source approval pins", () => {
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
