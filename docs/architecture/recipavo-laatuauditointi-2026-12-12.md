# Recipavon repon laatuauditointi 12.12.2026

Työn omistaja: Chat 1

Auditointikohde: `ozirix-dev/Reseptit`, `main`.

Tarkka lähderevisio: `5115220c79ca3c67aecb971d70f003f8e0eba6a8`.

Lähdepuu: `bd7f270a9cec673cd87b48e84ed7d5a58e0bee59`.

Näytön koonti: `2026-12-12 12:41 +02:00`.

## 1. Kokonaisarvio: 8,0/10

**Recipavon repo on teknisesti hyvä ja laadunhallinnaltaan pitkälle kehitetty. Vahvimmat alueet ovat muutoksiin suhteutettu testaus, versioon sidottu julkaisuketju sekä resepti-, käännös- ja laskenta-aineiston tarkistukset. Suurimmat jäljellä olevat puutteet liittyvät vanhojen ravintoarvojen lähdenäyttöön, reseptikirjapilotin yksityisyysrajaan ja siihen, kuinka suuri osa hyväksyntäketjusta on teknisesti pakotettu.**

Arvosana kuvaa tässä revisiossa tarkastettua repositorya ja käytettävissä olevaa näyttöä. Se ei ole testikattavuusprosentti, tuotannon SLA, tietoturvasertifikaatti tai kaikkien reseptien oikeellisuushyväksyntä. Lähdekoodia ja nykyisiä GitHub-asetuksia tarkastettiin laajasti, mutta sisällöllinen reseptitarkastus oli rajattu riskiotos.

### Painotettu arvio

| Osa-alue | Paino | Pisteet / 10 | Painotettu osuus | Keskeinen peruste |
| --- | ---: | ---: | ---: | --- |
| Arkkitehtuuri, toteutus ja käyttöliittymän rakenne | 20 % | 8,4 | 1,680 | Staattinen perusta, tyypitetty sisältö ja harkittu virhe-/fokuskäsittely; toimitukselliset poikkeuskerrokset kasvattavat monimutkaisuutta. |
| Reseptit, käännökset, ravinto- ja GK-näyttö | 20 % | 8,0 | 1,600 | Versiosidokset ja otoksen laskenta täsmäävät; vanhoissa julkisissa makroissa on nykyisen laskentatodisteen puutteita. |
| Testaus, CI ja julkaiseminen | 25 % | 8,3 | 2,075 | Laaja toteutunut regressiotestaus ja vahva tuotantoketju; kaikkia kriittisiä guard-testejä ei vaadita mergessä. |
| Tietoturva ja tietosuoja | 15 % | 7,8 | 1,170 | Vahvat omistajuus- ja suostumusrajat; pilotin tilavastauksesta toistettu yksityisen ehdotuksen olemassaolon päättelykanava sekä aktivoinnin valmistelupuutteita. |
| Suorituskyky ja tekninen löydettävyys | 10 % | 7,8 | 0,780 | Esirenderöinti, reittikohtainen data ja kokobudjetit; nykyisiä käyttäjäkokemuksen kenttämittareita ei varmennettu. |
| Ylläpidettävyys, ohjeet ja operointi | 10 % | 7,2 | 0,720 | Omistajuus ja toimitusohjeet ovat selkeitä; monta rinnakkaista evidenssi-/poikkeuskerrosta ja ohjeiden ajantasaisuusvelkaa. |
| **Yhteensä** | **100 %** | **8,025 → 8,0** | **8,025** | **Perusteltu asiantuntija-arvio, kohtalainen kokonaisvarmuus.** |

Asteikon tulkinta tässä auditissa: 5 tarkoittaisi toimivaa mutta olennaisesti käsityöhön ja heikkoon näyttöön nojaavaa kokonaisuutta; 8 vahvaa toteutusta, jossa on rajattuja korjattavia puutteita; 9 edellyttäisi yhtenäisempää lähdenäyttöä ja kattavampaa käyttö-/julkaisuvarmennusta. Kymmenen ei tarkoita saavutettavissa olevaa virheettömyystakuuta.

[10.12. tehty tekninen arvio](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/docs/architecture/recipavo-tekninen-arvio-2026-12-10.md) antoi 8,3/10 eri revisiolle. Nykyinen 8,0 ei ole mitattu 0,3 pisteen laadun heikkeneminen: tarkastus laajeni, ravintotiedon näyttöä tutkittiin tarkemmin ja pilotista toistettiin uusi havainto. Samalla aiempi yleinen puuttuvien turvaotsakkeiden havainto on nykyisessä lähdekonfiguraatiossa osittain korjattu.

## 2. Rajaus ja näytön vahvuus

Tarkastus kattoi sovellusarkkitehtuurin, keskeiset käyttäjäpolut lähdekoodina, sisältöbuildin, julkisen aineiston valinnan, käännösten hyväksyntärekisterit, ravintolaskennan, GK/F25-sidokset, kuva-aineiston manifestit, molemmat Pages-rajapinnat, reseptikirjan tietokantarajat, riippuvuuslukon, CI-valinnan, mainin rulesetin ja toteutuneen tuotantojulkaisun.

Koko rekursiivinen Git-puu luettiin ilman katkaisua. Puussa on 5 672 tiedostoblobia; näistä esimerkiksi `site/src/` sisältää 82, `site/scripts/` 211, `site/tests/` 272 ja `docs/` 2 199 tiedostoa. Luvut ovat hakemistojen kaikkia tiedostoja, eivät suoritettujen testien, julkaistujen reseptien tai itsenäisten ominaisuuksien määriä. `reseptit/` sisältää myös luonnoksia ja malleja.

Paikallisiin tarkastelukopioihin noudettiin **197 eri tämän revision lähdetiedostoa**, joiden Git-blob-tiivisteet täsmäytettiin alkuperäiseen puuhun. Otos sisältää koodia, testejä, ohjeita ja dataa. Lisäksi luettiin nykyisiä GitHubin PR-, CI- ja ruleset-tietoja sekä yksi tarkkaan historialliseen commitiin palautettu katselmointiraportti.

