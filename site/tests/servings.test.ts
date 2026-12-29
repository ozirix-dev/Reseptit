import assert from "node:assert/strict";
import test from "node:test";
import { formatIngredientAmount, formatRecipeIngredient, hasFractionalEgg, ingredientNumberLocales, nextServingCount, roundGramsForDisplay, scaleIngredient } from "../src/features/recipes/servings";

test("servings stop at one and increase in whole portions", () => {
  assert.equal(nextServingCount(1, -1), 1);
  assert.equal(nextServingCount(2, 1), 3);
});

test("ingredient amounts scale at original, half and double servings while amountless rows stay unchanged", () => {
  const ingredient = { amount: 200, unit: "g", item: "lohi" };
  assert.equal(scaleIngredient(ingredient, 4, 4).amount, 200);
  assert.equal(scaleIngredient(ingredient, 2, 4).amount, 100);
  assert.equal(scaleIngredient(ingredient, 8, 4).amount, 400);
  assert.equal(scaleIngredient({ amount: null, unit: "", item: "suolaa" }, 2, 4).amount, null);
});

test("scaling preserves recipe units and localizes original, half and double amounts", () => {
  const ingredient = { amount: 250, unit: "g", item: "perunaa" };
  const expected = {
    fi: ["250 g perunaa", "125 g perunaa", "500 g perunaa"],
    en: ["250 g perunaa", "125 g perunaa", "500 g perunaa"],
    sv: ["250 g perunaa", "125 g perunaa", "500 g perunaa"],
    th: ["250 g perunaa", "125 g perunaa", "500 g perunaa"],
  } as const;
  for (const [locale, lines] of Object.entries(expected)) {
    assert.deepEqual([4, 2, 8].map(servings => formatRecipeIngredient(ingredient, servings, 4, locale as keyof typeof expected)), lines);
  }
  assert.equal(formatRecipeIngredient({ amount: 1.25, unit: "dl", item: "kermaa" }, 2, 4, "fi"), "0,63 dl kermaa");
  assert.equal(formatRecipeIngredient({ amount: 1.25, unit: "dl", item: "kermaa" }, 8, 4, "en"), "2.5 dl kermaa");
});

test("whole eggs use kitchen fractions and whole eggs while marked baking grams round by five", () => {
  const eggs = { amount: 3, unit: "", item: "kananmunaa", eggSingular: "kananmuna" };
  assert.equal(formatRecipeIngredient(eggs, 2, 2, "fi"), "3 kananmunaa");
  assert.equal(formatRecipeIngredient(eggs, 1, 2, "fi"), "1 ½ kananmunaa");
  assert.equal(formatRecipeIngredient(eggs, 4, 2, "fi"), "6 kananmunaa");
  assert.equal(hasFractionalEgg(eggs, 1, 2), true);
  assert.equal(hasFractionalEgg(eggs, 2, 2), false);

  const bakingEgg = { amount: 250, unit: "g", item: "kananmunaa ilman kuorta", eggGramsRoundingStepG: 5 };
  assert.deepEqual([8, 4, 16].map(servings => formatRecipeIngredient(bakingEgg, servings, 8, "fi")), [
    "250 g kananmunaa ilman kuorta",
    "125 g kananmunaa ilman kuorta",
    "500 g kananmunaa ilman kuorta",
  ]);
});

test("amounts use the locale decimal separator and at most two decimals for regular amounts", () => {
  assert.equal(formatIngredientAmount(0.5, 1, 1, "fi-FI"), "0,5");
  assert.equal(formatIngredientAmount(1.333, 1, 1, "fi-FI"), "1,33");
});

test("small positive amounts keep two significant digits in all recipe locales", () => {
  for (const [locale, numberLocale] of Object.entries(ingredientNumberLocales)) {
    const decimal = locale === "fi" || locale === "sv" ? "," : ".";
    assert.equal(formatIngredientAmount(0.1, 1, 12, numberLocale), `0${decimal}0083`);
    assert.equal(formatIngredientAmount(0.01, 1, 12, numberLocale), `0${decimal}00083`);
    assert.equal(formatIngredientAmount(0, 1, 12, numberLocale), "0");
    assert.equal(formatIngredientAmount(null, 1, 12, numberLocale), "");
  }
});

test("marked egg grams scale to the nearest 5 g only in the displayed amount", () => {
  assert.equal(roundGramsForDisplay(31.25, 5), 30);
  assert.equal(roundGramsForDisplay(62.5, 5), 65);
  assert.equal(roundGramsForDisplay(11.11111111111111, 5), 10);
  assert.equal(roundGramsForDisplay(100, 5), 100);
  assert.throws(() => roundGramsForDisplay(10, 0), RangeError);
  assert.throws(() => roundGramsForDisplay(Number.NaN, 5), RangeError);

  const egg = { amount: 250, unit: "g", item: "kananmunaa ilman kuorta", eggGramsRoundingStepG: 5 };
  assert.deepEqual(
    [1, 2, 3, 8, 9, 16].map(servings => formatRecipeIngredient(egg, servings, 8, "fi")),
    ["30 g kananmunaa ilman kuorta", "65 g kananmunaa ilman kuorta", "95 g kananmunaa ilman kuorta", "250 g kananmunaa ilman kuorta", "280 g kananmunaa ilman kuorta", "500 g kananmunaa ilman kuorta"],
  );
  assert.equal(hasFractionalEgg(egg, 1, 8), false);
  assert.equal("eggGramsRoundingStepG" in egg, true);
  assert.equal(scaleIngredient(egg, 1, 8).amount, 31.25, "numeric scaling stays exact");
});

test("ordinary gram rows do not inherit nearest-5 g rounding", () => {
  const weighedEgg = { amount: 62, unit: "g", item: "kananmunaa ilman kuorta" };
  assert.equal(formatRecipeIngredient(weighedEgg, 9, 9, "fi"), "62 g kananmunaa ilman kuorta");
  assert.equal(formatRecipeIngredient(weighedEgg, 7, 9, "fi"), "48,22 g kananmunaa ilman kuorta");
});
