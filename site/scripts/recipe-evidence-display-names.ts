import type { RecipeIngredient, RecipeLocale } from "../src/types/content";

type DisplayRow = Pick<RecipeIngredient, "item" | "amount" | "unit" | "note">;
type Translation = { locale: RecipeLocale; ingredients: readonly DisplayRow[] };
type SourceRow = { name: string; giRecordId: string | null; fineliRecordId: string | null };
type NameBinding = {
  recipeId: string;
  source: SourceRow;
  index: number;
  rows: Record<RecipeLocale, DisplayRow>;
};

// Label aliases for published rows whose evidence name and recipe item differ.
// The original evidence names, source records and calculations retain their identities.
const bindings: readonly NameBinding[] = [
  {
    recipeId: "gai-yang-vhh",
    source: { name: "kurkkua", giRecordId: "vegetables-category-mean-gi-66", fineliRecordId: "fineli-346-2026-10-25" },
    index: 9,
    rows: {
      fi: { item: "kurkkuviipaleita", amount: 200, unit: "g", note: "tarjoiluun" },
      en: { item: "cucumber slices", amount: 200, unit: "g", note: "for serving" },
      sv: { item: "gurkskivor", amount: 200, unit: "g", note: "för servering" },
      th: { item: "ชิ้นแตงกวา", amount: 200, unit: "g", note: "สำหรับการเสิร์ฟ" },
    },
  },
  {
    recipeId: "halloumimunakas",
    source: { name: "halloumijuustoa", giRecordId: "dairy-category-mean-gi-35", fineliRecordId: "fineli-33465-2026-10-25" },
    index: 1,
    rows: {
      fi: { item: "halloumia", amount: 100, unit: "g" },
      en: { item: "halloumi", amount: 100, unit: "g" },
      sv: { item: "halloumi", amount: 100, unit: "g" },
      th: { item: "ชีสฮัลลูมี", amount: 100, unit: "กรัม" },
    },
  },
  {
    recipeId: "indonesialainen-ketoprak-aamiaiskulho",
    source: { name: "maapähkinä", giRecordId: "nuts-category-mean-gi-22", fineliRecordId: "fineli-378-release-20" },
    index: 3,
    rows: {
      fi: { item: "maapähkinöitä", amount: 35, unit: "g" },
      en: { item: "peanuts", amount: 35, unit: "g" },
      sv: { item: "jordnötter", amount: 35, unit: "g" },
      th: { item: "ถั่วลิสง", amount: 35, unit: "กรัม" },
    },
  },
  {
    recipeId: "kermainen-lohipata",
    source: { name: "maustamatonta tuorejuustoa", giRecordId: "dairy-category-mean-gi-35", fineliRecordId: "fineli-11571-2026-10-24" },
    index: 3,
    rows: {
      fi: { item: "maustamatonta tuorejuustoa, rasvaa 11 %", amount: 200, unit: "g" },
      en: { item: "plain cream cheese, 11% fat", amount: 200, unit: "g" },
      sv: { item: "naturell färskost, 11 % fett", amount: 200, unit: "g" },
      th: { item: "ครีมชีสธรรมชาติ ไขมัน 11%", amount: 200, unit: "g" },
    },
  },
  {
    recipeId: "kermainen-lohipata",
    source: { name: "kuohukermaa", giRecordId: "dairy-category-mean-gi-35", fineliRecordId: "fineli-631-2026-10-24" },
    index: 4,
    rows: {
      fi: { item: "kuohukermaa, rasvaa 38 %", amount: 200, unit: "g" },
      en: { item: "whipping cream, 38% fat", amount: 200, unit: "g" },
      sv: { item: "vispgrädde, 38 % fett", amount: 200, unit: "g" },
      th: { item: "วิปปิ้งครีม ไขมัน 38%", amount: 200, unit: "g" },
    },
  },
  {
    recipeId: "korealainen-gyeranbap-riisikulho",
    source: { name: "riisi", giRecordId: "rice-category-mean-gi-67", fineliRecordId: "fineli-11521-release-20" },
    index: 0,
    rows: {
      fi: { item: "kuivaa valkoista riisiä", amount: 100, unit: "g" },
      en: { item: "dry white rice", amount: 100, unit: "g" },
      sv: { item: "torrt vitt ris", amount: 100, unit: "g" },
      th: { item: "ข้าวขาวแห้งยังไม่หุง", amount: 100, unit: "g" },
    },
  },
  {
    recipeId: "lahi-ita-ful-medames",
    source: { name: "härkäpapu", giRecordId: "legumes-category-mean-gi-34", fineliRecordId: "fineli-31233-release-20" },
    index: 0,
    rows: {
      fi: { item: "kypsiä, valutettuja härkäpapuja", amount: 150, unit: "g" },
      en: { item: "cooked, drained broad beans", amount: 150, unit: "g" },
      sv: { item: "kokta, avrunna bondbönor", amount: 150, unit: "g" },
      th: { item: "ถั่วปากอ้าต้มสุกสะเด็ดน้ำ", amount: 150, unit: "กรัม" },
    },
  },
  {
    recipeId: "munakasrulla-pinaatti-tuorejuustolla",
    source: { name: "tuorejuusto", giRecordId: "dairy-category-mean-gi-35", fineliRecordId: "fineli-11571-2026-10-24" },
    index: 1,
    rows: {
      fi: { item: "tuorejuustoa", amount: 100, unit: "g" },
      en: { item: "cream cheese", amount: 100, unit: "g" },
      sv: { item: "färskost", amount: 100, unit: "g" },
      th: { item: "ครีมชีส", amount: 100, unit: "กรัม" },
    },
  },
  {
    recipeId: "munatacot-huevos-rancheros",
    source: { name: "kuoretonta kananmunaa", giRecordId: "op142-lowcho50-r6-r11", fineliRecordId: "op142-fineli-858" },
    index: 0,
    rows: {
      fi: { item: "kananmunaa", amount: 220, unit: "g" },
      en: { item: "shelled egg", amount: 220, unit: "g" },
      sv: { item: "ägg utan skal", amount: 220, unit: "g" },
      th: { item: "ไข่ไม่รวมเปลือก", amount: 220, unit: "g" },
    },
  },
  {
    recipeId: "munatacot-huevos-rancheros",
    source: { name: "punasipulia", giRecordId: "op142-vegetable-imputation40-r11", fineliRecordId: "op142-fineli-34234" },
    index: 3,
    rows: {
      fi: { item: "pientä punasipulia", amount: 27.5, unit: "g" },
      en: { item: "red onion", amount: 27.5, unit: "g" },
      sv: { item: "rödlök", amount: 27.5, unit: "g" },
      th: { item: "หอมแดง", amount: 27.5, unit: "g" },
    },
  },
  {
    recipeId: "munatacot-huevos-rancheros",
    source: { name: "kuorittua ja kivetöntä avokadoa", giRecordId: "op142-lowcho50-r6-r11", fineliRecordId: "op142-fineli-11057" },
    index: 4,
    rows: {
      fi: { item: "avokadoa", amount: 120, unit: "g" },
      en: { item: "peeled stoned avocado", amount: 120, unit: "g" },
      sv: { item: "skalad urkärnad avokado", amount: 120, unit: "g" },
      th: { item: "อะโวคาโดปอกเปลือกเอาเมล็ดออก", amount: 120, unit: "g" },
    },
  },
];

function matches(ingredients: readonly DisplayRow[], index: number, expected: DisplayRow): boolean {
  const row = ingredients[index];
  return row?.item === expected.item && row.amount === expected.amount && row.unit === expected.unit
    && row.note === expected.note && ingredients.filter(value => value.item === expected.item).length === 1;
}

export function recipeEvidenceDisplayNames(
  recipeId: string,
  source: SourceRow,
  finnish: readonly DisplayRow[],
  translations: readonly Translation[],
): Partial<Record<RecipeLocale, string>> | undefined {
  const binding = bindings.find(row => row.recipeId === recipeId && row.source.name === source.name
    && row.source.giRecordId === source.giRecordId && row.source.fineliRecordId === source.fineliRecordId);
  if (!binding) return undefined;
  if (!matches(finnish, binding.index, binding.rows.fi)) return {};
  const names: Partial<Record<RecipeLocale, string>> = { fi: source.name };
  for (const { locale, ingredients } of translations) {
    if (locale !== "fi" && translations.filter(entry => entry.locale === locale).length === 1
      && ingredients.length === finnish.length && matches(ingredients, binding.index, binding.rows[locale])) {
      names[locale] = binding.rows[locale].item;
    }
  }
  return names;
}