Näyttö erotetaan neljään tasoon:

1. **Tässä auditissa toistettu:** puhtaiden funktioiden rajatut ajot, käännöstiivisteet, laskennan aritmetiikka ja metadata-/manifestivertailut.
2. **Lähdekoodista todettu:** ehdot ja tietovirrat tarkassa revisiossa, esimerkiksi julkisen statusvastauksen muodostus tai strict-ravintotarkistuksen estoehto.
3. **Aiemman toteutuneen CI-ajon näyttö:** ajon oma SHA, testit ja tulokset säilytetään näkyvissä; soveltuvuus nykyiseen toteutukseen varmistetaan commit-vertailulla.
4. **Todentamatta jäänyt:** nykyinen live-konfiguraatio, kaikki todelliset käyttäjäpolut, kuormitus, koko korpuksen ruoanvalmistus- ja ravintolähteet sekä ulkoiset toimittaja-asetukset.

Reseptiotos oli tarkoituksellinen riskiotos, ei satunnaisotos. Siinä luettiin 12 julkista FI-reseptiä kuudesta pääkategoriasta, niiden 33 julkista käännöstä sekä kahdeksan luonnosversiota. Tämä kattaa noin 2,1 % julkisista FI-lähteistä ja 2,0 % julkisista käännöspareista. Otoksen tuloksista ei lasketa koko kirjaston virheprosenttia.

## 3. Arkkitehtuurin ja käyttäjäpolkujen arvio

### Vahva staattinen perusta

[README](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/README.md), [sisältöbuild](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/build-content.ts), [prerender](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/prerender.ts) ja [reittidata](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/content/route-data.ts) muodostavat ymmärrettävän pääketjun: versionoidut reseptit ja näyttöaineisto validoidaan, niistä tuotetaan staattiset sivut ja reittikohtainen data, ja React lisää vuorovaikutuksen. Julkinen reseptiselailu ei tarvitse reseptikirjapilotin käyttöönottoa.

[TypeScript-asetukset](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/tsconfig.json) ovat tiukat: strict, käyttämättömien muuttujien/parametrien tarkistus ja switch-haarojen läpivalumisen esto. [Sisältöskeema](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/content/schema.ts) ja erilliset reseptivalidaattorit täydentävät tyyppitarkistusta ajonaikaisella aineistotarkastuksella. Nämä eivät todista ruoanvalmistusohjeen oikeellisuutta, mutta rajaavat tehokkaasti rakenteellisia virheitä.

[Sisältölataaja](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/lib/load-content.ts) tarkistaa vastaanotetun reittidatan rakennetta, pitää sivuvälimuistin enintään 24 merkinnässä ja poistaa epäonnistuneen hakudatalupauksen välimuistista. Tämä tukee hallittua uudelleenyritystä. [Sivutus](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/features/recipes/recipe-pagination.ts) käyttää 24 reseptin sivuja ja erottelee virheelliset sivunumerot, kanoniset polut ja kielen. Sivutuksen testit tarkistavat myös korpuksen läpikäynnin ilman monistumista.

### Saavutettavuudesta on tarkoituksellista toteutusnäyttöä

[Reititin](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/router.tsx), [navigaatio](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/SiteNavigation.tsx) ja [reseptihaku](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/features/recipes/RecipesPage.tsx) sisältävät pääsisältöön siirtymisen, nimettyjä navigaatioita, fokuksen palautusta, tilaviestit ja hakuvirheen uudelleenyrityksen. Mobiilivalikon fokusta käsitellään myös näkymäkoon muutoksissa. [Hakuyrityksen selainkoe](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/tests/search-retry-focus.browser.test.ts) on konkreettinen esimerkki käyttäjän keskeytyneen polun regressiosta.

