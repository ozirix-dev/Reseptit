import type { RecipeEntry, RecipeLocale, RecipeNutritionEvidenceStatus } from "@/types/content";
import { RecipeCopyright } from "./recipe-copyright";

export const nutritionEvidenceUi: Record<RecipeLocale, Record<RecipeNutritionEvidenceStatus, string>> = {
  fi: {
    current_estimate: "Ravintoarvio perustuu tämän reseptin dokumentoituun laskelmaan.",
    partial_estimate: "Osittainen ravintoarvio: laskentaperuste on saatavilla vain osalle arvoista.",
    unverified_estimate: "Ravintoarvio: laskentaperustetta ei ole vahvistettu nykyiselle reseptille.",
    unavailable: "Tämän reseptin ravintoarvoja ei tällä hetkellä näytetä.",
    review_required: "Ravintoarvion laskentaperuste vaatii tarkistuksen.",
  },
  en: {
    current_estimate: "Nutrition estimate based on a documented calculation for this recipe.",
    partial_estimate: "Partial nutrition estimate: a calculation basis is available for only some values.",
    unverified_estimate: "Nutrition estimate: the calculation basis has not been verified for the current recipe.",
    unavailable: "Nutrition values are currently unavailable for this recipe.",
    review_required: "The calculation basis for this nutrition estimate requires review.",
  },
  sv: {
    current_estimate: "Näringsuppskattning baserad på en dokumenterad beräkning för det här receptet.",
    partial_estimate: "Partiell näringsuppskattning: beräkningsunderlag finns endast för vissa värden.",
    unverified_estimate: "Näringsuppskattning: beräkningsunderlaget har inte verifierats för det aktuella receptet.",
    unavailable: "Näringsvärdena för det här receptet visas för närvarande inte.",
    review_required: "Beräkningsunderlaget för näringsuppskattningen behöver granskas.",
  },
  th: {
    current_estimate: "ค่าประมาณโภชนาการอ้างอิงการคำนวณที่มีเอกสารประกอบสำหรับสูตรนี้",
    partial_estimate: "ค่าประมาณโภชนาการบางรายการ: มีข้อมูลรองรับการคำนวณเพียงบางค่า",
    unverified_estimate: "ค่าประมาณโภชนาการ: ยังไม่ได้ยืนยันข้อมูลที่ใช้คำนวณสำหรับสูตรปัจจุบัน",
    unavailable: "ขณะนี้ยังไม่แสดงข้อมูลโภชนาการของสูตรนี้",
    review_required: "ข้อมูลที่ใช้คำนวณค่าประมาณโภชนาการนี้ต้องได้รับการตรวจสอบ",
  },
};

export function publicNutritionEvidenceStatus(recipe: Pick<RecipeEntry, "nutrition" | "nutritionEvidenceStatus">): RecipeNutritionEvidenceStatus {
  // Older payloads must not gain a calculation claim merely by having numbers.
  return recipe.nutritionEvidenceStatus
    ?? (Object.values(recipe.nutrition).some(value => value !== null) ? "unverified_estimate" : "unavailable");
}

export function NutritionEvidenceDisclosure({ recipe }: { recipe: RecipeEntry }) {
  const status = publicNutritionEvidenceStatus(recipe);
  return <p className="recipe-disclosure" data-nutrition-evidence={status}>
    {nutritionEvidenceUi[recipe.locale][status]}
  </p>;
}

