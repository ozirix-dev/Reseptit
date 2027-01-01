# Yhteensopivuusarvio — 1.1.2027

Tarkistettu GitHubin lukurajapinnasta:
- [Nykyinen main: Recipavo V1](https://github.com/ozirix-dev/Reseptit/blob/main/docs/product/recipavo-user-recipe-import-v1.md)
- [Annettu historiallinen commit](https://github.com/ozirix-dev/Reseptit/blob/4681f7b402b45057eb769cb46bfd93b6dc2a4581/docs/product/recipavo-user-recipe-import-v1.md)
- Molemmissa sama tiedostoblob: 3cbc07b1de965df4c174a178ceb372ea9dd0f274 (21 394 merkkiä).
- Repo-haku ImportCandidate löysi tämän dokumentin; tulos ei todista, ettei muualla olisi toteutuksia. V1:n tila dokumentissa DESIGN / DRAFT. Ei muutoksia eikä toteutuslupaa.

| V1-dokumentin kohta | Testipaketin toteutus | Arvio |
|---|---|---|
| Syöttötavat T0 | 30 pasted_text -fixtureä, offline-pisteytys | Sopii |
| ImportCandidate | input_kind, title, portions, ingredients, steps, rights_state, warnings, extraction_revision | Rakenteellinen vastaavuus; profiili ehdotus, ei hyväksytty skeema |
| ExtractedField | value, source_span, method, issue_codes | Poiminnan lähde ja epävarmuus mukana |
| Määrät, unit, edible_grams, preparation_state | kaikki 107 riviä; null, nimenomainen 0, kpl/dl, range, raaka/kypsä/valutettu/kuiva | Sopii |
| Vaihtoehtoiset ainekset | yksi valitsematon rivi + ALTERNATIVE_UNRESOLVED | Sopii semanttisesti; valintaryhmä on tuleva skeemapäätös |
| Korjausnäkymä ja simuloitu tallennus | README:n käsin ajettavat tarkistukset; ei UI-koodia | UI-testi vielä toteuttamatta |
| Nutrition Core / GK | Ei laskentaa, hyväksyntää tai numeerista GK:ta; tuntematon ei nolla | Sopii T0-rajaan |
| Epäluotettava teksti | FI10, EN10, TH10: ei toimintoja; tarkistetaan parserin tulos | Parseritason testi; ei todistetta sovellus- tai työkaluturvallisuudesta |
| T0 ei verkkoa | Offline-tiedostot ja scorer. Vertailu pilvimalliin vasta erillisellä luvalla; verkoton vertailu tallennetuilla tuloksilla | Ei pilvi-infrastruktuuria tai laskutuskanavaa |
| PR:n ensimmäinen pilotin testimatriisi | Kpl/dl, vaihtoehdot, epävarma määrä, raaka/kypsä/valutettu, ristiriita; oma synteettinen lätty, ei PR #294:n 10-rivinen pizza | Osittainen, tekstituontiin rajattu |
| T1–T4 | Ei käyttäjätietoja, URL-noutoa, tietokantaa, diary-snapshotteja, julkaisuehdotuksia tai duplikaattiporttia | Tietoisesti rajattu pois |

Kattavuus ei ole koko Recipavo-tuotteen hyväksyntätestikokonaisuus. Se ei sisällä URL-stubbia, käyttäjien omistajuus- tai käyttöoikeustestejä, idempotenssia, tallennusta, Nutrition Corea, GK100-hyväksyntäporttia tai T4-samankaltaisuuslogiikkaa. V1 suunnittelee neljän kielen toimituksellista sisältöä, mutta tämä T0-paketti sisältää pyydetyt kolme kieltä. Ennen integraatiota omistajan on hyväksyttävä profiili, koodit, kynnysarvot ja mahdollinen sovitin. Thai-kielisen aineiston natiivipuhujan katselmointi sekä erillinen oikeiden vapaaehtoisten kotikokkien myöhempi pilotti lisäisivät validiteettia.
