import assert from "node:assert/strict";
import test from "node:test";
import { summarizeRecipe } from "../src/content/route-data";
import { siteContent } from "../src/generated/content.generated";
import { emptyRecipeFilters, filterRecipes, recipeSearchEntry, type RecipeFilters } from "../src/features/recipes/recipe-search";
import { searchWithSuggestions } from "../src/features/recipes/recipe-suggestions";

// Targets chosen from published titles and ingredients before running the search.
// Columns: expected recipe, type of task, then FI, EN, SV, TH.
const panel = [
  ["japanilainen-sunomono", "nimi", "sunomono", "wakame salad", "wakamesallad", "สลัดแตงกวากับวากาเมะ"],
  ["karjalanpaisti-vhh", "nimi", "karjalanpaisti", "Karelian stew", "karelsk gryta", "ตุ๋นแบบคาเรเลีย"],
  ["lanzhou-naudanliha-nuudelikeitto", "nimi", "Lanzhoun", "Lanzhou beef", "Lanzhou", "เนื้อหลานโจว"],
  ["pho-bo", "nimi", "phở bò", "phở bò", "phở bò", "เฝอเนื้อ"],
  ["toscanalainen-panzanella", "nimi", "leipäsalaatti", "Tuscan bread salad", "toskansk brödsallad", "สลัดขนมปังแบบทัสคานี"],
  ["bataatti-banaanileipa", "ainekset", "bataatti banaani saksanpähkinä", "sweet potato banana walnuts", "sötpotatis banan valnötter", "มันเทศ กล้วย วอลนัท"],
  ["janssoninkiusaus-juuriselleri", "ainekset", "juuriselleri anjovis", "celeriac anchovies", "rotselleri sardeller", "เซเลอรีแอค ปลาแอนโชวี"],
  ["meksikolainen-quesadilla-sienilla", "ainekset", "mozzarella herkkusieni maissi", "mozzarella mushrooms corn", "mozzarella champinjoner majs", "มอซซาเรลลา เห็ด ข้าวโพด"],
  ["parsakaali-sinihomejuustofrittata", "ainekset", "parsakaali sinihomejuusto", "broccoli blue cheese", "broccoli blåmögelost", "บรอกโคลี บลูชีส"],
  ["valimerellinen-ricotta-persikkakulho", "ainekset", "ricotta persikka pistaasi", "ricotta peach pistachio", "ricotta persika pistage", "ริคอตตา ลูกพีช พิสตาชิโอ"],
  ["mango-lassi", "taivutus_sanajako", "mangolassi", "mango-lassi", "mango lassi", "ลาสซี มะม่วง"],
  ["punajuuririsotto", "taivutus_sanajako", "punajuuririsottoa", "beet root risotto", "rödbetsrisotton", "ริซอตโต บีตรูต"],
  ["banaani-kaurapannukakut", "taivutus_sanajako", "banaani-kaurapannukakkuja", "banana oat pancake", "banan- och havrepannkaka", "แพนเค้ก กล้วย ข้าวโอ๊ต"],
  ["kantarellikastike", "kirjoitusvirhe", "kantarelikastike", "chanterele sauce", "kantarelsås", "ซอสเห็ดชานเทเรล"],
  ["pizza-margherita", "kirjoitusvirhe", "margerita-pizza", "margerita pizza", "margerita pizza", "พิซซ่าเนเปิลส์มาร์เกอริตา"],
  ["caponata", "kirjoitusvirhe", "caponatta", "caponatta", "caponatta", "คาโปนาตต้า"],
  [null, "negatiivinen", "hummeririsotto", "lobster risotto", "hummerrisotto", "ริซอตโตกุ้งล็อบสเตอร์"],
  [null, "negatiivinen", "vadelmalassi", "raspberry lassi", "hallonlassi", "ลาสซีราสป์เบอร์รี"],
  [null, "negatiivinen", "kanaquesadilla", "chicken quesadilla", "kycklingquesadilla", "เคซาดียาไก่"],
  [null, "negatiivinen", "päärynä-vuohenjuustosalaatti", "pear and goat cheese salad", "sallad med päron och getost", "สลัดลูกแพร์กับชีสแพะ"],
] as const;

