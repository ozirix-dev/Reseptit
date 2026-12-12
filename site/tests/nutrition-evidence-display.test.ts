import assert from "node:assert/strict";
import test from "node:test";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { RecipeEntry, RecipeLocale, RecipeNutritionEvidenceStatus } from "../src/types/content";
import { NutritionEvidenceDisclosure, nutritionEvidenceUi, publicNutritionEvidenceStatus } from "../src/features/recipes/recipe-tools";
import { RecipePortionSummary } from "../src/features/recipes/RecipePortionSummary";
import { originalPortionCarbs, type PortionEvidence } from "../src/features/recipes/gk-portion";
import { recipeJsonLd } from "../src/features/recipes/schema";
import { parseMarkdown } from "../src/content/markdown";
import { recipeFrontmatterSchema } from "../src/content/schema";

const locales: RecipeLocale[] = ["fi", "en", "sv", "th"];
const states: RecipeNutritionEvidenceStatus[] = ["current_estimate", "partial_estimate", "unverified_estimate", "unavailable", "review_required"];
const nutrition = { carbsNetG: 8, carbsTotalG: 10, proteinG: 2, fatG: 0 };
const absent = { carbsNetG: null, carbsTotalG: null, proteinG: null, fatG: null };

function recipe(locale: RecipeLocale, status?: RecipeNutritionEvidenceStatus): RecipeEntry {
  return {
    kind: "recipe", recipeId: "synthetic-evidence-display", slug: "synthetic-evidence-display",
    locale, title: "Synthetic evidence display", category: "alkuruoka", dietClass: null,
    routePath: "/synthetic-evidence-display/", image: null, description: "Synthetic fixture",
    ingredients: [{ amount: 100, unit: "g", item: "Synthetic ingredient" }],
    instructionsHtml: "<p>Prepare.</p>", instructionsText: ["Prepare."], notesHtml: "",
    servings: 2, timeTotalMin: null, difficulty: null, tags: [], nutrition: { ...nutrition },
    ...(status ? { nutritionEvidenceStatus: status } : {}),
  };
}

test("all five nutrition evidence states have visible text in every public language", () => {
  for (const locale of locales) {
    assert.equal(new Set(Object.values(nutritionEvidenceUi[locale])).size, states.length);
    for (const status of states) {
      const current = recipe(locale, status);
      const html = renderToStaticMarkup(createElement(NutritionEvidenceDisclosure, { recipe: current }));
      assert.ok(html.includes(`data-nutrition-evidence="${status}"`), locale + ": " + status);
      assert.ok(html.includes(nutritionEvidenceUi[locale][status]), locale + ": " + status);
      assert.ok(!html.includes("<details"), "the status must not require opening a disclosure");
    }
  }
});

test("older payloads remain unverified and zero is not treated as missing nutrition", () => {
  const current = recipe("fi");
  assert.equal(publicNutritionEvidenceStatus(current), "unverified_estimate");
  current.nutrition = { ...absent };
  assert.equal(publicNutritionEvidenceStatus(current), "unavailable");
  current.nutrition.fatG = 0;
  assert.equal(publicNutritionEvidenceStatus(current), "unverified_estimate");
});

test("nutrition display states preserve every JSON-LD number, unit and null omission", () => {
  for (const locale of locales) {
    for (const status of states) {
      const current = recipe(locale, status);
      const before = structuredClone(current.nutrition);
      assert.deepEqual(recipeJsonLd(current).nutrition, {
        "@type": "NutritionInformation", carbohydrateContent: "10 g", proteinContent: "2 g", fatContent: "0 g",
      });
      current.nutrition = { ...absent, proteinG: 2, fatG: 0 };
      assert.deepEqual(recipeJsonLd(current).nutrition, {
        "@type": "NutritionInformation", proteinContent: "2 g", fatContent: "0 g",
      });
      current.nutrition = { ...absent };
      assert.equal(Object.hasOwn(recipeJsonLd(current), "nutrition"), false);
      current.nutrition = before;
      renderToStaticMarkup(createElement(NutritionEvidenceDisclosure, { recipe: current }));
      assert.deepEqual(current.nutrition, before);
    }
  }
});

