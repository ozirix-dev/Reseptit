# Recipavo – tuotestrategia, käyttäjäkokemus ja kaupallinen roadmap 2027

- Päivä: 12.12.2026
- Tila: **DRAFT – omistajan katselmointiin.** Ei toteutus-, julkaisu-, aktivointi-,
  budjetti- eikä ravintolaskentapäätös.
- Kirjoittaja: Claude (Ossin pyynnöstä, tuotetason arvio). Ei Chat-numeroa.
  Chat 1 säilyttää integraatio- ja julkaisuvastuun.
- Arvioitu main: `8c36c131` (PR #1184 yhdistetty 12.12.2026).
- Tuotannossa: `e4dbce38` (julkaisuajo [48758624646](https://github.com/ozirix-dev/Reseptit/actions/runs/48758624646), 11.12.2026).
- Korvaa osittain: [tuote- ja liiketoimintasuunnitelma v2](recipavo-product-strategy.md)
  (2.11.2026) ei poistu, mutta tämän dokumentin luvut 4, 11 ja 15 ehdottavat
  sen P0–P8-järjestykseen uuden painotuksen (ks. luku 15.5).

Merkinnät: **[V]** varmennettu tässä työssä (koodi, CI, build, GitHub-API tai
lähde), **[P]** päätelmä, **[E]** ehdotus, **[H]** hypoteesi, joka vaatii
mittauksen tai tutkimuksen.

---

## 0. Johdon tiivistelmä

1. **Recipavolla on jo enemmän tuotetta kuin käyttäjä näkee.** [V] 560 julkista
   FI-reseptiä, 517 käännöstä kolmelle kielelle, 12 ruoka-opasartikkelia,
   GK-opas, monipuolinen haku (kategoria, ruokavalio, gluteeniton, aika,
   keittiö, raaka-aineryhmä, GK-luokka), annoslaskuri, työvaiheiden ruksaus ja
   tulostus. Etusivun lupaus on kuitenkin ”Maailman makuja kotikeittiöön”:
   GK ja lasketut hiilihydraatit mainitaan vasta toisessa kappaleessa
   (”osasta reseptejä”). Reseptikirja ja palautelomake ovat tuotannossa
   pois päältä.
2. **Kehitys on painottunut prosessiin, ei käyttäjään.** [V] Viimeisten 40
   yhdistetyn PR:n joukossa on noin 5 suoraan käyttäjälle näkyvää muutosta;
   loput ovat reseptien lähdenäyttöä, CI:tä, beaconin työpuutestejä,
   omistajuusmallia ja raportointia. [P] Laatutaso on poikkeuksellisen hyvä,
   mutta mikään mittari ei kerro, käyttääkö kukaan palvelua: Search Console
   -havainto on lokakuulta vanhasta github.io-osoitteesta, eikä
   recipavo.comin liikenteestä ole repossa lähtötasoa.
3. **Suositeltu identiteetti (F, kapea yhdistelmä):** *”Selkeät reseptit, joiden
   hiilihydraatit ja GK on oikeasti laskettu – neljällä kielellä.”*
   Ensisijaiset segmentit: **(1) hiilihydraatteja seuraavat (VHH/keto,
   verensokeria seuraavat), (2) kiireiset 1–2 hengen kotitaloudet,
   (3) kansainvälisestä arkiruoasta kiinnostuneet** (ruotsin- ja
   englanninkielinen pitkä häntä). Ateriasuunnittelua ja ostoslistaa ei
   rakenneta kilpailemaan K-Ruoan tai Samsung Foodin kanssa.
4. **Ensimmäinen kaupallinen tavoite on yksi maksava kumppani tai asiakas,
   ei SaaS.** Realistisin ensimmäinen tulo on (a) Ravintotuote.fi:n ja
   Recipavon ristiinlöydettävyys sekä (b) yksi merkitty kumppanuus- tai
   affiliate-kokeilu VHH-segmentissä. Maksullinen ”Plus” vasta, kun
   palaavia käyttäjiä on mitattu.
5. **P0 (7–14 pv):** (1) Etusivun nykyisen lupauksen terävöittäminen ja
   ravintoon perustuvat aloituspolut, (2) kuluttajan ”Suosikit” ilman kirjautumista
   (selaimen localStorage) ja keittiötila (näyttö hereillä), (3) mittauksen
   lähtötaso (Search Console + Plausible + Cloudflare) ennen tavoitteita.

**Kolme asiaa, jotka omistajan pitäisi hyväksyä seuraavaksi** (luku 19):

1. Tuoteidentiteetti ja kolme segmenttiä (luvut 4–5) sekä STOP-lista (luku 16).
2. P0-paketti: etusivu + suosikit + keittiötila, toteuttajana Codex,
   UX-katselmointi Chat 5, julkaisu Chat 1 (luku 15.1).
3. Mittauksen lähtötaso 14 päivän ajalta ennen yhtäkään maksullista
   kokeilua, sekä päätös ensimmäisestä kaupallisesta pilotista (luku 11.3).

---

## 1. Menetelmä ja rajaukset

- Luettu: AGENTS.md (main), README, [tuotestrategia v2](recipavo-product-strategy.md),
  [tekninen arvio 10.12.](../architecture/recipavo-tekninen-arvio-2026-12-10.md),
  [julkaisusuunnitelma 9.12.](../operations/recipavo-release-polish-20261209.md),
  [P1/P2-inventaario](../operations/recipavo-p1-p2-inventory-20261210.md),
  UX-muistiot `docs/ux/`, ulkoasuohje, sovelluskoodi `site/src/`,
  tuotantojulkaisun työnkulku ja -loki, GitHubin avoimet PR:t (0 kpl) ja
  issuet (#1108, #1112).
- **Masterin AGENTS.md:tä ei luettu tässä työssä** (yksityinen repo, ei
  liitetty tähän istuntoon). Ehdotukset eivät muuta Masterin ohjeita.
- **Tuotantosivustoa ei voitu avata** (istunnon verkko estää recipavo.comin).
  Tuotantotila on päätelty julkaisuajon lokista ja koodista. Selainkuvia ei
  otettu (Playwrightin selainta ei voitu asentaa). Etusivun ja reseptisivun
  rakenne tarkistettiin paikallisesti rakennetusta esirenderöidystä HTML:stä.
- Kilpailijatiedot ovat palveluiden omilta sivuilta tai App Store -listauksista
  (luku 18). Käyttäjämääriä tai liikevaihtoja ei esitetä.
- Talousluvut ovat **laskennallisia skenaarioita** nimetyillä oletuksilla,
  eivät toteutuneita lukuja.

---

## 2. Varmennettu nykytila

### 2.1 Sisältö [V]

| Mittari | Arvo | Lähde |
| --- | ---: | --- |
| Julkiset FI-reseptit (build) | 560 | `content.generated.ts`, buildin ”Löytyi 560 reseptiä” |
| `status: published` FI-lähdetiedostoissa | 585 | frontmatter (osa karanteenissa/F25-pidätyksessä) |
| Luonnokset (`draft`) pääkansioissa + raakileet | 9 + 18 | frontmatter |
| EN / SV / TH julkaistut käännökset | 517 / 517 / 517 | `kaannokset/` |
| Neljä makroa (netto-CHO, CHO, proteiini, rasva) | 351 / 585 FI-lähdettä | frontmatter |
| Julkinen GK-luokka (suodatin) | 88 reseptiä (53 matala, 4 keski, 31 korkea) | `glycemic-load-filters.generated.ts` |
| Ruokavalioluokka keto / VHH | 48 / 236 | build |
| Gluteeniton-merkintä | 20 | build |
| Airfryer-reseptit julkaistuna | 0 (1 luonnos) | frontmatter |
| Kategoriat (FI-lähteet) | aamupalat 179, pääruoat 221, alkuruoat 69, jälkiruoat 45, leivonnaiset 41, välipalat 30 | frontmatter |
| Ruokaopas-artikkelit | 12 | `site/src/features/blog/` |
| Sivukartan osoitteet | 2 304 | tekninen arvio 10.12. |

[P] Sisältöpohja on kansainvälisesti monipuolinen (13 keittiötä) ja
aamupalapainotteinen. Energia (kcal) puuttuu kaikilta resepteiltä
julkisesta ravintosopimuksesta.

### 2.2 Ominaisuudet: tuotannossa, aktivoimatta, keskeneräiset

| Ominaisuus | Tila | Peruste |
| --- | --- | --- |
| Nelikielinen reseptikirjasto, esirenderöity HTML, toimii ilman JS:ää | **Tuotannossa** [V] | build, README |
| Haku nimellä/aineksella + 8 suodatinta (kategoria, ruokavalio 6 vaihtoehtoa, gluteeniton, aika 30/60/90, keittiö 13, raaka-aineryhmä 7, GK-luokka) | **Tuotannossa** [V] | `recipe-search.ts`, `RecipesPage.tsx` |
| Annoslaskuri (ainekset skaalautuvat, ohjeteksti ei) | **Tuotannossa** [V] | `RecipePage.tsx`, `recipe-tools.tsx` |
| Työvaiheiden ruksaus, ”Siirry valmistukseen”, tulostus | **Tuotannossa** [V] | `RecipePage.tsx` |
| Ravintotiedot (4 makroa) + GK-arvio ja selitteet | **Tuotannossa**, osittainen kattavuus [V] | luku 2.1 |
| GK-opas FI/EN/SV/TH, Ruokaopas (FI) | **Tuotannossa** [V] | `router.tsx` |
| Recipe-JSON-LD (nimi, kuva, aika, annokset, ainekset, HowToStep) | **Tuotannossa** [V]; ei `nutrition.calories`, `recipeCuisine` eikä arvioita | `aloo-paratha/index.html` |
| Plausible-tapahtumat suostumuksella (12 tapahtumaa, mm. haku, nollahaku, Start/Complete Cooking) | **Koodissa**; tuotannon tapahtumavirtaa ei varmennettu [V/H] | `analytics.ts`, #1108 |
| Aiheeseen liittyvät reseptilinkit (#1178, #1180) | **Mainissa, ei vielä tuotannossa** [V] | 17 committia tuotantoa edellä |
| Recipavo-hero, kuratoidut ”Kokeile näitä” -reseptit ja kategoriapolut (myös Keto, VHH) | **Tuotannossa** [V] (`isRecipavoHeroEnabled()` palauttaa tuotannossa `true`; julkaisu käyttää `RECIPAVO_BUILD_TARGET=production`). Vain esikatselukytkin on estetty tuotannossa. | `recipavo-hero.ts:66–72`, julkaisuloki |
| Palautelomake (Turnstile + D1) | **Valmis, tuotannossa `off`** [V] | julkaisuloki: `RELEASE_FEEDBACK_MODE: off` |
| Oma reseptikirja (Supabase, kirjautuminen) | **Pilotti, tuotannossa `off`** [V] | julkaisuloki: `RELEASE_BOOK_MODE: off` |
| Cloudflare Web Analytics -beacon suostumuksella | **Valmis, token tyhjä** [V] | julkaisuloki: `CF_BEACON_TOKEN:` tyhjä |
| Keittiöapuri / tekoälyassistentti | **Mock ja offline-evaluointi**, ei tuotannossa [V] | `features/assistant/`, `previews/` |
| Suosikit ilman kirjautumista, ostoslista, ateriasuunnittelu, ajastimet, näytön hereillä pito, kcal | **Ei toteutettu** [V] | koodihaku |
| Päiväkirja/Diary, Plus, maksut | **Vain suunnitelma** [V] | [strategia v2](recipavo-product-strategy.md) |

### 2.3 Etusivu käyttäjän silmin [V]

Tuotantokohteella (`RECIPAVO_BUILD_TARGET=production`) esirenderöidyn
FI-etusivun järjestys: brändirivi ”Recipavo – Reseptejä joka päivään”,
valikko (Reseptit, Ruokaopas, Verensokeri ja ruoka), H1 **”Maailman makuja
kotikeittiöön”**, kaksi kappaletta (haku ja annosmäärä; neljä kieltä ja
”osasta reseptejä” ravintoarvot ja GK-arvio), hakukenttä ja suodattimet,
”Kokeile näitä reseptejä” (9 kuratoitua korttia), ”Selaa kaikkia reseptejä
(560)” sekä ”Mitä tänään kokattaisiin?” -linkit (Pääruoat, Aamupalat,
Välipalat, Leivonnaiset, Jälkiruoat, Keto, VHH). Title on ”Maailman makuja
kotikeittiöön | Recipavo”.

*Korjaus 12.12.: ensimmäinen versio kuvasi tämän kohdan väärin paikallisesta
ei-tuotantobuildista (H1 ”Reseptit” ja aakkoslista). Riippumaton katselmointi
osoitti virheen; tämä kuvaus on tarkistettu tuotantokohteen buildista.*

[P] Etusivu on toimiva, mutta lupaus ”Maailman makuja” on sama kuin monella
kansainvälisellä reseptisivustolla. Recipavon erottava tieto (lasketut
hiilihydraatit, GK) on toissijaisessa kappaleessa, ja aloituspoluista puuttuvat
ravintoon perustuvat polut (matala GK, netto-CHO-raja) ja nopeus (alle 30 min).
Kuratoiduissa korteissa ei näy ravintotietoa. Etusivun HTML on 14,1 kB ja JS
157 kB gzipattuna (budjetit 32 kB ja 220 kB), joten nopeus ei ole este.

### 2.4 Testit ja build tässä arviossa [V]

Ympäristö: Linux, Node 22.23.5, `npm ci`. Clean checkout ei rakennu, koska
julkaistujen reseptien kuvat tulevat erillisestä varmennetusta kuvajuuresta
(README). Ajoin sisältöbuildin väliaikaisella, repon ulkopuolisella
paikkamerkkikuvajuurella (`PROJECT_IMAGE_ROOT`).

| Ajo | Tulos |
| --- | --- |
| `npm run content:prepare` | PASS |
| `npm run typecheck` | PASS |
| `npm test` (yksikkö/integraatio) | 1 036 / 1 049 PASS, 12 FAIL – kaikki ympäristösyitä: 8 vaatii oikeat kuvat `kuvat/`-hakemistossa, 2 valmiin `dist/`-hakemiston ennen testiajoa, 1 kuvan versiointitarkistus (`IMAGE_NOT_VERSIONED`) |
| `npm run test:translations` | 80 / 80 PASS |
| `npm run test:nutrition` | 39 / 39 PASS |
| `npm run test:glycemic` | 115 / 115 PASS (vaatii ensin `audit:nutrition`) |
| `npm run build` (paikkamerkkikuvat) | PASS, 2 304 HTML-sivua, kokobudjetit OK |
| Main-CI `8c36c131` (build, snapshot) | SUCCESS (GitHub check-runs) |

[P] Löydös käyttäjäarvon kannalta: uusi kehittäjä tai agentti ei saa
testejä vihreiksi ilman 3–4 lisäkomentoa ja kuvajuurta. Tämä hidastaa
jokaista käyttäjälle näkyvää muutosta (sama havainto teknisessä arviossa,
parannus 2).

---

## 3. Vahvuudet ja heikkoudet

### Vahvuudet [V/P]

- **Ravitsemuksellinen rehellisyys:** puuttuvaa arvoa ei korvata nollalla,
  GK jätetään perustellusti pois, lähteet ja epävarmuus näkyvät. [P] Luvun 18
  kilpailijalähteissä ei mainita reseptikohtaista GK:ta.
- **Neljä kieltä samalla identiteetillä**, myös thai. Suomalaisista
  palveluista yksikään vertailluista ei tarjoa ruotsi–englanti–thai-kattavuutta.
- **Nopea, mainokseton, ilman kirjautumista toimiva** staattinen sivusto.
- **Haku ja suodattimet ovat jo kilpailijatasoa** (K-Ruoka: tyyppi,
  pääraaka-aine, aika, sesonki, ruokavalio; Recipavo: lisäksi GK ja keittiö).
- Vahva laatu- ja julkaisuprosessi; tuotantojulkaisu on toistettava.

### Heikkoudet [V/P]

- Etusivun lupaus (”Maailman makuja”) ei kerro Recipavon erosta; ravintotieto on toissijaisena.
- **Ei mitään syytä palata:** ei suosikkeja ilman kirjautumista, ei
  kokoelmia, ei ostoslistaa, ei sähköpostia.
- Keittiökäyttö puutteellinen: näyttö sammuu, ei ajastimia, ohjetekstin
  määrät eivät skaalaudu.
- Ravintoarvoista puuttuu energia (kcal), jota tavallinen käyttäjä etsii
  ensimmäisenä; makrot vain ~60 %:lla resepteistä, GK-luokka 16 %:lla.
- Kuvissa on paljon tekoälykuvitusta, ja se kerrotaan käyttäjälle. [H]
  Vaikutus luottamukseen ja klikkauksiin on mittaamatta.
- Ei liikenteen tai käytön lähtötasoa → mitään ei voi priorisoida datalla.
- Prosessikuorma: yhden reseptin julkaisu vaatii useita lähde-, ravinto-,
  käännös- ja kuvaportteja; P1-erän 11 reseptistä yksikään ei ole valmis.

---

## 4. Tuoteidentiteetti

| Vaihtoehto | Käyttäjäarvo | Kilpailu | Toteutuskustannus | Ylläpito | Kaupallinen potentiaali | Arvio |
| --- | --- | --- | --- | --- | --- | --- |
| A. Laadukas reseptipalvelu | keskitaso | erittäin kova (K-Ruoka, Valio, Kotikokki, Martat, Yhteishyvä; kaikki ilmaisia) | pieni | pieni | heikko yksin | ei erotu |
| B. Ruokavalioihin erikoistunut | korkea kapealle joukolle | keskitaso (Diet Doctor 14,99 $/kk, Carb Manager) | pieni–keski | keski | kohtalainen | **ydin** |
| C. Henkilökohtainen ravitsemusapuväline (päiväkirja) | korkea, jos toimii | erittäin kova (Yazio, Cronometer, MFP) | suuri | suuri | epävarma | myöhemmin, ei nyt |
| D. Ateriasuunnittelu ja ostokset | korkea | erittäin kova ja kaupoilla etu (K-Ruoka ostoskori) | suuri | suuri | heikko ilman kauppakumppania | **ei** |
| E. Kansainvälinen monikielinen | keskitaso | kova (BBC Good Food, Allrecipes) | jo tehty | keski | kohtalainen hakuliikenteenä | **jakelukanava** |
| F. Yhdistelmä | | | | | | **suositus: B + E + kevyt C-elementti** |

**Ehdotus [E]:** Recipavo on *luotettava hiilihydraatti- ja GK-tietoinen
reseptipalvelu, joka toimii neljällä kielellä*. Laaja reseptikirjasto
(A) on pohja ja hakukoneiden sisääntulo, ruokavalio- ja GK-tieto (B) on syy
valita Recipavo, ja kielet (E) moninkertaistavat hakuliikenteen. Henkilökohtainen
elementti rajataan aluksi suosikkeihin ja omaan annoskokoon (kevyt C).
Ateriasuunnittelu ja ostoslista (D) toteutetaan vain kevyenä, ellei
kauppakumppania löydy.

---

## 5. Asiakassegmentit

| Segmentti | Mitä Recipavolla on jo [V] | Puute [P] | Valinta |
| --- | --- | --- | --- |
| **Keto/VHH ja verensokeria seuraavat** | 284 keto/VHH-reseptiä, GK-suodatin, GK-opas, netto-CHO | kcal, ravintotavoitehaku (esim. ”alle 15 g netto-CHO”), suosikit | **1. ensisijainen** |
| **Kiireiset 1–2 hengen taloudet** | aikasuodatin 30/60/90, annoslaskuri, aamupalat 179 | ”alle 20 min”, keittiötila, suosikit | **2. ensisijainen** |
| **Kansainvälinen arkiruoka (FI + SV/EN)** | 13 keittiötä, 517 käännöstä | sesonki- ja teemasivut, ruotsinkielinen markkinointi | **3. ensisijainen** |
| Gluteenittomat | 20 merkittyä | kattavuus liian pieni luvata | ei nyt |
| Karnivori | ruokavaliosuodatin, ~10 eristettyä luonnosta | pieni ja kiistanalainen joukko | ei markkinoida |
| Airfryer | 0 julkaistua | sisältö puuttuu | sisältöhanke myöhemmin [H] |
| Perheet | annoslaskuri | ei lapsikohtaista sisältöä | ei |
| Edullinen ruoka | – | ei hintatietoa, luotettava toteutus vaatii kauppadataa | ei |
| Ravintoa tarkasti seuraavat | 4 makroa | kcal, mikrot, päiväkirja | myöhemmin (luku 7) |
| Oman reseptikirjan ylläpitäjät | pilotti pois päältä | kilpailijoilla (Paprika, Samsung Food) jo valmis | ei ensisijainen |

---

## 6. Käyttäjäpolku

Arvio: **✓ olemassa**, **◐ osittain**, **✗ puuttuu**. Prioriteetti viittaa
lukuun 14.

| Vaihe | Kohta | Tila | Havainto ja suositus |
| --- | --- | --- | --- |
| Ensikontakti | Hakukoneesta reseptisivulle | ✓ | Recipe-JSON-LD, sivukartta, hreflang. Lisää `nutrition.calories`, kun kcal hyväksytään, ja `recipeCuisine` (Googlen suositus). |
| | Somesta | ◐ | Ei jakopainiketta eikä Pinterest-ystävällistä pystykuvaa. [H] |
| | Etusivu ja ensimmäiset sekunnit | ◐ | Hero, kuratoidut reseptit ja kategoriapolut ovat tuotannossa; lupaus ei kerro ravintotiedon erosta. **P0: terävöitä lupaus ja lisää ravinto- ja aikapolut.** |
| | Luottamus | ◐ | Tietoa resepteistä -osio kertoo tekoälystä ja testauksen puutteesta rehellisesti. Lisää ”Miten laskemme” -sivu (GK-opas on jo olemassa). |
| Löytäminen | Haku, kategoriat, ruokavalio, aika | ✓ | Kilpailijatasoa. |
| | Käytettävissä olevat ainekset | ◐ | Raaka-aineryhmä (7) ja tekstihaku AND-ehdolla. ”Mitä kaapista” -haku on deterministisesti toteutettavissa (luku 8). |
| | Valmistustapa | ✗ | `cooking_method` on datassa, ei suodatinta. Pieni työ. |
| | Ravintotavoitteet | ◐ | GK-luokka ja keto/VHH; ei numeerista hiilihydraattirajaa. **P1.** |
| | Vertailu | ✗ | Ei tarvetta ennen suosikkeja. |
| | Sesongit | ✗ | Joulu/juhlat sisältöinä (luku 10). |
| Valinta | Kuva, ainekset, aika, annokset, vaikeus | ✓ | Kortissa aika ja vaikeus; ravintoa ei kortissa. **P1:** netto-CHO-merkki kortissa niille, joilla arvo on. |
| | Ravintosisältö | ◐ | Makrot ilman kcal:ta. |
| | Ruokavaliosoveltuvuus | ✓ | Toimitukselliset luokat selitetty. |
| | Allergeenit | ◐ | Ruokaturvaosioita resepteittäin; ei allergeenisuodatinta. Allergeenisuodatin vaatii riippumattoman varmennuksen (portti). |
| | Hinta-arvio | ✗ | Ei luotettavaa toteutusta ilman kauppadataa → ei tehdä. |
| Valmistus | Mobiili, ruksaus, annosmäärä, vaiheet | ✓ | |
| | Näyttö hereillä | ✗ | **P0:** Screen Wake Lock API, pieni työ. |
| | Ajastimet | ✗ | **P1:** ajastin vaiheissa, joissa on hyväksytty aika (ohjeen merkitys ei muutu). |
| | Korvaavat ainekset | ✗ | Vain toimitetuista korvauksista; ei automaattisia (ruokaturva, ravintolaskenta). |
| | Puheohjaus | ✗ | Ei nyt (STOP). |
| Palaaminen | Suosikit | ✗ | **P0:** localStorage, ei tiliä. |
| | Oma reseptikirja | ◐ | Pilotti pois päältä. Aktivointi vasta, kun suosikkien käyttö on mitattu. |
| | Kokoelmat | ✗ | Toimitukselliset kokoelmat (P1) ennen käyttäjän omia. |
| | Ostoslista | ✗ | **P1 kevyt:** valittujen reseptien ainekset kopioitavaksi/tulostettavaksi, ei tiliä. |
| | Ateriasuunnittelu | ✗ | P2, vain jos mittarit tukevat. |
| | Uutiskirje / kausisisältö | ✗ | P1-kokeilu Kenkuru Labsin sähköpostilla. |

---

## 7. Ravitsemus ja GK erottautumistekijänä

**Voidaanko tarjota kilpailijoita parempaa läpinäkyvyyttä?** [P] Kyllä, ja
osittain jo tarjotaan: lähteet, ”ei tietoa” nollan sijaan, GK-luokan rajaus
alkuperäiseen annokseen. Ongelma on, että tämä näkyy vasta syvällä
reseptisivulla.

**Suositukset [E]** (kaikki muutokset ravintolaskentaan tai luokituksiin vaativat
Chat 3:n riippumattoman varmennuksen):

1. **Energia (kcal) annosta kohden.** Johdettavissa hyväksytyistä makroista
   Atwater-kertoimilla, mutta kuitu, polyolit ja alkoholi vaikuttavat.
   Chat 3 päättää laskentaperusteen ja kattavuuden. Ilman kcal:ta Recipavo
   näyttää käyttäjälle vajaalta (Mealime Pro näyttää kalorit, ja Samsung Food
   sekä Martat näyttävät annoskohtaiset ravintotiedot).
2. **Ravintotavoitehaku:** ”netto-CHO enintään 10 / 20 / 30 g annoksessa”
   käyttäen vain hyväksyttyjä arvoja. Ei uusia laskentaperiaatteita, pelkkä
   suodatin olemassa olevaan kenttään. Reseptit, joilta arvo puuttuu,
   jätetään pois ja tämä kerrotaan.
3. **Annosarvot:** yksi reseptiannos ensisijaisena; ”oma annos” jo
   GK-näytön tukemana. Kortissa vain netto-CHO ja GK-luokka.
4. **Epävarmuus:** kolmiportainen merkki (”laskettu ja tarkistettu” /
   ”osittainen” / ”ei laskettu”) korttiin ja reseptisivulle; selitykset jo
   olemassa.
5. **Kattavuuden kasvattaminen ennen uusia ominaisuuksia:** GK-luokka 88/560.
   [P] Suurin vaikutus segmenttiin 1 syntyy laajentamalla makrot ja GK
   suosituimpiin 100 reseptiin (mittauksen perusteella), ei uusiin resepteihin.
6. **Ravintotuote.fi:** linkitä ainesosan ravintotietoon tai artikkeliin,
   ja Ravintotuotteesta takaisin reseptiin. Nyt koodissa on yksi linkki.
   Ei henkilötietojen yhdistämistä.

Ei terveysväitteitä, ei yksilöllisiä hoito-ohjeita. GK pysyy arviona.

---

## 8. Recipe Intelligence

| Kyky | Deterministinen (ilman LLM:ää) | Arvio |
| --- | --- | --- |
| ”Mitä voin tehdä näistä aineksista” | **Kyllä.** Ainesosat ovat rakenteisia; pisteytys = osuus käyttäjän aineksista, perusaineet (suola, öljy, vesi) ohitetaan. | **P1**, suuri arvo, pieni työ |
| ”Sopii ravintotavoitteeseeni” | **Kyllä**, hyväksytyistä kentistä | **P1** |
| ”Alle 20 minuutissa” | **Kyllä**, `time_total_min` 579/585:llä | **P0** (lisää 20 min aikasuodattimeen) |
| Budjetti | Ei luotettavasti ilman hintadataa | STOP |
| Korvaava ainesosa | Vain toimituksellisesti hyväksytyt korvaukset; automaattinen ehdotus voi rikkoa ruokaturvan, allergeenit ja ravintoarvot | P2, rajattu |
| Viikon ateriat automaattisesti | Kyllä (sääntöpohjainen), mutta käyttäjätarve osoittamatta | P2 [H] |
| Yhdistetty ostoslista | **Kyllä**, yksiköt summattavissa, kun yksikkö sama | P1 kevyt |
| Oman reseptikirjan hyödyntäminen | Riippuu pilotin aktivoinnista | P2 |
| Tekoälyavustaja vaiheittain | Mock olemassa. Kustannus, virheet, allergeeni- ja ruokaturvariski | P3, ei aktiivinen |

[P] Kaikki P0–P1-älyominaisuudet ovat toteutettavissa staattisen sivuston
selaimessa, ilman palvelinta ja ilman tokenikuluja.

---

## 9. Visuaalinen ja toiminnallinen identiteetti

Arvio perustuu koodiin, CSS:ään (448 riviä) ja esirenderöityyn HTML:ään.
Tuotantosivua ei voitu katsoa selaimella.

| Osa-alue | Arvio | Suurin parannus |
| --- | --- | --- |
| Brändi | ✓ Recipavo-brändi ja hero tuotannossa; lupaus ”Maailman makuja” ei erotu | Terävöitä lupaus (P0) |
| Värit ja typografia | ✓ Rauhallinen vihreä, serif-otsikot, system-ui. Ohje kieltää turhan uudistuksen. | Ei muutosta |
| Ruokakuvat | ◐ Paljon tekoälykuvitusta, merkitty. [H] luottamusvaikutus. | Oikeat kuvat 20 suosituimpaan (P2) |
| Etusivu | ◐ Hero, 9 kuratoitua reseptiä ja kategoriapolut; ei ravinto- eikä aikapolkuja | P0 |
| Reseptikortit | ◐ Kategoria, aika, vaikeus, kuvaus | Netto-CHO/GK-merkki, suosikkisydän (P0–P1) |
| Navigointi | ✓ 3 kohtaa + kielivalinta | Lisää ”Suosikit” P0:ssa |
| Mobiili | ✓ responsiivinen, 44 px kosketus (ohje) | keittiötila |
| Saavutettavuus | ✓ vahva (fokuksen hallinta, aria, testit) | säilytä portti |
| Johdonmukaisuus | ✓ | – |
| Kansainvälinen uskottavuus | ◐ Hero on käännetty neljälle kielelle | Kielikohtaiset ravintopolut |

---

## 10. Asiakashankinta ja kasvu

| Kanava | Tila | Suositus |
| --- | --- | --- |
| **Orgaaninen haku** | Pohja kunnossa (2 304 URL, JSON-LD, hreflang). Search Console -havainto vain vanhasta github.io-osoitteesta 22.10. [V] | **P0:** recipavo.comin domain-property, sivukartta, 28 päivän lähtötaso. Kaikki muu priorisoidaan tämän datan perusteella. |
| Strukturoitu data | Recipe ilman kcal, cuisine, arvioita | P1: `recipeCuisine`, `keywords` ilman toistoa, `nutrition.calories` kcal:n jälkeen. Kokoelmasivuille `ItemList`. |
| Pitkä häntä | 560 × 4 kieltä | Optimoi otsikot ja kuvaukset hakusanan muotoon top-sivuille datan jälkeen. |
| **Ruokavalio-laskeutumissivut** | Suodatin-URL:t (`?diet=keto`) eivät ole omia indeksoitavia sivuja [P] | **P1:** 6–8 esirenderöityä kokoelmasivua (Keto-aamupalat, Matalan GK:n pääruoat, Alle 20 min arkiruoat…) neljällä kielellä. Suurin hakunäkyvyyden vipu ilman uutta sisältöä. |
| Sesonki | Ei | P1: joulu ja uusi vuosi (VHH-tammikuu) kokoelmina |
| Pinterest | Ei | P2: pystykuvat suosituimmille [H] |
| Facebook / Instagram / lyhyet videot | Ei | P2 vain, jos omistajalla on aikaa tuottaa; ei ostettua mainontaa ennen lähtötasoa |
| Uutiskirje | Ei | P1-kokeilu Kenkuru Labsin sähköpostilla: ”Viikon 3 VHH-reseptiä” |
| Ravintotuote.fi | 1 linkki | **P0–P1:** molempiin suuntiin |
| Kieliversiot | 517 käännöstä | SV on Suomen lisäksi luonteva toinen markkina [H] |

**Ennen uutta sisältöä:** paketoi olemassa olevat 560 reseptiä kokoelmiksi,
laskeutumissivuiksi ja uutiskirjeeksi. Uusien reseptien julkaisuprosessi on
raskas; sen tuotto mitataan ensin.

---

## 11. Kaupallistaminen – eurot ennen hypeä

### 11.1 Mallien arvio

Asteikko: ⬤ korkea, ◐ keski, ○ matala. Potentiaali on suhteellinen arvio,
ei ennuste.

| Malli | Maksuhalu | Asiakashyöty | Toteutus | Ylläpito | Hankinnan vaikeus | UX-vaikutus | Realistinen potentiaali | Keskeinen riski | Pienin pilotti |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hillitty mainos | ei maksua | ○ | ◐ | ○ | riippuu liikenteestä | ◐ negatiivinen | ○ pienellä liikenteellä | evästesuostumus (#1108, KHO:2026:64), nopeus | ei ennen 28 pv dataa |
| **Affiliate** (VHH-tuotteet, keittiövälineet, kirjat) | ei maksua | ◐ | ○ | ○ | keski | ○ jos merkitty | ◐ | luottamus, ravintoneutraalius | 1 merkitty linkkiblokki 10 VHH-reseptissä |
| **Kumppanuus** (ruokatuote, Ravintotuote, VHH-brändi) | yritys | ◐ | ○ | ○ | keski–vaikea | ○ | ◐–⬤ | riippumattomuus | 1 sponsoroitu, merkitty kokoelma |
| Sponsoroidut reseptikokoelmat | yritys | ◐ | ◐ | ◐ | vaikea | ◐ | ◐ | sisältöportit ennallaan | kumppanuuden yhteydessä |
| Maksulliset kokoelmat / e-kirja | ◐ | ◐ | ◐ | ○ | keski | ○ | ○–◐ | sama sisältö ilmaiseksi verkossa | ”VHH-aamupalat” PDF, 1 tuote |
| Kertamaksu (tulostettava viikko-ohjelma) | ◐ | ◐ | ◐ | ○ | keski | ○ | ○–◐ | | yhdistä e-kirjaan |
| Premium-ateriasuunnittelu | ◐ | ⬤ jos hyvä | ⬤ suuri | ⬤ | vaikea | ◐ | ◐ | Mealime (2,99 $/kk), Samsung Food+ (6,99 $/kk) | ei 2027 H1 |
| Henkilökohtainen reseptikirja | ○ | ◐ | jo pilotti | ◐ | vaikea | ○ | ○ | Paprika 14,99 $ kertamaksu | ilmainen, ei maksullinen |
| Vapaaehtoinen tuki | ○ | – | ○ | ○ | helppo | ○ | ○ | | ”Tue Recipavoa” -linkki, kun maksuinfra on valmis |
| Tilaus (Plus) | ◐ | vain jatkuvalla arvolla | ⬤ | ⬤ | vaikea | ◐ | ◐ pitkällä aikavälillä | Diet Doctor 14,99 $/kk, Carb Manager | ei ennen palaavia käyttäjiä |

### 11.2 Johtopäätös [E]

1. **Ensimmäinen maksava taho on todennäköisimmin kumppani, ei kuluttaja.**
   Recipavon arvokkain omaisuus on luotettava VHH/GK-sisältö neljällä
   kielellä, ei ohjelmisto.
2. **Ristiinmyynti Ravintotuote.fi:n kanssa** on halvin ”tulo”: se ei vaadi
   maksujärjestelmää, mutta kasvattaa Kenkuru Labsin kokonaisliikennettä.
3. **Ensimmäinen kuluttajatuote on kertamaksullinen digituote** (esim.
   VHH-aamupalat neljällä kielellä), myydään Kenkuru Labsin olemassa
   olevalla maksuinfralla. Ei tilausta.
4. **Ei mainoksia** ennen kuin lähtötaso osoittaa liikennettä, jolla niillä on
   merkitystä; mainokset ovat ristiriidassa nopeuden ja luottamuksen kanssa.

### 11.3 Pienin kaupallinen pilotti (P1)

- Yksi merkitty affiliate-blokki 10 suosituimpaan VHH-reseptiin (lähtötason
  perusteella) **tai** yksi kumppanikokoelma. Mittari: klikkaukset ja
  tulot 30 päivässä. Portit: Chat 2 (merkintä, tietosuoja), Chat 3
  (ei ravintoväitteitä), ei muutoksia ravintolaskentaan.

---

## 12. Taloudellinen tavoite

### 12.1 Kustannukset – mitattavaksi

Repossa ei ole kustannustietoja. Alla on, **mistä** luku haetaan, ei arvausta.

| Kustannus | Recipavon suora vai Kenkuru Labsin yhteinen | Mistä mitataan |
| --- | --- | --- |
| Hosting (Cloudflare Pages, Functions, D1) | suora | Cloudflare-laskutus. Staattinen sivusto, feedback/D1 pois päältä [V] |
| Tietokanta (Supabase-pilotti) | suora | Supabase-laskutus; kirja pois päältä |
| Kuvatallennus (R2) | suora | Cloudflare R2 |
| Analytiikka (Plausible) | yhteinen? | Plausible-tilaus |
| Domain | suora | rekisteröijä |
| AI-/tokenikulut (agentit: Codex, Chat, Claude) | **todennäköisesti suurin** [H] | tilaukset/API-laskut; jaa projekteille |
| Sisältötuotanto | ajankäyttö | omistajan tunnit |
| Markkinointi | 0 € nyt | |
| Maksuliikenne | yhteinen | Kenkuru Labsin maksuvälittäjä |

[P] Infrastruktuurikulut ovat todennäköisesti pienet, koska sivusto on
staattinen. Suurin kustannus on agenttien ja omistajan aika. **Siksi
STOP-lista (luku 16) on myös talousratkaisu.**

### 12.2 Laskennalliset skenaariot (12 kk, 2027)

Oletukset ovat nimettyjä arvauksia, **eivät havaintoja**. Korvaa lähtötasolla.

| Oletus | Konservatiivinen | Realistinen | Optimistinen |
| --- | ---: | ---: | ---: |
| Kuukausittaiset käynnit vuoden lopussa | 2 000 | 15 000 | 60 000 |
| Affiliate/kumppani €/kk vuoden lopussa | 0 | 50 | 400 |
| Kertamaksutuotteet kpl/v × 9 € | 0 | 40 | 300 |
| Kumppanuussopimukset/v | 0 | 1 × 300 € | 3 × 1 000 € |
| **Tulot / v (karkea)** | **≈ 0 €** | **≈ 1 000 €** | **≈ 10 000 €** |
| Suorat infrakulut / v (oletus, mitattava) | 100–300 € | 100–300 € | 300–800 € |

Kaava: tulot ≈ Σ(affiliate-kk) + kpl × hinta − maksuvälityksen kulut +
kumppanuudet. [P] Realistinen skenaario kattaa todennäköisesti Recipavon
suorat infrakulut, mutta ei agenttikuluja. Kulukattavuus edellyttää
agenttityön karsimista (luku 16).

---

## 13. Mittarit

Ensin **lähtötaso 14–28 päivää**, sitten tavoitteet. Ei uutta
analytiikkajärjestelmää: Search Console, Plausible (12 tapahtumaa jo
koodissa) ja Cloudflare Zone Analytics.

| Taso | Mittari | Työkalu | Valmis? |
| --- | --- | --- | --- |
| Hankinta | Orgaaniset klikkaukset, näyttökerrat, CTR kielittäin | Search Console | ✗ property puuttuu |
| | Sivukatselut, laskeutumissivut | Plausible / Cloudflare | ◐ |
| Löytäminen | Haku → reseptin avaus (%), nollahaut | Plausible `Recipe Search`, `Search Without Results` | ✓ koodissa |
| | Suodattimien käyttö | `Filter Recipes` | ✓ |
| Käyttö | Start/Complete Cooking, Adjust Servings, Print | Plausible | ✓ |
| Palaaminen | Suosikin lisäys, palaavat käyttäjät (Plausible ei tunnista yksilöitä evästeittä → käytä suosikkitapahtumia) | Plausible + uusi `Save Favorite` | ✗ P0 |
| Palaute | Palautteet/kk | feedback (pois päältä) | ✗ |
| Kaupallinen | Affiliate-klikkaukset, myynnit, kumppanit | Plausible + kumppani | ✗ |
| Talous | Kokonaiskulut, tulot, kulukattavuus %, kate | kuukausiraportti | ✗ |

PR-määrä ja vihreä CI eivät ole tuotemittareita.

---

## 14. Pisteytetty kehitysjono

Painot: käyttäjäarvo 30, kaupallinen 20, palaaminen 15, hankinta 10,
erottautuminen 10, toteutettavuus 10, ylläpidettävyys 5. Pisteet ovat
harkintaa ilman käyttäjädataa; ±10 pisteen ero ei ole merkitsevä.
Turvallisuus, tietosuoja, saavutettavuus ja sisällön oikeellisuus ovat
erillisiä portteja.

| # | Ehdotus | KA | Kaup | Pal | Hank | Ero | Tot | Yll | **Yht** | Vaihe |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | Search Console + mittauksen lähtötaso | 10 | 12 | 5 | 9 | 2 | 10 | 5 | **53** | P0 (edellytys) |
| 2 | Etusivun lupauksen terävöitys + ravinto- ja aikapolut (hero on jo tuotannossa) | 22 | 10 | 8 | 8 | 8 | 10 | 5 | **71** | P0 |
| 3 | Suosikit ilman tiliä (localStorage) + Suosikit-sivu | 25 | 8 | 14 | 3 | 3 | 9 | 5 | **67** | P0 |
| 4 | Keittiötila: näyttö hereillä | 20 | 2 | 6 | 2 | 3 | 10 | 5 | **48** | P0 |
| 5 | Ruokavalio- ja kokoelmalaskeutumissivut (4 kieltä) | 22 | 12 | 6 | 10 | 8 | 8 | 4 | **70** | P1 |
| 6 | Ravintotavoitehaku (netto-CHO-raja) + korttimerkki | 25 | 10 | 8 | 6 | 10 | 8 | 4 | **71** | P1 (Chat 3 portti) |
| 7 | Energia (kcal) | 24 | 8 | 5 | 6 | 4 | 6 | 4 | **57** | P1 (Chat 3 portti) |
| 8 | ”Mitä kaapista” -haku | 24 | 6 | 8 | 7 | 7 | 7 | 4 | **63** | P1 |
| 9 | Kevyt ostoslista valituista resepteistä | 22 | 6 | 10 | 3 | 3 | 7 | 4 | **55** | P1 |
| 10 | Ajastimet vaiheissa | 18 | 2 | 6 | 1 | 3 | 7 | 4 | **41** | P1 |
| 11 | Ravintotuote.fi ↔ Recipavo -linkitys | 10 | 12 | 4 | 7 | 5 | 10 | 5 | **53** | P0–P1 |
| 12 | Affiliate/kumppani-pilotti | 6 | 16 | 2 | 2 | 2 | 9 | 4 | **41** | P1 |
| 13 | Uutiskirje-kokeilu | 12 | 10 | 13 | 5 | 3 | 7 | 3 | **53** | P1 |
| 14 | GK/makro-kattavuus top-100 resepteihin | 22 | 8 | 5 | 6 | 10 | 4 | 3 | **58** | P1–P2 |
| 15 | Valmistustapasuodatin + 20 min aikaraja | 14 | 2 | 3 | 3 | 2 | 10 | 5 | **39** | P0 sivutyönä |
| 16 | Palautelomakkeen aktivointi | 12 | 3 | 4 | 1 | 2 | 8 | 3 | **33** | P1 |
| 17 | Kertamaksullinen e-kirja | 10 | 12 | 3 | 3 | 5 | 6 | 4 | **43** | P2 |
| 18 | Oman reseptikirjan aktivointi | 15 | 4 | 10 | 1 | 2 | 4 | 2 | **38** | P2 |
| 19 | Ateriasuunnittelu (sääntöpohjainen) | 20 | 8 | 12 | 2 | 3 | 3 | 2 | **50** | P2 [H] |
| 20 | Päiväkirja/Diary | 22 | 10 | 14 | 2 | 6 | 1 | 1 | **56** | P3 |
| 21 | Tekoälyavustaja | 15 | 6 | 6 | 3 | 5 | 2 | 1 | **38** | P3 |
| 22 | Mainokset | 0 | 6 | 0 | 0 | 0 | 6 | 3 | **15** | STOP nyt |

**Suuri arvo pienellä työllä:** #2 (muutetaan olemassa olevaa heroa), #3, #4, #15, #11.

---

## 15. Etenemissuunnitelma

Periaate: SIMPLIFY → BUILD → VERIFY → DEPLOY → MEASURE → ITERATE.
Jokainen kohta on oma rajattu PR ja kulkee nykyiset portit.

### 15.1 P0 – seuraavat 7–14 päivää (3 kokonaisuutta)

**P0-A. Mittauksen lähtötaso** (omistaja: Chat 1 + Ossi; ei koodia)
- Search Console -domain-property recipavo.com, sivukartta.
- Plausible-tapahtumavirran tarkistus tuotannossa (#1108:n rajoissa).
- Kirjaa 14 päivän lähtötaso: käynnit, laskeutumissivut, haut, nollahaut,
  Start Cooking, tulostukset. Ei uusia työkaluja.

**P0-B. Etusivu kertoo, miksi Recipavo** (toteutus: Codex; UX: Chat 5; julkaisu: Chat 1)
- Muuta tuotannossa olevan heron lupausta (nyt ”Maailman makuja
  kotikeittiöön”) niin, että ravintotiedon ero näkyy H1:ssä tai sen
  välittömässä alaotsikossa, esim. FI ”Maailman makuja – hiilihydraatit ja
  GK laskettuna” (lopullinen sanamuoto Chat 5 + Chat 3; ei terveysväitettä;
  rehellinen kattavuus, koska arvot ovat vain osalla resepteistä).
- Lisää nykyisiin ”Mitä tänään kokattaisiin?” -polkuihin (Pääruoat, Aamupalat,
  Välipalat, Leivonnaiset, Jälkiruoat, Keto, VHH) puuttuvat *Matala GK* ja
  *Valmis alle 30 minuutissa*. Polut ovat linkkejä nykyisiin suodatin-URL:eihin,
  ei uutta hakua.
- ”Kokeile näitä reseptejä” -kortteihin netto-CHO tai GK-luokka niille,
  joilla hyväksytty arvo on (Chat 3:n hyväksymät kentät).
- Portit: saavutettavuus (fokus, 320 px, 200 % zoom), suorituskykybudjetti,
  neljä kieltä, SEO-otsikot.

**P0-C. Palaamisen ja keittiön minimi** (toteutus: Codex; UX: Chat 5; tietosuoja: Chat 2)
- ”Tallenna” -sydän kortteihin ja reseptisivulle, ”Suosikit”-sivu
  valikkoon. Tallennus vain selaimen localStorageen, ei tiliä, ei
  palvelinta. Tietosuojaselosteeseen lyhyt maininta (tieto ei lähde
  laitteelta). Plausible-tapahtuma `Save Favorite` suostumuksella.
- ”Pidä näyttö päällä” -kytkin reseptisivulle (Screen Wake Lock API,
  progressiivinen: piilotetaan, jos selain ei tue).
- Sivutyönä: aikasuodattimeen 20 min.
- Julkaise samalla mainissa jo olevat #1178 ja #1180.

### 15.2 P1 – seuraavat 30 päivää

1. **Kokoelmalaskeutumissivut** (Codex; SEO-tarkistus Chat 4): 6–8
   esirenderöityä sivua × 4 kieltä, `ItemList`-JSON-LD, sisäiset linkit
   reseptisivuilta. Sisältöä ei kirjoiteta uudelleen.
2. **Ravintotavoitehaku ja korttimerkki** (Codex; **Chat 3 hyväksyy**
   näytettävät kentät ja rajat): netto-CHO ≤ 10/20/30 g, merkki
   ”laskettu / osittain / ei laskettu”.
3. **Energia (kcal)**: Chat 3 päättää laskentaperusteen ja kattavuuden;
   vasta sitten käyttöliittymä ja `nutrition.calories`.
4. **”Mitä kaapista”** -haku (Codex): valitse 2–5 ainesta, tulokset
   osumaprosentin mukaan, perusaineet ohitetaan. Ei korvausehdotuksia.
5. **Kevyt ostoslista** suosikeista: ainekset yhdistettynä, kopioi/tulosta.
6. **Ajastin** vaiheisiin, joissa on hyväksytty aika (Chat 3/Chat 2 varmistaa,
   ettei ohjeen merkitys muutu).
7. **Ravintotuote.fi ↔ Recipavo** -linkitys (Ossi päättää kohteet).
8. **Ensimmäiset kaupalliset kokeilut:** uutiskirje-kokeilu ja yksi
   merkitty affiliate- tai kumppanipilotti (luku 11.3).
9. **Sesonki:** uusi vuosi/tammikuun VHH-kokoelma.

### 15.3 P2 – seuraavat 90 päivää

- GK/makro-kattavuus 100 eniten käytettyyn reseptiin (Chat 3, data P0-A:sta).
- Oikeat valokuvat 20 suosituimpaan reseptiin [H: vaikutus CTR:ään].
- Kertamaksullinen digituote Kenkuru Labsin maksuinfralla.
- Palautelomakkeen aktivointi; oman reseptikirjan aktivointi **vain**, jos
  suosikkien käyttö osoittaa tarpeen synkronointiin.
- Sääntöpohjainen viikkosuunnitelma suosikeista [H], jos palaavat käyttäjät
  ja ostoslistan käyttö sitä tukevat.
- Ruotsinkielinen hakunäkyvyys: SV-kokoelmasivut ja otsikkojen optimointi.
- Pinterest-pystykuvat suosituimmille.

### 15.4 P3 – vuoden 2027 strategiset mahdollisuudet (ei aktiivinen jono)

- Päiväkirja / ”vakioateria yhdellä painalluksella” (strategia v2:n ydin),
  kun palaavia käyttäjiä ja maksuhalukkuutta on mitattu.
- Recipe Intelligence -avustaja (mock on olemassa) vain, jos kustannus per
  käyttäjä ja virheriski hallitaan.
- Kauppaintegraatio (ostoskori) vain kumppanin kanssa.
- Kansainvälinen laajentuminen datan osoittamaan kieleen.
- Recipavo + Ravintotuote yhteinen ravintotietokerros.

### 15.5 Suhde aiempaan tuotestrategiaan (v2)

v2 ehdotti ensimmäiseksi arvoketjuksi päiväkirjan vakioaamupalaa ja
infrastruktuuripilottia. [E] Tämä arvio siirtää sen P3:een: palvelulla ei
ole vielä mitattuja palaavia käyttäjiä, joille päiväkirjaa rakennettaisiin.
Suosikit (P0) ovat päiväkirjan halpa esiaste ja kertovat, kannattaako
jatkaa.

---

## 16. STOP-lista

Lopeta tai jäädytä, kunnes erillinen perusteltu päätös:

1. **Uudet prosessi-, omistajuus- ja raportointikerrokset** (uudet
   chat-roolit, uudet portit, ReportHub-raportit jokaisesta vaiheesta).
   Käytä nykyisiä.
2. **Beacon-, Windows-QA- ja KMC-työkaluketjujen jatkokehitys** ilman
   todettua tuotantovikaa. Viimeisistä 40 PR:stä merkittävä osa on tätä.
3. **Snapshot CI v2 (#1155) ja laajennettu selain-QA (#1156)** pysyvät
   HOLDissa, kunnes käyttäjälle näkyvä työ vaatii niitä.
4. **Uusien reseptien massatuotanto** ennen kuin lähtötaso osoittaa, mitä
   haetaan. Yhden reseptin julkaisu on kallis. Paketoi olemassa oleva sisältö.
5. **Päiväkirja, Plus, maksujärjestelmä ja tilaukset** ennen palaavia
   käyttäjiä.
6. **Tekoälyavustajan tuotantoonvienti** (tokenikulut, virheet, allergeenit).
7. **Hinta-arvio, budjettihaku, automaattiset ainesosakorvaukset ja
   puheohjaus.**
8. **Mainokset** ennen merkittävää liikennettä.
9. **Kokonaisulkoasun uudistus.** Nykyinen ilme on hyvä.
10. **Karnivori-segmentin markkinointi.**
11. **Uudet analytiikkatyökalut**; nykyiset riittävät.
12. **Täydellisyysvaatimus P0:lle:** 8–9/10 tuotantoon, sitten mittaus.

---

## 17. Työpakettien ehdotettu omistajuus

Nykyisten PR:ien ja haarojen omistajuus ei muutu. Mitään ei käynnistetä
ilman omistajan aktivointipäätöstä.

| Työpaketti | Toteuttaja | Riippumaton katselmointi | Portti |
| --- | --- | --- | --- |
| P0-A mittaus | Chat 1 + Ossi | – | #1108 tietosuojarajat |
| P0-B etusivu | Codex | Chat 5 (UX), Chat 2 | Chat 1 julkaisu |
| P0-C suosikit + keittiötila | Codex | Chat 5, Chat 2 (tietosuoja) | Chat 1 |
| P1 kokoelmasivut | Codex | Chat 4 (SEO, suorituskyky), Chat 5 | Chat 1 |
| P1 ravintohaku, kcal | Codex toteuttaa vasta Chat 3:n päätöksen jälkeen | Chat 3 | ravinto/GK-portti |
| P1 kaapista-haku, ostoslista, ajastin | Codex | Chat 5, Chat 2 | Chat 1 |
| P1 kaupallinen pilotti | Ossi päättää kumppanin | Chat 2 (merkinnät, tietosuoja), Chat 3 | omistaja |
| Strategian seuranta | Claude | Codex Review | – |

---

## 18. Riskit ja hyväksyntäportit

| Riski | Torjunta |
| --- | --- |
| Ravintotiedon virheellinen esitys (kcal, rajat) | Chat 3:n riippumaton varmennus; ”ei tietoa” nollan sijaan säilyy |
| Terveysväitteet etusivulla | Sanamuoto ilman hoitolupausta; Chat 3 + Chat 2 |
| localStorage-suosikit ja tietosuoja | Ei siirry palvelimelle; selosteeseen maininta; Chat 2 |
| Affiliate heikentää luottamusta | Selkeä merkintä, ei ravintoväitteitä, ei vaikutusta luokituksiin |
| Analytiikka ja suostumus | #1108:n rajat ja KHO:2026:64; ei suostumuksen ohitusta |
| Heron lupauksen muutos muuttaa etusivun title-tagia | Canonical, hreflang ja title tarkistetaan; Chat 4 |
| Prosessikuorma hidastaa P0:aa | Luokka B/C kevyt katselmointi mallin mukaan; ei uusia portteja |

Turvallisuus, tietosuoja, saavutettavuus ja sisällön oikeellisuus ovat
erillisiä portteja, joita pisteytys ei ohita. Mikään tässä ei muuta
OWNER HOLD -kohteita, Cloudflare-tokenia, tuotantoa tai haaroja (#1152,
#1159).

### Varmennetut lähteet

Repo (main `8c36c131`): `site/src/features/recipes/recipe-search.ts`,
`RecipesPage.tsx`, `RecipePage.tsx`, `recipe-tools.tsx`, `recipavo-hero.ts`,
`site/src/features/privacy/analytics.ts`, `site/src/features/blog/`,
`.github/workflows/recipavo-production-manual.yml`,
`docs/seo/gsc-observation.json`, luvun 1 dokumentit.
Tuotantojulkaisun loki: [ajo 48758624646](https://github.com/ozirix-dev/Reseptit/actions/runs/48758624646).

Kilpailijat (haettu 12.12.2026):
- K-Ruoka: [reseptiominaisuudet](https://www.k-ruoka.fi/artikkelit/sovellus/reseptit-k-ruoka-sovelluksessa) – haku tyypin, pääraaka-aineen, ajan, sesongin ja ruokavalion mukaan; suosikit; ainekset ostoskoriin/ostoslistaan; keittiönäkymä.
- Valio: [App Store](https://apps.apple.com/fi/app/valio/id6447957065) – ilmainen; kuvasta aineksiin, ruokavaliosuodattimet, viikkosuunnitelma, jaettava ostoslista, oma keittokirja, keittotila (näyttö päällä, ajastin, ruksaus); arvio 3,7/5 (87).
- Kotikokki.net: [etusivu](https://www.kotikokki.net/) – käyttäjien reseptit ja yhteisö, muistitaulu, kokoelmat, ostoslista, gluteenittomat-listat; Kotikokki net Oy.
- Martat: [reseptit](https://www.martat.fi/reseptit/) – satoja reseptejä, ravintoarvot annosta kohti Finelistä ja hiilijalanjälki Luken datasta.
- BBC Good Food: [App Store](https://apps.apple.com/us/app/id533785308) – haku ainesosan, ruokavalion ja ajan mukaan, viikkosuunnitelma, ostoslista, keittotila; 4,99 $/kk tai 39,99 $/v; 4,8/5 (907).
- Tasty: [App Store](https://apps.apple.com/fi/app/tasty/id1217456898?l=fi) – videot, Walmart-ostettavuus; Tasty+ 3,99 €/kk tai 39,99 €/v.
- Samsung Food: [App Store](https://apps.apple.com/us/app/-/id1133637674) – reseptien tallennus, viikkosuunnitelma, ostoslista, ravintotiedot; Food+ 6,99 $/kk tai 59,99 $/v (tekoälysuunnitelmat, Smart Cooking).
- Mealime: [Pro-ominaisuudet](https://support.mealime.com/article/79-mealime-pro) (ravintotiedot ja kalorisuodatin Pro-tasossa) ja [hinta](https://www.mealime.com/lower-prices) 2,99 $/kk (sivun hintatieto vuodelta 2021, voi olla vanhentunut).
- Paprika: [App Store](https://apps.apple.com/us/app/-/id1303222868) – Paprika 4 ilmainen; Premium 14,99 $ (kertamaksu); tuonti, suunnitelma, ostoslista, synkronointi Premiumissa.
- Diet Doctor: [jäsenyys](https://www.dietdoctor.com/about-membership) – 14,99 $/kk tai 119 $/v, ateriasuunnitelmat, ohjelmat, videot.
- Carb Manager: [Premium](https://help.carbmanager.com/en/articles/2647459-premium-features) – mm. reseptit, ateriasuunnitelmat ja ostoslistat, glukoosi-/ketonisynkronointi Premiumissa; hinta ei sivulla.
- Yazio: hintaa ei varmennettu (sama kuin strategia v2:ssa).
- Google: [Recipe-strukturoitu data](https://developers.google.com/search/docs/appearance/structured-data/recipe).
- Suostumus: KHO:2026:64 ja Traficomin ohje, ks. [#1108](https://github.com/ozirix-dev/Reseptit/issues/1108).

[P] Kilpailijoiden yhteinen nimittäjä: suosikit, ostoslista ja keittotila
ovat perusominaisuuksia (hygieniatekijöitä). GK:ta reseptitasolla ei esitä
yksikään tarkastelluista. Recipavon kannattaa kuroa perusominaisuudet kiinni
kevyesti ja kilpailla ravintotiedon luotettavuudella.

---

## 19. Täsmälliset ensimmäiset toteutusehdotukset

Omistajan hyväksyttäväksi:

1. **Hyväksy identiteetti, segmentit ja STOP-lista** (luvut 4, 5, 16).
2. **Aktivoi P0-B + P0-C Codexille** yhtenä tai kahtena rajattuna PR:nä:
   - `site/src/features/recipes/recipavo-hero.ts`: kielikohtaisen lupauksen
     terävöitys (copy), sekä etusivun polkuihin Matala GK ja alle 30 min
     nykyisiin suodatin-URL:eihin.
   - Uusi `site/src/features/favorites/` (localStorage, ei verkkoa),
     sydänpainike `RecipesPage.tsx`-kortteihin ja `RecipePage.tsx`:ään,
     reitti `/suosikit/` + `/en/favorites/`, `/sv/favoriter/`, `/th/favorites/`.
   - `RecipePage.tsx`: Wake Lock -kytkin, Plausible-tapahtuma.
   - `recipe-search.ts`: aika 20 min.
   - Hyväksymisehdot: neljä kieltä, 320 px, näppäimistö, ei JS-virheitä
     ilman Wake Lock -tukea, etusivun kokobudjetti pysyy alle 32 kB / 220 kB.
3. **Aloita P0-A heti** (Search Console + 14 päivän lähtötaso) ja päätä
   ensimmäinen kaupallinen pilotti lähtötason jälkeen.
