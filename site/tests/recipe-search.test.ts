import {originalGlycemicLoadCategory} from '../scripts/glycemic-load-filter';
import assert from "node:assert/strict";
import test from "node:test";
import { siteContent } from "../src/generated/content.generated";
import { emptyRecipeFilters, filterRecipes, normalizeSearchText, parseRecipeFilters, recipeFiltersToSearch, recipeSearchEntry, type RecipeCategory, type RecipeFilters, type SearchRecipe } from "../src/features/recipes/recipe-search";
import { contentForRoute, localeIndexes, summarizeRecipe } from "../src/content/route-data";
import { recipeFacets } from "../src/content/recipe-facets";
import { isRecipavoHeroPreviewEnabled, recipavoHeroCopy } from "../src/features/recipes/recipavo-hero";
import { homepageLabels, homepagePickLimit, homepagePicks, homepageTopics } from "../src/features/recipes/home-preview";
import { glycemicLoadFilterCategories } from "../src/generated/glycemic-load-filters.generated";

const finnishRecipes = siteContent.recipes.filter((recipe) => recipe.locale === "fi");

test("browse facets derive from source metadata and remain identical across translations", () => {
  assert.deepEqual(recipeFacets(["kananmuna"], []), { cuisine: null, ingredientGroups: ["eggs"] });
  assert.deepEqual(recipeFacets(["broileri", "kikherne"], ["intialainen"]), { cuisine: "indian", ingredientGroups: ["chicken", "legumes"] });
  assert.equal(recipeFacets(["naudan jauheliha"], ["meksikolainen"]).cuisine, "mexican");
  assert.equal(recipeFacets(["lohi"], ["japanilainen"]).cuisine, "japanese");
  assert.equal(recipeFacets([], ["korealainen"]).cuisine, "korean");
  assert.equal(recipeFacets([], ["vietnamilainen"]).cuisine, "vietnamese");
  assert.equal(recipeFacets([], ["indonesialainen"]).cuisine, "indonesian");
  assert.equal(recipeFacets([], ["malesialainen"]).cuisine, "malaysian");
  assert.equal(recipeFacets([], ["karibia"]).cuisine, "caribbean");
  assert.equal(recipeFacets([], ["lähi-itä"]).cuisine, "middle-eastern");
  assert.equal(recipeFacets([], ["pohjoisafrikkalainen"]).cuisine, "north-african");
  for (const recipe of siteContent.recipes) {
    const source = finnishRecipes.find(item => item.recipeId === recipe.recipeId)!;
    assert.equal(recipe.cuisine, source.cuisine);
    assert.deepEqual(recipe.ingredientGroups, source.ingredientGroups);
  }
});

test("egg facets match an individual metadata value among other ingredients in every locale", () => {
  assert.deepEqual(recipeFacets(["kaura", " MUNA ", "kerma"], []).ingredientGroups, ["eggs"]);
  assert.deepEqual(recipeFacets(["muna", "muna"], []).ingredientGroups, ["eggs"]);
  assert.deepEqual(recipeFacets(["munakoiso"], []).ingredientGroups, ["vegetables"]);
  // Exercise the metadata with localized fixtures; no draft needs publishing.
  for (const locale of ["fi", "en", "sv", "th"] as const) {
    const recipe = { ...siteContent.recipes.find(recipe => recipe.locale === locale)!, ...recipeFacets(["kaura", "muna", "kerma"], []) };
    assert.ok(recipe.ingredientGroups?.includes("eggs"), recipe.locale);
    assert.equal(filterRecipes([recipe], { ...emptyRecipeFilters, ingredient: "eggs" }, recipe.locale).length, 1);
  }
});

test("browse groups cover observed Finnish inflections without substring false positives", () => {
  for (const value of ["nakki", "nakit", "makkara", "poronkäristys", "ankka", "porsaan lapaa"]) {
    assert.deepEqual(recipeFacets([value], []).ingredientGroups, ["meat"], value);
  }
  for (const value of ["sieni", "sienet", "kasvikset", "kesakurpitsa", "kesäkurpitsa"]) {
    assert.deepEqual(recipeFacets([value], []).ingredientGroups, ["vegetables"], value);
  }
  assert.deepEqual(recipeFacets(["kananmuna", "munakoiso", "riisi", "kerma", "kanaliemi"], ["constructor"]).ingredientGroups, ["vegetables", "eggs"]);
  assert.equal(recipeFacets([], ["constructor"]).cuisine, null);
  for (const recipeId of ["nakkikeitto-kukkakaalilla", "nakkikastike-kukkakaalimuusi"]) {
    const versions = siteContent.recipes.filter(recipe => recipe.recipeId === recipeId);
    assert.equal(versions.length, 4, recipeId);
    for (const recipe of versions) assert.equal(filterRecipes([recipe], { ...emptyRecipeFilters, ingredient: "meat" }, recipe.locale).length, 1, `${recipeId}/${recipe.locale}`);
  }
});