Auditissa ei tehty uutta ruudunlukija-, kosketuslaite-, suurennus- tai näköhavaintoon perustuvaa kokonaiskoetta. Lähdekoodi ja Chrome-testit tukevat hyvää toteutustasoa, mutta niistä ei johdeta koko sivuston WCAG 2.2 -vaatimustenmukaisuutta. [WCAG 2.2](https://www.w3.org/TR/WCAG22/) toimii vertailustandardina, ei tämän raportin myöntämänä hyväksyntänä.

### Monimutkaisuus on paikoin siirtynyt toimituksellisiin kerroksiin

Keskitetty julkisen reseptitilan muodostus on hyvä suunta. Sen rinnalla on kuitenkin useita hyväksyntä-, karanteeni-, kopio- ja snapshot-kerroksia. Esimerkiksi `public-recipe-copy-r2.ts` on noin 162 kt, `approved-recipe-snapshot-records.ts` noin 101 kt ja `public-recipe-copy.ts` noin 93 kt. Osa käyttöliittymäkomponenteista on noin 25–35 kt.

Tiedoston koko tai dokumenttien määrä ei itsessään ole virhe. Ylläpitoriski syntyy siitä, että yhden reseptin näkyvä tila voi edellyttää usean kerroksen yhteisvaikutuksen selvittämistä. Jo olemassa oleva [julkaisuputken yksinkertaistamissuunnitelma](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/docs/architecture/recipe-publication-pipeline-simplification-2026-11-23.md) tarjoaa lähtökohdan. Jatkon tulee säilyttää nykyiset hyväksyntäsidokset ja historian testifixturet; laaja uudelleenkirjoitus ei ole tämän auditin suositus.

## 4. Sisällön laatu ja oikeat nimittäjät

### Rakennettavan julkisen aineiston määrä

Viimeisimmän laajan CI-ajon generaattori ilmoitti seuraavat määrät. Sana julkinen tarkoittaa tässä lähde-/build-järjestelmän julkaistavaksi luokittelemaa aineistoa, ei tässä auditissa varmennettua live-sivuston inventaariota.

| Mittari | Määrä | Tulkinta |
| --- | ---: | --- |
| FI-reseptit | 560 | Julkisen buildin FI-lähteet. |
| EN-versiot | 542 | Julkaistut englanninkieliset versiot. |
| SV-versiot | 542 | Julkaistut ruotsinkieliset versiot. |
| TH-versiot | 542 | Julkaistut thaiversiot. |
| Kieliversiot yhteensä | 2 186 | 560 + 3 × 542. |
| Nelikieliset reseptit | 542/560 = 96,8 % | Muiden 18:n puuttuva kielikokonaisuus ei itsessään ole virhe. |
| Semanttisen katselmoinnin rekisteri | 1 626 tietuetta / 542 ID:tä | Rekisterin pass-merkintä on versiosidottu näyttö, ei uusi kieliasiantuntijan hyväksyntä. |
| Rekisterin avoimet P2-havaintotietueet | 47 | Tietueita, ei välttämättä 47 eri reseptivirhettä; sama huomio voi toistua kielittäin. |
| Julkisen aineiston karanteeni | 25 ID:tä | Raw published -kenttä ei ohita karanteenia. |

Lähteet: [CI 48889125233](https://github.com/ozirix-dev/Reseptit/actions/runs/48889125233), [katselmointirekisteri](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/meta/kaannokset/codex-review-evidence.json), [karanteeni](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/public-recipe-quarantine.json) ja [julkisen aineiston suodatus](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/build-content.ts#L233-L260). Rekisterissä ei ollut avoimia P0/P1-tietueita; tästä ei päätellä, ettei tunnistamattomia olennaisia virheitä voisi olla.

Erillisen `published-translation-pairs.json`-overlayn 362 lähdettä / 1 086 paria eivät ole koko korpus. Samoin kuvamanifestin 396 ja tracked-overlayn 191 eri polkua kuvaavat hyväksyttyä kuva-aineistoa, eivät suoraan 587 julkista reseptikuvaa.

### Mitä otoksesta varmistettiin

Otoksen julkiset FI-lähteet olivat kaakao-kookos-chia, rahka-marjakerroskulho, gazpacho, hummus, italian-pata, kesakeitto, creme-brulee, gluteeniton-uunipannukakku, gluteenittomat-kauralesesampylat, perinteiset-korvapuustit, fetavaahto-kasvistikuilla ja keto-suklaapallot. Graavisiika-tillilla ja sardiinileipa toimivat luonnoskontrolleina. Creme-bruleen FI-versio on julkinen, sen kolme käännöstä otoksessa luonnoksia.

- **33/33 julkisen käännösparin** FI- ja kohdetiiviste laskettiin uudelleen ja vastasi hyväksyntärekisteriä.
- Ainesrivien määrissä, määrissä, normalisoiduissa yksiköissä, annoksissa, kokonaisajassa, kategorioissa, makroissa ja kuvan metatiedoissa ei ollut otoksen kielten välistä ristiriitaa. Paikallistetut URL-slugit säilytettiin tarkoituksellisina eroina.
- Rahka-marjakerroskulhon, italian-padan ja keto-suklaapallojen neljä makroarvoa laskettiin itsenäisellä Decimal-summalla annetuista 100 gramman tietueista ja annosjaosta: **12/12 pyöristettyä arvoa täsmäsi**.
- Samojen kolmen reseptin aines-/annoshash, ainesmäärät ja batch-jäsenyys täsmäsivät. Rahka-marjakerroskulhon F25:n viisi lähde-/ravinto-/GK-sidosta täsmäsivät **5/5**.
- Otoksen **12/12 kuvaa** löytyi hyväksytystä manifestista tai overlaysta. Kaikki **191/191 tracked-overlay-kuvaa** löytyivät Git-puusta ja tavukoot vastasivat manifestia.
- Luonnos- ja karanteenirajoja ei laskettu julkisen tuotteen virheiksi.

Laskenta varmistaa aritmetiikan annetuilla lähdetietueilla. Se ei itsessään vahvista Fineli-/AFCD-tietueen alkuperäisyyttä, oikeaa tuotetta tai valmistuksen massahävikkiä. Kuvien binäärejä ei tässä tarkasteltu visuaalisesti. Käännöstiivisteiden täsmäys ei ole kaikkien tekstien uusi täydellinen kielitieteellinen katselmointi. [Ravintoevidenssin tarkistus](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/nutrition-evidence.ts), [F25-portti](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/f25-source-release-gate.ts#L72-L113) ja [kuvasopimus](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/docs/image-lifecycle-workflow.md) selittävät tarkistetut sidokset.

### Ravintoauditoinnin nykyiset luvut eivät ole julkisen 560:n jakauma

Laajassa CI-ajossa toteutunut `npm run audit:nutrition -- --strict` onnistui. Sen oma lähdejoukko oli **585**, ja loki ilmoitti:

| Ravintoauditoinnin tila | Määrä |
| --- | ---: |
| VERIFIED | 0 |
| ESTIMATE WITH EVIDENCE | 298 |
| PARTIAL ESTIMATE WITH EVIDENCE | 13 |
| INSUFFICIENT SOURCE DATA | 199 |
| CONFLICT REQUIRES REVIEW | 0 |
| MISSING | 75 |
| **Yhteensä** | **585** |

**Nimittäjäero varmistettiin: 585 = 560 julkista FI-lähdettä + 25 karanteenilähdettä.** Kaikki 25 karanteenilähdettä säilyttävät raakadatassa published-statuksen. [Ravintoauditoinnin käyttämä lähdevalinta](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/translation-audit.ts#L324-L342) säilyttää ne tarkastelussa, mutta julkinen build suodattaa ne pois. Julkisten 560:n erillistä ravintotilajakaumaa ei laskettu.

Näitä lukuja ei esitetä 560 julkisen FI-reseptin prosenttiosuuksina. Onnistunut strict-portti tarkoittaa sen toteutettujen estoehtojen läpäisyä: se ei tarkoita, että kaikki 585 lähdettä olisivat täydellisesti varmennettuja. VERIFIED-luokan nolla ei myöskään tee lähteistetyistä laskennallisista arvioista virheellisiä.

Repoon tallennettu `docs/nutrition/audit.json` on puolestaan 25.10.2026 laskettu, 325 lähteen historiallinen tilannekuva. Sen jakaumaa ei käytetty nykytilan mittarina. Myös GK:n alkuperäisreseptien analyysijoukon 369 on eri nimittäjä. Nykyinen [ravintoauditointi](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/nutrition-audit.ts) kirjoittaa tavallisesti väliaikaiseen tuloshakemistoon. [GK-lähdeauditointi](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/docs/nutrition/gk-source-audit-2026-12-03.md) rajaa alkuperäislähteiden itsenäisen varmistuksen osittaiseksi.

## 5. Toteutunut testi- ja julkaisunäyttö

### Nykyinen main ja uusin laaja ajo on erotettava

Mainin `5115220…` [ajo 48933196642](https://github.com/ozirix-dev/Reseptit/actions/runs/48933196642) oli SUCCESS, mutta dokumenttimuutoksen kevyt ajo. Sen build-job kesti 21 sekuntia ja suoritti revision/valitsimien tarkistuksia sekä tekstintarkistuksen. Sovelluksen build ja laajat sisältö-, unit-, ravinto-, kuva- ja selaintestit olivat ohitettuja. Tämä on suunniteltu optimointi, ei havaittu CI-vika.

Viimeisin laaja onnistunut ajo oli [48889125233, job 150350733835](https://github.com/ozirix-dev/Reseptit/actions/runs/48889125233/job/150350733835), revisio `7d01cf8ec33efdf6dfab91ede5173e337201cc69`. Se valmistui 12.12.2026 noin klo 00.38 Suomen aikaa. [Vertailu auditointirevisioon](https://github.com/ozirix-dev/Reseptit/compare/7d01cf8ec33efdf6dfab91ede5173e337201cc69...5115220c79ca3c67aecb971d70f003f8e0eba6a8) sisältää vain kolme dokumenttitiedostoa. Sovelluskoodi, riippuvuudet, CI-määritykset ja reseptiaineisto eivät muuttuneet.

| Laajan ajon ryhmä | Toteutunut tulos |
| --- | --- |
| Valittu unit-sarja, tässä koko unit-valinta | 1 049 testiä: 1 048 PASS, 1 SKIP, 0 FAIL |
| Käännöstestit | 80 PASS |
| Kuvaputki | 7 PASS |
| Staattinen tulos | 93 PASS |
| Selaintestit | 40 PASS |
| Jobin kesto | 655 sekuntia |
| Build-askel | 114 sekuntia |

Unit-ohitus koski testiä “authorized yaki onigiri scales the cooked rice in every preparation locale”. Sitä ei lasketa hyväksytyksi. Erillisiä MJS-, Python-, PowerShell-, Supabase-, preview- ja julkaisusarjoja on eri käynnistyksissä; yllä olevia lukuja ei nimetä kaikkien mahdollisten testien kokonaisajoksi. Kattavuusprosenttia tai flaky-testien määrää ei mitattu.

Auditissa itsessään ajettiin lisäksi neljä olemassa olevaa annosmäärä-/pyöristysassertiota Node 24.24.0:lla: **4 PASS**. TypeScript-lähde oli muuttumaton; testitiedoston moduuliviite sovitettiin paikalliseen polkuun. Tämä on rajattu tarkistus, ei CI:n Node 22 -ympäristön koko sarjan korvaus.

### Julkaisuketju on vahva

[Manuaalinen tuotantoworkflow](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/.github/workflows/recipavo-production-manual.yml) ja [release-gate](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/scripts/recipavo-actions-release-gate.mjs) sitovat julkaisun hyväksyttyyn täyteen SHA:han, main-refiin, saman SHA:n uusimpaan Recipe site -main-ajoon, jonka tapahtuma on push tai workflow_dispatch, sekä suojattuun GitHub-ympäristöön. Tarkistus toistuu odotuksen jälkeen ja juuri ennen uploadia. Tuotanto rakentuu lukituista riippuvuuksista ja tarkistetuista kuvista; artefakti leimataan ja jälkitarkistus vertaa oikeaa revisiota, assettihasheja, reittejä ja SEO-tulosta.

[Viimeisin havaittu toteutunut tuotantoajo 48758624646](https://github.com/ozirix-dev/Reseptit/actions/runs/48758624646) julkaisi revision `e4dbce383ab565ea950fcb99adc584b10f70d78d` 11.12.2026. Gate-, build-, deploy- ja postflight-vaiheet onnistuivat. Se on näyttö kyseisestä julkaisusta. Se ei todista nykyisen mainin `5115220…` olevan livessä eikä sitä, että nykyiset ulkoiset asetukset olisivat muuttumattomat.

[Tuotannon varmennin](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/verify-production-release.ts) odottaa oikeaa havaittua tilaa rajatusti; pelkkä HTTP 200 tai vakioaikainen odotus ei riitä. Tämä on selvä vahvuus suhteessa tavalliseen “build vihreä, julkaisu oletettavasti kunnossa” -näyttöön.

## 6. Priorisoidut havainnot

P2 tarkoittaa tässä olennaista mutta rajattua korjaus-/valmistelutarvetta. P3 tarkoittaa seurantaa tai ylläpidon parannusta. Vakavuus ei yksin ole lupa uuden rinnakkaisen työn aloittamiseen.

| Tunniste | Taso | Havainto | Näytön tila |
| --- | --- | --- | --- |
| SEC-01 | P2 ennen pilotin laajaa aktivointia | Yksityinen samankaltaisuustila muuttaa käyttäjälle näkyvää vastausta. | Toistettu aidolla luokittelijalla ja synteettisellä aineistolla. |
| C-01 | P2 | Vanha numeerinen makroarvo voi näkyä ilman nykyistä laskentatodistetta. | Koodipolku ja kaksi julkista esimerkkireseptiä varmistettu. |
| CI-01 | P2 | Release-contract-testin läpäisy ei ole tekninen required-merge-ehto. | Nykyinen ruleset, workflow ja testivalitsin tarkistettu. |
| CI-02 | P2-menettelyriski | Riippumaton review ja lopullinen base-ajantasaisuus ovat osin prosessissa. | Asetusotos ja revisionvalitsimen toiminta luettu. |
| SEC-02 | P2 ennen laajempaa aktivointia | Reseptikirjan kertyvälle datalle ja vertailutyölle puuttuvat sovellustason kokonaisrajat. | Lähdekoodiriski; ulkoiset kiintiöt ja tuotantokuorma tuntemattomia. |
| SEC-03 | P2 ennen aktivointia | Reseptikirjan tietosuojainformaatio ja tietojen elinkaari eivät näy riittävästi käyttäjäpolussa. | Käyttöliittymä/politiikkateksti luettu; ei oikeudellinen arvio. |
| C-02 | P2, olemassa oleva laatutyö | Viiden FI-lähdepilotin kanoninen hyväksyntärekisteri on tyhjä. | Ei päätelmää koko 560 reseptin katselmointitilasta. |
| SEC-04 | P3 | Script-/verkkoyhteys-CSP on edelleen Report-Only. | Tracked-konfiguraatio; live-otsakkeet todentamatta. |
| CI-03 | P3 | Tavallinen ja extended-selainajo käyttävät Chromea. | Ei todistettua Firefox-/Safari-vikaa. |
| C-03 | P3 | Yhdeksän katselmointitietuetta tarvitsee pysyvän raporttipaikantimen. | Historiallinen katselmointinäyttö palautui ehjänä; näyttö ei ollut kadonnut. |

### SEC-01: yksityisen ehdotusjonon olemassaoloa voi päätellä tilasta

[Samankaltaisuusraja](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/content/recipe-similarity.ts#L422-L427) pyrkii salaamaan yksityiset osumat. Se muuntaa yksityisen materiaalisen osuman tilaksi UNCERTAIN. Toistetussa tapauksessa riittävän kattavan syötteen tyhjä osumajoukko tuottaa NO_MATERIAL_MATCH-tilan. [API-luokittelija](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/functions/api/recipe-book-check.ts#L44-L60) muuttaa nämä eri julkisiksi ehdotustiloiksi, ja [vastaus](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/functions/api/recipe-book-check.ts#L147-L157) palauttaa tilan käyttäjälle. Myös omien ehdotusten lukurajapinnat palauttavat tallennetun tilan.

Tässä auditissa käytettiin täsmälleen lähderevision luokittelijaa, kahta synteettistä resepti-ID:tä ja muuttumatonta julkista korpusta. Verkkokutsut estettiin. Vain samankaltaisen yksityisen ehdotuksen läsnäolo vaihtui:

| Tapaus | Näkyvä tila | Julkiset osumat |
| --- | --- | --- |
| Yksityistä vastaavaa ehdotusta ei ole | owner_review_pending | tyhjä lista |
| Yksityisessä jonossa on vastaava ehdotus | clarification_needed | tyhjä lista |

Toisto varmisti myös, ettei yksityistä ID:tä tai otsikkoa ole julkisessa tuloksessa. Löydös on olemassaolon päättelykanava. Se ei paljasta lähettäjän nimeä, koko yksityistä reseptiä tai muistiinpanoja. Aidossa käytössä riittävän lähellä olevan reseptin arvaaminen ja muut epävarmuudet rajaavat päättelyn luotettavuutta.

Päättelykanavan käyttäminen edellyttää aktivoitua pilottia ja kirjautunutta, ei-anonyymiä käyttäjää. Vertailuun vaikuttava yksityinen ehdotus on owner_review_pending- tai approved_for_preparation-tilassa. Sekä asiakas että palvelin vaativat ominaisuudelle nimenomaisen enabled-arvon. [Pilottiohje](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/docs/product/recipavo-private-recipe-book-pilot.md) määrittää oletustilaksi pois käytöstä. Tuotannon aktivointia ei tässä tarkastettu.

**Korjaus ja hyväksymisnäyttö:** erotetaan sisäinen vertailutulos käyttäjälle näkyvästä tilasta. Samalla ehdotuksella ja samalla julkisella korpuksella yksityisen jonon muutos ei saa muuttaa näkyvää statusta, osumia tai viestejä. Sisäiset duplikaattiestot säilytetään. Tarkistetaan sekä välitön API-vastaus että omien ehdotusten kaikki lukupolut. Varmennetaan paritettu luokittelutesti ja kahden käyttäjän paikallinen integraatiokoe. Pelkkä kahden erillisen tilan uudelleennimeäminen ei riitä.

### C-01: tarkka numero ei aina tarkoita nykyistä lähdelaskelmaa

[verifyNutritionEvidence](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/nutrition-evidence.ts#L51-L60) palauttaa ilman laskentatiedostoa oleville numeroille INSUFFICIENT SOURCE DATA -tilan ja säilyttää arvot. [Strict-portti](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/nutrition-audit.ts#L108-L116) estää CONFLICT REQUIRES REVIEW -tapaukset. Laskentatiedoston puuttuminen ei itsessään estä vanhojen numeroiden näyttämistä.

Esimerkiksi [kaakao-kookos-chia](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/reseptit/aamupalat/kaakao-kookos-chia.md) ja [hummus](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/reseptit/alkuruoat/hummus.md) sisältävät neljä numeerista makrokenttää, mutta kummankaan nykyistä reseptikohtaista laskentatiedostoa ei ole Git-puussa. [Julkinen esitys](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/features/recipes/RecipePage.tsx#L211-L221) käyttää yleistä arvioita koskevaa selitettä. Se ei yhtä selvästi erota jäljitettävää nykyistä laskelmaa vanhasta numeerisesta arviosta.

Havainto ei väitä numeroita vääriksi eikä sitä, ettei mitään vanhaa vapaamuotoista lähdettä olisi koskaan ollut. Kaakaoreseptin erillinen GK-laskentaversio ei itsessään hyväksy alkuperäisen reseptin kaikkia makroja.

**Korjaus ja hyväksymisnäyttö:** määritellään julkinen näyttötila lähteistetylle laskelmalle, hyväksytylle osajulkaisulle, dokumentoidulle historialliselle arviolle ja puuttuvalle näytölle. Sidotaan priorisoidut vanhat luvut nykyisiin aineksiin ja annosjakoon tai pidätetään kyseiset kentät sovitun lähdeportin mukaan. Testataan vähintään nykyinen laskelma, hyväksytty osittainen arvo, puuttuva todiste ja vanhentunut todiste kaikilla kielillä. Numeroita tai hyväksyntähaseja ei korjata arvaamalla.

### CI-01 ja CI-02: tekninen suojaus on olemassa, mutta se ei kata koko työprosessia

[Main-ruleset 27278903](https://github.com/ozirix-dev/Reseptit/rules/27278903) on aktiivinen, vaatii PR:n ja build-statuksen, eikä salli nykyiselle toimijalle bypassia. Tätä ei saa kuvata suojaamattomaksi mainiksi.

[Release-guard-workflow](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/.github/workflows/recipavo-release-guard.yml) ajaa gate- ja workflow-contract-testit, mutta sen validate ei ole rulesetin required-listassa. Tavallinen unit-runner valitsee TypeScript-testit eikä suorita tätä root/scripts-hakemiston MJS-contractia. Tuotantoputki ajaa gate-testejä uudelleen, mikä pienentää riskiä, mutta ei tee contract-testistä teknistä merge-ehtoa.

Samassa rulesetissa strict_required_status_checks_policy on false ja GitHub APPROVE -minimimäärä nolla. [Revisionvalitsin](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/.github/scripts/select-recipe-ci-revision.sh) varmistaa ajon alussa tuoreen basen ja testimergen. Se ei yksin vaadi uutta testiä, jos base muuttuu vasta valmiin ajon jälkeen.

Projektin nykyinen politiikka hyväksyy myös tekijästä riippumattoman, revisioon sidotun PR-kommentin review-näyttönä. Siksi nolla muodollista APPROVE-vaatimusta ei ole itsessään politiikkarikkomus. Chat 1:n lopullinen HEAD/base- ja review-tarkistus on todellinen osa suojausta.

**Korjaus ja hyväksymisnäyttö:** kriittiset release-contract-testit liitetään vakaaseen pakolliseen yhteenvetoon niitä koskevilla poluilla. Ehdollisesti kokonaan puuttuvaa required-workflowta tulee välttää. Mahdollinen review-/base-tarkistus automatisoi nykyiset hyväksytyt muodot; auditointi ei lisää uutta yleistä muodollista APPROVE-porttia. Testit kattavat tarkoituksella rikkoutuneen contractin sekä ajon jälkeen siirtyneen basen.

### Muut pilotin aktivointiehdot ja ylläpitohavainnot

**SEC-02:** [Tietokantakirjoitus](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/supabase/migrations/20261130105208_private_recipe_book.sql#L134-L198) rajoittaa yksittäisen reseptin kokoa, mutta tarkastetuissa migraatioissa ei ole sovellustason omistajakohtaista kokonaismäärä-/kirjoitusbudjettia. Idempotenssikuitteja kertyy ilman aikakenttään perustuvaa siivousta. [Vertailusyöte](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/supabase/migrations/20261130105208_private_recipe_book.sql#L227-L235) kerää koko aktiivisen yksityisen ehdotusjonon. Käyttöliittymän sivutus ei rajoita tätä työtä. Ennen laajempaa aktivointia määritellään kokonaisrajat ja kuittien säilytyssopimus sekä rajataan vertailutyö menettämättä osumien kattavuutta. Tuotannon kuormitusongelmaa ei toistettu; ulkoiset Auth-, WAF- ja tietokantakiintiöt jäivät tuntemattomiksi.

**SEC-03:** [Tietosuojasivu](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/features/privacy/Privacy.tsx#L65-L85) käsittelee yhteydenottoja, hostingia, analytiikkaa ja palautetta. [Reseptikirjan kirjautumispolku](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/features/recipe-book/RecipeBookDialog.tsx#L395-L414) kertoo yksityisyydestä ja erillisestä toimitusehdotuksesta, mutta tili-/Supabase-käsittelyn ja säilytyksen elinkaari jää epäselväksi. SQL:n poistoketjut ovat vahvuus, mutta eivät korvaa käyttäjälle näkyvää selitystä. Täydennetään kontekstuaalinen ilmoitus ja tietosuojakuvaus todellisen käyttöönoton mukaisiksi ennen tiedonkeruuta. Tässä ei tehty oikeudellista vaatimustenmukaisuuspäätöstä.

**C-02:** [FI-lähdepilotin rekisteri](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/meta/kaannokset/fi-source-quality-evidence.json) on tyhjä. [Nykyinen pilotin ohje](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/docs/translation-review-policy.md#L184-L200) ja [toteutus](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/translation-fi-source-quality.ts) pitävät puuttuvan hyväksynnän HOLDissa. Tämä on toimiva suoja ja samalla avoin näyttövaihe viidelle nimetylle pilotille. Se ei tarkoita kaikkien FI-reseptien katselmoimattomuutta. Työ viimeistellään olemassa olevassa omistajuudessa.

**SEC-04:** [Nykyinen turvaotsakekonfiguraatio](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/scripts/recipavo-public-security-headers.json) sisältää pakottavan frame-ancestors-, base-uri-, object-src- ja form-action-rajan sekä HSTS:n ja X-Frame-Options: DENY -otsakkeen. Script-/connect-/default-src-rajoitukset ovat vielä Report-Onlyssa. Jatko on valittujen direktiivien hallittu siirto pakottaviksi todellisten sallittujen yhteyksien ja havaintokanavan perusteella. Auditissa ei löytynyt tähän liittyvää toistettua XSS-hyökkäystä.

**CI-03:** [Tavallinen](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/.github/workflows/pages.yml#L530-L537) ja [extended-selainajo](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/.github/workflows/playwright-extended.yml#L51-L56) valitsevat Chromen. Riskin mukaan voidaan lisätä rajattu toisen moottorin tai oikean laitteen julkaisusavu. Koko raskaan sarjan monistamista jokaiselle PR:lle ei tarvita tämän havainnon perusteella.

**C-03:** Yhdeksän käännöstietuetta viittaa suhteelliseen raporttipolkuun, jota ei ole mainissa. Raportti löytyi ehjänä [historiallisesta commitista b6627e3…](https://github.com/ozirix-dev/Reseptit/blob/b6627e3b2f31df49166648954c09fc5841fd840d/docs/reviews/2026-11-09-i18n-batch-b-nine-pair-review.md). Korjaus on pysyvä paikannin yhdeksään tietueeseen. Suljettua PR #356:ta tai sen vanhaa haaraa ei aktivoida uudelleen. Löydös koskee raporttipaikanninta eikä itsessään kumoa rekisterin semanttisia katselmointimerkintöjä.

## 7. Tietoturvan ja tietosuojan vahvuudet

[Tietokantamigraatioissa](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/supabase/migrations/20261130105208_private_recipe_book.sql) yksityiset taulut käyttävät RLS:ää, suorat tauluoikeudet on rajattu, omistajuus tarkistetaan ja security-definer-funktioiden search_path on lukittu. Toimituksellinen käyttö ja service-role-tarkistus on erotettu tavallisen käyttäjän luvuista. Yksityisiä muistiinpanoja ei oteta toimitusehdotuksen snapshotiin. [Jonorevision tarkistus](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/supabase/migrations/20261207093000_recipe_book_check_queue_revision.sql) estää vanhentuneen vertailutuloksen tallennuksen.

Reseptikirjan API tarkistaa tokenin kiinteästä palvelupisteestä, johtaa käyttäjä-ID:n varmennetusta vastauksesta ja rajoittaa request-bodyn 256 tavuun. Yksityiset vastaukset käyttävät no-storea. Käyttöliittymän token säilytetään komponentin muistissa, ei pysyvänä selainistuntotallennuksena. Tämä on lähdekoodista todettua suunnittelua; tuotannon nykyisiä oikeuksia ei kyselty.

[Analytiikka](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/features/privacy/analytics.ts) vaatii nimenomaisen dokumenttikohtaisen suostumuksen ja rajaa tapahtumat sekä polut. [Cloudflare-beaconin sovitin](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/features/privacy/cloudflare-beacon.ts) lykkää latausta ja minimoi tunnettujen kuljetusten tietoja. [Palaute-API](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/functions/api/feedback.ts) validoi kentät, rajaa syötteen, tarkistaa Turnstilen ja käyttää sidottuja kyselyparametreja. Keräys pysähtyy, jos säilytyssiivoajan onnistumista osoittava heartbeat puuttuu tai vanhenee. [Säilytystyöntekijä](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/workers/feedback-retention.ts) päivittää heartbeatinsa vasta onnistuneen poiston jälkeen.

[Markdown-renderöinti](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/content/markdown.ts) pakenee raakaa HTML:ää ja rajaa linkkiprotokollat. Riippuvuuslukon 158 ratkaistulla paketilla oli registry.npmjs.org-osoite ja integrity-tiiviste; manifesti ja lock olivat keskenään johdonmukaiset. [Dependabot](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/.github/dependabot.yml) on määritetty viikoittaisille npm-päivityksille. Ajantasaista haavoittuvuustietokantaa ei tässä ajettu, joten raportti ei väitä riippuvuuksia haavoittuvuudettomiksi.

Tässä otoksessa ei vahvistettu P0/P1-tason käyttöoikeuden ohitusta, salaisuuden vuotoa tai yksityisen reseptisisällön noutoa. Rajattu löydöksettömyys ei ole kattava tunkeutumistestin tulos.

## 8. Suorituskyky, SEO ja ylläpito

[Esirenderöinti](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/prerender.ts) sekä [SEO-metatiedot](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/src/SeoMeta.tsx) tuottavat kanonisia osoitteita, kielivaihtoehtoja ja rakenteista dataa. Sivutus ja reittikohtainen JSON hillitsevät alkulataukseen kytkeytyvää koko kirjaston määrää. Näyttö ei kuitenkaan todista hakukonenäkyvyyttä, indeksointiasemaa tai käyttäjämäärää.

[Etusivun kokotarkistin](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/site/scripts/check-home-size.mjs) asettaa gzip-budjetiksi HTML:lle 32 000 ja alkulatauksen JavaScriptille 220 000 tavua. Budjetin tarkistaminen on hyvä regressioportti. Se ei mittaa LCP:tä, INP:tä, CLS:ää, hakudatan hitaalla verkolla latautumista tai kaikkia yksittäisiä reittejä.

Seuraavan suorituskykypäätöksen tulee nojata rajattuun edustavaan mittaukseen: etusivu, resepti, ensimmäinen haku ja kielenvaihto samalla revisiolla mobiilissa sekä hitaalla yhteydellä. Tässä ei tehty uutta Lighthouse-/kenttämittausta eikä päätelty nykyistä nopeutta pelkistä budjeteista. Julkisen sivun verkkolukutyökalun epäonnistuminen ei ole näyttö palvelun käyttökatkosta.

Ylläpidossa tärkeä vahvuus on, että README ja AGENTS erottelevat julkaistun tuotteen, pilotin, luonnokset ja hyväksynnät. Vaikeutta lisää historiallisten raporttien ja erillisten evidenssikerrosten suuri määrä. Käytännöllinen parannus on yhden reseptin julkaisupäätöksen selittävä yhteinen näkymä nykyisistä porteista, jos nykyinen koonti ei sitä jo kata. Ensin käytetään olemassa olevia työkaluja ja yksinkertaistamissuunnitelmaa; uusia rinnakkaisia tilalähteitä ei tarvita.

## 9. Suositeltu etenemisjärjestys ja hyväksymiskriteerit

Tämä on priorisointiehdotus nykyisille rooleille. Se ei varaa toisten haaroja tai käynnistä uutta Codex-työtä.

| Järjestys | Rajattu toimi | Hyväksymisnäyttö | Suhde nykyiseen työhön |
| --- | --- | --- | --- |
| 1 | Käsitellään olemassa oleva Windows-QA-korjaus #1186 nykyisten porttien mukaan. | Saman HEADin vaadittu CI, riippumaton arvio ja korjauksen edellyttämät täsmäkokeet. | Chat 4:n omistajuus säilyy; ei rinnakkaista korjausta. |
| 2 | Korjataan SEC-01 ennen pilotin laajaa aktivointia. | Sama julkinen syöte → sama näkyvä tulos yksityisestä jonosta riippumatta; sisäinen HOLD säilyy. | Oma rajattu pilotin korjaus vasta omistajuuden mukaisessa työjonossa. |
| 3 | Ratkaistaan C-01:n ravintotilan julkinen esitys ja aloitetaan rajattu lähdevelan erä. | Erotellut näyttötilat, versiosidonta ja neljän kielen regressiot; ei keksittyjä lukuja. | Chat 3:n ravinto-/GK-vastuu ja sisältöportit säilyvät. |
| 4 | Liitetään CI-01:n release-contract-testi pakolliseen vakaaseen tarkistukseen. | Tahallisesti rikottu contract estää; tavallinen docs-muutos pysyy kevyenä. | Chat 4:n CI-vastuu, Chat 1:n integraatio. |
| 5 | Viimeistellään reseptikirjan kiintiö-, säilytys- ja informointisopimus. | Raja-/rinnakkaisuuskokeet, täydellinen vertailukattavuus ja käytäntöä vastaava tietosuojateksti. | Pilotin aktivointiin liittyvä valmistelu. |
| 6 | Suljetaan FI-pilotin ja pysyvien lähdeviitteiden näyttövelka. | Todelliset revisioon sidotut päätökset ja toimivat muuttumattomat paikantimet. | Jo olemassa olevien katselmointien jatko. |
| 7 | Tehdään rajattu laite-/moottori- ja suorituskykyvarmennus seuraavan julkaisun yhteydessä. | Nimetyt polut, tarkka SHA, mittaustapa ja havaittu tulos. | Ei kaikkien raskaitten testien toistoa joka dokumentti-PR:lle. |

[PR #1186](https://github.com/ozirix-dev/Reseptit/pull/1186) oli auditointihetkellä Draft, HEAD `ec7fcd2ccd71eed55bf9968ac5913210d4899b7e`. [PR #1187](https://github.com/ozirix-dev/Reseptit/pull/1187) oli Chat 3:n kana-pad-thai-luonnos ja nimenomaisessa Draft/HOLD-tilassa. Tämä auditointi ei muuta kummankaan omistajuutta tai tilaa. [Repo Guard -häiriö #1112](https://github.com/ozirix-dev/Reseptit/issues/1112) ja [analytiikan päätös #1108](https://github.com/ozirix-dev/Reseptit/issues/1108) säilyvät omissa nykyisissä työjonoissaan.

## 10. Varmennusrajat ja toimitustapa

Ennen työtä luettiin tämän revision [Reseptit AGENTS](https://github.com/ozirix-dev/Reseptit/blob/5115220c79ca3c67aecb971d70f003f8e0eba6a8/AGENTS.md) sekä Masterin ohjeet revisiosta `ab69c5e9ac8567c0ddbea3c5b3b026adcb027902`. Varsinaisessa tarkastelussa käytettiin kolmea erillistä vain lukevaa osa-auditointia: sisältö/ravinto, tietoturva/tietosuoja sekä CI/julkaisu. Chat 1 teki arkkitehtuuri-/käyttöliittymäarvion, yhdisti näytön ja tarkisti keskeisten uusien löydösten koodipolut.

Repo Guard OAuth -identiteettiluku palautti tässä auditissa: “OAuth operator is not authorized for this project and operation”. Sitä ei merkitty PASSiksi, uusittu tai tehty toisella identiteetillä. Voimassa oleva AGENTS:n tilapäinen Repo Guard -keskeytysohje sallii valtuutetun GitHub-native-reitin erillisin käyttöoikeuksin. Tämä raportti ei väitä Repo Guardin korjaantuneen.

Toimitus on dokumentaatiomuutos omassa Chat 1 -PR:ssä ja käyttäjän pyytämä erillinen ReportHub-auditointiyhteenveto. Raportin dokumentti-CI tarkistaa toimituksen; se ei vahvista kaikkia auditin asiantuntijapäätelmiä. Sovelluskoodia, reseptejä, hyväksyntärekistereitä, tuotantoasetuksia tai muiden haaroja ei tässä auditissa muuteta.

**Tekemättä tai todentamatta:** uusi koko sovelluksen build ja koko testisarja tässä ympäristössä, paikallinen Supabase/RLS-integraatio, PowerShell-/Windows-QA, tuotannon kirjautuminen ja muuttavat rajapintakokeet, nykyiset WAF-/ympäristöasetukset, palautusharjoitus, kuormitustestaus, ajantasainen dependency-advisory-skannaus, kaikkien ravinto-/GI-alkuperäislähteiden varmennus ja kaikkien kuvien visuaalinen tarkastus. Verkkotuotannon nykytilasta ei anneta tämän perusteella yleistä PASS-lausumaa.

Aktiivinen Windows-polku on ohjeen mukaan `D:\Projects\Products\Reseptit-Active`; vanha `Reseptit`-checkout on LEGACY/read-only. Auditointi ei synkronoinut, resetoinut tai muuten käyttänyt kumpaakaan Windows-työpuuta. Arkistoituja keskusteluja ei käytetty lähteenä.

Raportin käytännöllinen johtopäätös on säilyttää vahva nykyinen build-/julkaisuperusta ja kohdistaa seuraavat rajatut korjaukset näkyvän tiedon luotettavuuteen, yksityisyysrajaan ja pakollisten tarkistusten kattavuuteen. Korkeampi arvosana edellyttää näiden kohtien toteutunutta näyttöä.
