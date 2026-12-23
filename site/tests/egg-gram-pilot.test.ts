import assert from "node:assert/strict";
import test from "node:test";
import { reviewedEggCounts, roundedEggGramRows, weighedEggRows } from "../scripts/reviewed-egg-counts";
import { projectIngredientList } from "../scripts/public-ingredient-list";
import { siteContent } from "../src/generated/content.generated";
import { formatRecipeIngredient, hasFractionalEgg, roundGramsForDisplay } from "../src/features/recipes/servings";
import { recipeJsonLd } from "../src/features/recipes/schema";
import type { RecipeIngredient, RecipeLocale } from "../src/types/content";

const locales: readonly RecipeLocale[] = ["fi", "en", "sv", "th"];
const gramPilot = {
  "bataatti-mustikkakakku": { row: 1, grams: 250, stepG: 5, servings: 8 },
  "punajuuri-suklaakakku": { row: 1, grams: 200, stepG: 5, servings: 10 },
  "bataattibrowniet": { row: 1, grams: 100, stepG: 5, servings: 9 },
} as const;
const gramEggCopy: Readonly<Record<RecipeLocale, { unit: string; item: string }>> = {
  fi: { unit: "g", item: "kananmunaa ilman kuorta" },
  en: { unit: "g", item: "egg without shell" },
  sv: { unit: "g", item: "ägg utan skal" },
  th: { unit: "กรัม", item: "ไข่ที่ไม่มีเปลือก" },
};
const displayGrams = (grams: number, locale: RecipeLocale) =>
  `${grams} ${gramEggCopy[locale].unit} ${gramEggCopy[locale].item}`;

const wholeEggControls: Readonly<Record<string, { row: number; perServing: number }>> = {
  "halloumimunakas": { row: 0, perServing: 2 },
  "shakshuka": { row: 0, perServing: 2 },
  "thai-kananmunat-kookoscurryssa": { row: 0, perServing: 1 },
  "bibimbap": { row: 6, perServing: 1 },
  "nasi-lemak": { row: 4, perServing: 1 },
  "tunisialainen-ojja": { row: 7, perServing: 1 },
  "vhh-pyttipannu": { row: 5, perServing: 1 },
};

function wholeEggText(count: number, locale: RecipeLocale): string {
  if (locale === "fi") return count === 1 ? "1 kananmuna" : `${count} kananmunaa`;
  if (locale === "en") return count === 1 ? "1 egg" : `${count} eggs`;
  if (locale === "sv") return count === 1 ? "1 ägg" : `${count} ägg`;
  return `ไข่ไก่ ${count} ฟอง`;
}

test("pilot gram rows keep canonical grams and a separate display rounding step in all four locales", () => {
  assert.deepEqual(Object.keys(roundedEggGramRows).sort(), Object.keys(gramPilot).sort());
  const seen = new Map<string, Set<string>>();
  for (const recipe of siteContent.recipes) {
    const tableRows = roundedEggGramRows[recipe.recipeId];
    if (!tableRows) continue;
    const kitchen = recipe.kitchenIngredients;
    assert.ok(kitchen, `${recipe.recipeId}/${recipe.locale}: kitchen projection exists`);
    for (const [index, measurement] of Object.entries(tableRows)) {
      assert.ok(measurement);
      const row = Number(index);
      const [grams, stepG] = measurement;
      const canonical = recipe.ingredients[row];
      const projected: RecipeIngredient = kitchen[row];
      assert.equal(canonical.amount, grams, `${recipe.recipeId}/${recipe.locale}: canonical grams unchanged`);
      assert.ok(["g", "กรัม"].includes(canonical.unit), `${recipe.recipeId}/${recipe.locale}: canonical gram unit`);
      assert.equal(projected.amount, grams, `${recipe.recipeId}/${recipe.locale}: kitchen amount stays canonical grams`);
      assert.equal(projected.eggGramsRoundingStepG, stepG, `${recipe.recipeId}/${recipe.locale}: rounding step is stored separately`);
      assert.equal(stepG, 5);
      assert.ok(grams > stepG && grams % stepG === 0, `${recipe.recipeId}: base grams and step are distinct quantities`);
      assert.equal(projected.eggSingular, undefined);
      assert.equal("eggWeightWithoutShellG" in projected, false);
      assert.equal(hasFractionalEgg(projected, 1, recipe.servings), false);
      const recipeLocales = seen.get(recipe.recipeId) ?? new Set<string>();
      recipeLocales.add(recipe.locale);
      seen.set(recipe.recipeId, recipeLocales);
    }
  }
  assert.deepEqual([...seen.keys()].sort(), Object.keys(gramPilot).sort());
  for (const [id, present] of seen) assert.deepEqual([...present].sort(), [...locales].sort(), `${id}: four published locales`);
  for (const id of Object.keys(gramPilot)) {
    assert.equal(reviewedEggCounts[id], undefined, `${id}: count projection removed`);
    assert.equal(weighedEggRows[id], undefined, `${id}: not classified as an exact weighed row`);
  }
});

