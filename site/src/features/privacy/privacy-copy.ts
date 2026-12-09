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
    description: "Näin Recipavo käsittelee tietoja, kun selaat sivustoa tai otat yhteyttä. Täällä voit myös muuttaa analytiikkavalintaasi.",
    owner: "Rekisterinpitäjä ja yhteystiedot", contact: "Yhteydenotot",
    emails: "Kun lähetät sähköpostia, Ossi Rikkola käsittelee osoitteesi, viestin ja lähettämäsi tiedot vastatakseen ja selvittääkseen asian. Perusteena on oikeutettu etu hoitaa yhteydenotot ja ylläpitää palvelua. Viestejä säilytetään asian hoitamisen ajan ja sen jälkeen vain, jos laki tai oikeusvaate sitä edellyttää. Vältä terveystietojen ja muiden arkaluonteisten tietojen lähettämistä.",
    mailProvider: "Yhteydenotot vastaanotetaan sveitsiläisen Proton Mailin kautta.",
    hosting: "Sivuston toiminta",
    technical: "Cloudflare välittää sivut. Palvelun toimittamiseen, tietoturvaan ja virheiden selvittämiseen voidaan käsitellä IP-osoitetta, pyynnön teknisiä tietoja ja selaintietoja. Käsittely perustuu oikeutettuun etuun pitää palvelu saatavilla ja turvallisena. Teknisiä tietoja säilytetään näiden tehtävien vaatiman ajan. Cloudflaren tietosuojakäytäntö kertoo käsittelystä ja mahdollisista siirroista ETA:n ulkopuolelle suojatoimineen. Näistä pyynnöistä Cloudflare muodostaa myös koostettuja liikennetilastoja, kuten pyyntö- ja välimuistimääriä, virheitä ja maakohtaisia jakaumia, joita käytämme palvelun ylläpitoon ja kehittämiseen. Tilastot eivät edellytä selaimeen lisättävää koodia eivätkä yksilöi kävijöitä.",
    rum: "Samalla suostumuksella Cloudflare Web Analytics mittaa sivukatseluja sekä sivujen latausnopeutta ja reagointia (Core Web Vitals) selaimen suorituskykyrajapinnan avulla. Mittauskoodi ladataan vasta suostumuksen jälkeen, eikä se käytä evästeitä tai selaimen tallennustilaa. Sivuosoitteista lähetetään vain polku ilman kyselyparametreja tai hakusanoja, ja muiden sivustojen viittaukset supistetaan verkkotunnukseen. Cloudflaren mukaan IP-osoitetta ei tallenneta analytiikkaan. Hylkäys tai suostumuksen peruutus pysäyttää myös tämän mittauksen.",
    analytics: "Valinnainen kävijäanalytiikka",
    measurement: "Jos annat suostumuksen, Plausible Analytics mittaa sivukatseluja sekä haun, suodattimien, kielivalinnan ja reseptityökalujen käyttöä. Hakusanoja, suodatinvalintoja tai sivuosoitteiden kyselyparametreja ei lähetetä. Plausible toimii EU:ssa, ei aseta seurantakeksejä ja käyttää IP-osoitetta ja selaintietoja päivittäin vaihtuvan tunnisteen muodostamiseen. Raakaa IP-osoitetta ei tallenneta analytiikkaan. Tunnettujen hakukoneiden ja yhteisöpalvelujen osalta lähetetään vain lähteen verkkotunnus. Suostumus koskee tätä avointa sivua, myös sivustolla liikkumista lataamatta sivua uudelleen. Uudelleenlataus ja uudet välilehdet vaativat oman suostumuksen. Hylkäys voidaan muistaa selaimessa enintään 180 päivää, tarvittaessa asetusevästeellä. Voit muuttaa valintaasi tällä sivulla.",
    rights: "Oikeutesi ja valitukset",
    exercise: "Voit pyytää pääsyä tietoihisi, tietojen oikaisua tai poistamista ja käsittelyn rajoittamista. Soveltuvin osin voit vastustaa käsittelyä tai pyytää tietojen siirtämistä. Voit peruuttaa analytiikkasuostumuksesi milloin tahansa. Peruuttaminen koskee tulevaa käsittelyä. Lähetä tietosuojapyyntö yllä olevaan osoitteeseen. Voit tehdä valituksen tietosuojavaltuutetun toimistolle.",
    regulator: "Tietosuojavaltuutetun toimisto", allow: "Salli analytiikka", deny: "Hylkää analytiikka",
    saveFailed: "Hylkäyksen tallennusta tai muiden Recipavo-välilehtien analytiikkaluvan peruutusta ei voitu varmistaa. Yritä hylkäystä uudelleen tai sulje muut Recipavo-välilehdet. Saatamme kysyä valintaa uudelleen seuraavalla sivulatauksella.",
    grantFailed: "Analytiikan salliminen ei onnistunut. Voit yrittää uudelleen tai jatkaa ilman analytiikkaa.",
    consent: "Saammeko mitata Recipavon käyttöä ja sivujen latausnopeutta Plausiblella ja Cloudflare Web Analyticsilla? Valinta on vapaaehtoinen.",
    enabled: "Plausible- ja Cloudflare-analytiikka on sallittu tällä avoimella sivulla.", disabled: "Plausible- ja Cloudflare-analytiikka on pois käytöstä tällä sivulla.",
  },
  en: {
    title: "Privacy and contact", description: "How Recipavo handles data when you browse or get in touch. You can also change your analytics choice here.",
    owner: "Data controller and contact", contact: "When you email us",
    emails: "If you contact us, Ossi Rikkola uses your email address, message and any information you send to respond and resolve the matter. The legal basis is the legitimate interest in handling enquiries and maintaining the service. Messages are kept while needed to deal with the matter and afterwards only where required by law or a legal claim. Avoid sending health data or other sensitive information.",
    mailProvider: "Enquiries are received through Proton Mail, a Swiss email provider.",
    hosting: "Running the site",
    technical: "Cloudflare delivers the site. It may process IP addresses, technical request data and browser information to deliver the service, keep it secure and troubleshoot it. The legal basis is the legitimate interest in providing a secure and available service. Technical information is kept as long as those purposes require. Cloudflare’s privacy policy explains its processing and safeguards for possible transfers outside the EEA. Cloudflare also produces aggregated traffic statistics from these requests, such as request and cache volumes, errors and country breakdowns, which we use to maintain and improve the service. These statistics need no code in your browser and do not single out visitors.",
    rum: "With the same consent, Cloudflare Web Analytics measures page views and how quickly pages load and respond (Core Web Vitals) using the browser’s performance interface. The measurement script loads only after you consent and uses no cookies or browser storage. Only the page path is sent, without query parameters or search terms, and referrals from other sites are reduced to their domain. According to Cloudflare, IP addresses are not stored in analytics. Rejecting or withdrawing consent also stops this measurement.",
    analytics: "Optional visitor analytics",
    measurement: "If you consent, Plausible Analytics measures page views and use of search, filters, language selection and recipe tools. Search terms, selected filter values and URL query parameters are never sent. Plausible operates in the EU and sets no tracking cookies. It uses the IP address and browser information to create a daily rotating identifier without storing the raw IP address in analytics. For recognised search engines and social sites, we send only the source domain. Consent applies to this open page, including browsing without reloading it. Reloaded pages and new tabs need their own consent. A rejection can be remembered in your browser for up to 180 days, using a preference cookie if needed. You can change your choice on this page.",
    rights: "Your rights and complaints",
    exercise: "You can request access, correction, deletion or restriction of your data. Where applicable, you can object to processing or request data portability. You can withdraw analytics consent at any time for future processing. Email the address above to exercise your rights. You can lodge a complaint with Finland’s Data Protection Ombudsman.",
    regulator: "Office of the Data Protection Ombudsman", allow: "Allow analytics", deny: "Reject analytics",
    saveFailed: "We could not confirm that your rejection was saved or that analytics consent in other Recipavo tabs was withdrawn. Try rejecting again or close the other Recipavo tabs. We may ask again the next time the page loads.",
    grantFailed: "Analytics could not be enabled. You can try again or continue without analytics.",
    consent: "May we use Plausible and Cloudflare Web Analytics to measure how Recipavo is used and how fast its pages load? This is optional.",
    enabled: "Plausible and Cloudflare analytics are allowed on this open page.", disabled: "Plausible and Cloudflare analytics are off on this page.",
  },
  sv: {
    title: "Integritet och kontakt", description: "Så behandlar Recipavo uppgifter när du besöker webbplatsen eller kontaktar oss. Här kan du också ändra ditt val för analys.",
    owner: "Personuppgiftsansvarig och kontakt", contact: "När du kontaktar oss",
    emails: "När du skickar e-post behandlar Ossi Rikkola din adress, ditt meddelande och uppgifterna du skickar för att svara och hantera ärendet. Den rättsliga grunden är ett berättigat intresse av att hantera förfrågningar och underhålla tjänsten. Meddelanden sparas så länge ärendet kräver och därefter endast om lagen eller ett rättsligt anspråk kräver det. Undvik att skicka hälsouppgifter eller andra känsliga uppgifter.",
    mailProvider: "Förfrågningar tas emot via den schweiziska e-posttjänsten Proton Mail.",
    hosting: "Drift av webbplatsen",
    technical: "Cloudflare levererar webbplatsen. IP-adresser, tekniska uppgifter om begäran och webbläsaruppgifter kan behandlas för att leverera tjänsten, hålla den säker och felsöka. Den rättsliga grunden är det berättigade intresset av en säker och tillgänglig tjänst. Tekniska uppgifter sparas så länge dessa ändamål kräver. Cloudflares integritetspolicy beskriver behandlingen och skyddet vid eventuella överföringar utanför EES. Av dessa förfrågningar tar Cloudflare också fram sammanställd trafikstatistik, till exempel mängden förfrågningar och cacheträffar, fel och fördelning per land, som vi använder för att underhålla och utveckla tjänsten. Statistiken kräver ingen kod i webbläsaren och pekar inte ut enskilda besökare.",
    rum: "Med samma samtycke mäter Cloudflare Web Analytics sidvisningar samt hur snabbt sidorna laddas och reagerar (Core Web Vitals) med webbläsarens prestandagränssnitt. Mätkoden laddas först efter ditt samtycke och använder inga kakor eller webbläsarlagring. Endast sidans sökväg skickas, utan frågeparametrar eller sökord, och hänvisningar från andra webbplatser begränsas till domänen. Enligt Cloudflare lagras inte IP-adressen i analysen. Ett avslag eller ett återkallat samtycke stoppar även denna mätning.",
    analytics: "Valfri besöksanalys",
    measurement: "Om du samtycker mäter Plausible Analytics sidvisningar och användningen av sökning, filter, språkval och receptverktyg. Sökord, valda filtervärden och webbadressens frågeparametrar skickas aldrig. Plausible arbetar inom EU, använder inga spårningskakor och använder IP-adressen och webbläsaruppgifter för att skapa en identifierare som byts dagligen. Den råa IP-adressen lagras inte i analysen. För kända sökmotorer och sociala medier skickar vi endast källans domän. Samtycket gäller den här öppna sidan, även när du navigerar utan att ladda om den. Omladdade sidor och nya flikar kräver ett eget samtycke. Ett avslag kan sparas i webbläsaren i upp till 180 dagar, vid behov med en inställningskaka. Du kan ändra ditt val på den här sidan.",
    rights: "Dina rättigheter och klagomål",
    exercise: "Du kan begära tillgång till, rättelse eller radering av dina uppgifter samt begränsning av behandlingen. När det är tillämpligt kan du invända mot behandlingen eller begära dataportabilitet. Du kan när som helst återkalla ditt samtycke till analys för framtida behandling. Skicka din begäran till adressen ovan. Du kan lämna in ett klagomål till dataombudsmannens byrå i Finland.",
    regulator: "Dataombudsmannens byrå", allow: "Tillåt analys", deny: "Avvisa analys",
    saveFailed: "Det gick inte att bekräfta att avslaget sparades eller att samtycket till analys återkallades i andra Recipavo-flikar. Försök avvisa igen eller stäng övriga Recipavo-flikar. Vi kan fråga igen nästa gång sidan laddas.",
    grantFailed: "Det gick inte att aktivera analysen. Du kan försöka igen eller fortsätta utan analys.",
    consent: "Får vi mäta hur Recipavo används och hur snabbt sidorna laddas med Plausible och Cloudflare Web Analytics? Valet är frivilligt.",
    enabled: "Analys med Plausible och Cloudflare är tillåten på den här öppna sidan.", disabled: "Analys med Plausible och Cloudflare är avstängd på den här sidan.",
  },
  th: {
    title: "ความเป็นส่วนตัวและการติดต่อ", description: "วิธีที่ Recipavo ใช้ข้อมูลเมื่อคุณเข้าชมเว็บไซต์หรือติดต่อเรา และวิธีเปลี่ยนการตั้งค่าการวิเคราะห์การใช้งาน",
    owner: "ผู้ควบคุมข้อมูลและช่องทางติดต่อ", contact: "เมื่อคุณติดต่อเรา",
    emails: "เมื่อคุณส่งอีเมล Ossi Rikkola จะใช้ที่อยู่อีเมล ข้อความ และข้อมูลที่คุณส่งมาเพื่อตอบและจัดการเรื่องของคุณ โดยอาศัยประโยชน์โดยชอบด้วยกฎหมายในการจัดการข้อสอบถามและดูแลบริการ เราเก็บข้อความเท่าที่จำเป็นต่อการจัดการเรื่องนั้น หลังจากนั้นจะเก็บต่อเฉพาะเมื่อกฎหมายหรือข้อเรียกร้องทางกฎหมายกำหนด โปรดหลีกเลี่ยงการส่งข้อมูลสุขภาพหรือข้อมูลอ่อนไหวอื่น ๆ",
    mailProvider: "เราใช้ Proton Mail ผู้ให้บริการอีเมลจากสวิตเซอร์แลนด์เพื่อรับข้อความ",
    hosting: "การให้บริการเว็บไซต์",
    technical: "Cloudflare ให้บริการส่งหน้าเว็บไซต์ และอาจประมวลผลที่อยู่ IP ข้อมูลทางเทคนิคของคำขอและข้อมูลเบราว์เซอร์เพื่อให้บริการ รักษาความปลอดภัย และแก้ไขปัญหา โดยอาศัยประโยชน์โดยชอบด้วยกฎหมายในการให้บริการที่พร้อมใช้และปลอดภัย เราเก็บข้อมูลทางเทคนิคเท่าที่จำเป็นสำหรับวัตถุประสงค์เหล่านี้ นโยบายของ Cloudflare อธิบายการประมวลผลและมาตรการคุ้มครองเมื่อมีการโอนข้อมูลออกนอกเขตเศรษฐกิจยุโรป นอกจากนี้ Cloudflare ยังสร้างสถิติการเข้าใช้แบบรวมจากคำขอเหล่านี้ เช่น จำนวนคำขอและการใช้แคช ข้อผิดพลาด และการกระจายตามประเทศ ซึ่งเราใช้เพื่อดูแลและพัฒนาบริการ สถิติเหล่านี้ไม่ต้องใช้โค้ดในเบราว์เซอร์ของคุณและไม่ระบุตัวผู้เข้าชมรายบุคคล",
    rum: "ด้วยความยินยอมเดียวกันนี้ Cloudflare Web Analytics จะวัดการเข้าชมหน้าและความเร็วในการโหลดและตอบสนองของหน้า (Core Web Vitals) ผ่านอินเทอร์เฟซประสิทธิภาพของเบราว์เซอร์ สคริปต์วัดผลจะโหลดหลังจากคุณยินยอมเท่านั้น และไม่ใช้คุกกี้หรือพื้นที่จัดเก็บของเบราว์เซอร์ เราส่งเฉพาะพาธของหน้าโดยไม่มีพารามิเตอร์ใน URL หรือคำค้นหา และลดการอ้างอิงจากเว็บไซต์อื่นเหลือเพียงชื่อโดเมน Cloudflare ระบุว่าไม่เก็บที่อยู่ IP ในระบบวิเคราะห์ การปฏิเสธหรือถอนความยินยอมจะหยุดการวัดผลนี้ด้วย",
    analytics: "การวิเคราะห์การใช้งานแบบสมัครใจ",
    measurement: "หากคุณยินยอม Plausible Analytics จะวัดการเข้าชมหน้าและการใช้การค้นหา ตัวกรอง การเปลี่ยนภาษา และเครื่องมือสูตรอาหาร เราไม่ส่งคำค้นหา ค่าตัวกรอง หรือพารามิเตอร์ใน URL Plausible ให้บริการในสหภาพยุโรปและไม่ใช้คุกกี้ติดตาม Plausible ใช้ที่อยู่ IP และข้อมูลเบราว์เซอร์เพื่อสร้างรหัสที่เปลี่ยนทุกวันโดยไม่เก็บที่อยู่ IP ดิบในระบบวิเคราะห์ สำหรับเครื่องมือค้นหาและสื่อสังคมที่รู้จัก เราส่งเฉพาะชื่อโดเมนต้นทาง ความยินยอมมีผลเฉพาะกับหน้าที่เปิดอยู่นี้ รวมถึงการไปยังส่วนอื่นของเว็บไซต์โดยไม่โหลดหน้าใหม่ เมื่อโหลดหน้าใหม่หรือเปิดแท็บใหม่ เราจะขอความยินยอมอีกครั้ง เบราว์เซอร์อาจจดจำการปฏิเสธได้นานสูงสุด 180 วัน และอาจใช้คุกกี้การตั้งค่าหากจำเป็น คุณเปลี่ยนตัวเลือกได้ในหน้านี้",
    rights: "สิทธิและการร้องเรียน",
    exercise: "คุณขอเข้าถึง แก้ไข ลบ หรือจำกัดการประมวลผลข้อมูลของคุณได้ และมีสิทธิคัดค้านหรือขอโอนย้ายข้อมูลเมื่อเข้าเงื่อนไข คุณถอนความยินยอมได้ทุกเมื่อสำหรับการประมวลผลในอนาคต โปรดส่งคำขอไปยังอีเมลด้านบน คุณร้องเรียนต่อสำนักงานผู้ตรวจการคุ้มครองข้อมูลของฟินแลนด์ได้",
    regulator: "สำนักงานผู้ตรวจการคุ้มครองข้อมูลของฟินแลนด์", allow: "อนุญาตการวิเคราะห์", deny: "ไม่อนุญาตการวิเคราะห์",
    saveFailed: "ไม่สามารถยืนยันได้ว่าบันทึกการปฏิเสธแล้วหรือถอนความยินยอมให้วิเคราะห์ในแท็บ Recipavo อื่นแล้ว โปรดลองปฏิเสธอีกครั้งหรือปิดแท็บ Recipavo อื่น ๆ เราอาจถามอีกครั้งเมื่อโหลดหน้าครั้งถัดไป",
    grantFailed: "ไม่สามารถเปิดใช้การวิเคราะห์ได้ คุณสามารถลองอีกครั้งหรือใช้งานต่อโดยไม่เปิดการวิเคราะห์",
    consent: "คุณอนุญาตให้เราใช้ Plausible และ Cloudflare Web Analytics วัดการใช้งานและความเร็วในการโหลดหน้าของ Recipavo หรือไม่ คุณเลือกได้ตามสมัครใจ",
    enabled: "อนุญาตการวิเคราะห์ด้วย Plausible และ Cloudflare บนหน้าที่เปิดอยู่นี้แล้ว", disabled: "ปิดการวิเคราะห์ด้วย Plausible และ Cloudflare บนหน้านี้แล้ว",
  },
} satisfies Record<RecipeLocale, Record<string, string>>;