test("time, cuisine and main ingredient filters combine and survive URL round trips", () => {
  const filters = { ...emptyRecipeFilters, maxTime: 60, cuisine: "thai", ingredient: "chicken" };
  assert.deepEqual(parseRecipeFilters(recipeFiltersToSearch(filters), ["all"]), filters);
  assert.deepEqual(parseRecipeFilters("?time=-5&cuisine=bad&ingredient=bad", ["all"]), emptyRecipeFilters);
  const results = filterRecipes(finnishRecipes, filters, "fi");
  assert.ok(results.length > 0);
  assert.ok(results.every(recipe => recipe.timeTotalMin !== null && recipe.timeTotalMin <= 60 && recipe.cuisine === "thai" && recipe.ingredientGroups?.includes("chicken")));
  assert.equal(filterRecipes([{ ...results[0], timeTotalMin: null }], filters, "fi").length, 0);
  const thai = siteContent.recipes.filter(recipe => recipe.locale === "th");
  const resultsWithThaiVersion = results.filter(recipe => thai.some(thaiRecipe => thaiRecipe.recipeId === recipe.recipeId));
  assert.deepEqual(filterRecipes(thai, filters, "th").map(recipe => recipe.recipeId).sort(), resultsWithThaiVersion.map(recipe => recipe.recipeId).sort());
  for (const buns of siteContent.recipes.filter(recipe => recipe.recipeId === "keto-kauralesesampylat")) {
    assert.equal(buns.timeTotalMin, null, "45-minute work and baking estimate excludes unmeasured required cooling");
    assert.match(buns.notesHtml, /45/);
  }
  assert.equal(filterRecipes(finnishRecipes, { ...emptyRecipeFilters, cuisine: "mexican" }, "fi").length, 15);
  const japanese = filterRecipes(finnishRecipes, { ...emptyRecipeFilters, cuisine: "japanese" }, "fi");
  assert.ok(japanese.some(recipe => recipe.recipeId === "japanilainen-okayu-umeboshipluumulla"));
  const dosaId = "intialainen-masala-dosa";
  const indian = { ...emptyRecipeFilters, cuisine: "indian" as const };
  for (const locale of ["fi", "en", "sv", "th"] as const) {
    const recipes = siteContent.recipes.filter(recipe => recipe.locale === locale);
    assert.ok(filterRecipes(recipes, indian, locale).some(recipe => recipe.recipeId === dosaId), locale);
  }
  assert.ok(!japanese.some(recipe => recipe.recipeId === "japanilainen-yaki-onigiri-misolla"));
  assert.ok(!japanese.some(recipe => recipe.recipeId === "japanilainen-miso-tofu-paksoi"));
});

test("search normalization folds Finnish and Swedish diacritics while preserving Thai tone marks", () => {
  assert.equal(normalizeSearchText("  ÄÄKKÖSET   LOHI ", "fi"), "aakkoset lohi");
  assert.equal(normalizeSearchText("ÅÄÖ", "sv"), "aao");
  assert.equal(normalizeSearchText("ข้าว", "th"), "ข้าว");
  assert.equal(normalizeSearchText("ข่าว", "th"), "ข่าว");
  assert.notEqual(normalizeSearchText("ข้าว", "th"), normalizeSearchText("ข่าว", "th"));
  const thaiRecipe = siteContent.recipes.find((recipe) => recipe.locale === "th");
  assert.ok(thaiRecipe);
  const riceRecipe = { ...thaiRecipe, title: "ข้าว", ingredients: [], description: "", tags: [] };
  assert.equal(filterRecipes([riceRecipe], { ...emptyRecipeFilters, query: "ข้าว" }, "th").length, 1);
  assert.equal(filterRecipes([riceRecipe], { ...emptyRecipeFilters, query: "ข่าว" }, "th").length, 0);
});

test("search finds titles, ingredients, descriptions and tags; all words must match", () => {
  assert.ok(filterRecipes(finnishRecipes, { ...emptyRecipeFilters, query: "lohi kerma" }, "fi").some((recipe) => recipe.title.includes("lohikeitto")));
  assert.ok(filterRecipes(finnishRecipes, { ...emptyRecipeFilters, query: "raejuusto" }, "fi").length > 0);
  assert.ok(filterRecipes(finnishRecipes, { ...emptyRecipeFilters, query: "VHH" }, "fi").length > 0);
  assert.deepEqual(filterRecipes(finnishRecipes, { ...emptyRecipeFilters, query: "lohi mahdoton" }, "fi"), []);
});

test("category and diet filters use structured recipe fields and combine with AND", () => {
  const keto = filterRecipes(finnishRecipes, { ...emptyRecipeFilters, diet: "keto" }, "fi");
  assert.ok(keto.length > 0);
  assert.ok(keto.every((recipe) => recipe.dietClass === "keto"));
  const vhh = filterRecipes(finnishRecipes, { ...emptyRecipeFilters, diet: "vhh" }, "fi");
  assert.ok(vhh.length > keto.length);
  assert.ok(vhh.every((recipe) => recipe.dietClass !== null));
  const combined = filterRecipes(finnishRecipes, { query: "kukkakaali", category: "paaruoka", diet: "vhh" }, "fi");
  assert.ok(combined.length > 0);
  assert.ok(combined.every((recipe) => recipe.category === "paaruoka" && recipe.dietClass !== null));
});

test("valipala category survives URL filtering and combines with diet", () => {
  const sample = { ...finnishRecipes[0], category: "valipala" as const, dietClass: "keto" as const };
  const filters = parseRecipeFilters("?category=valipala&diet=keto", ["all", "valipala", "paaruoka"]);
  assert.equal(recipeFiltersToSearch(filters), "?category=valipala&diet=keto");
  assert.deepEqual(filterRecipes([sample, finnishRecipes[0]], filters, "fi").map(item => item.recipeId), [sample.recipeId]);
});

test("URL filters normalize whitespace and reject unknown categories and diet values", () => {
  const parsed = parseRecipeFilters("?q=%20lohi++kerma%20&category=unknown&diet=invalid", ["all", "paaruoka"]);
  assert.deepEqual(parsed, { query: "lohi kerma", category: "all", diet: "all" });
  const search = recipeFiltersToSearch({ query: "  lohi   kerma ", category: "paaruoka", diet: "keto" });
  assert.equal(search, "?q=lohi+kerma&category=paaruoka&diet=keto");
  assert.deepEqual(parseRecipeFilters(search, ["all", "paaruoka"]), { query: "lohi kerma", category: "paaruoka", diet: "keto" });
  assert.deepEqual(parseRecipeFilters("?diet=keto", ["all", "paaruoka"], ["vhh"]), { query: "", category: "all", diet: "all" });
  assert.equal(recipeFiltersToSearch(emptyRecipeFilters), "");
});