test("gram pilot scales to the nearest 5 g in display, JSON-LD and all four locales without touching canonical grams", () => {
  for (const [id, expected] of Object.entries(gramPilot)) {
    const recipes = siteContent.recipes.filter(recipe => recipe.recipeId === id);
    assert.deepEqual(recipes.map(recipe => recipe.locale).sort(), [...locales].sort(), `${id}: localized entries`);
    for (const recipe of recipes) {
      const ingredient = recipe.kitchenIngredients![expected.row];
      const base = recipe.servings;
      assert.equal(base, expected.servings);
      for (const servings of [1, 2, 3, base, base + 1, base * 2]) {
        const rounded = roundGramsForDisplay(expected.grams * servings / base, expected.stepG);
        assert.equal(rounded % expected.stepG, 0);
        assert.equal(formatRecipeIngredient(ingredient, servings, base, recipe.locale), displayGrams(rounded, recipe.locale),
          `${id}/${recipe.locale}/${servings}`);
      }
      const structured = recipeJsonLd(recipe).recipeIngredient as string[];
      assert.equal(structured[expected.row], displayGrams(expected.grams, recipe.locale), `${id}/${recipe.locale}: JSON-LD`);
      assert.equal(recipe.ingredients[expected.row].amount, expected.grams, `${id}/${recipe.locale}: canonical input still exact`);
    }
  }
});

test("gram pilot sizes the worst relative small-batch rounding error explicitly", () => {
  const documentedMaximumRelativePercent = {
    "bataatti-mustikkakakku": 4,
    "punajuuri-suklaakakku": 0,
    "bataattibrowniet": 10,
  } as const;
  const observed: Record<string, number> = {};
  for (const [id, expected] of Object.entries(gramPilot)) {
    let worst = 0;
    for (let servings = 1; servings <= expected.servings * 3; servings++) {
      const exact = expected.grams * servings / expected.servings;
      const rounded = roundGramsForDisplay(exact, expected.stepG);
      assert.ok(Math.abs(rounded - exact) <= expected.stepG / 2, `${id}/${servings}: nearest-step absolute error`);
      const relativePercent = Math.abs(rounded - exact) / exact * 100;
      worst = Math.max(worst, relativePercent);
      assert.ok(relativePercent <= documentedMaximumRelativePercent[id as keyof typeof gramPilot] + 1e-9,
        `${id}/${servings}: ${relativePercent.toFixed(3)} % exceeds the documented bound`);
    }
    observed[id] = worst;
  }
  assert.ok(Math.abs(observed["bataatti-mustikkakakku"] - 4) < 1e-9);
  assert.equal(observed["punajuuri-suklaakakku"], 0);
  assert.ok(Math.abs(observed["bataattibrowniet"] - 10) < 1e-9);
});

test("rounded gram rows fail loudly if canonical grams or units drift", () => {
  const firstRow = { amount: 440, unit: "g", item: "kypsää bataattia" };
  assert.throws(() => projectIngredientList(
    "bataatti-mustikkakakku", "fi",
    [firstRow, { amount: 245, unit: "g", item: "kananmunaa ilman kuorta" }],
    [firstRow, { amount: 245, unit: "g", item: "kananmunaa ilman kuorta" }],
  ), /Stale rounded kitchen egg grams at bataatti-mustikkakakku\/fi ingredient 2/);
  assert.throws(() => projectIngredientList(
    "bataatti-mustikkakakku", "fi",
    [firstRow, { amount: 250, unit: "kpl", item: "kananmunaa ilman kuorta" }],
    [firstRow, { amount: 250, unit: "kpl", item: "kananmunaa ilman kuorta" }],
  ), /Stale rounded kitchen egg grams/);
});

test("seven whole-egg controls stay count-displayed, integral and localized at every tested serving count", () => {
  assert.deepEqual(Object.keys(wholeEggControls).sort(), [
    "bibimbap", "halloumimunakas", "nasi-lemak", "shakshuka",
    "thai-kananmunat-kookoscurryssa", "tunisialainen-ojja", "vhh-pyttipannu",
  ]);
  for (const [id, spec] of Object.entries(wholeEggControls)) {
    const recipes = siteContent.recipes.filter(recipe => recipe.recipeId === id);
    assert.deepEqual(recipes.map(recipe => recipe.locale).sort(), [...locales].sort(), `${id}: four published locales`);
    for (const recipe of recipes) {
      const ingredient = recipe.kitchenIngredients?.[spec.row];
      assert.ok(ingredient?.eggSingular, `${id}/${recipe.locale}: existing count projection`);
      assert.equal(ingredient.eggGramsRoundingStepG, undefined, `${id}/${recipe.locale}: no gram override`);
      assert.equal("eggWeightWithoutShellG" in ingredient, false, `${id}/${recipe.locale}: no weight suffix`);
      for (let servings = 1; servings <= recipe.servings * 2; servings++) {
        const count = servings * spec.perServing;
        assert.equal(formatRecipeIngredient(ingredient, servings, recipe.servings, recipe.locale), wholeEggText(count, recipe.locale),
          `${id}/${recipe.locale}/${servings}`);
        assert.equal(hasFractionalEgg(ingredient, servings, recipe.servings), false, `${id}/${recipe.locale}/${servings}: whole eggs only`);
      }
      const structured = recipeJsonLd(recipe).recipeIngredient as string[];
      assert.equal(structured[spec.row], wholeEggText(recipe.servings * spec.perServing, recipe.locale), `${id}/${recipe.locale}: JSON-LD unchanged`);
    }
  }
});
