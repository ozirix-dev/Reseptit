import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { recipeDescription } from "../scripts/build-content";
import { parseMarkdown } from "../src/content/markdown";
import { assertQuantifiedCriticalIngredients, assertUniqueRecipes, assertSnackPublicationReady, snackPublicationErrors } from "../src/content/recipe-validation";
import { recipeFrontmatterSchema } from "../src/content/schema";
import { assertGlutenFreeReviewRecord } from "../scripts/gluten-free-review";
import { siteContent } from "../src/generated/content.generated";
import { reviewedEggCounts, weighedEggRows } from "../scripts/reviewed-egg-counts";
import { recipeJsonLd } from "../src/features/recipes/schema";
import { formatRecipeIngredient, hasFractionalEgg, ingredientNumberLocales } from "../src/features/recipes/servings";
import { sourceReviewNotice, sourceReviewNotices } from "../src/features/recipes/source-review-notices";

test("Recipe yield is Schema.org Text and preserves the source serving count", () => {
  for (const recipe of siteContent.recipes) {
    assert.equal(recipeJsonLd(recipe).recipeYield, String(recipe.servings));
  }
});

test("kitchen egg counts preserve the original weighed inputs in all published languages", () => {
  const weighedLocales = new Map<string, Set<string>>();
  for (const recipe of siteContent.recipes) {
    const kitchen = recipe.kitchenIngredients ?? recipe.ingredients;
    const json = recipeJsonLd(recipe);
    const structured = json.recipeIngredient as string[];
    for (const [index, measurement] of Object.entries(reviewedEggCounts[recipe.recipeId] ?? {})) {
      assert.ok(measurement);
      const [grams, count, weightShown] = measurement;
      const row = Number(index);
      assert.equal(recipe.ingredients[row].amount, grams, `${recipe.recipeId}/${recipe.locale}`);
      assert.equal(kitchen[row].amount, count);
      assert.ok(kitchen[row].eggSingular);
      assert.equal(kitchen[row].eggWeightWithoutShellG, weightShown ? grams : undefined);
      if (weightShown) {
        const format = new Intl.NumberFormat(ingredientNumberLocales[recipe.locale], { maximumFractionDigits: 2 }).format;
        const unit = recipe.locale === "th" ? "กรัม" : "g";
        assert.ok(structured[row].includes(`(${format(grams)} ${unit}`));
        const doubled = formatRecipeIngredient(kitchen[row], recipe.servings * 2, recipe.servings, recipe.locale);
        assert.ok(doubled.includes(`(${format(grams * 2)} ${unit}`));
        const locales = weighedLocales.get(recipe.recipeId) ?? new Set<string>();
        locales.add(recipe.locale);
        weighedLocales.set(recipe.recipeId, locales);
        if (recipe.recipeId === "yangzhou-paistettu-riisi" && recipe.locale === "en") {
          assert.equal(formatRecipeIngredient(kitchen[row], 1, recipe.servings, "en"), "½ egg (27.5 g without shells)");
        }
      } else {
        assert.ok(!/\b(?:g|กรัม)\b/u.test(structured[row]));
      }
    }
    for (const row of weighedEggRows[recipe.recipeId] ?? []) {
      assert.equal(kitchen[row].unit, recipe.ingredients[row].unit);
      assert.equal(kitchen[row].amount, recipe.ingredients[row].amount);
      assert.equal(kitchen[row].eggSingular, undefined);
    }
  }
  assert.equal(weighedLocales.size, 23);
  for (const locales of weighedLocales.values()) assert.deepEqual(locales, new Set(["fi", "en", "sv", "th"]));
});

test("malformed frontmatter and unsupported fields are rejected", () => {
  assert.throws(() => parseMarkdown("---\ntitle: [broken\n---\nText"));
  const recipe = siteContent.recipes[0];
  assert.throws(() => recipeFrontmatterSchema.parse({
    title: recipe.title, recipe_id: recipe.recipeId, url_slug: recipe.slug,
    category: recipe.category, language: recipe.locale, status: "published",
    ingredients: recipe.ingredients, servings: recipe.servings,
    unexpected_field: "must not be silently ignored",
  }));
});

