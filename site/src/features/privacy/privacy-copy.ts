import type { RecipeLocale } from "../../types/content";
import { normalizePath } from "../../content/route-data";

export const privacyPaths: Record<RecipeLocale, string> = {
  fi: "/tietosuoja/", en: "/en/privacy/", sv: "/sv/integritet/", th: "/th/privacy/",
};
export const privacyEmail = "ossi@rikkola.fi";

export function privacyLocaleFromPath(path: string): RecipeLocale | undefined {
  return (Object.keys(privacyPaths) as RecipeLocale[]).find(locale => privacyPaths[locale] === normalizePath(path));
}

export const privacyCopy = {
  fi: {
    title: "Tietosuoja ja yhteystiedot",
    description: "Näin Recipavo käsittelee tietoja, kun selaat sivustoa tai otat yhteyttä.",
    owner: "Rekisterinpitäjä ja yhteystiedot", contact: "Yhteydenotot",
    emails: "Kun lähetät sähköpostia, Ossi Rikkola käsittelee osoitteesi, viestin ja lähettämäsi tiedot vastatakseen ja selvittääkseen asian. Perusteena on oikeutettu etu hoitaa yhteydenotot ja ylläpitää palvelua. Viestejä säilytetään asian hoitamisen ajan ja sen jälkeen vain, jos laki tai oikeusvaate sitä edellyttää. Vältä terveystietojen ja muiden arkaluonteisten tietojen lähettämistä.",
    mailProvider: "Yhteydenotot vastaanotetaan sveitsiläisen Proton Mailin kautta.",
    hosting: "Sivuston toiminta",
    technical: "Cloudflare välittää sivut. Palvelun toimittamiseen, tietoturvaan ja virheiden selvittämiseen voidaan käsitellä IP-osoitetta, pyydettyä osoitetta mahdollisine hakuparametreineen sekä pyynnön ja selaimen teknisiä tietoja. Käsittely perustuu oikeutettuun etuun pitää palvelu saatavilla ja turvallisena. Teknisiä tietoja säilytetään näiden tehtävien vaatiman ajan. Cloudflaren tietosuojakäytäntö kertoo käsittelystä ja mahdollisista siirroista ETA:n ulkopuolelle suojatoimineen. Näistä pyynnöistä Cloudflare muodostaa myös koostettuja liikennetilastoja, kuten pyyntöjen, välimuistiosumien ja virheiden määriä, joita käytämme palvelun ylläpitoon ja kehittämiseen. Tilastot eivät edellytä selaimeen lisättävää koodia eivätkä yksilöi kävijöitä.",
    traffic: "Selain ei lähetä erillisiä analytiikkapyyntöjä Plausiblelle tai Cloudflare Web Analyticsille. Aiemmat valinnat voivat säilyä selaimessa, mutta sivusto ei lue niitä eikä käynnistä seurantaa niiden perusteella.",
    rights: "Oikeutesi ja valitukset",
    exercise: "Voit pyytää pääsyä tietoihisi, tietojen oikaisua tai poistamista ja käsittelyn rajoittamista. Voit vastustaa oikeutettuun etuun perustuvaa käsittelyä henkilökohtaiseen tilanteeseesi liittyvällä perusteella. Voit pyytää tietojen siirtämistä, kun oikeus siihen soveltuu. Lähetä tietosuojapyyntö yllä olevaan osoitteeseen. Voit tehdä valituksen tietosuojavaltuutetun toimistolle.",
    regulator: "Tietosuojavaltuutetun toimisto",
  },
  en: {
    title: "Privacy and contact", description: "How Recipavo handles data when you browse or get in touch.",
    owner: "Data controller and contact", contact: "When you email us",
    emails: "If you contact us, Ossi Rikkola uses your email address, message and any information you send to respond and resolve the matter. The legal basis is the legitimate interest in handling enquiries and maintaining the service. Messages are kept while needed to deal with the matter and afterwards only where required by law or a legal claim. Avoid sending health data or other sensitive information.",
    mailProvider: "Enquiries are received through Proton Mail, a Swiss email provider.",
    hosting: "Running the site",
    technical: "Cloudflare delivers the site. It may process IP addresses, requested URLs including any query parameters, technical request data and browser information to deliver the service, keep it secure and troubleshoot it. The legal basis is the legitimate interest in providing a secure and available service. Technical information is kept as long as those purposes require. Cloudflare’s privacy policy explains its processing and safeguards for possible transfers outside the EEA. Cloudflare also produces aggregated traffic statistics from these requests, such as request and cache volumes and errors, which we use to maintain and improve the service. These statistics need no code in your browser and do not single out visitors.",
    traffic: "Your browser sends no separate analytics requests to Plausible or Cloudflare Web Analytics. Earlier choices may remain in your browser. The site does not read them or use them to start tracking.",
    rights: "Your rights and complaints",
    exercise: "You can request access, correction, deletion or restriction of your data. You can object to processing based on legitimate interests on grounds relating to your particular situation. You can request data portability where applicable. Email the address above to exercise your rights. You can lodge a complaint with Finland’s Data Protection Ombudsman.",
    regulator: "Office of the Data Protection Ombudsman",
  },
  sv: {
    title: "Integritet och kontakt", description: "Så behandlar Recipavo uppgifter när du besöker webbplatsen eller kontaktar oss.",
    owner: "Personuppgiftsansvarig och kontakt", contact: "När du kontaktar oss",
    emails: "När du skickar e-post behandlar Ossi Rikkola din adress, ditt meddelande och uppgifterna du skickar för att svara och hantera ärendet. Den rättsliga grunden är ett berättigat intresse av att hantera förfrågningar och underhålla tjänsten. Meddelanden sparas så länge ärendet kräver och därefter endast om lagen eller ett rättsligt anspråk kräver det. Undvik att skicka hälsouppgifter eller andra känsliga uppgifter.",
    mailProvider: "Förfrågningar tas emot via den schweiziska e-posttjänsten Proton Mail.",
    hosting: "Drift av webbplatsen",
    technical: "Cloudflare levererar webbplatsen. IP-adresser, begärda webbadresser inklusive eventuella sökparametrar samt tekniska uppgifter om begäran och webbläsaren kan behandlas för att leverera tjänsten, hålla den säker och felsöka. Den rättsliga grunden är det berättigade intresset av en säker och tillgänglig tjänst. Tekniska uppgifter sparas så länge dessa ändamål kräver. Cloudflares integritetspolicy beskriver behandlingen och skyddet vid eventuella överföringar utanför EES. Av dessa förfrågningar tar Cloudflare också fram sammanställd trafikstatistik, till exempel mängden förfrågningar och cacheträffar och fel, som vi använder för att underhålla och utveckla tjänsten. Statistiken kräver ingen kod i webbläsaren och pekar inte ut enskilda besökare.",
    traffic: "Webbläsaren skickar inga separata analysförfrågningar till Plausible eller Cloudflare Web Analytics. Tidigare val kan finnas kvar i webbläsaren. Webbplatsen läser dem inte och använder dem inte för att starta spårning.",
    rights: "Dina rättigheter och klagomål",
    exercise: "Du kan begära tillgång till, rättelse eller radering av dina uppgifter samt begränsning av behandlingen. Du kan invända mot behandling som grundar sig på ett berättigat intresse av skäl som rör din särskilda situation. Du kan begära dataportabilitet när den rätten gäller. Skicka din begäran till adressen ovan. Du kan lämna in ett klagomål till dataombudsmannens byrå i Finland.",
    regulator: "Dataombudsmannens byrå",
  },
  th: {
    title: "ความเป็นส่วนตัวและการติดต่อ", description: "วิธีที่ Recipavo ใช้ข้อมูลเมื่อคุณเข้าชมเว็บไซต์หรือติดต่อเรา",
    owner: "ผู้ควบคุมข้อมูลและช่องทางติดต่อ", contact: "เมื่อคุณติดต่อเรา",
    emails: "เมื่อคุณส่งอีเมล Ossi Rikkola จะใช้ที่อยู่อีเมล ข้อความ และข้อมูลที่คุณส่งมาเพื่อตอบและจัดการเรื่องของคุณ โดยอาศัยประโยชน์โดยชอบด้วยกฎหมายในการจัดการข้อสอบถามและดูแลบริการ เราเก็บข้อความเท่าที่จำเป็นต่อการจัดการเรื่องนั้น หลังจากนั้นจะเก็บต่อเฉพาะเมื่อกฎหมายหรือข้อเรียกร้องทางกฎหมายกำหนด โปรดหลีกเลี่ยงการส่งข้อมูลสุขภาพหรือข้อมูลอ่อนไหวอื่น ๆ",
    mailProvider: "เราใช้ Proton Mail ผู้ให้บริการอีเมลจากสวิตเซอร์แลนด์เพื่อรับข้อความ",
    hosting: "การให้บริการเว็บไซต์",
    technical: "Cloudflare ให้บริการส่งหน้าเว็บไซต์ และอาจประมวลผลที่อยู่ IP URL ที่ขอรวมถึงพารามิเตอร์การค้นหาที่อาจมี ข้อมูลทางเทคนิคของคำขอและข้อมูลเบราว์เซอร์เพื่อให้บริการ รักษาความปลอดภัย และแก้ไขปัญหา โดยอาศัยประโยชน์โดยชอบด้วยกฎหมายในการให้บริการที่พร้อมใช้และปลอดภัย เราเก็บข้อมูลทางเทคนิคเท่าที่จำเป็นสำหรับวัตถุประสงค์เหล่านี้ นโยบายของ Cloudflare อธิบายการประมวลผลและมาตรการคุ้มครองเมื่อมีการโอนข้อมูลออกนอกเขตเศรษฐกิจยุโรป นอกจากนี้ Cloudflare ยังสร้างสถิติการเข้าใช้แบบรวมจากคำขอเหล่านี้ เช่น จำนวนคำขอและการใช้แคช และข้อผิดพลาด ซึ่งเราใช้เพื่อดูแลและพัฒนาบริการ สถิติเหล่านี้ไม่ต้องใช้โค้ดในเบราว์เซอร์ของคุณและไม่ระบุตัวผู้เข้าชมรายบุคคล",
    traffic: "เบราว์เซอร์จะไม่ส่งคำขอแยกต่างหากเพื่อวิเคราะห์การใช้งานไปยัง Plausible หรือ Cloudflare Web Analytics ตัวเลือกเดิมอาจยังอยู่ในเบราว์เซอร์ แต่เว็บไซต์จะไม่อ่านหรือนำตัวเลือกเหล่านั้นมาใช้เพื่อเริ่มติดตาม",
    rights: "สิทธิและการร้องเรียน",
    exercise: "คุณขอเข้าถึง แก้ไข ลบ หรือจำกัดการประมวลผลข้อมูลของคุณได้ คุณคัดค้านการประมวลผลที่อาศัยประโยชน์โดยชอบด้วยกฎหมายได้ด้วยเหตุผลที่เกี่ยวข้องกับสถานการณ์เฉพาะของคุณ และขอโอนย้ายข้อมูลได้เมื่อเข้าเงื่อนไข โปรดส่งคำขอไปยังอีเมลด้านบน คุณร้องเรียนต่อสำนักงานผู้ตรวจการคุ้มครองข้อมูลของฟินแลนด์ได้",
    regulator: "สำนักงานผู้ตรวจการคุ้มครองข้อมูลของฟินแลนด์",
  },
} satisfies Record<RecipeLocale, Record<string, string>>;