test("a search in a translated directory stays within that locale", () => {
  for (const [locale, query] of [["en", "beef macaroni"], ["th", "โปรตีนสูง"]] as const) {
    const directory = siteContent.recipes.filter((recipe) => recipe.locale === locale);
    const results = filterRecipes(directory, { ...emptyRecipeFilters, query }, locale);
    assert.ok(results.some((recipe) => recipe.recipeId === "jauheliha-makaronilaatikko"), locale);
    assert.ok(results.every((recipe) => recipe.locale === locale), locale);
  }
});

test("GK URL parameter is strict, composable and round-trippable", () => {
  assert.deepEqual(parseRecipeFilters("?gl=bad", ["all"]), emptyRecipeFilters);
  assert.deepEqual(parseRecipeFilters("?gl=low&diet=vhh", ["all"]), { ...emptyRecipeFilters, diet: "vhh", gl: "low" });
  assert.equal(recipeFiltersToSearch({ ...emptyRecipeFilters, gl: "medium", maxTime: 30 }), "?time=30&gl=medium");
  assert.deepEqual(parseRecipeFilters("?gl=medium&time=30", ["all"]), { ...emptyRecipeFilters, maxTime: 30, gl: "medium" });
  assert.equal(recipeFiltersToSearch({ ...emptyRecipeFilters, gl: undefined }), "");
});

test("GK filter excludes missing values and combines with category and time", () => {
  const low = finnishRecipes.find(recipe => recipe.category === "aamupala")!;
  const medium = finnishRecipes.find(recipe => recipe.category === "alkuruoka")!;
  const high = finnishRecipes.find(recipe => recipe.category === "paaruoka")!;
  const missing = finnishRecipes.find(recipe => recipe.category === "jalkiruoka")!;
  const sample = [low, medium, high, missing];
  const categories = { [low.recipeId]: "low", [medium.recipeId]: "medium", [high.recipeId]: "high" } as const;
  assert.deepEqual(filterRecipes(sample, { ...emptyRecipeFilters, gl: "low" }, "fi", categories).map(recipe => recipe.recipeId), [low.recipeId]);
  assert.deepEqual(filterRecipes(sample, { ...emptyRecipeFilters, gl: "medium" }, "fi", categories).map(recipe => recipe.recipeId), [medium.recipeId]);
  assert.deepEqual(filterRecipes(sample, { ...emptyRecipeFilters, gl: "high" }, "fi", categories).map(recipe => recipe.recipeId), [high.recipeId]);
  assert.deepEqual(filterRecipes(sample, { ...emptyRecipeFilters, gl: "low", category: "paaruoka" }, "fi", categories), []);
  assert.deepEqual(filterRecipes(sample, { ...emptyRecipeFilters, gl: "low" }, "fi"), [], "missing GK is not treated as low");
  assert.deepEqual(filterRecipes(sample, { ...emptyRecipeFilters, gl: "low", maxTime: 30 }, "fi", categories).every(recipe => recipe.timeTotalMin !== null && recipe.timeTotalMin <= 30), true);
});

test("GK index only exposes supported original categories", () => {
  assert.ok(Object.keys(glycemicLoadFilterCategories).length > 0);
  assert.equal(glycemicLoadFilterCategories["vhh-kaalikaarryleet"], undefined, "keeps the published estimate, but its modeled class is unstable");
  assert.equal(glycemicLoadFilterCategories["taytetyt-kananmunat-yrteilla"], "low", "reviewed verbal class participates at one serving");
  assert.equal(glycemicLoadFilterCategories["tonnikalatayte-kurkkukupeissa"], "low", "the measured recipe serving has a reviewed verbal class");
  assert.equal(glycemicLoadFilterCategories["herne-auringonkukkalevite"], undefined, "a bread-excluded estimate does not categorize the serving suggestion");
  assert.equal(glycemicLoadFilterCategories["linssimakaronilaatikko"], undefined, "a known carbohydrate ingredient does not establish a GK class");
  assert.equal(glycemicLoadFilterCategories["kebab-munakasrulla"], undefined, "withheld sources never enter the filter");
  const calculated = finnishRecipes.find(recipe => glycemicLoadFilterCategories[recipe.recipeId]);
  assert.ok(calculated);
  for (const locale of ["fi", "en", "sv", "th"] as const) {
    const translated: (typeof siteContent.recipes)[number] | undefined = siteContent.recipes.find(recipe => recipe.recipeId === calculated.recipeId && recipe.locale === locale);
    if (translated) assert.equal(filterRecipes([translated], { ...emptyRecipeFilters, gl: glycemicLoadFilterCategories[calculated.recipeId] }, locale, glycemicLoadFilterCategories).length, 1);
  }
});

test('original GK categories keep exact boundaries and reject contradictory or incomplete estimates', () => {
  const estimate = (point: number | null, min = point!, max = point!) => ({status: 'CALCULATED', confidence: 'LOW', glycemicLoadPerServing: point, glycemicLoadRangePerServing: {min, max}});
  for (const [point, expected] of [[0, 'low'], [10, 'low'], [10.01, 'medium'], [19.99, 'medium'], [20, 'high']] as const) {
    assert.equal(originalGlycemicLoadCategory(estimate(point)), expected);
  }
  for (const value of [estimate(10, 9, 11), estimate(20, 19, 21), estimate(30, 1, 3), estimate(2, 3, 1), estimate(-1), estimate(NaN), estimate(null), {...estimate(2), status: 'INSUFFICIENT SOURCE DATA'}, {...estimate(2), confidence: null}]) {
    assert.equal(originalGlycemicLoadCategory(value), null);
  }
});