test("total time accepts only positive safe integer minutes or unknown values", () => {
  const cases: ReadonlyArray<readonly [unknown, boolean]> = [
    [null, true], [1, true], [30, true], [Number.MAX_SAFE_INTEGER, true],
    [0, false], [-1, false], [30.5, false], ["30", false],
    [Number.MAX_SAFE_INTEGER + 1, false], [NaN, false], [Infinity, false],
  ];
  for (const language of ["fi", "en", "sv", "th"]) {
    for (const status of ["draft", "published"]) {
      const base = {
        title: "Time validation", recipe_id: "time-validation",
        url_slug: "time-validation", category: "paaruoka", language, status,
        servings: 1, ingredients: [{ amount: 100, unit: "g", item: "rice" }],
      };
      assert.equal(recipeFrontmatterSchema.safeParse(base).success, true);
      for (const [value, valid] of cases) {
        const result = recipeFrontmatterSchema.safeParse({ ...base, time_total_min: value });
        assert.equal(result.success, valid, `${language}/${status}: ${String(value)}`);
        if (result.success) assert.equal(result.data.time_total_min, value);
      }
    }
  }
  assert.throws(() => parseMarkdown("---\ntime_total_min: 30\ntime_total_min: 30\n---\nText"));
});

test("recipe images require relative WebP paths and descriptive dimensions", () => {
  const recipe = siteContent.recipes[0];
  const input = {
    title: recipe.title, recipe_id: recipe.recipeId, url_slug: recipe.slug,
    category: recipe.category, language: recipe.locale, status: "published",
    ingredients: recipe.ingredients, servings: recipe.servings,
    image: { src: "../outside.webp", alt: "Valmis ruoka", width: 1200, height: 800 },
  };
  assert.equal(recipeFrontmatterSchema.safeParse(input).success, false);
  assert.equal(recipeFrontmatterSchema.safeParse({
    ...input,
    image: { ...input.image, src: "paaruoat/ruoka.webp" },
  }).success, true);
});

test("aamupala is a supported recipe category", () => {
  const recipe = siteContent.recipes.find((entry) => entry.category === "aamupala");
  assert.ok(recipe);
  assert.equal(recipeFrontmatterSchema.safeParse({
    title: recipe.title, recipe_id: recipe.recipeId, url_slug: recipe.slug,
    category: "aamupala", language: "fi", status: "published",
    ingredients: recipe.ingredients, servings: recipe.servings,
  }).success, true);
});

test("valipala category is accepted, but drafts do not imply publication", () => {
  assert.equal(recipeFrontmatterSchema.safeParse({
    title: "Välipalaluonnos", recipe_id: "valipala-koe", url_slug: "valipala-koe",
    category: "valipala", language: "fi", status: "draft",
    ingredients: [{amount: 100, unit: "g", item: "kurkkua"}], servings: 2,
  }).success, true);
  assert.ok(!siteContent.recipes.some((entry) => entry.recipeId === "valipala-koe"));
});

test("duplicate published recipe locale and route are rejected", () => {
  const recipe = siteContent.recipes[0];
  assert.throws(() => assertUniqueRecipes([recipe, { ...recipe }]), /Duplicate published recipe translation/);
  assert.throws(() => assertUniqueRecipes([recipe, { ...recipe, recipeId: "other-recipe" }]), /Duplicate published recipe URL/);
});

test("new recipes require exact amounts for nutrition-critical ingredients", () => {
  const recipe = { ...siteContent.recipes[0], recipeId: "future-recipe", locale: "fi" as const,
    ingredients: [{ amount: null, unit: "", item: "oliiviöljyä" }] };
  assert.throws(() => assertQuantifiedCriticalIngredients([recipe]), /oliiviöljyä needs a numeric amount and unit/);
  assert.doesNotThrow(() => assertQuantifiedCriticalIngredients([{
    ...recipe, ingredients: [{ amount: 15, unit: "ml", item: "oliiviöljyä" }],
  }]));
  assert.doesNotThrow(() => assertQuantifiedCriticalIngredients(siteContent.recipes));
});


