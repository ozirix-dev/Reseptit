# GK-rajojen ja lähteiden auditointi 3.12.2026

## Rajaus ja lähtötilanne

Tämä auditointi jatkaa [PR #1107:n kirjattua työpakettia](https://github.com/ozirix-dev/Reseptit/pull/1107#issuecomment-7378752002).
Sen julkisen projektion korjaus ja generaattorin regressiotesti ovat erillinen,
jo katselmoitu muutos. Tässä korjataan toistettavia laskennan rajavertailuja
ja täsmennetään lähdenäyttöä. C3 vastaa muutoksesta; C1:n integraatio- ja
julkaisuvastuu sekä jono #1104 → #1106 → #1107 säilyvät.

Koodivertailun lähtö on `f14adef3f2f6ab5e98cb8e4aed5d135f201fcb44`.
Lähderiippuvuudet kerättiin PR #1107:n päästä
`a607d525aa5b869bd7d2ec0e8fd8d674704c8d47`. Sen kolme muutostiedostoa
eivät muuta inventaarion 20 lähderekisteriä; niiden sisältö on sama
molemmissa lähtöversioissa. [Koneellinen inventaario](gk-source-audit-2026-12-03.json)
sisältää rekisterien SHA-256-tiivisteet, reseptikohtaiset riippuvuudet ja
16 tarkistetun kanonisen GI-luvun paikantimet.

Inventaario on riippuvuuskartta. Se ei ole lähde- tai julkaisuhyväksyntä.
Kaikkien GI-, ravinto- ja erillisversiotietueiden alkuperäislähdetarkistus
on edelleen **osittainen**.

## Toistetut rajavirheet ja korjaus

Nykyinen politiikka sallii yhden GI:tä vailla olevan osuuden vain, kun sen
imeytyvät hiilihydraatit ovat alle 1 g/annos. Osuuksien summan pitää olla
alle 2 g/annos. Täsmälleen raja-arvon suuruinen osuus estää hyväksymisen.
Liukulukulaskenta päästi seuraavat tapaukset virheellisesti läpi:

| Reitti | Tarkka lähdelaskenta | Aiempi vertailuarvo tai toiminta |
| --- | --- | --- |
| Arvio, dokumentoitu yläraja, koostumus tai niiden yhdistelmä | 0,35 + 0,70 + 0,95 = 2 g | 1,9999999999999998; järjestyksen vaihto saattoi muuttaa päätöksen |
| Koostumus / hiilihydraattivälin yläraja | 0,288 × 3125 / 100 / 9 = 1 g | 0,9999999999999998 |
| EU-kokonaishiilihydraatti | 1,4 − 0,4 = 1 g/100 g, annos 100 g | 0,9999999999999999 |
| US-kokonaishiilihydraatti | 0,2097152 × 476,837158203125 / 100 = 1 g | Normalisointi pyöristi pitoisuuden kuuteen desimaaliin ennen vertailua |
| US-normalisoinnissa nollaksi pyöristyvä osuus | 0,8 + 0,8 + 0,3999997 + 0,0000004 = 2,0000001 g | Viimeinen positiivinen lähdeosuus jäi pois rajavertailusta |
| GK149:n dokumentoitu koostumusyläraja | 4,6 × 1500 / 100 / 69 = 1 g | Jo sovittimessa pyöristynyt annosraja pääsi läpi |
| GK100:n Mixed Evidence, erillinen kuormitusraja | 0,05 + 0,15 + 0,30000000000000004 > 0,5 GK | Liukuluku 0,5 läpäisi inklusiivisen rajan |

Myös GK100:n pistepaketin todellinen hyväksyntätehdas tuotti 1 ja 2 gramman
virhetapauksille teknisen `READY_FOR_APPROVAL`-tuloksen. Omistajan hyväksyntä
oli edelleen `PENDING` ja `publicationAuthorized` epätosi. Mixed Evidence
esti nämä 1 ja 2 gramman tapaukset erillisellä kuormitusrajalla jo ennen
korjausta. Sen 0,5 GK:n tapaus on erillinen katselmointireitin havainto.

Korjaus käyttää lähdearvojen desimaalimurtolukuja rajojen vertailuun.
GK-pisteen aritmetiikka säilyy. Tavallinen raportointi säilyy lukuun ottamatta
alla kuvattua positiivisen poisjätön nollaksi pyöristymistä. US-tiedoissa
vertailu käyttää validoitua lähdelaskentaa kokonais-CHO − kuitu − polyolit;
EU-kokonaistiedoissa kokonais-CHO − polyolit. Tuntematon hiilihydraattiperusta
ei kelpaa laskentaan. Myös nollaksi pyöristyvän mutta lähteen mukaan
positiivisen rivin nimetty GI-sidos tarkistetaan: puuttuva, viitekäyttöön
rajattu tai väärään valmistustapaan sidottu GI estää tuloksen.

GK149 välittää sisäisesti saman koostumuslähteen pitoisuuden, josta se jo
laskee raportoitavan annosylärajan. Ydinmalli tarkistaa rivin indeksin,
massan, pitoisuuden, GI:n puuttumisen, poisjätön perustelun, ylärajan näytön
ja vastaavuuden vanhaan raporttikaavaan. Tietoa ei lueta uutena kenttänä
resepti-JSONista eikä käytetä lähteen aitouden korvikkeena.

Mixed Evidencen 0,5 GK:n ja 10 %:n rajat sallivat täsmälleen rajan suuruisen
kuormituksen. Tämä inklusiivisuus säilyy; yli rajan olevat lähdearvot estetään.
Koodimallien yhteensopivuus on sidottu tiedostopolkuun, aiempaan hyväksyttyyn
lähtötiivisteeseen ja täsmälliseen ehdokastiivisteeseen. Suljettuja lähde- tai
hyväksyntäaineistoja ei sinetöidä uudelleen.

### C2:n julkisen poisjättötiedon jatkokorjaus

[C2:n riippumaton havainto](https://github.com/ozirix-dev/Reseptit/pull/1109#issuecomment-7384220999)
koskee alkuperäistä PR #1109:n revisiota `ba62a1577fb4d8460706585d96e5d6dbae5facef`.
Se huomioi lähteen `0,0000004 g/100 g` tarkan poisjättörajan laskennassa,
mutta raportoi 100 gramman annoksen poisjätöksi nollan. Tämän vuoksi
julkinen kattavuustieto ja annoksen luokkarajaus eivät tunnistaneet
positiivista, GI:tä vailla olevaa osuutta.

Jatkokorjaus palauttaa lähdelaskennan positiivisen määrän sekä ainesosan
annostietoon että reseptin poisjättösummaan, kun sallittu poisjättö muuten
raportoituisi nollana. Näin tuotannon nykyinen kattavuuden täsmäytys,
annoksen LOW/MEDIUM-luokan rajaus ja listauksen suodatin käyttävät samaa
positiivista määrää. Aito lähdenolla säilyy nollana. Jos nykyinen
murtoluvun muunnos ei tuota äärellistä positiivista raporttilukua,
laskenta jää `INSUFFICIENT SOURCE DATA` -tilaan. Tämä koskee myös
muunnoksen rajallisuutta joillakin subnormaaleilla luvuilla, eikä väitä
kaikkia niitä itsessään JavaScript-luvuksi esittämättömiksi.

Julkinen lähdeselite säilyttää tavallisen kolmen desimaalin muodon,
mutta käyttää positiivista lukua, jos pyöristetty teksti olisi `0.000 g`.
Uusi `gk-omission-projection.test.ts` käyttää todellista laskentamallia,
tuotantogeneraattoria, sarjallistettua kattavuutta, annoksen luokkaselitettä
ja listauksen suodatinta. Synteettinen tulos sijoitetaan kertakäyttökopion
raportointirajalle hyväksyntäporttien jälkeen; testi ei muuta tuotannon
lähdehyväksyntöjä. Korjaamaton revisio hylättiin julkisessa
luokkarajauksen tarkistuksessa. Selitteen lisätarkistus hylkäsi erikseen
vanhan `0.000 g` -tekstin ja hyväksyi korjatun selitteen.

Tämä on tekijän korjausnäyttö. C2:n aiempi HOLD ei muutu hyväksynnäksi
tämän dokumentin perusteella; C2 arvioi julkaistun korjausdeltan.

## Testien kattavuus ja nykyinen aineisto

| Riski | Todellinen testipolku |
| --- | --- |
| 1 g:n ja 2 g:n yhtäsuuruus sekä välittömästi alle/ylittävä desimaali | `glycemic-load.test.ts`: arviot, ylärajat, koostumus, yhdistelmät, järjestys ja EU/US-normalisointi |
| Rajaa ei saa väljentää yleisellä epsilonilla | Saman raportoidun liukuluvun tuottavat aidosti alle rajan ja täsmälleen rajalla olevat lähdearvot |
| Sisäisen ylärajalähteen väärä kohdistus | Väärä indeksi, massa, pitoisuus, GI, näyttö, ristiriitainen arvio ja raportti; myös bounded-GI-kieltäytyminen |
| Tuotannon GK149-sovitin | `gk149-pilot.test.ts`: aidon katalogipitoisuuden 1 g:n tapaus sekä yhdistetty 2 g:n raja |
| GK100:n hyväksyntäpolku | `gk100-approval-factory.test.ts`: pistepaketti ja Mixed Evidence, voimassa olevat fixture-sinetit |
| Skenaarion kumulatiivinen raja | `gk-scenarios.test.ts`: alle/tasan/yli 2 g ja summan järjestys |
| Historialliset hyväksynnät | `nutrition-model-binding.test.ts`: väärä tiedosto, lähtötiiviste, mallimuutos ja lähdemuutos estetään; LF/CRLF hyväksytään |
| HOLD-arvon julkinen projektio | Erillisen PR #1107:n oikean generaattorin testi ja suorakopiointimutaation hylkäys |
| Nollaksi pyöristyvän positiivisen poisjätön julkinen tieto | `gk-omission-projection.test.ts`: todellinen generaattori, kattavuus, annosluokka, suodatin ja lähdeselite; aito nolla kontrollina |

Ensimmäiset kahdeksan ydin- ja skenaariotestiä sekä kolme reittitestiä
toistivat vanhat virheet ennen korjausta. Jatkokatselmus löysi US-normalisoinnin
ja Mixed Evidencen kuormitusrajat, joille lisättiin omat ennen/jälkeen-testit.
PR:n ajantasainen tarkistusraportti kertoo lopullisen koodipään testit ja CI:n.

Paikallinen näyttö: ennen viimeistä GI-sidoksen katselmointikorjausta
232/232 testiä 14 tiedostossa. Sen jälkeen lopullisen mallin kuusi
vaikutettua testitiedostoa läpäisivät 156/156 testiä, mukaan lukien
viisi nollaksi pyöristyvän lähdeosuuspolun testiä. Molemmat
TypeScript-tarkistukset läpäisivät. Riippumaton tekninen tarkistus toisti
viimeiset virhesyötteet korjatussa mallissa ilman avoimia löydöksiä.
Tämä tekijästä erillinen tekninen tarkistus ei ole Chat 2:n muodollinen arvio.
C2:n jatkokorjauksen mallilla 135/135 kohdennettua testiä läpäisi, samoin
#1107:n hyväksytyn version ja korjauksen yhdistelmän viisi testiä.
Uuden selitetäsmennyksen generaattoritesti läpäisi erikseen.

Viimeinen rajatarkistus `site/`-hakemistosta:

```sh
node --import tsx --test --test-name-pattern='positive US source CHO reported as zero' tests/glycemic-load.test.ts
node node_modules/typescript/bin/tsc -p tsconfig.json
node node_modules/typescript/bin/tsc -p tsconfig.gk-scenarios.json
node --import tsx scripts/glycemic-load-pilot.ts
```

Tuotantogeneraattorin vertailussa on 369 alkuperäisreseptiä:
156 `CALCULATED` ja 213 `INSUFFICIENT SOURCE DATA`. Julkisten GK-tulosten,
suodattimien ja GK-erillisversioiden moduuleja verrataan tavutasolla
lähtöajoon. Koko sisäinen audit-JSON verrataan poistamalla vain `generatedAt`.
Tämä tarkistaa nykyisen aineiston vaikutukset; synteettiset rajatestit
osoittavat, miten päätös muuttuu virheen sisältävässä syötteessä.

Lopullisessa paikallisessa vertailussa kaikki kolme moduulia ovat samoja
ja auditissa muuttuu vain aikaleima. Mallit on tarkistettu näillä LF-SHA-256-tiivisteillä:

| Malli | SHA-256 |
| --- | --- |
| `glycemic-load-model.ts` | `9dae44b4f01d279464a89a6da312b4cc7af4df55c0e2688f6ac797c3edceccf5` |
| `gk149-model.ts` | `d3a3a5d0fe19478cc8ff8885ddcee6d7e1b79bbea41fd653517fa384153aa760` |
| `gk100-mixed-evidence.ts` | `0ee6ac12eb5d87feb0f2e43a0dd93ec6370a60e22c0bc7623574c809b8b06374` |

## Inventaarion nimittäjät

| Joukko | Määrä | Merkitys |
| --- | ---: | --- |
| Näkyvät alkuperäisreseptit | 560 | 585 julkaistusta suomenkielisestä reseptistä 25 on karanteenissa |
| Julkinen numeerinen alkuperäisarvio | 150 | 149 ainesosareittiä ja yksi erikseen annoshyväksytty nolla |
| Pelkkä sanallinen alkuperäis-GK | 24 | Raportoidaan erillään numeerisista |
| Sisäisesti laskettu mutta julkiseen alkuperäisarvioon päätymätön | 7 | Eivät lisää julkista kattavuutta |
| Pilotin riittämättömän lähdeaineiston tulokset | 213 | Riippuvuudet säilytetään inventaariossa |
| Pilotin ulkopuoliset erillistä lähdehyväksyntää odottavat alkuperäisreseptit | 216 | Pilotin 369 ja nämä 216 kattavat 585 reseptiä ennen karanteenirajausta |
| Erillisversiot, sisäinen aineisto | 87 | 79 reseptiversiota ja 8 tutkimusvertailua |
| Erillisversiot, julkinen aineisto | 78 | 72 reseptiversiota ja 6 tutkimusvertailua |

149 julkisen ainesosareitin joukossa on 75 eri GI-ID-merkkijonoa ja
519 koostumus-ID-merkkijonoa. Rekisteripolun kanssa eroteltuina vastaavat
määrät ovat 118 ja 572: sama ID ei aina tarkoita samaa lähdetietuetta.
Kaikkien 369 pilotin reseptin inventaariossa on 127 GI- ja 791
koostumusriippuvuutta avaimella `(polku, ID)`.

Annoshyväksytty `kylma-oliivioljylevite` käyttää erikseen `fineli-536`-tietuetta
ja lisää julkisen numeerisen joukon koostumus-ID-määrän 520:een. Sen annos
ei sisällä leipää. Erillisversioiden täydellistä tietuekohtaista
alkuperäislähdeauditointia ei johdeta alkuperäisreseptien luvuista.

## Tarkistetut lähteet ja havaitut rajaukset

[Atkinson ym. 2021, taulukko 1](https://doi.org/10.1093/ajcn/nqab233):
14 kanonisen kategoriakeskiarvon GI-luvut täsmäävät. Pähkinöiden rivi
ilmoittaa keskiarvon 22, SD 1 ja n = 3. Saman julkaisun tulosteksti sanoo
22 ± 2. Rekisterin `Table 1 … SD 2` yhdistää ristiriitaiset paikantimet.
GI 22 täsmää molempiin; hajonnan oikeaa arvoa ei ratkaista valitsemalla
toista lähdekohtaa. Tämä metatietohavainto koskee viittä julkista reseptiä.

[Różańska ym. 2020, taulukot 2 ja 4](https://doi.org/10.32394/rpzh.2020.0101):
kuskusin GI 99 ja hirssin 56,2 täsmäävät. Kuskusin tutkimusvalmistus on
kuvattu: kiehuva vesi ja kolmen minuutin haudutus peitettynä. Recipavon
`pohjoisafrikkalainen-kuskus-aamiaiskulho` hautuu viisi minuuttia.
Tuotemerkki jää avoimeksi. Valmistusta ei siis voi merkitä kokonaan
kuvaamattomaksi; reseptin sovellus säilyy analogiana.

Näistä 16 kanonisesta GI-ID:stä 12 esiintyy 61:ssä 150 julkisesta
numeerisesta alkuperäisarviosta, yhteensä 131 ainesrivillä. Luku kertoo
riippuvuuden tarkistettuun GI-lukuun, ei 61 kokonaisen reseptin hyväksyntää.
Mukana on vain `glycemic-index-records.json`-nimiavaruus.

AFCD:n osalta 92 julkista numeerista reseptiä käyttää 79 alkuperäistä
F-tunnusta. Niiden nykyiset CHO-arvot täsmäävät repon Release 3 -vertailuun;
eroja ei löytynyt. Tämä on paikallisten aineistojen yhdenmukaisuustarkistus.
Kaikkia [AFCD:n alkuperäistietueita](https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd/data-files)
ei noudettu uudelleen. AFCD:n mukana/ilman sokerialkoholeja -kenttien erotus
ei myöskään yksin varmista kaikkia polyoleja: mukana-kentän
[määritelmä](https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd/search/nutrients/AVAILCHOCNS)
nimeää sorbitolin, mannitolin ja glyserolin.

## Tutkimusvertailu ja jatkotarkistus

[Annosperiaatteen tutkimusvertailussa](glycemic-portion-policy.md#ulkoinen-vertailu-mitattuun-ateria-gihin)
kymmenen parin virheiden summa on 44,37 ja absoluuttisten virheiden summa
55,37 GK-yksikköä. Harha on 4,437 → **+4,44**, keskimääräinen absoluuttinen virhe
5,537 → **5,54** ja luokkaosuvuus 8/10. Osa havainnoista on samoilta
osallistujilta. Osuvuus ei poista harhaa eikä vertailu validoi koko
reseptikirjastoa tai yksilöllistä glukoosivastetta.

Dokumentissa täsmennetään Hätösen kontrolliannoksen GI:n alkuperä,
Mengin täsmälukujen toissijainen Ballance-taulukko ja Vennin annosjoukon
rajaus. Numeroita tai yleistä korjauskerrointa ei muuteta.

Seuraavan tietuekohtaisen tarkistuksen työlista saadaan koneellisen
inventaarion `dependencies`-kentästä. Tarkista sama rekisteripolku ja ID,
alkuperäinen ravintokenttä, valmistus ja reseptisovellus ennen muutosta.
Ensisijaisia ovat suuri GK-panos ja laaja käyttö, esimerkiksi kuskus,
riisin kategoriakeskiarvo ja vihannesanalogiat. Suuri panos on tarkistuksen
prioriteetti, ei itsessään näyttö virheestä. Lähdemuutokset kulkevat oman
vaikutusvertailun ja normaalien hyväksyntäporttien kautta.
