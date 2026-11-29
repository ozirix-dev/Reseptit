import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("Chat-4 smoked reindeer translations retain Finnish packaging-allergen warning", () => {
  const id = "savupororullat-kantarelleilla";
  const source = readFileSync(new URL("../../reseptit/alkuruoat/" + id + ".md", import.meta.url), "utf8");
  const readTranslation = (lang: string) =>
    readFileSync(new URL("../../kaannokset/" + lang + "/alkuruoat/" + id + ".md", import.meta.url), "utf8");
  const published = /^status: published$/m.test(readTranslation("en"));
  assert.match(source, published
    ? /Sisältää maitoa \(voi ja tuorejuusto\)\. Tarkista muiden allergeenien tiedot tuotepakkauksista\./
    : /tuotepakkausten allergeenit tarkistettava/);
  const warnings = {
    en: {
      draftHeading: "Safety notes",
      draft: /Check the product packaging for allergens\./,
      publishedHeading: "Storage and safety",
      published: /Contains milk \(butter and cream cheese\)\. Check the product labels for other allergens\./,
    },
    sv: {
      draftHeading: "Livsmedelssäkerhet",
      draft: /Kontrollera allergenerna på produktförpackningarna\./,
      publishedHeading: "Förvaring och säkerhet",
      published: /Innehåller mjölk \(smör och färskost\)\. Kontrollera produktförpackningarna för övriga allergener\./,
    },
    th: {
      draftHeading: "ข้อควรระวังด้านความปลอดภัย",
      draft: /ตรวจสอบข้อมูลสารก่อภูมิแพ้บนฉลากบรรจุภัณฑ์ของผลิตภัณฑ์/,
      publishedHeading: "การเก็บรักษาและความปลอดภัย",
      published: /มีนม \(เนยและครีมชีส\) ตรวจฉลากผลิตภัณฑ์เพื่อดูสารก่อภูมิแพ้อื่น ๆ/,
    },
  };
  for (const [lang, warning] of Object.entries(warnings)) {
    const raw = readTranslation(lang);
    assert.match(raw, published ? /^status: published$/m : /^status: draft$/m);
    const heading = published ? warning.publishedHeading : warning.draftHeading;
    const safety = raw.split("## " + heading + "\n\n")[1]?.split("\n## ")[0];
    assert.ok(safety, lang + ": safety section missing");
    assert.match(safety, published ? warning.published : warning.draft, lang + ": packaging allergen warning missing");
  }
});