test("second snack review batch matches its source ledger and cannot publish duplicates", async () => {
  const { readFileSync } = await import("node:fs");
  const path = await import("node:path");
  const root = path.resolve(import.meta.dirname, "../..");
  const ledger = JSON.parse(readFileSync(path.join(root, "docs/reviews/valipalat/era-02/source-bindings.json"), "utf8")) as {
    status: string; published: boolean; publicationAuthorized: boolean; glycemicLoadStatus: string;
    recipes: Array<{ id: string; servings: number; status: string; gk: string;
      sourceFile: string; ingredients: Array<{ grams: number; unit: string; item: string; sourceId: string | null }> }>;
  };
  const foodRecords = JSON.parse(readFileSync(path.join(root, "docs/nutrition/food-records.json"), "utf8")) as Array<{ id: string }>;
  const knownIds = new Set(foodRecords.map(row => row.id));
  assert.equal(ledger.status, "DRAFT_SOURCE_MAPPING_ONLY");
  assert.equal(ledger.published, false);
  assert.equal(ledger.publicationAuthorized, false);
  assert.equal(ledger.glycemicLoadStatus, "HOLD_ALL");
  assert.equal(ledger.recipes.length, 5);
  for (const recipe of ledger.recipes) {
    const md = parseMarkdown(readFileSync(path.join(root, recipe.sourceFile), "utf8"));
    assert.ok(md, recipe.sourceFile);
    const actual = recipeFrontmatterSchema.parse(md.data);
    assert.equal(actual.recipe_id, recipe.id);
    assert.equal(actual.url_slug, recipe.id);
    assert.equal(actual.category, "valipala");
    assert.equal(actual.language, "fi");
    assert.equal(actual.status, "draft");
    assert.equal(actual.servings, recipe.servings);
    assert.equal(recipe.status, "REVIEW_REQUIRED");
    assert.equal(recipe.gk, "HOLD");
    assert.equal(actual.ingredients.length, recipe.ingredients.length);
    for (let i = 0; i < actual.ingredients.length; i++) {
      assert.equal(actual.ingredients[i].amount, recipe.ingredients[i].grams);
      assert.equal(actual.ingredients[i].unit, recipe.ingredients[i].unit);
      assert.equal(actual.ingredients[i].item, recipe.ingredients[i].item);
      const id = recipe.ingredients[i].sourceId;
      if (id !== null) assert.ok(knownIds.has(id), `${recipe.id} unknown food source: ${id}`);
    }
    const published = siteContent.recipes.filter(item => item.recipeId === recipe.id);
    if (published.length > 0) {
      const sourcePath = `reseptit/valipalat/${recipe.id}.md`;
      const source = readFileSync(path.join(root, sourcePath), "utf8");
      const document = parseMarkdown(source);
      assert.ok(document, sourcePath);
      const canonical = recipeFrontmatterSchema.parse(document.data);
      const review = JSON.parse(readFileSync(
        path.join(root, "docs/reviews/new-recipes", `${recipe.id}.json`), "utf8",
      ));
      assert.notEqual(sourcePath, recipe.sourceFile);
      assert.equal(canonical.recipe_id, recipe.id);
      assert.equal(canonical.status, "published");
      assert.equal(review.source_path, sourcePath);
      assert.equal(review.source_sha256, createHash("sha256").update(source.replace(/\r\n/g, "\n")).digest("hex"));
      assert.equal(review.decision, "approved");
      assert.equal(published.filter(item => item.locale === "fi").length, 1);
    }
  }
  assert.ok(siteContent.recipes.some(item => item.recipeId === "munakasmuffinit" && item.locale === "fi"),
    "existing muffins must be reused, not duplicated");
  assert.ok(!siteContent.recipes.some(item => item.recipeId === "suklaamousse-keto" && item.locale === "fi"),
    "the old mousse title-only stub must not be presented as published");
});

