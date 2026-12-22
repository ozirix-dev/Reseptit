import type { RecipeLocale } from "../src/types/content";

// Only selected public references from the approved origin records belong here.
// Review files also contain internal links and editorial notes.
interface PublicReference {
  sources: [publisher: string, url: string][];
  note: Partial<Record<RecipeLocale, string>>;
}

export const publicReferences: Readonly<Record<string, PublicReference>> = {
  "intialainen-aloo-paratha-punnittu-v2": {
    sources: [["Seema Pankhania","https://seemagetsbaked.com/recipe/aloo-paratha/"]],
    note: {
      fi: "Yhteen annokseen kuuluu yksi täytetty leipä ja 30 g jogurttia.",
      en: "Allow one filled flatbread and 30 g of yogurt per serving.",
      sv: "Räkna med ett fyllt bröd och 30 g yoghurt per portion.",
      th: "หนึ่งที่ประกอบด้วยแป้งยัดไส้หนึ่งแผ่นกับโยเกิร์ต 30 กรัม",
    },
  },
  "valimerellinen-appelsiini-aamiaiskakku-punnittu-v2": {
    sources: [["King Arthur Baking","https://www.kingarthurbaking.com/recipes/orange-and-greek-yogurt-cake-recipe"]],
    note: {
      fi: "Perusohje on mitoitettu pieneen 16 cm:n vuokaan. Siitä saa kuusi palaa.",
      en: "The base recipe makes six slices in a small 16 cm tin.",
      sv: "Grundreceptet ger sex bitar i en liten form på 16 cm.",
      th: "สูตรพื้นฐานใช้พิมพ์ขนาด 16 ซม. ตัดได้ 6 ชิ้น",
    },
  },
  "indonesialainen-bakwan-jagung-kotiversio": {
    sources: [["Helo Indonesia","https://www.heloindonesia.com/makanan/24839/resep-cara-membuat-bakwan-jagung-renyah-tanpa-telur"]],
    note: {
      fi: "Perusohjeesta tulee noin kuusi pientä maissipihviä. Valuta ne ritilällä, jotta pohja pysyy rapeana.",
      en: "The base recipe makes about six small fritters. Drain them on a rack to keep the undersides crisp.",
      sv: "Grundreceptet ger cirka sex små majsplättar. Låt dem rinna av på galler så att undersidan håller sig frasig.",
      th: "สูตรพื้นฐานทำได้ประมาณ 6 ชิ้นเล็ก พักให้สะเด็ดน้ำมันบนตะแกรงเพื่อให้ด้านล่างยังกรอบ",
    },
  },
  "indonesialainen-bubur-sumsum-punnittu-v2": {
    sources: [["SBS Food","https://www.sbs.com.au/food/recipe/coconut-rice-pudding-bubur-sumsum/ws7i6xyu1"]],
    note: {
      fi: "Mittaa vesi kahteen astiaan ennen aloittamista. Neljään annokseen tarvitaan 450 g puuroon ja 200 g siirappiin.",
      en: "Measure the water separately. For four servings, use 450 g for the pudding and 200 g for the syrup.",
      sv: "Mät upp vattnet i två kärl. Till fyra portioner går det åt 450 g till gröten och 200 g till sirapen.",
      th: "ตวงน้ำแยกไว้สองส่วน สำหรับ 4 ที่ ใช้น้ำ 450 กรัมทำขนมและ 200 กรัมทำน้ำเชื่อม",
    },
  },
  "kiinalainen-bao-munalla-punnittu-v2": {
    sources: [["The Mala Market","https://blog.themalamarket.com/chengdu-challenge-9-bao-steamed-sandwich-buns/"]],
    note: {
      fi: "Höyrytä taitellut sämpylät ilman täytettä. Lisää muna, kurkku ja hoisin vasta sen jälkeen.",
      en: "Steam the folded buns empty. Add the egg, cucumber and hoisin afterwards.",
      sv: "Ånga de vikta bröden utan fyllning. Lägg i ägg, gurka och hoisinsås efteråt.",
      th: "นึ่งแป้งที่พับไว้โดยยังไม่ใส่ไส้ แล้วจึงใส่ไข่ แตงกวา และซอสฮอยซิน",
    },
  },
  "korealainen-mandu-keitto-aamiaiseksi-punnittu-v2": {
    sources: [["Korean Bapsang","https://www.koreanbapsang.com/manduguk-korean-dumpling-soup/"]],
    note: {
      fi: "Jaa täyte kahteentoista osaan kahden annoksen ohjeessa. Kumpaankin kulhoon tulee kuusi nyyttiä.",
      en: "For two servings, divide the filling into twelve portions to make six dumplings per bowl.",
      sv: "Till två portioner delar du fyllningen i tolv delar så att varje skål får sex knyten.",
      th: "สำหรับ 2 ที่ แบ่งไส้เป็น 12 ส่วน จะได้เกี๊ยวชามละ 6 ตัว",
    },
  },
  "malesialainen-laksa-lemak-aamiaiseksi-punnittu-v2": {
    sources: [["Nyonya Cooking","https://www.nyonyacooking.com/recipes/curry-laksa~HJhedDsDf9Z7"]],
    note: {
      fi: "Tässä kasvisversiossa tofua ja riisinuudeleita yhdistää kookosmaidolla täytelöitetty kasvisliemi.",
      en: "This vegetarian version pairs tofu and rice noodles with vegetable stock enriched with coconut milk.",
      sv: "I den här vegetariska varianten serveras tofu och risnudlar i grönsaksbuljong med kokosmjölk.",
      th: "สูตรมังสวิรัตินี้ใช้เต้าหู้และเส้นข้าวในน้ำซุปผักใส่กะทิ",
    },
  },
  "indonesialainen-lontong-sayur-aamiaiseksi-punnittu-v2": {
    sources: [["Innovasi Dapur Indonesia","https://innovasidapurindonesia.com/pages/recipe-lontong-sayur"]],
    note: {
      fi: "Leikkaa tiiviiksi painettu riisi kylmänä, jotta kuutiot pysyvät koossa kookosliemessä.",
      en: "Cut the pressed rice while cold so the cubes hold together in the coconut broth.",
      sv: "Skär det pressade riset medan det är kallt så att tärningarna håller ihop i kokosbuljongen.",
      th: "หั่นข้าวอัดตอนเย็นเพื่อให้คงรูปเป็นก้อนในน้ำแกงกะทิ",
    },
  },
  "pohjoisafrikkalainen-maakouda-punnittu-v2": {
    sources: [["Cooking with Alia","https://www.cookingwithalia.com/maakouda-moroccan-potato-patties/"]],
    note: {
      fi: "Varaa kuuden pihvin 18 grammasta jauhoja 10 g muusiin ja 8 g pinnalle.",
      en: "For six patties, split the 18 g of flour into 10 g for the mash and 8 g for coating.",
      sv: "Av 18 g mjöl till sex biffar går 10 g i moset och 8 g till paneringen.",
      th: "สำหรับ 6 ชิ้น แบ่งแป้ง 18 กรัมเป็น 10 กรัมสำหรับผสมมันบดและ 8 กรัมสำหรับคลุกผิว",
    },
  },
  "malesialainen-roti-jala-currykanalla-punnittu-v2": {
    sources: [["McCormick Asia","https://www.mccormickasia.com/recipes/curried-roti-jala"]],
    note: {
      fi: "Siivilöi kurkumalla värjätty taikina, jotta paakku ei tuki pursotusaukkoa.",
      en: "Strain the turmeric batter so lumps do not block the nozzle.",
      sv: "Sila smeten med gurkmeja så att klumpar inte täpper till munstycket.",
      th: "กรองแป้งที่ผสมขมิ้นเพื่อไม่ให้ก้อนแป้งอุดรูบีบ",
    },
  },
  "japanilainen-miso-tofu-paksoi-punnittu-v2": {
    sources: [["Just One Cookbook","https://www.justonecookbook.com/homemade-miso-soup/"]],
    note: {
      fi: "Sekoita miso ensin pieneen määrään kuumaa lientä, jotta keittoon ei jää paakkuja.",
      en: "Dissolve the miso in a little hot stock first to avoid lumps in the soup.",
      sv: "Rör först ut mison i lite varm buljong för att undvika klumpar i soppan.",
      th: "ละลายมิโซะในน้ำซุปร้อนเล็กน้อยก่อนเพื่อไม่ให้จับตัวเป็นก้อน",
    },
  },
  "pohjoisafrikkalainen-msemen-hunajalla-punnittu-v2": {
    sources: [["Taste of Maroc","https://tasteofmaroc.com/msemen-recipe/"]],
    note: {
      fi: "Kahden annoksen ohjeessa taikinaan menee 33 g semolinaa. Säästä 12 g kerrosten väliin.",
      en: "For two servings, mix 33 g of semolina into the dough and reserve 12 g for the layers.",
      sv: "Till två portioner går 33 g semolina i degen. Spara 12 g till lagren.",
      th: "สำหรับ 2 ที่ ผสมเซโมลินา 33 กรัมลงในแป้งโดและเก็บอีก 12 กรัมไว้โรยระหว่างชั้น",
    },
  },
  "indonesialainen-nasi-goreng-aamiaisriisi-punnittu-v2": {
    sources: [["Rempapa","https://www.rempapa.com/recipes/nasi-goreng"]],
    note: {
      fi: "Kahden annoksen 300 g riisiä punnitaan kypsänä ja kylmänä. Makeaan soijakastikkeeseen käytetään fariinisokeria.",
      en: "For two servings, weigh out 300 g of cold cooked rice. This version uses brown sugar to sweeten the soy sauce.",
      sv: "Väg upp 300 g kallt kokt ris till två portioner. Här sötas sojasåsen med farinsocker.",
      th: "สำหรับ 2 ที่ ชั่งข้าวสุกที่เย็นแล้ว 300 กรัม สูตรนี้ใช้น้ำตาลทรายแดงเพิ่มความหวานให้ซีอิ๊ว",
    },
  },
  "japanilainen-yaki-onigiri-misolla-punnittu-v2": {
    sources: [["Just One Cookbook","https://www.justonecookbook.com/miso-yaki-onigiri/"]],
    note: {
      fi: "Paista riisikolmioihin rapea pinta ennen kuin sivelet niille vedellä ohennetun vaalean mison.",
      en: "Crisp the rice triangles in the pan before brushing them with white miso thinned with water.",
      sv: "Stek risets yta frasig innan du penslar trianglarna med ljus miso utrörd i vatten.",
      th: "จี่ข้าวปั้นสามเหลี่ยมให้ผิวกรอบก่อนทามิโซะขาวที่ผสมน้ำให้เหลว",
    },
  },
  "malesialainen-roti-canai-dhalilla-punnittu-v2": {
    sources: [["Malayan Flour Mills","https://www.mfm.com.my/malaysian-roti-canai-recipe-and-ingredients/"]],
    note: {
      fi: "Taikina lepää ensin 30 minuuttia ja sen jälkeen palloiksi jaettuna vähintään neljä tuntia.",
      en: "The dough rests for 30 minutes first, then for at least four hours after shaping into balls.",
      sv: "Degen vilar först i 30 minuter och sedan i minst fyra timmar efter att den formats till bollar.",
      th: "พักแป้งครั้งแรก 30 นาที แล้วแบ่งปั้นเป็นก้อนและพักต่ออีกอย่างน้อย 4 ชั่วโมง",
    },
  },
  "vietnamilainen-banh-bao-kananmunalla-punnittu-v2": {
    sources: [["Vicky Pham","https://vickypham.com/blog/vietnamese-steamed-pork-buns-dough-from-scratch-banh-bao/"]],
    note: {
      fi: "Vertailuohjeessa on sianlihaa. Tässä versiossa taikinan sisään suljetaan herkkusieniä ja kananmunaa.",
      en: "The reference recipe uses pork. Here the buns enclose mushrooms and egg.",
      sv: "Förlagan innehåller fläskkött. Här fylls bröden med champinjoner och ägg.",
      th: "สูตรอ้างอิงใช้เนื้อหมู ส่วนสูตรนี้ใช้ไส้เห็ดแชมปิญองและไข่",
    },
  },
  "cajun-taytetyt-kananmunat": {
    sources: [["Recipes by Kelly","https://www.recipesbykelly.com/seafood-boil-deviled-eggs-garnished-with-shrimp-cajun-seasoning-on-an-oval-serving-plate/"]],
    note: {
      fi: "Recipavo on muuntanut mittayksiköt ja kirjoittanut ohjeen suomeksi. Recipavo ei ole koetestannut reseptiä.",
    },
  },
  "savupororullat-kantarelleilla": {
    sources: [["Valio","https://www.valio.fi/reseptit/pororullat/"], ["Martat","https://www.martat.fi/reseptit/kantarellitayte/"]],
    note: {
      fi: "Paista sienistä kosteus pois ja jäähdytä täyte ennen kuin käärit sen savuporoviipaleisiin.",
      en: "Cook off the mushroom juices and cool the filling before rolling it in the smoked reindeer slices.",
      sv: "Stek bort vätskan ur svampen och låt fyllningen svalna innan du rullar in den i skivorna av rökt renkött.",
      th: "ผัดเห็ดจนน้ำระเหยแล้วพักไส้ให้เย็นก่อนห่อด้วยเนื้อกวางเรนเดียร์รมควัน",
    },
  },
  "sillikaviaari-ruisnapeilla": {
    sources: [["Valio","https://www.valio.fi/reseptit/sillikaviaari/"]],
    note: {
      fi: "Pidä täyte erillään ruisnapeista tarjoiluun asti, jotta napit säilyvät rapeina.",
    },
  },
  "rapeat-juustonaksut": {
    sources: [["Traditionally Modern Food","https://traditionallymodernfood.com/one-ingredient-cheese-crackers-keto-crisp-chips-baked-microwave-2/"]],
    note: {
      fi: "Anna lastujen jäähtyä pellillä vähintään viisi minuuttia. Ne kiinteytyvät jäähtyessään.",
      en: "Leave the crisps on the tray for at least five minutes. They firm up as they cool.",
      sv: "Låt chipsen svalna på plåten i minst fem minuter så att de hinner stelna.",
      th: "พักแผ่นชีสบนถาดอย่างน้อย 5 นาที ชีสจะแข็งตัวเมื่อเย็นลง",
    },
  },
  "tonnikalatayte-kurkkukupeissa": {
    sources: [["Simple Seasonal","https://simpleseasonal.com/recipes/cucumber-tuna-bites"]],
    note: {
      fi: "Punnitse tonnikala valutettuna. Jätä kurkkukuppeihin pohja, jotta täyte pysyy sisällä.",
      en: "Weigh the tuna after draining. Leave a base in each cucumber cup to hold the filling.",
      sv: "Väg tonfisken när den runnit av. Lämna kvar en botten i varje gurkkopp så att fyllningen hålls på plats.",
      th: "ชั่งทูน่าหลังสะเด็ดน้ำ เว้นก้นถ้วยแตงกวาไว้เพื่อรองรับไส้",
    },
  },
  "taytetyt-kananmunat-yrteilla": {
    sources: [["Eggs.ca","https://eggs.ca/recipes/herbed-devilled-eggs/"]],
    note: {
      fi: "Perusohjeen kuudesta munasta saa kaksitoista puolikasta eli kaksi puolikasta annosta kohti.",
      en: "The six eggs in the base recipe make twelve halves, two per serving.",
      sv: "Grundreceptets sex ägg ger tolv halvor, två per portion.",
      th: "สูตรพื้นฐานใช้ไข่ 6 ฟอง ผ่าครึ่งได้ 12 ชิ้น จัดเสิร์ฟที่ละ 2 ชิ้น",
    },
  },
};

export function recipeReferenceNote(id: string, locale: RecipeLocale): string {
  const reference = publicReferences[id];
  const note = reference?.note?.[locale];
  if (!note) return "";
  const heading = { fi: "Reseptin tausta", en: "Recipe background", sv: "Om receptet", th: "ที่มาของสูตร" }[locale];
  const label = { fi: "Vertailuohje", en: "Reference recipe", sv: "Referensrecept", th: "สูตรอ้างอิง" }[locale];
  const links = reference.sources.map(([publisher, url]) => `[${label} · ${publisher}](${url})`);
  return `### ${heading}\n\n${note}\n\n${links.join(" · ")}`;
}