for (const [i, locale] of (["fi", "en", "sv", "th"] as const).entries()) {
  test(locale + ": retain exact hits and find at least 15/16 targets in the first three, with four empty controls", () => {
    const index = siteContent.recipes.filter(recipe => recipe.locale === locale).map(summarizeRecipe).map(recipeSearchEntry);
    const missed: string[] = [];
    let controls = 0;
    for (const [id, , ...queries] of panel) {
      const query = queries[i];
      const filters = { ...emptyRecipeFilters, query };
      const exact = filterRecipes(index, filters, locale);
      const result = searchWithSuggestions(index, filters, locale);
      if (exact.length) assert.deepEqual(result, { recipes: exact, suggested: false }, query);
      else assert.equal(result.suggested, result.recipes.length > 0, query);
      if (id === null) {
        controls++;
        assert.deepEqual(result.recipes, [], query);
      } else {
        assert.ok(index.some(row => row.recipeId === id), id);
        if (!result.recipes.slice(0, 3).some(row => row.recipeId === id)) missed.push(query);
      }
    }
    assert.equal(controls, 4);
    assert.ok(missed.length <= 1, missed.join(", "));
  });
}

const base = recipeSearchEntry(summarizeRecipe(siteContent.recipes.find(recipe => recipe.locale === "fi")!));
const candidate = { ...base, title: "Kermainen kalakeitto", searchText: "kermainen kalakeitto tilli",
  timeTotalMin: 45, glutenFree: false, dietTags: [], ingredientGroups: [], cuisine: null };
const typo = { ...emptyRecipeFilters, query: "kalakeito" };

test("a title suggestion respects every facet even if this means returning nothing", () => {
  const constraints: Partial<RecipeFilters>[] = [
    { glutenFree: true }, { maxTime: 30 }, { cuisine: "indian" }, { diet: "vegan" },
    { ingredient: "eggs" }, { gl: "low" }, { category: "jalkiruoka" },
  ];
  const entry = { ...candidate, category: "paaruoka" as const, additionalCategories: [] };
  for (const constraint of constraints) {
    const result = searchWithSuggestions([entry], { ...typo, ...constraint }, "fi");
    assert.deepEqual(result, { recipes: [], suggested: false }, JSON.stringify(constraint));
  }
  assert.deepEqual(searchWithSuggestions([entry], { ...typo, maxTime: 60 }, "fi"), { recipes: [entry], suggested: true });
});

test("do not drop extra terms, correct numbers, approximate short words, or search ingredients fuzzily", () => {
  for (const query of ["kalaX", "tilii", "kalakeito vegaaninen", "kalakeitt0", "kalakeitto 1", "x".repeat(102)]) {
    assert.deepEqual(searchWithSuggestions([candidate], { ...typo, query }, "fi"), { recipes: [], suggested: false }, query);
  }
  const exact = { ...candidate, title: "Keitto", searchText: typo.query };
  assert.deepEqual(searchWithSuggestions([candidate, exact], typo, "fi"), { recipes: [exact], suggested: false });
});

test("prefer intact words across separators, cap at three and preserve order within ties", () => {
  const entries = ["Kalaleitto", "Kalakeitto", "Kalakiitto", "Kala-keitto"].map(title => ({ ...candidate, title, searchText: title.toLowerCase() }));
  const result = searchWithSuggestions(entries, { ...typo, query: "kalakei-tto" }, "fi");
  assert.deepEqual(result.recipes.map(row => row.title), ["Kalakeitto", "Kala-keitto", "Kalaleitto"]);
});

test("short Finnish endings do not become suggestions and Swedish compounds still require every term", () => {
  const pickles = { ...candidate, title: "Hölskytyskurkut" };
  assert.deepEqual(searchWithSuggestions([pickles], { ...typo, query: "kkuja" }, "fi").recipes, []);
  const entry = { ...candidate, locale: "sv" as const, title: "Färska päron med vaniljsås och hallonkakor" };
  assert.deepEqual(searchWithSuggestions([entry], { ...typo, query: "hallonkaka vaniljsås" }, "sv").recipes, [entry]);
  assert.deepEqual(searchWithSuggestions([entry], { ...typo, query: "hallonkaka choklad" }, "sv").recipes, []);
});