export const toolUi = {
  fi: {
    ingredientPreparation: "Ainesten valmistelu",
    eggFraction: "Jos tarvitset osan munasta, sekoita muna tasaiseksi ja käytä tarvittava osuus. Tee samoin keltuaiselle tai valkuaiselle.",
    scaled: (base: number) => `Aineslista on skaalattu. Ohjeen tekstissä mainitut määrät koskevat ${base} annosta. Kypsennysaika ei skaalaudu suoraan annosmäärän mukaan.`,
    scalingGuidance: "Numeroina annetut ainesmäärät skaalautuvat valitun annosmäärän mukaan. Ilman määrää olevat ainekset, mittayksiköt ja valmistusohje säilyvät ennallaan. Astian koko, kypsennysaika ja mausteet voivat vaatia soveltamista.",
    resetServings: "Palauta perusannos",
    moreFilters: "Lisäsuodattimet",
    jump: "Siirry valmistusohjeeseen", print: "Tulosta resepti", completed: "Vaihe valmis", reset: "Nollaa työvaiheet", progress: "Valmiita työvaiheita",
    time: "Kokonaisaika enintään", anyTime: "Kaikki ajat", gl: "Alkuperäisen reseptin GK / annos", anyGl: "Kaikki GK-luokat", lowGl: "Matala GK (≤ 10)", mediumGl: "Keskitasoinen GK (> 10, < 20)", highGl: "Korkea GK (≥ 20)", activeFilters: "Aktiiviset rajaukset", removeFilter: "Poista rajaus", glNote: "Suodatin käyttää alkuperäisreseptin yhden annoksen perusteltua GK-luokkaa. Luokka voi perustua myös sanalliseen arvioon. Erillisversiot ja luokkarajan ylittävät vaihteluvälit jäävät pois.", cuisine: "Ruokakulttuuri", anyCuisine: "Kaikki ruokakulttuurit", ingredient: "Pääraaka-aine", anyIngredient: "Kaikki pääraaka-aineet",
    cuisines: { thai: "Thaimaalainen", indian: "Intialainen", chinese: "Kiinalainen", mediterranean: "Välimerellinen", mexican: "Meksikolainen", japanese: "Japanilainen", korean: "Korealainen", vietnamese: "Vietnamilainen", indonesian: "Indonesialainen", malaysian: "Malesialainen", caribbean: "Karibia", "middle-eastern": "Lähi-itä", "north-african": "Pohjoisafrikkalainen" },
    ingredients: { fish: "Kala ja äyriäiset", chicken: "Kana", meat: "Liha", vegetables: "Kasvikset", legumes: "Palkokasvit", eggs: "Kananmuna", cheese: "Juusto" },
    about: "Tietoa resepteistä", owner: "Ozirix ylläpitää tätä reseptikokoelmaa.",
    editorial: "Reseptejä ja käännöksiä on laadittu tekoälyn avulla. Kokoelmalle ei ole dokumentoitu kattavaa koekeittiötestausta. Käännösten riippumaton ihmistarkistus on kesken.",
    images: "Kokoelmassa on myös tekoälyllä tehtyä kuvitusta. Kuva on tarjoiluesimerkki; noudata aineslistaa ja valmistusohjetta.",
    nutrition: "Ravintoarvot ovat suuntaa-antavia arvioita, eivät laboratorioanalyysejä. Tuotteet ja annoskoko vaikuttavat tulokseen.",
    nutritionPerRecipeServing: "Ravintoarvot yhdelle reseptiannokselle",
    nutritionAndGk: "Ravintotiedot ja GK-arvio",
    energy: "Energia", unavailableValue: "Ei tietoa",
    unavailableNutrition: "Kaikkia ravintotietoja ei ole saatavilla.",
    partialNutrition: "Osa ravintoarvoista puuttuu, koska lähtötietoja ei ole vielä varmennettu tai arvojen julkaisemista ei ole vielä hyväksytty.",
    missing: "Tämän reseptin ravintoarvoja ei tällä hetkellä näytetä.",
    diet: "Keto- ja VHH-merkinnät ovat toimituksellisia luokituksia. Niitä ei ole vahvistettu kaikkien reseptien ravintoarvolaskennalla.",
    feedback: "Ilmoita korjattavasta kohdasta GitHubissa", servings: "Tulosteen annosmäärä",
  },
  en: {
    ingredientPreparation: "Prepare the ingredients",
    eggFraction: "For a fraction of an egg, beat it and use the amount shown. Do the same for a yolk or white.",
    scaled: (base: number) => `The ingredient list has been scaled. Quantities written in the method refer to ${base} servings. Cooking time does not scale directly with the number of servings.`,
    scalingGuidance: "Ingredients with a listed amount scale with the selected serving count. Ingredients without an amount, units and the method text stay unchanged. Pan size, cooking time and seasoning may need adjustment.",
    resetServings: "Reset to original servings",
    moreFilters: "More filters",
    jump: "Jump to method", print: "Print recipe", completed: "Step complete", reset: "Reset steps", progress: "Completed steps",
    time: "Total time at most", anyTime: "Any time", gl: "Original recipe GL / serving", anyGl: "All GL categories", lowGl: "Low GL (≤ 10)", mediumGl: "Medium GL (> 10, < 20)", highGl: "High GL (≥ 20)", activeFilters: "Active filters", removeFilter: "Remove filter", glNote: "The filter uses the supported GL category for one serving of the original recipe. This can include a verbal estimate. Separate versions and ranges crossing a category boundary are excluded.", cuisine: "Cuisine", anyCuisine: "All cuisines", ingredient: "Main ingredient", anyIngredient: "All main ingredients",
    cuisines: { thai: "Thai", indian: "Indian", chinese: "Chinese", mediterranean: "Mediterranean", mexican: "Mexican", japanese: "Japanese", korean: "Korean", vietnamese: "Vietnamese", indonesian: "Indonesian", malaysian: "Malaysian", caribbean: "Caribbean", "middle-eastern": "Middle Eastern", "north-african": "North African" },
    ingredients: { fish: "Fish and seafood", chicken: "Chicken", meat: "Meat", vegetables: "Vegetables", legumes: "Legumes", eggs: "Eggs", cheese: "Cheese" },
    about: "About these recipes", owner: "Ozirix maintains this recipe collection.",
    editorial: "AI has been used to prepare recipes and translations. Comprehensive kitchen testing has not been documented for this collection. Independent human review of the translations is pending.",
    images: "The collection also includes AI-generated illustrations. Images are serving suggestions; follow the ingredient list and method.",
    nutrition: "Nutrition values are approximate estimates, not laboratory analyses. Products and portion size affect the result.",
    nutritionPerRecipeServing: "Nutrition for one recipe serving",
    nutritionAndGk: "Nutrition and GL estimate",
    energy: "Energy", unavailableValue: "Not available",
    unavailableNutrition: "Not all nutrition information is available.",
    partialNutrition: "Some nutrition values are unavailable because their source data have not yet been verified or their publication has not yet been approved.",
    missing: "Nutrition values are currently unavailable for this recipe.",
    diet: "Keto and low-carb labels are editorial classifications. They have not been verified through nutrition calculations for every recipe.",
    feedback: "Report a correction on GitHub", servings: "Servings in this printout",
  },
  sv: {
    ingredientPreparation: "Förbered ingredienserna",
    eggFraction: "Om du behöver en del av ett ägg, vispa ihop det och använd den angivna andelen. Gör likadant med äggula eller äggvita.",
    scaled: (base: number) => `Ingredienslistan har räknats om. Mängder i tillagningstexten gäller ${base} portioner. Tillagningstiden ändras inte proportionellt med antalet portioner.`,
    scalingGuidance: "Ingredienser med angiven mängd skalas efter valt antal portioner. Ingredienser utan mängd, enheter och tillagningstexten förblir oförändrade. Formens storlek, tillagningstiden och kryddningen kan behöva anpassas.",
    resetServings: "Återställ till originalportioner",
    moreFilters: "Fler filter",
    jump: "Till tillagningen", print: "Skriv ut receptet", completed: "Steget är klart", reset: "Återställ stegen", progress: "Klara steg",
    time: "Total tid högst", anyTime: "Alla tider", gl: "Originalreceptets GL per portion", anyGl: "Alla GL-kategorier", lowGl: "Låg GL (≤ 10)", mediumGl: "Medelhög GL (> 10, < 20)", highGl: "Hög GL (≥ 20)", activeFilters: "Aktiva filter", removeFilter: "Ta bort filter", glNote: "Filtret använder GL-kategorin för en portion av originalreceptet när underlaget räcker. Kategorin kan också bygga på en bedömning i ord. Separata versioner och intervall som korsar en kategorigräns ingår inte.", cuisine: "Matkultur", anyCuisine: "Alla matkulturer", ingredient: "Huvudingrediens", anyIngredient: "Alla huvudingredienser",
    cuisines: { thai: "Thailändsk", indian: "Indisk", chinese: "Kinesisk", mediterranean: "Medelhavsmat", mexican: "Mexikansk", japanese: "Japansk", korean: "Koreansk", vietnamese: "Vietnamesisk", indonesian: "Indonesisk", malaysian: "Malaysisk", caribbean: "Karibisk", "middle-eastern": "Mellanöstern", "north-african": "Nordafrikansk" },
    ingredients: { fish: "Fisk och skaldjur", chicken: "Kyckling", meat: "Kött", vegetables: "Grönsaker", legumes: "Baljväxter", eggs: "Ägg", cheese: "Ost" },
    about: "Om recepten", owner: "Ozirix underhåller den här receptsamlingen.",
    editorial: "Recept och översättningar har tagits fram med hjälp av AI. Någon heltäckande provlagning av samlingen har inte dokumenterats. Oberoende mänsklig granskning av översättningarna återstår.",
    images: "Samlingen innehåller även AI-genererade illustrationer. Bilderna är serveringsförslag; följ ingredienslistan och tillagningen.",
    nutrition: "Näringsvärdena är ungefärliga uppskattningar, inte laboratorieanalyser. Produkter och portionsstorlek påverkar resultatet.",
    nutritionPerRecipeServing: "Näringsvärden för en receptportion",
    nutritionAndGk: "Näringsinformation och GL-uppskattning",
    energy: "Energi", unavailableValue: "Uppgift saknas",
    unavailableNutrition: "Alla näringsuppgifter finns inte tillgängliga.",
    partialNutrition: "Vissa näringsvärden saknas eftersom underlaget ännu inte har verifierats eller publiceringen ännu inte har godkänts.",
    missing: "Näringsvärdena för det här receptet visas för närvarande inte.",
    diet: "Keto och lågkolhydrat är redaktionella klassificeringar. De har inte verifierats med näringsberäkningar för alla recept.",
    feedback: "Rapportera en rättelse på GitHub", servings: "Portioner i utskriften",
  },
  th: {
    ingredientPreparation: "เตรียมวัตถุดิบ",
    eggFraction: "หากใช้ไข่ไม่เต็มฟอง ให้ตีไข่ให้เข้ากันแล้วตวงตามสัดส่วนที่ระบุ ใช้วิธีเดียวกันกับไข่แดงหรือไข่ขาว",
    scaled: (base: number) => `ปรับปริมาณในรายการวัตถุดิบแล้ว ปริมาณที่ระบุในข้อความวิธีทำยังเป็นปริมาณสำหรับ ${base} ที่ เวลาในการปรุงไม่ได้เปลี่ยนตามสัดส่วนของจำนวนที่โดยตรง`,
    scalingGuidance: "ปรับปริมาณวัตถุดิบที่เป็นตัวเลขตามจำนวนที่เลือก วัตถุดิบที่ไม่ระบุปริมาณ หน่วยการวัด และข้อความวิธีทำจะคงเดิม ขนาดภาชนะ เวลาในการปรุงอาหาร และการปรุงรสอาจต้องปรับตามความเหมาะสม",
    resetServings: "กลับไปใช้จำนวนเสิร์ฟเดิม",
    moreFilters: "ตัวกรองเพิ่มเติม",
    jump: "ไปที่วิธีทำ", print: "พิมพ์สูตรอาหาร", completed: "ทำขั้นตอนนี้แล้ว", reset: "ล้างเครื่องหมายขั้นตอน", progress: "ขั้นตอนที่ทำแล้ว",
    time: "เวลารวมไม่เกิน", anyTime: "ทุกระยะเวลา", gl: "GL ของสูตรต้นฉบับ / หนึ่งที่", anyGl: "ทุกระดับ GL", lowGl: "GL ต่ำ (≤ 10)", mediumGl: "GL ปานกลาง (> 10, < 20)", highGl: "GL สูง (≥ 20)", activeFilters: "ตัวกรองที่เลือก", removeFilter: "ลบตัวกรอง", glNote: "ตัวกรองใช้ระดับ GL ที่มีหลักฐานรองรับสำหรับสูตรต้นฉบับหนึ่งที่ ระดับนี้อาจมาจากการประเมินเป็นคำอธิบาย สูตรฉบับแยกและช่วงค่าที่คร่อมเกณฑ์แบ่งระดับจะไม่รวมในผลกรอง", cuisine: "ประเภทอาหารตามภูมิภาค", anyCuisine: "ทุกภูมิภาค", ingredient: "วัตถุดิบหลัก", anyIngredient: "วัตถุดิบหลักทั้งหมด",
    cuisines: { thai: "ไทย", indian: "อินเดีย", chinese: "จีน", mediterranean: "เมดิเตอร์เรเนียน", mexican: "เม็กซิกัน", japanese: "ญี่ปุ่น", korean: "เกาหลี", vietnamese: "เวียดนาม", indonesian: "อินโดนีเซีย", malaysian: "มาเลเซีย", caribbean: "แคริบเบียน", "middle-eastern": "ตะวันออกกลาง", "north-african": "แอฟริกาเหนือ" },
    ingredients: { fish: "ปลาและอาหารทะเล", chicken: "ไก่", meat: "เนื้อสัตว์", vegetables: "ผัก", legumes: "ถั่วและผลิตภัณฑ์จากถั่ว", eggs: "ไข่", cheese: "ชีส" },
    about: "เกี่ยวกับสูตรอาหาร", owner: "Ozirix ดูแลชุดสูตรอาหารนี้",
    editorial: "มีการใช้ AI ช่วยเขียนสูตรและแปลภาษา ยังไม่มีเอกสารยืนยันการทดลองทำครบทุกสูตร และยังรอการตรวจคำแปลโดยผู้รู้ภาษาอย่างอิสระ",
    images: "มีภาพประกอบที่สร้างด้วย AI ด้วย ภาพเป็นตัวอย่างการจัดเสิร์ฟ โปรดยึดรายการวัตถุดิบและวิธีทำเป็นหลัก",
    nutrition: "คุณค่าทางโภชนาการเป็นค่าประมาณ ไม่ใช่ผลวิเคราะห์ในห้องปฏิบัติการ ผลลัพธ์ขึ้นอยู่กับผลิตภัณฑ์และขนาดเสิร์ฟ",
    nutritionPerRecipeServing: "ข้อมูลโภชนาการสำหรับหนึ่งที่ตามสูตร",
    nutritionAndGk: "ข้อมูลโภชนาการและค่าประมาณ GL",
    energy: "พลังงาน", unavailableValue: "ไม่มีข้อมูล",
    unavailableNutrition: "ข้อมูลโภชนาการยังไม่ครบถ้วน",
    partialNutrition: "ข้อมูลโภชนาการบางรายการยังไม่แสดง เนื่องจากยังไม่ได้ยืนยันข้อมูลต้นทางหรือยังไม่ได้รับอนุมัติให้เผยแพร่",
    missing: "ขณะนี้ยังไม่แสดงข้อมูลโภชนาการของสูตรนี้",
    diet: "ป้ายคีโตและคาร์โบไฮเดรตต่ำเป็นการจัดหมวดหมู่โดยผู้จัดทำ ยังไม่ได้ยืนยันด้วยการคำนวณโภชนาการครบทุกสูตร",
    feedback: "แจ้งข้อแก้ไขบน GitHub", servings: "จำนวนที่สำหรับสูตรที่พิมพ์",
  },
};

export function RecipeAbout({ locale }: { locale: RecipeLocale }) {
  const labels = toolUi[locale];
  return <><details className="recipe-about"><summary>{labels.about}</summary><div>
    <p>{labels.owner}</p><p>{labels.editorial}</p><p>{labels.images}</p><p>{labels.nutrition}</p><p>{labels.diet}</p>
    <a href="https://github.com/ozirix-dev/Reseptit/issues">{labels.feedback}</a>
  </div></details><RecipeCopyright locale={locale} /></>;
}

export function recipeCuisineLabel(recipe: Pick<RecipeEntry, "locale" | "cuisine">): string | undefined {
  const labels = toolUi[recipe.locale].cuisines;
  return recipe.cuisine && Object.hasOwn(labels, recipe.cuisine)
    ? labels[recipe.cuisine as keyof typeof labels] : undefined;
}