test('rounded published points and precise scenario ranges must share the filter category', () => {
  const estimate = {status: 'CALCULATED', confidence: 'LOW', glycemicLoadPerServing: 20, glycemicLoadRangePerServing: {min: 20.00004, max: 20.00005}};
  assert.equal(originalGlycemicLoadCategory(estimate), 'high');
  assert.equal(originalGlycemicLoadCategory({...estimate, glycemicLoadPerServing: 9.99, glycemicLoadRangePerServing: {min: 10.01, max: 10.02}}), null);
});


test("Recipavo phase-1 preview copy is localized and never promises unavailable features", () => {
  for (const locale of ["fi", "en", "sv", "th"] as const) {
    const hero = recipavoHeroCopy[locale];
    assert.equal(hero.brand, "Recipavo");
    assert.ok(hero.homeDestination && hero.tagline && hero.title && hero.intro && hero.details && hero.footer, locale);
    assert.ok(hero.title.length < 90 && hero.intro.length < 250, locale);
    assert.ok(!/Plus|Päiväkirja|Diary|สมัครสมาชิก/i.test([hero.title, hero.intro, hero.details].join(" ")), locale);
  }
  // The feature must remain disabled in ordinary builds, including plain Node tests.
  if (!import.meta.env?.VITE_RECIPAVO_HERO_PREVIEW) assert.equal(isRecipavoHeroPreviewEnabled(), false);
});

test("Recipavo homepage preview examples are deterministic, localized and all link to published recipes", () => {
  for (const locale of ["fi", "en", "sv", "th"] as const) {
    const recipes = siteContent.recipes.filter((item) => item.locale === locale);
    const originalOrder = recipes.map((item) => item.recipeId);
    const picks = homepagePicks(recipes, { locale });
    assert.equal(picks.length, Math.min(homepagePickLimit, recipes.length), locale);
    assert.deepEqual(homepagePicks([...recipes].reverse(), { locale }).map((item) => item.recipeId), picks.map((item) => item.recipeId), locale);
    assert.equal(picks[0]?.recipeId, homepagePicks(recipes)[0]?.recipeId, locale);
    assert.deepEqual(contentForRoute(siteContent.recipes, localeIndexes[locale], true).recipes.map((item) => item.routePath),
      picks.map((item) => item.routePath), locale);
    assert.equal(new Set(picks.map((item) => item.recipeId)).size, picks.length, locale);
    assert.ok(picks.every((item) => item.locale === locale && item.routePath.startsWith("/") && recipes.includes(item)), locale);
    assert.ok(new Set(picks.map((item) => item.category)).size >= 3, locale);
    assert.deepEqual(recipes.map((item) => item.recipeId), originalOrder, "selection must not mutate the original order");
    const topics = homepageTopics(recipes);
    assert.ok(topics.length >= 4 && topics.length <= 7, locale);
    assert.ok(topics.every((topic) => recipes.some((item) => topic.kind === "category"
      ? item.category === topic.value || item.additionalCategories?.includes(topic.value) : topic.value === "keto" ? item.dietClass === "keto" : item.dietClass !== null)), locale);
    assert.ok(homepageLabels[locale].topics && homepageLabels[locale].picks && homepageLabels[locale].allRecipes(recipes.length), locale);
  }
});

test("homepage preview keeps unillustrated recipes reachable when insufficient image picks exist", () => {
  const illustrated = finnishRecipes.find((item) => item.image !== null)!;
  const sample = [
    { recipeId: "third", routePath: "/third/", category: "aamupala" as const, image: null },
    { recipeId: "first", routePath: "/first/", category: "paaruoka" as const, image: illustrated.image },
    { recipeId: "second", routePath: "/second/", category: "jalkiruoka" as const, image: null },
  ];
  assert.deepEqual(homepagePicks(sample, { limit: 3 }).map((item) => item.recipeId), ["first", "third", "second"]);
  assert.deepEqual(homepagePicks(sample, { limit: 0 }), []);
});


test("gluten-free filter is explicit, independent of keto/VHH and fail-closed", () => {
  const baseline = finnishRecipes[0];
  const verified = { ...baseline, recipeId: "gf-reviewed", glutenFree: true, dietClass: "keto" as const };
  const unreviewed = { ...baseline, recipeId: "gf-unknown", glutenFree: undefined, dietClass: "keto" as const };
  const falseClaim = { ...baseline, recipeId: "gf-rejected", glutenFree: false, dietClass: null };
  const items = [verified, unreviewed, falseClaim];
  const filter = { ...emptyRecipeFilters, glutenFree: true, diet: "keto" as const };
  assert.equal(recipeFiltersToSearch(filter), "?diet=keto&gluten_free=1");
  assert.deepEqual(parseRecipeFilters("?diet=keto&gluten_free=1", ["all"]), filter);
  assert.deepEqual(filterRecipes(items, filter, "fi").map(item => item.recipeId), ["gf-reviewed"]);
  assert.deepEqual(filterRecipes(items, { ...emptyRecipeFilters, glutenFree: true }, "fi").map(item => item.recipeId), ["gf-reviewed"]);
  assert.deepEqual(parseRecipeFilters("?gluten_free=yes", ["all"]), emptyRecipeFilters);
  assert.deepEqual(parseRecipeFilters("?gluten_free=0", ["all"]), emptyRecipeFilters);
  assert.equal(recipeFiltersToSearch({ ...emptyRecipeFilters, glutenFree: undefined }), "");
  assert.equal(filterRecipes([unreviewed, falseClaim], { ...emptyRecipeFilters, glutenFree: true }, "fi").length, 0, "unknown and explicitly false classifications fail closed");
});