test("new published snacks fail closed without photo and nutrition evidence", () => {
  const candidate = {
    recipe_id: "valipala-julkaisukoe",
    category: "valipala",
    status: "draft",
    ingredients: [{ amount: 80, unit: "g", item: "juustoa" }],
  };
  assert.deepEqual(snackPublicationErrors(candidate), []);
  const proposed = { ...candidate, status: "published" };
  assert.throws(() => assertSnackPublicationReady(proposed), /approved WebP image/);
  assert.ok(snackPublicationErrors(proposed).some(error => error.includes("carbs_net_per_serving_g")));
  const withImage = {
    ...proposed,
    image: { src: "valipalat/test-recipe.webp", alt: "Valmis välipala", width: 1600, height: 900 },
  };
  assert.ok(!snackPublicationErrors(withImage).some(error => error.includes("WebP image")));
  const ready = {
    ...withImage, carbs_net_per_serving_g: 1, carbs_total_per_serving_g: 2,
    protein_per_serving_g: 12, fat_per_serving_g: 10,
  };
  assert.doesNotThrow(() => assertSnackPublicationReady(ready));
  assert.ok(snackPublicationErrors({ ...ready, carbs_total_per_serving_g: 0.5 })
    .some(error => error.includes("below net carbohydrates")));
  assert.ok(snackPublicationErrors({ ...ready, ingredients: [{ amount: null, unit: "", item: "juustoa" }] })
    .some(error => error.includes("quantified amount")));
  assert.ok(snackPublicationErrors({ ...ready, image: { ...ready.image, src: "paaruoat/test.webp" } })
    .some(error => error.includes("kuvat/valipalat/")));
  assert.doesNotThrow(() => assertSnackPublicationReady({ ...proposed, category: "paaruoka" }));
});

test("gluten-free metadata fails closed without dated recipe-level evidence", () => {
  const base = {
    title: "Gluteeniton laatutesti", recipe_id: "gluteeniton-laatutesti",
    url_slug: "gluteeniton-laatutesti", language: "fi", category: "leivonnainen",
    status: "draft", servings: 4, ingredients: [{ amount: 150, unit: "g", item: "perunajauhoa" }],
  };
  assert.equal(recipeFrontmatterSchema.safeParse({ ...base, gluten_free: true }).success, false);
  assert.equal(recipeFrontmatterSchema.safeParse({ ...base, gluten_free: false }).success, true);
  const review = { evidence_ref: "docs/reviews/gluteeniton/gluteeniton-laatutesti.md", reviewed_at: "2026-11-11", reviewer: "Resepti katselmoija" };
  assert.equal(recipeFrontmatterSchema.safeParse({ ...base, gluten_free: true, gluten_free_review: review }).success, true);
  assert.equal(recipeFrontmatterSchema.safeParse({ ...base, gluten_free: true, gluten_free_review: { ...review, evidence_ref: "../other.md" } }).success, false);
  assert.equal(recipeFrontmatterSchema.safeParse({ ...base, gluten_free_review: review }).success, false);
});

test("gluten-free source-evidence binding refuses missing, stale and incomplete approvals", () => {
  const bind = { recipeId: "gf-demo", language: "fi" as const, reviewedAt: "2026-11-11", reviewer: "Toimitus", sourceSha256: "a".repeat(64) };
  const evidence = [
    "recipe_id: gf-demo", "language: fi", "reviewed_at: 2026-11-11",
    "reviewer: Toimitus", `source_sha256: ${"a".repeat(64)}`,
    "decision: approved", "ingredient_checks: complete", "cross_contact: reviewed",
  ].join("\n");
  assert.doesNotThrow(() => assertGlutenFreeReviewRecord(bind, evidence));
  assert.throws(() => assertGlutenFreeReviewRecord({ ...bind, sourceSha256: "b".repeat(64) }, evidence), /GLUTEN_FREE_REVIEW_MISMATCH/);
  assert.throws(() => assertGlutenFreeReviewRecord(bind, evidence.replace("decision: approved", "decision: hold")), /GLUTEN_FREE_REVIEW_MISMATCH/);
  assert.throws(() => assertGlutenFreeReviewRecord(bind, evidence.replace("cross_contact: reviewed", "")), /GLUTEN_FREE_REVIEW_MISMATCH/);
  assert.throws(() => assertGlutenFreeReviewRecord(bind, ""), /GLUTEN_FREE_REVIEW_MISMATCH/);
});


