import type { RecipeEntry } from "../../types/content";

export function recipeInstructionId(kind: "prep" | "step", index: number): string {
  return `recipe-${kind}-${index + 1}`;
}

// Some methods have additional paragraphs and cannot use the interactive checklist.
// Link only plain, one-to-one list items from the already sanitized markup.
export function linkedMethodHtml(recipe: Pick<RecipeEntry, "instructionsHtml" | "instructionsText">): string | undefined {
  const { instructionsHtml: html, instructionsText: steps } = recipe;
  if (!html || !steps.length || html.match(/<ol\b/g)?.length !== 1 || html.match(/<li\b/g)?.length !== steps.length) return;
  const list = html.match(/<ol>\s*(?:<li>[^<]+<\/li>\s*)+<\/ol>/)?.[0];
  if (!list) return;
  const items = [...list.matchAll(/<li>([^<]+)<\/li>/g)];
  const plainText = (text: string) => text.replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
  if (items.length !== steps.length || items.some((item, i) => plainText(item[1]) !== steps[i])) return;
  let index = 0;
  return html.replace(/<li>/g, () => '<li id="' + recipeInstructionId("step", index++) + '">');
}

export function hasStepLinks(recipe: RecipeEntry): boolean {
  return recipe.instructionStepsHtml?.length
    ? recipe.instructionStepsHtml.length === recipe.instructionsText.length
    : Boolean(linkedMethodHtml(recipe));
}

// Each title summarizes the opening action of a published Finnish step.
const finnishStepNames: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "avokado-banaanijaatelo": {
    "Lusikoi avokadon hedelmäliha tehosekoittimeen.": "Lisää ainekset tehosekoittimeen",
    "Soseuta tasaiseksi.": "Soseuta jäätelömassa",
    "Levitä massa matalaan pakastuksen kestävään rasiaan, sulje kansi ja pakasta noin 4 tuntia.": "Pakasta jäätelömassa",
    "Anna jäätelön pehmetä huoneenlämmössä ": "Pehmennä jäätelö ennen tarjoilua",
  },
  "pohjoisafrikkalainen-maakouda-punnittu-v2": {
    "Kuutioi kuoritut perunat. Keitä": "Keitä ja soseuta perunat",
    "Vatkaa muna ja punnitse": "Sekoita taikina ja muotoile pihvit",
    "Ripottele loput 8 g": "Jauhota pihvit",
    "Paista 4–6 minuuttia per": "Paista pihvit kullanruskeiksi",
  },
  "indonesialainen-nasi-goreng-aamiaisriisi-punnittu-v2": {
    "Sekoita soijakastike, fariinisokeri ja": "Keitä makea soijakastike",
    "Hienonna salottisipuli ja valkosipuli.": "Hienonna sipulit ja paista munat",
    "Lisää loput öljystä pannulle.": "Kuullota sipulit",
    "Nosta lämpöä, lisää kylmä": "Paista ja mausta riisi",
    "Jaa riisi kahdelle lautaselle,": "Viimeistele annokset kananmunilla",
  },
  "cajun-taytetyt-kananmunat": {
    "Peitä munat kattilassa kylmällä": "Keitä kananmunat",
    "Jäähdytä munia jäävedessä viisi": "Jäähdytä ja halkaise munat",
    "Soseuta keltuaiset majoneesin, sinapin,": "Valmista keltuaistäyte",
    "Kuivaa katkaravut ja mausta": "Mausta katkaravut",
    "Paista makkarakiekkoja ja sitruunaviipaleita": "Paista makkara ja sitruuna",
    "Paista katkaravut toisessa neljäsosassa": "Paista katkaravut",
    "Kuullota hienonnettu valkosipuli ja": "Kuullota valkosipuli ja chili",
    "Anna päällyksen jäähtyä hieman.": "Viimeistele munanpuolikkaat",
  },
  "bataatti-mustikkakakku": {
    "Kuumenna uuni 175 °C:seen": "Kuumenna uuni ja vuoraa vuoka",
    "Soseuta kypsä, kuorittu ja": "Soseuta bataatti ja sekoita taikina",
    "Kääntele jäiset kotimaiset mustikat": "Kääntele mustikat taikinaan",
    "Paista uunin keskitasolla noin": "Paista ja tarkista kypsyys",
    "Anna kakun jäähtyä vuoassa": "Jäähdytä kakku",
  },
  "punajuuri-suklaakakku": {
    "Harjaa punajuuret puhtaiksi ja": "Keitä punajuuret",
    "Kuumenna uuni 175 °C:seen": "Kuumenna uuni ja vuoraa vuoka",
    "Punnitse 300 g kypsiä": "Soseuta kypsät punajuuret",
    "Sekoita mantelijauho, kaakaojauhe ja": "Sekoita kuivat aineet taikinaan",
    "Kaada taikina vuokaan. Paista": "Paista kakku",
    "Anna kakun jäähtyä vuoassa": "Anna kakun jäähtyä",
  },
  "naudan-paahtopaisti-uunissa": {
    "Kuumenna uuni 125 °C:seen": "Kuumenna uuni ja kuivaa paisti",
    "Kuumenna rypsiöljy pannulla ja": "Ruskista paisti",
    "Siirrä paisti uunivuokaan. Työnnä": "Aseta mittari ja kypsennä uunissa",
    "Anna levätä väljästi peitettynä": "Anna paistin levätä",
    "Jos tarjoat paistin kylmänä,": "Jäähdytä kylmänä tarjottava paisti",
  },
  bataattiletut: {
    "Soseuta bataatti ja kananmunat tasaiseksi.": "Tee lettutaikina",
    "Kuumenna tarttumaton paistinpannu keskilämmöllä ": "Kuumenna pannu",
    "Paista noin 3 minuuttia ensimmäiseltä puolelta,": "Paista ja käännä letut",
    "Paista loput letut samalla tavalla.": "Paista loput letut",
  },
};

export function recipeStepName(recipe: RecipeEntry, text: string): string | undefined {
  const names = recipe.locale === "fi" ? finnishStepNames[recipe.recipeId] : undefined;
  return names && Object.entries(names).find(([opening]) => text.startsWith(opening))?.[1];
}