test("source-pinned dietary reviews are consistent across all four published language routes", () => {
  const expected: Record<string, string[]> = {
    hummus: ["vegetarian", "vegan", "pescatarian"],
    caponata: ["vegetarian", "vegan", "pescatarian"],
    munakokkeli: ["vegetarian", "pescatarian"],
    bouillabaisse: ["pescatarian"],
    "kermainen-lohipata": ["pescatarian"],
  };
  for (const locale of ["fi", "en", "sv", "th"] as const) {
    const local = siteContent.recipes.filter((recipe) => recipe.locale === locale);
    for (const [id, tags] of Object.entries(expected)) {
      const recipe = local.find((recipe) => recipe.recipeId === id);
      assert.ok(recipe, `${locale}/${id} must be published`);
      assert.deepEqual(recipe.dietTags, tags, `${locale}/${id} has reviewed diet tags`);
      for (const diet of tags) {
        assert.equal(filterRecipes([recipe], { ...emptyRecipeFilters, diet: diet as "vegan" | "vegetarian" | "pescatarian" }, locale).length, 1);
      }
    }
    assert.ok(filterRecipes(local, { ...emptyRecipeFilters, diet: "vegan" }, locale).some(recipe => recipe.recipeId === "hummus"));
    assert.ok(!filterRecipes(local, { ...emptyRecipeFilters, diet: "vegan" }, locale).some(recipe => recipe.recipeId === "munakokkeli"));
    assert.ok(!filterRecipes(local, { ...emptyRecipeFilters, diet: "carnivore" }, locale).some(recipe => recipe.recipeId === "munakokkeli"));
  }
  const hummus = siteContent.recipes.find(recipe => recipe.recipeId === "hummus" && recipe.locale === "fi")!;
  assert.deepEqual(filterRecipes([hummus], { ...emptyRecipeFilters, category: "alkuruoka", diet: "vegan" }, "fi").map(x => x.recipeId), ["hummus"]);
  assert.deepEqual(filterRecipes([hummus], { ...emptyRecipeFilters, category: "paaruoka", diet: "vegan" }, "fi"), []);
  assert.deepEqual(filterRecipes([hummus], { ...emptyRecipeFilters, diet: "vegan", glutenFree: true }, "fi"), [],
    "vegan reviews do not imply a reviewed gluten-free claim");
});

test("new diet URL values round-trip, preserve keto/VHH and reject unapproved options", () => {
  const filters = { ...emptyRecipeFilters, diet: "pescatarian" as const, maxTime: 60, glutenFree: true };
  assert.equal(recipeFiltersToSearch(filters), "?diet=pescatarian&time=60&gluten_free=1");
  assert.deepEqual(parseRecipeFilters(recipeFiltersToSearch(filters), ["all"]), filters);
  assert.deepEqual(parseRecipeFilters("?diet=pescatarian", ["all"], ["keto", "vhh"]), emptyRecipeFilters);
  assert.deepEqual(parseRecipeFilters("?diet=carnivore", ["all"], ["carnivore"]), { ...emptyRecipeFilters, diet: "carnivore" });
  assert.deepEqual(parseRecipeFilters("?diet=unknown", ["all"]), emptyRecipeFilters);
  const base = siteContent.recipes.find(recipe => recipe.locale === "fi")!;
  assert.equal(filterRecipes([{ ...base, recipeId: "animal-only-fixture", dietTags: ["carnivore"] }], { ...emptyRecipeFilters, diet: "carnivore" }, "fi").length, 1);
  assert.equal(filterRecipes([{ ...base, recipeId: "not-reviewed", dietTags: undefined }], { ...emptyRecipeFilters, diet: "carnivore" }, "fi").length, 0);
});