test("a retired F25 recipe has no public review notice or recipe page", () => {
  const id = "karibia-plantain-aamiaislautanen";
  assert.equal(sourceReviewNotice(id), null);
  assert.equal(Object.hasOwn(sourceReviewNotices, id), false);
  assert.ok(!siteContent.recipes.some(recipe => recipe.recipeId === id));
});

test("recipe descriptions come from the lead or description, with reviewed copy as a fallback", () => {
  const ingredients = [{ item: "tomato" }, { item: "eggs" }];
  const fallback = "Eggs simmer in a tomato and pepper sauce.";
  const lead = "# Shakshuka\n\nEggs cook in a tomato sauce.\n\n## Instructions\n\n1. Chop the onion.";
  assert.equal(recipeDescription(lead, "", "en", ingredients, { fallback }), "Eggs cook in a tomato sauce.");
  assert.equal(recipeDescription(lead, "The sauce has a little smoked paprika.", "en", ingredients),
    "The sauce has a little smoked paprika.");
  assert.equal(recipeDescription("# Eggs\n\n## Instructions\n\n1. Chop the onion.", "", "en", ingredients, { fallback }), fallback);
  assert.equal(recipeDescription("# Eggs\n\nWeigh the eggs without their shells.\n\n## Notes\n\nCheck the package.", "", "en", ingredients), "Made with tomato and eggs.");
  assert.equal(recipeDescription("# Falafel\n\nChickpeas and herbs hold together as they bake.", "", "en", ingredients),
    "Chickpeas and herbs hold together as they bake.");
});

test("published editorial copy reaches the recipe and JSON-LD without bypassing holds", () => {
  const find = (id: string) => siteContent.recipes.find(recipe => recipe.recipeId === id && recipe.locale === "fi");
  const muffins = find("munakasmuffinit");
  assert.ok(muffins);
  assert.match(muffins.description, /pekonia, pinaattia ja cheddaria/);
  assert.equal(recipeJsonLd(muffins).description, muffins.description);
  assert.match(muffins.seoDescription ?? "", /pekonista, pinaatista ja cheddarista/);
  assert.match(muffins.notesHtml ?? "", /talteen otettu pekonirasva/);
  assert.doesNotMatch(muffins.instructionsHtml, /Syö kaikki luetellut/);
  const hold = "Älä valmista ruokaa tämän version mukaan.";
  assert.equal(recipeDescription("# Recipe\n\nA good lead.", "", "fi", [], {
    hold, editorial: "Public copy", fallback: "Search copy",
  }), hold);
  assert.equal(find("intialainen-idli-kookoschutneylla"), undefined);
});

test("reviewed cabbage descriptions are selected in EN, SV and TH", () => {
  for (const recipeId of ["vhh-kaalilaatikko", "jauheliha-kaalikeitto-vhh"]) {
    for (const locale of ["en", "sv", "th"]) {
      const recipe = siteContent.recipes.find(entry => entry.recipeId === recipeId && entry.locale === locale);
      assert.ok(recipe?.seoDescription, recipeId + "/" + locale);
      assert.equal(recipe.description, recipe.seoDescription);
    }
  }
});

test("lohilaatikko projects its counted eggs to kitchen fractions in all four languages", () => {
  const recipes = siteContent.recipes.filter((recipe) => recipe.recipeId === "perinteinen-lohilaatikko");
  assert.deepEqual(new Set(recipes.map(({ locale }) => locale)), new Set(["fi", "en", "sv", "th"]));
  for (const recipe of recipes) {
    const egg = recipe.kitchenIngredients?.find((ingredient) => ingredient.eggSingular);
    assert.ok(egg, recipe.locale);
    assert.equal(egg.amount, 3);
    assert.ok(hasFractionalEgg(egg, 1, recipe.servings));
    assert.match(formatRecipeIngredient(egg, 1, recipe.servings, recipe.locale), /⅗/u);
    assert.equal(hasFractionalEgg(egg, recipe.servings, recipe.servings), false);
  }
});