test("the eaten portion repeats macro evidence only when its selected value comes from macros", () => {
  for (const locale of locales) {
    for (const multiplier of [0.5, 1, 2]) {
      const current = recipe(locale, "unverified_estimate");
      const carbs = originalPortionCarbs(current.nutrition);
      assert.deepEqual(carbs, { range: { min: 10, max: 10 }, definition: "total", source: "recipe_nutrition" });
      const html = renderToStaticMarkup(createElement(RecipePortionSummary, {
        recipe: current, carbs, multiplier, batchServings: current.servings,
      }));
      assert.ok(html.includes(nutritionEvidenceUi[locale].unverified_estimate));
      assert.ok(html.includes(`data-portion-carbohydrate="total"`));
      assert.ok(html.includes(String(10 * multiplier) + (locale === "th" ? " กรัม" : " g")));

      for (const evidence of [
        { availableCarbs: { min: 4, max: 6 } },
        { modeledNetCarbs: 3 },
      ] satisfies PortionEvidence[]) {
        const independent = originalPortionCarbs(current.nutrition, evidence, current.nutritionEvidenceStatus);
        assert.equal(independent?.source, "portion_evidence");
        assert.equal(Object.hasOwn(independent!, "nutritionEvidenceStatus"), false, "macro status must not attach to separate portion evidence");
        const independentHtml = renderToStaticMarkup(createElement(RecipePortionSummary, {
          recipe: current, carbs: independent, evidence, multiplier, batchServings: current.servings,
        }));
        assert.ok(!independentHtml.includes("data-nutrition-evidence"), "independent portion evidence is not macro approval");
        assert.ok(!independentHtml.includes(nutritionEvidenceUi[locale].unverified_estimate));
      }
    }
  }
  assert.equal(originalPortionCarbs(absent), null);
  assert.deepEqual(originalPortionCarbs({ ...absent, carbsNetG: 0 }), {
    range: { min: 0, max: 0 }, definition: "net", source: "recipe_nutrition",
  });
  for (const status of states) {
    assert.deepEqual(originalPortionCarbs(nutrition, undefined, status), {
      range: { min: 10, max: 10 }, definition: "total", source: "recipe_nutrition", nutritionEvidenceStatus: status,
    }, "method-page payload carries the same macro status without changing its number");
  }
});

test("built recipe payloads retain canonical evidence state and numbers in every locale without an audit snapshot", async () => {
  const { siteContent } = await import("../src/generated/content.generated");
  const { auditTranslations } = await import("../scripts/translation-audit");
  const { createNutritionEvidenceChecker, nutritionEvidenceDisplayStatus } = await import("../scripts/nutrition-evidence-check");
  const root = path.resolve(import.meta.dirname, "../..");
  const calculationFiles = new Set(await readdir(path.join(root, "docs/nutrition/calculations"))
    .catch((error: NodeJS.ErrnoException) => error.code === "ENOENT" ? [] : Promise.reject(error)));
  const samples = new Map<string, RecipeEntry>();
  for (const current of siteContent.recipes.filter(recipe => recipe.locale === "fi")) {
    // Choose independently of the new display state: at most ten source
    // shapes (calculation present/absent × zero through four numeric fields).
    // This is sampling, never an approval or a substitute for the checker.
    const numericFields = Object.values(current.nutrition).filter(value => typeof value === "number").length;
    const key = `${calculationFiles.has(current.recipeId + ".json")}:${numericFields}`;
    if (!samples.has(key)) samples.set(key, current);
  }
  assert.ok(samples.size > 0);
  const sampleIds = [...samples.values()].map(recipe => recipe.recipeId);
  const rawFiles = new Map<string, string>();
  const sources = await auditTranslations(sampleIds, rawFiles);
  const checkNutrition = await createNutritionEvidenceChecker(root);
  for (const recipeId of sampleIds) {
    const source = sources.publishedSources.find(entry => entry.data.recipe_id === recipeId);
    assert.ok(source, recipeId + ": canonical FI source");
    const raw = rawFiles.get(source.path);
    assert.ok(raw, source.path + ": original Markdown capture");
    const canonical = recipeFrontmatterSchema.parse(parseMarkdown(raw)?.data);
    assert.equal(canonical.recipe_id, recipeId, source.path);
    const translations = sources.publishedTranslations.filter(entry => entry.data.recipe_id === recipeId);
    const checked = await checkNutrition(canonical, translations);
    const status = nutritionEvidenceDisplayStatus(checked);
    assert.notEqual(status, "review_required", recipeId);
    for (const current of siteContent.recipes.filter(recipe => recipe.recipeId === recipeId)) {
      assert.equal(current.nutritionEvidenceStatus, status, current.routePath);
      assert.deepEqual(current.nutrition, {
        carbsNetG: checked.values.carbs_net_per_serving_g,
        carbsTotalG: checked.values.carbs_total_per_serving_g,
        proteinG: checked.values.protein_per_serving_g,
        fatG: checked.values.fat_per_serving_g,
      }, current.routePath);
    }
  }
});
