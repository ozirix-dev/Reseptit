import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { publicReferences, recipeReferenceNote } from "../scripts/public-recipe-references";
import { linkedMethodHtml, recipeStepName } from "../src/features/recipes/instruction-metadata";
import { recipeCuisineLabel } from "../src/features/recipes/recipe-tools";
import { siteContent } from "../src/generated/content.generated";

const { recipes } = siteContent;
const source = (path: string) => readFileSync(new URL("../../" + path, import.meta.url), "utf8").replaceAll("\r\n", "\n");

test("public background links are from approved, current Finnish sources and reach each published locale", () => {
  for (const [id, reference] of Object.entries(publicReferences)) {
    const review = JSON.parse(source("docs/reviews/new-recipes/" + id + ".json"));
    assert.equal(review.recipe_id, id);
    assert.equal(review.decision, "approved", id);
    assert.equal(createHash("sha256").update(source(review.source_path)).digest("hex"), review.source_sha256, id);
    const pages = recipes.filter(recipe => recipe.recipeId === id);
    assert.ok(pages.length, id);
    for (const [, url] of reference.sources) {
      assert.ok(review.origin.sources.includes(url), url);
      assert.equal(new URL(url).protocol, "https:");
      assert.doesNotMatch(url, /github\.com|recipavo\.com/);
      for (const { locale, notesHtml } of pages) {
        const note = reference.note[locale];
        assert.ok(note && notesHtml.includes(note), id + "/" + locale);
        assert.ok(notesHtml.includes('href="' + url + '"'), id + "/" + locale);
      }
    }
  }
  assert.equal(recipeReferenceNote("unknown", "fi"), "");
  assert.equal(recipeReferenceNote("cajun-taytetyt-kananmunat", "en"), "");
  assert.match(recipeReferenceNote("cajun-taytetyt-kananmunat", "fi"), /ei ole koetestannut/);
});

test("reader notes keep image disclosures and do not promise unavailable estimates", () => {
  for (const recipe of recipes) {
    const { notesHtml, recipeId, routePath } = recipe;
    assert.doesNotMatch(notesHtml, /HOLD|SHA-256|kuvamanifestiin|EN\/SV\/TH ovat luonnoksia|R2-lähdepaketti/, routePath);
    if (recipeId === "meksikolainen-aamiais-tacot-mustapavuilla") {
      assert.match(notesHtml, /150 (g|กรัม)/);
      assert.doesNotMatch(notesHtml, /site displays|Webbplatsen visar|เว็บไซต์แสดง/);
    }
    if (["kylmasavulohilettukakku", "savupororullat-kantarelleilla", "sillikaviaari-ruisnapeilla"].includes(recipeId)) {
      assert.match(notesHtml, /tekoäly|AI/i, routePath);
    }
    if (recipeId === "bataatti-mustikkakakku") assert.match(recipe.description, /440/);
    if (recipeId === "cajun-taytetyt-kananmunat") {
      assert.equal(recipe.instructionsText.map(text => recipeStepName(recipe, text)).filter(Boolean).length, 8);
    }
  }
  assert.equal(recipeCuisineLabel({ cuisine: "indonesian", locale: "fi" }), "Indonesialainen");
  assert.equal(recipeCuisineLabel({ cuisine: "unknown", locale: "fi" }), undefined);
});

test("step anchors preserve prose and require a unique plain list matching the method in order", () => {
  const link = (instructionsHtml: string, instructionsText = ["A & B", "C"]) =>
    linkedMethodHtml({ instructionsHtml, instructionsText });
  const html = "<p>Before</p><ol><li>A &amp; B</li><li>C</li></ol><p>After</p>";
  assert.equal(link(html), '<p>Before</p><ol><li id="recipe-step-1">A &amp; B</li><li id="recipe-step-2">C</li></ol><p>After</p>');
  assert.equal(link(""), undefined);
  assert.equal(link(html, ["C", "A & B"]), undefined);
  assert.equal(link(html, ["A & B"]), undefined);
  assert.equal(link(html.replace(">C<", "><em>C</em><")), undefined);
  assert.equal(link(html.replace("</li><li>", "</li></ol><ol><li>")), undefined);
  assert.equal(link("<ul><li>A &amp; B</li><li>C</li></ul>"), undefined);
});
