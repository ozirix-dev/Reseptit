import type { RecipeLocale } from "../../types/content";

// SEC-03 (#1189). Keep the numbers in step with recipe_book.max_recipes(),
// max_open_proposals() and receipt_retention() in supabase/migrations.
export const recipeBookPrivacy = {
  fi: {
    heading: "Oma reseptikirja (pilotti, ei vielä avoinna)",
    account: "Kun reseptikirja avataan, kirjaudut sähköpostiisi lähetettävällä kertakoodilla. Tili ja reseptikirjan tiedot säilytetään Supabase-palvelussa, joka käsittelee sähköpostiosoitettasi sekä kirjautumisen teknisiä tietoja, kuten IP-osoitetta. Perusteena on palvelun toimittaminen pyynnöstäsi.",
    recipes: "Tallentamasi reseptit (nimi, ainekset, ohjeet, annosmäärä, lähdelinkki ja muistiinpanot) näkyvät vain sinulle. Jos lähetät reseptin julkaisuehdotukseksi, siitä tallennetaan kopio ilman muistiinpanoja sekä oikeusvahvistuksesi ajankohta. Kopiota verrataan Cloudflaren palvelimella julkaistuihin resepteihin ja muihin käsiteltäviin ehdotuksiin päällekkäisyyksien löytämiseksi, ja Recipavon toimitus käsittelee sen.",
    retention: "Reseptit säilyvät, kunnes poistat ne. Reseptin poistaminen poistaa myös sen ehdotukset, ja peruutetun ehdotuksen kopio tyhjennetään. Tallennusten kaksinkertaisen käsittelyn estävät tekniset kuitit poistetaan 30 päivän kuluttua. Reseptikirjaan mahtuu 500 reseptiä ja kerrallaan 20 käsiteltävää ehdotusta. Voit pyytää tilin ja kaikkien sen tietojen poistamista yllä olevasta sähköpostiosoitteesta. Älä tallenna arkaluonteisia tietoja.",
  },
  en: {
    heading: "My recipe book (pilot, not yet open)",
    account: "Once the recipe book opens, you sign in with a one-time code sent to your email. Your account and recipe book data are stored with Supabase, which processes your email address and technical sign-in data such as your IP address. The legal basis is providing the service you request.",
    recipes: "Recipes you save (title, ingredients, instructions, servings, source link and notes) are visible only to you. If you submit a recipe as a publication proposal, a copy without your notes is stored together with the time you confirmed your rights. The copy is compared on a Cloudflare server with published recipes and other proposals under review to find duplicates, and the Recipavo editors review it.",
    retention: "Recipes are kept until you delete them. Deleting a recipe also deletes its proposals, and the copy in a withdrawn proposal is cleared. Technical receipts that prevent a save from being processed twice are deleted after 30 days. The recipe book holds 500 recipes and 20 proposals under review at a time. You can ask us to delete your account and all of its data at the email address above. Please do not save sensitive information.",
  },
  sv: {
    heading: "Min receptbok (pilot, ännu inte öppen)",
    account: "När receptboken öppnas loggar du in med en engångskod som skickas till din e-post. Kontot och receptbokens uppgifter lagras hos Supabase, som behandlar din e-postadress och tekniska inloggningsuppgifter, till exempel IP-adress. Den rättsliga grunden är att tillhandahålla tjänsten du begär.",
    recipes: "Recept som du sparar (namn, ingredienser, instruktioner, antal portioner, källänk och anteckningar) visas bara för dig. Om du skickar ett recept som publiceringsförslag sparas en kopia utan anteckningar och tidpunkten då du bekräftade dina rättigheter. Kopian jämförs på en server hos Cloudflare med publicerade recept och andra förslag under granskning för att hitta dubbletter, och Recipavos redaktion granskar den.",
    retention: "Recepten sparas tills du raderar dem. När ett recept raderas raderas även dess förslag, och kopian i ett återkallat förslag töms. Tekniska kvitton som förhindrar att en sparning behandlas två gånger raderas efter 30 dagar. Receptboken rymmer 500 recept och 20 förslag under granskning åt gången. Du kan begära att kontot och alla dess uppgifter raderas via e-postadressen ovan. Spara inte känsliga uppgifter.",
  },
  th: {
    heading: "สมุดสูตรอาหารของฉัน (โครงการนำร่อง ยังไม่เปิดให้ใช้)",
    account: "เมื่อเปิดให้ใช้สมุดสูตรอาหาร คุณจะเข้าสู่ระบบด้วยรหัสใช้ครั้งเดียวที่ส่งไปยังอีเมลของคุณ บัญชีและข้อมูลในสมุดสูตรอาหารจัดเก็บไว้กับ Supabase ซึ่งประมวลผลที่อยู่อีเมลและข้อมูลทางเทคนิคของการเข้าสู่ระบบ เช่น ที่อยู่ IP ฐานทางกฎหมายคือการให้บริการตามที่คุณร้องขอ",
    recipes: "สูตรอาหารที่คุณบันทึก (ชื่อ วัตถุดิบ วิธีทำ จำนวนที่เสิร์ฟ ลิงก์แหล่งที่มา และบันทึกย่อ) จะเห็นได้เฉพาะคุณ หากคุณส่งสูตรเป็นข้อเสนอเพื่อเผยแพร่ ระบบจะเก็บสำเนาที่ไม่มีบันทึกย่อ พร้อมเวลาที่คุณยืนยันสิทธิ์ สำเนานี้จะถูกเปรียบเทียบบนเซิร์ฟเวอร์ของ Cloudflare กับสูตรที่เผยแพร่แล้วและข้อเสนออื่นที่อยู่ระหว่างพิจารณาเพื่อตรวจหาความซ้ำซ้อน และกองบรรณาธิการของ Recipavo จะพิจารณาข้อเสนอนั้น",
    retention: "สูตรอาหารจะถูกเก็บไว้จนกว่าคุณจะลบ การลบสูตรจะลบข้อเสนอของสูตรนั้นด้วย และสำเนาในข้อเสนอที่ถอนแล้วจะถูกล้าง หลักฐานทางเทคนิคที่ป้องกันไม่ให้การบันทึกถูกประมวลผลซ้ำจะถูกลบหลังจาก 30 วัน สมุดสูตรอาหารเก็บได้ 500 สูตร และมีข้อเสนอที่อยู่ระหว่างพิจารณาได้ครั้งละ 20 รายการ คุณขอให้ลบบัญชีและข้อมูลทั้งหมดได้ทางอีเมลด้านบน โปรดอย่าบันทึกข้อมูลที่ละเอียดอ่อน",
  },
} satisfies Record<RecipeLocale, Record<"heading" | "account" | "recipes" | "retention", string>>;