test("diet review pins fail closed when Finnish source or a translation changes", async () => {
  const { reviewedDietTagsForSource } = await import("../scripts/reviewed-diet-filters");
  const { appendFile, copyFile, mkdtemp, rm } = await import("node:fs/promises");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const root = path.resolve(import.meta.dirname, "../..");
  const fi = path.join(root, "reseptit/alkuruoat/hummus.md");
  const byLocale = {
    fi,
    en: path.join(root, "kaannokset/en/alkuruoat/hummus.md"),
    sv: path.join(root, "kaannokset/sv/alkuruoat/hummus.md"),
    th: path.join(root, "kaannokset/th/alkuruoat/hummus.md"),
  };
  const expected = ["vegetarian", "vegan", "pescatarian"];
  for (const locale of ["fi", "en", "sv", "th"] as const) {
    assert.deepEqual(await reviewedDietTagsForSource("hummus", locale, byLocale[locale], fi), expected, locale);
    assert.deepEqual(await reviewedDietTagsForSource("hummus", locale, byLocale[locale]), [], `${locale}: no verified FI source`);
  }
  assert.deepEqual(await reviewedDietTagsForSource("__proto__", "fi", fi, fi), [], "unknown recipe must never use an inherited entry");
  const dir = await mkdtemp(path.join(tmpdir(), "reviewed-diets-"));
  try {
    const changedFi = path.join(dir, "hummus-fi.md");
    const changedSv = path.join(dir, "hummus-sv.md");
    await copyFile(fi, changedFi);
    await copyFile(byLocale.sv, changedSv);
    assert.deepEqual(await reviewedDietTagsForSource("hummus", "sv", changedSv, changedFi), expected);
    await appendFile(changedFi, "\n<!-- Simulated canonical source edit -->\n");
    assert.deepEqual(await reviewedDietTagsForSource("hummus", "sv", changedSv, changedFi), [],
      "a changed Finnish original invalidates even an unchanged translation");
    await copyFile(fi, changedFi);
    await appendFile(changedSv, "\n<!-- Simulated translation edit -->\n");
    assert.deepEqual(await reviewedDietTagsForSource("hummus", "sv", changedSv, changedFi), [],
      "a changed translation cannot keep its old review");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});


test("batch 2 reviews 12 additional source recipes in all published languages", async () => {
  const path = await import("node:path");
  const { reviewedDietTagsForSource } = await import("../scripts/reviewed-diet-filters");
  const root = path.resolve(import.meta.dirname, "../..");
  const candidates = [
    ["alkuruoat", "medu-vada", "vegan"],
    ["alkuruoat", "tabbouleh", "vegan"],
    ["paaruoat", "ratatouille", "vegan"],
    ["aamupalat", "shakshuka", "vegetarian"],
    ["aamupalat", "valimerellinen-farinata-aamupalaksi", "vegan"],
    ["aamupalat", "kiinalainen-soijamaito-aamiaisella", "vegan"],
    ["paaruoat", "lohikeitto-kuohukermalla", "pescatarian"],
    ["paaruoat", "silakkapihvit-tilli-kermakastike", "pescatarian"],
    ["aamupalat", "tonnikalamunakkaat-uunissa", "pescatarian"],
    ["alkuruoat", "paneer-tikka", "vegetarian"],
    ["alkuruoat", "gazpacho", "vegetarian"],
    ["paaruoat", "palak-paneer", "vegetarian"],
  ] as const;
  for (const [directory, id, level] of candidates) {
    const approvedTags = level === "vegan" ? ["vegetarian", "vegan", "pescatarian"]
      : level === "vegetarian" ? ["vegetarian", "pescatarian"] : ["pescatarian"];
    const fiFile = path.join(root, "reseptit", directory, id + ".md");
    for (const locale of ["fi", "en", "sv", "th"] as const) {
      const filename = locale === "fi" ? fiFile : path.join(root, "kaannokset", locale, directory, id + ".md");
      assert.deepEqual(await reviewedDietTagsForSource(id, locale, filename, fiFile), approvedTags,
        `${id}/${locale} must have exactly the reviewed source hash`);
      const recipe = siteContent.recipes.find(item => item.recipeId === id && item.locale === locale);
      assert.ok(recipe, `${id}/${locale} must already be published`);
      assert.deepEqual(recipe.dietTags, approvedTags, `${id}/${locale} built classification`);
      for (const diet of approvedTags) {
        assert.equal(filterRecipes([recipe], { ...emptyRecipeFilters, diet: diet as "vegetarian" | "vegan" | "pescatarian" }, locale).length, 1);
      }
      assert.deepEqual(filterRecipes([recipe], { ...emptyRecipeFilters, diet: "carnivore" }, locale), [],
        `${id}/${locale} not an animal-only recipe`);
    }
  }
  for (const locale of ["fi", "en", "sv", "th"] as const) {
    const recipes = siteContent.recipes.filter(item => item.locale === locale);
    assert.ok(filterRecipes(recipes, { ...emptyRecipeFilters, diet: "vegan" }, locale).length >= 7, locale);
    assert.ok(filterRecipes(recipes, { ...emptyRecipeFilters, diet: "pescatarian" }, locale).length >= 17, locale);
    const neverAssumeVegan = ["gazpacho", "shakshuka", "paneer-tikka", "palak-paneer"];
    assert.ok(neverAssumeVegan.every(id => !filterRecipes(recipes, { ...emptyRecipeFilters, diet: "vegan" }, locale).some(item => item.recipeId === id)), locale);
    assert.ok(!filterRecipes(recipes, { ...emptyRecipeFilters, diet: "vegetarian" }, locale).some(item => item.recipeId === "pasta-alla-norma"),
      "Animal-rennet Pecorino cannot be inferred vegetarian");
  }
});


test("FI-only dietary approvals require a valid FI source and never fabricate EN/SV/TH approval", async () => {
  const { reviewedDietTagsForVersion } = await import("../scripts/reviewed-diet-filters");
  const path = await import("node:path");
  const root = path.resolve(import.meta.dirname, "../..");
  const fi = path.join(root, "reseptit/alkuruoat/hummus.md");
  const en = path.join(root, "kaannokset/en/alkuruoat/hummus.md");
  // This test uses an existing reviewed vegetarian FI source as an exemplar;
  // it does NOT classify hummus as carnivore or publish any new recipe.
  const fiOnly = {
    tags: ["vegetarian"] as const,
    sourceBlobShas: { fi: "cd792d70d50753a5f8f93eeca030ec3743cfb209" },
  };
  assert.deepEqual(await reviewedDietTagsForVersion(fiOnly, "fi", fi, fi), ["vegetarian"]);
  assert.deepEqual(await reviewedDietTagsForVersion(fiOnly, "en", en, fi), [],
    "a published English version without an explicit reviewed SHA must fail closed");
  assert.deepEqual(await reviewedDietTagsForVersion(fiOnly, "sv", en, fi), []);
  assert.deepEqual(await reviewedDietTagsForVersion(fiOnly, "th", en, fi), []);
  assert.deepEqual(await reviewedDietTagsForVersion(fiOnly, "fi", en, fi), [],
    "Finnish approval cannot be used for the wrong file path");
  assert.deepEqual(await reviewedDietTagsForVersion(fiOnly, "fi", fi), [],
    "missing canonical source is not an approval");
  const withEnglishReview = {
    ...fiOnly,
    sourceBlobShas: {
      ...fiOnly.sourceBlobShas,
      en: "cdf5c01a82e3b2e0180fe655c817af1f26c76433",
    },
  };
  assert.deepEqual(await reviewedDietTagsForVersion(withEnglishReview, "en", en, fi), ["vegetarian"]);
});


test("WP-03 Swedish beetroot singular matches plural and compound forms without widening other queries", () => {
  const source = siteContent.recipes.find(recipe => recipe.recipeId === "punajuurilevite" && recipe.locale === "sv");
  assert.ok(source, "published Swedish beetroot spread");
  const summary = summarizeRecipe(source);
  const entry = recipeSearchEntry(summary);
  for (const query of ["rödbeta feta", "RÖDBETA FETA", "rodbeta feta", "feta rödbeta", "rödbetor feta", "rödbetsröra"]) {
    const filters = { ...emptyRecipeFilters, query };
    assert.deepEqual(filterRecipes([summary], filters, "sv").map(row => row.recipeId), [source.recipeId], query);
    assert.deepEqual(filterRecipes([entry], filters, "sv").map(row => row.recipeId), [source.recipeId], query);
  }

  // Explicit, synthetic controls; none of these are public recipe metadata.
  const positive = ["Rödbetor fetaost", "Rödbetorna fetaost", "Rödbetors fetaost", "Rödbetornas fetaost",
    "Rödbetsröra fetaost", "Rödbets-sallad fetaost", "(rödbetor), fetaost", "2 rödbetor fetaost",
    "Rödbeta fetaost", "Rödbetan fetaost"];
  const negative = ["sockerbetor fetaost", "brodbetor fetaost", "rödbetorr fetaost", "2rödbetor fetaost",
    "arödbetsröra fetaost", "rödbetor utan ost", "fetaost", "rödbetor"];
  const sample = [...positive, ...negative].map((value, index): SearchRecipe => ({
    ...entry, recipeId: "wp03-fixture-" + index, searchText: normalizeSearchText(value, "sv"),
  }));
  const filters = { ...emptyRecipeFilters, query: "rödbeta feta" };
  assert.deepEqual(filterRecipes(sample, filters, "sv").map(row => row.recipeId),
    sample.slice(0, positive.length).map(row => row.recipeId));
  for (const query of ["rödbeta xyzqzv0819", "rödbta feta", "rödbeta feta kyckling"]) {
    assert.deepEqual(filterRecipes([entry], { ...filters, query }, "sv"), [], query);
  }
  for (const locale of ["fi", "en", "th"] as const) {
    const row = { ...sample[0], locale };
    assert.deepEqual(filterRecipes([row], filters, locale), [], locale);
    assert.deepEqual(filterRecipes([row], filters, "sv"), [], locale + " record outside Swedish directory");
  }
  const controlled: SearchRecipe = {
    ...sample[0], recipeId: "wp03-filter-control", category: "valipala", additionalCategories: [],
    timeTotalMin: 40, dietClass: "keto", dietTags: ["vegetarian"], glutenFree: true,
    cuisine: "mediterranean", ingredientGroups: ["vegetables"],
  };
  const combined: RecipeFilters = {
    ...filters, category: "valipala", maxTime: 60, diet: "keto", glutenFree: true,
    cuisine: "mediterranean", ingredient: "vegetables", gl: "low",
  };
  const gl = { [controlled.recipeId]: "low" } as const;
  assert.deepEqual(filterRecipes([controlled], combined, "sv", gl), [controlled]);
  const exclusions: Partial<RecipeFilters>[] = [
    { category: "paaruoka" }, { maxTime: 30 }, { diet: "vegan" },
    { cuisine: "thai" }, { ingredient: "meat" }, { gl: "high" },
  ];
  for (const exclusion of exclusions) {
    assert.deepEqual(filterRecipes([controlled], { ...combined, ...exclusion }, "sv", gl), [], JSON.stringify(exclusion));
  }
  assert.deepEqual(filterRecipes([controlled], combined, "sv", {}), [], "unknown GK fails closed");
  assert.deepEqual(filterRecipes([{ ...controlled, glutenFree: undefined }], combined, "sv", gl), [], "unknown gluten-free fails closed");
});

test("WP-03 replays the 60 published-index UX scenarios and checks the narrow search delta", t => {
  // Frozen query strings from Chat 5's production audit, 2026-11-26.
  // Build the same indexed records in the same order as prepare-routes.ts.
  // The eight empty/zero controls allow corpus growth; the 52 target cases
  // require at least one expected identity in the first five, as in the audit.
  const exactIds = [
    "indialainen-poha-maapahkinoilla", "meksikolainen-quesadilla-sienilla",
    "pad-see-ew-vhh-konjac", "punajuuri-suklaakakku", "siemengranola-jogurtilla",
    "silakkapihvit-tilli-kermakastike",
  ];
  const exactTitles = {
    fi: ["Mausteinen poha maapähkinöillä", "Aamiaisquesadilla sienillä ja maissilla",
      "VHH-pad see ew kanalla ja konjaknuudeleilla", "Punajuuri-suklaakakku mantelijauhoilla",
      "Paahdettu siemengranola jogurtilla", "Silakkapihvit tilli-kermakastikkeella"],
    en: ["Spiced poha with peanuts", "Breakfast quesadilla with mushrooms and corn",
      "Low-carb pad see ew with chicken and konjac noodles", "Beetroot and chocolate cake with almond flour",
      "Toasted seed granola with yogurt", "Baltic herring patties with dill cream sauce"],
    sv: ["Kryddig poha med jordnötter", "Frukostquesadilla med svamp och majs",
      "Lågkolhydratversion av pad see ew med kyckling och konjaknudlar", "Chokladkaka med rödbetor och mandelmjöl",
      "Rostad frögranola med yoghurt", "Strömmingsbiffar med dillgräddsås"],
    th: ["โปฮารสเครื่องเทศใส่ถั่วลิสง", "เคซาดียามื้อเช้าใส่เห็ดและข้าวโพด",
      "ผัดซีอิ๊วไก่เส้นบุกแบบคาร์โบไฮเดรตต่ำ", "เค้กช็อกโกแลตบีตรูตกับแป้งอัลมอนด์",
      "กราโนลาเมล็ดพืชอบกับโยเกิร์ต", "ปลาเฮร์ริงบอลติกทอดกับซอสครีมผักชีลาว"],
  };
  const themes = {
    fi: ["pinaatti feta", "kaakao kookos chia", "paella kana", "punajuuri feta"],
    en: ["spinach feta", "cocoa coconut chia", "paella chicken", "beetroot feta"],
    sv: ["spenat feta", "kakao kokos chia", "paella kyckling", "rödbeta feta"],
    th: ["ผักโขม เฟตา", "โกโก้ มะพร้าว เจีย", "ปาเอญ่า ไก่", "บีทรูต เฟตา"],
  };
  const targets = ["valimerellinen-pinaatti-fetashakshuka", "kaakao-kookos-chia", "paella-valenciana", "punajuurilevite"];
  const broad = {
    fi: ["shakshuka", "chiavanukas"],
    en: ["shakshuka", "chia pudding"],
    sv: ["shakshuka", "chiapudding"],
    th: ["ชักชูกา", "พุดดิ้ง เมล็ดเจีย"],
  };
  const broadIds = [
    ["shakshuka", "lahi-ita-kikherne-shakshuka", "valimerellinen-pinaatti-fetashakshuka", "pohjoisafrikkalainen-harissa-shakshuka"],
    ["marjainen-chiavanukas", "kaakao-kookos-chia", "lammin-chia-puuro-rouva-keto"],
  ];
  const exploratory = {
    fi: ["punajuuria feta", "punajuurta feta", "punajuri feta", "pinaatti fetaa"],
    en: ["beetroot feta", "beetrot feta", "beetroots feta", "spinach fetta"],
    sv: ["rödbeta", "rodbeta feta", "rödbetor feta", "rödbetorna feta", "rödbetsröra feta", "rödbta feta"],
    th: ["ผักโขมเฟตา", "ผักโขม เฟตา", "บีทรูตเฟตา", "บีทรูต เฟตา"],
  };
  let replayed = 0;
  let unchanged = 0;
  let targetsPassed = 0;
  let controlsPassed = 0;
  for (const locale of ["fi", "en", "sv", "th"] as const) {
    const rows = siteContent.recipes.filter(recipe => recipe.locale === locale).map(summarizeRecipe).map(recipeSearchEntry);
    assert.ok(rows.length > 0, locale);
    assert.equal(new Set(rows.map(row => row.recipeId)).size, rows.length, locale);
    const categories: RecipeCategory[] = ["all", ...new Set(rows.map(row => row.category))];
    const cases: { query: string; expected: string[]; kind: "target" | "empty" | "zero"; maxTime?: number }[] = [
      ...exactTitles[locale].map((query, index) => ({ query, expected: [exactIds[index]], kind: "target" as const })),
      ...themes[locale].map((query, index) => ({ query, expected: [targets[index]], kind: "target" as const })),
      ...broad[locale].map((query, index) => ({ query, expected: broadIds[index], kind: "target" as const })),
      { query: "", expected: [], kind: "empty" },
      { query: "xyzqzv0819", expected: [], kind: "zero" },
      { query: exactTitles[locale][1], expected: [exactIds[1]], kind: "target", maxTime: 30 },
    ];
    const directHits = (filters: RecipeFilters) => {
      const terms = normalizeSearchText(filters.query, locale).split(" ").filter(Boolean);
      return filterRecipes(rows, { ...filters, query: "" }, locale).filter(row => terms.every(term => row.searchText.includes(term)));
    };
    const ids = (hits: SearchRecipe[]) => hits.map(row => row.recipeId);
    const ranks: (number | null)[] = [];
    for (const [index, item] of cases.entries()) {
      const label = locale + "-" + (index + 1);
      const filters = parseRecipeFilters(recipeFiltersToSearch({
        ...emptyRecipeFilters, query: item.query, ...(item.maxTime ? { maxTime: item.maxTime } : {}),
      }), categories);
      const before = directHits(filters);
      const after = filterRecipes(rows, filters, locale);
      const rank = after.findIndex(row => item.expected.includes(row.recipeId)) + 1;
      if (item.kind === "target") {
        assert.ok(rank >= 1 && rank <= 5, label + " target missing from top five: " + item.query);
        targetsPassed++;
      } else {
        assert.equal(after.length, item.kind === "empty" ? rows.length : 0, label);
        controlsPassed++;
      }
      if (label === "sv-10") {
        assert.ok(before.every(row => after.includes(row)), "no prior exact hits may be lost");
        t.diagnostic("WP-03 sv-10 " + JSON.stringify({ before: ids(before), after: ids(after), rank }));
      } else {
        assert.deepEqual(ids(after), ids(before), label + " unchanged literal search and ordering");
        unchanged++;
      }
      replayed++;
      ranks.push(rank || null);
    }
    // Exploratory cases document limitations, not promised fuzzy matching or
    // word segmentation. Non-alias queries must retain the old exact results.
    for (const query of exploratory[locale]) {
      const filters = { ...emptyRecipeFilters, query };
      const before = directHits(filters);
      const after = filterRecipes(rows, filters, locale);
      const affected = locale === "sv" && normalizeSearchText(query, locale).split(" ").includes("rodbeta");
      if (!affected) assert.deepEqual(ids(after), ids(before), locale + ": " + query);
      else assert.ok(before.every(row => after.includes(row)), locale + ": " + query);
      t.diagnostic("WP-03 exploratory " + JSON.stringify({ locale, query, before: before.length, after: after.length,
        added: ids(after.filter(row => !before.includes(row))), top5: ids(after.slice(0, 5)) }));
    }
    t.diagnostic("WP-03 corpus " + JSON.stringify({ locale, entries: rows.length, replayed: cases.length, ranks }));
  }
  assert.equal(replayed, 60);
  assert.equal(unchanged, 59);
  assert.equal(targetsPassed, 52);
  assert.equal(controlsPassed, 8);
  t.diagnostic("WP-03 summary " + JSON.stringify({ replayed, unchanged, targetsPassed, controlsPassed }));
});
