# Recipavo – P1-reseptierän ja P2-haarojen inventaario

- Päivä: 10.12.2026
- Tila: inventaario ja työjono. Ei julkaisu-, ravinto-, käännös- tai poistopäätöstä.
- Kirjoittaja: Claude (Ossin pyynnöstä). Ei Chat-numeroa; Chat 1 säilyttää
  integraatio- ja julkaisuvastuun.
- Peruste: [julkaisusuunnitelma](recipavo-release-polish-20261209.md) luvut 3 ja 5.
- Alkuperäinen inventaariopohja `2dc67dc58c6405c98bd29d4643f84c041c324d35`.
- Täydennysten tarkistuspohja `91327756db04a8c244e6c4bcda1619e0868e04fa`.
- Lähtöaineisto: [#1150](https://github.com/ozirix-dev/Reseptit/pull/1150)
  (`docs/nutrition/reviews/release-batch-12-ingredient-inputs-2026-12-08.md`
  ja `release-batch-component-calculations-2026-12-08.md`).

## 1. HOLD-tila: #1155 ja #1156

Molemmat ovat yhdistettyjä **suunnitelma**-PR:iä (Snapshot CI v2 ja laajennettu
selain-QA). Julkaisusuunnitelman luku 6 pitää niiden toteutuksen HOLDissa,
eikä HOLDin purusta ole kirjattua päätöstä. Tämä inventaario ei koske niihin.

## 2. P1 – 12 FI-luonnostiedostoa ja 11 uutta reseptikohdetta

Taulukossa on 12 FI-luonnostiedostoa. Niistä 11 on uusia reseptikohteita.
Karjalanpiirakan rinnakkaisraakileella on sama tunniste kuin jo julkaistulla
reseptillä, ja se käsitellään erikseen kohdassa 2.2.

Kaikki kolme lähde-PR:ää ([#1143](https://github.com/ozirix-dev/Reseptit/pull/1143),
[#1144](https://github.com/ozirix-dev/Reseptit/pull/1144),
[#1146](https://github.com/ozirix-dev/Reseptit/pull/1146)) on yhdistetty.

**Blob-vertailu #1150:n auditointiin:** 11/12 reseptitiedoston blob-SHA on
mainissa sama kuin #1150:n lähdeblob-taulukossa, joten sen ainesosainventaario
on niiltä osin edelleen voimassa. Poikkeus on
`reseptit/raakileet/karjalanpiirakat-riisipuurolla.md`
(`3f4e7ad0…` → `2528ba12…`): muutos lisää `image`-frontmatterin, AI-kuvamerkinnän
ja siirtää GK/julkaisuesteet omaksi otsikokseen. Ainesosat, määrät ja `servings`
eivät muuttuneet, joten #1150:n inventaariorivi pätee sisällöltään.

Lyhenteet: **Rav** = neljä makrokenttää ja GK, **Käänn** = EN/SV/TH,
**Kuva** = `image`-frontmatter ja WebP Git-puussa.

| recipe_id | Tila | Rav | Käänn | Kuva | Lähde- ja turvallisuusesteet (reseptitiedostosta) |
| --- | --- | --- | --- | --- | --- |
| `muikunmati-rieskarullat` | draft | kentät puuttuvat frontmatterista | luonnokset EN/SV/TH, ei katselmointinäyttöä | AI-havainnekuva, WebP versioitu | Raakamäti: loisriski ja listeria tuotekohtaisesti; valmistuslähteiden ja saannon varmennus |
| `simit-seesamirinkelit` | draft | null | ei tiedostoja | ei | Seesamin syötävä määrä ja öljysiemenraja (155 g on tarjolla oleva enimmäismäärä); pekmezin tuote |
| `rapeat-lohikroketit-airfryerissa` | draft | null | ei tiedostoja | ei | Facebook-reel vain inspiraatio, vastaavuus HOLD; varsinaiset lähteet tunnistetuilta kirjoittajilta |
| `rapeat-tofutikut-seesamidipilla` | draft | null | ei tiedostoja | ei | Pellava + tahini öljysiemenraja; tahinin tuotekohtainen kuituarvo ja syöty dippimäärä avoinna. Finelin FIBC ja FIBT on erotettu kohdassa 2.3 |
| `graavisiika-tillilla` | draft | kentät puuttuvat frontmatterista | luonnokset EN/SV/TH, ei katselmointinäyttöä | AI-havainnekuva, WebP versioitu | Raaka kala: siian loisriskikäsittely; semanttinen duplikaattitarkistus kesken; natrium vain syödystä suolasta |
| `ohut-raejuustoleipa` | draft | null | ei tiedostoja | ei | Alkuperäinen aineisto on Facebook-julkaisu ja kuvakaappaus. Pysyvä linkki puuttuu. Kaksi varmennettua menetelmävertailua, ks. 2.3. |
| `lohi-katkaraputaytteiset-paprikat` | draft | null | ei tiedostoja | ei | Facebook-reel on merkitty AI-sisällöksi; täyte vertailuohjeesta; määräsuhteiden toistettavuus HOLD |
| `karjalanpiirakat-riisipuurolla` (raakileet) | draft | null | raakileen frontmatterissa `draft`; kielitiedostot ovat julkaistun version (`published`) eivätkä koske raakiletta | sama `src` kuin julkaistulla versiolla; WebP ei ole Git-puussa (ulkoinen kuvajuuri, ks. README) | **Sama recipe_id on jo julkaistu** tiedostossa `reseptit/leivonnaiset/` (ks. 2.2) |
| `cantuccini-mantelikorput` | draft | null | ei tiedostoja | ei | Saanto (30 kpl toimituksellinen); Marsalan alkoholijäännös |
| `gougeres-juustotuulihatut` | draft | null | ei tiedostoja | ei | Saanto (24 kpl toimituksellinen); Gruyère-tuote |
| `uuniturska-pinaatti-juustokastikkeessa` | draft | null | ei tiedostoja | ei | Kaurasekoite 4 dl ilman massanäyttöä; sulatejuuston tuote; `servings: 5` toimituksellinen |
| `sardiinileipa` | draft | null | ei tiedostoja | ei | Leivän paino ja sardiinien valutettu massa puuttuvat lähteestä; neljä ripausmäärää |

`meta/kaannokset/codex-review-evidence.json` ei sisällä tietueita yhdellekään
erän 11 uudesta reseptikohteesta, joten niiden käännöksillä ei ole kirjattua
riippumatonta katselmointia. Rekisterissä on kolme kielikohtaista tietuetta
tunnisteelle `karjalanpiirakat-riisipuurolla`, mutta ne koskevat julkaistua
versiota (`reseptit/leivonnaiset/`). Niitä ei sovelleta FI-raakileeseen.

### 2.1 Uusien reseptikohteiden julkaisuesteet

Jokaisella 11 uudella reseptikohteella on vähintään yksi avoin ravinto/GK-,
lähde- tai käännöseste. Ravintoarvoja ei voi täydentää ilman tuotekohtaisia syötteitä
ja punnittuja saantoja (#1150:n menettely, kohdat 1–6). Tässä työssä ei
keksitty arvoja.

### 2.2 Havainto: karjalanpiirakoiden kaksi tiedostoa

`reseptit/leivonnaiset/karjalanpiirakat-riisipuurolla.md` on `published`
(EN/SV/TH julkaistu, käännöskatselmointi kirjattu), ja
`reseptit/raakileet/karjalanpiirakat-riisipuurolla.md` on saman recipe_id:n
draft. Raakileversio sisältää julkaistua tarkemman GK/julkaisuesteosion.
Julkaistussa versiossa ravinto ja GK on näkyvästi merkitty puuttuviksi.
[#1161](https://github.com/ozirix-dev/Reseptit/pull/1161) poisti
karjalanpiirakan julkaisuerästä 2.

**Rinnakkaisraakile säilytetään.** [Raakileen tutkimusmuistiossa](https://github.com/ozirix-dev/Reseptit/pull/1176#issuecomment-7593748870)
puuroriisi ja valmistustapa sidotaan soveltuvaan GI-näyttöön. Ruis- ja
vehnäkuoren GI vaatii vastaavan tuotteen näyttöä. Mahdollisessa laskennassa
huomioidaan täysmaidon hiilihydraatit ja pintavoin todellinen määrä.
Munavoin erillisyys on jo julkaistun reseptin annostuksessa ja muistiinpanoissa.
Ravinto- ja GK-luvut jäävät avoimiksi. Julkaistun FI-reseptin mahdollinen
myöhempi merkitysmuutos edellyttää EN-, SV- ja TH-käännösten uudelleentarkistusta
projektin käännösohjeen mukaisesti. Raakile ja julkaistu tiedosto ovat
molemmat tämän inventaarion lähteitä.

### 2.3 Reseptikohtainen lähdenäyttö

[Revisioon sidottu lähdekuitti](https://github.com/ozirix-dev/Reseptit/pull/1176#issuecomment-7593479208)
kokoaa lähteet 11 uudelle reseptikohteelle. Uuniturskan kalatuote on
[täsmennetty erillisessä kuitissa](https://github.com/ozirix-dev/Reseptit/pull/1176#issuecomment-7593873665).
Ravinto- ja GK-HOLDit sekä nykyiset ruokaturva- ja käyttörajaehdot säilyvät.

| Resepti ja FI-blob | Varmennettu lähdetieto | Vielä tarvittava näyttö |
| --- | --- | --- |
| Tofutikut, `09a54f2` | Fineli 11087:n 74 tekijän CSV erottaa FIBC 12,3 ja FIBT 6,8 g/100 g. 55 tekijän versiossa on FIBC 12,3. | Käytetty tahini, etiketti, 2 rkl:n massa ja dipin syöty osuus. Pellavan yhteiskäyttö ja yhteisen tietueen vaikutukset arvioidaan erikseen. |
| Muikunmäti-rieskarullat, `b3f9e4d` | Disasin pastöroitu tuote `6405405770000` ja pakaste `6405405774008` ovat eri tuotteita. | Käytetyn pakasteen EAN tai etiketti, käyttövalmius, sulatusohje ja syötävä massa. |
| Sardiinileipä, `c3848c1` | Saman EANin `5000171002808` suomalainen tuotesivu ilmoittaa arvot myyntihetkellä ja brittitukku valutetulle tuotteelle. | Käytetty pakkaus ja sen laskentaperuste sekä valutetun kalan ja mukaan jäävän öljyn määrät. |
| Uuniturska, `a8e5831` | Kalaasin ohjeessa on 800 g turskan seläkettä. Feldt's `7392497002111` on pyrstöfilee ja selkäfilee-ehdokas on `7392497002234`. Ohjeessa on 2 × 2 dl Pirkka 16 % kaurasekoitetta. Vastaavan tuotteen EAN on `6410405178800` ja verkkotaulukon energiayksiköt ovat ristiriidassa. | Käytetty kala ja kaurasekoite etiketteineen, kalan 800 g:n punnituspiste suhteessa sulatukseen ja valutukseen, kalan syötävä saanto sekä 4 dl:n tuotekohtainen massa. Sulatejuuston tuotetieto jää avoimeksi. |
| Simit, `0bb41d7` | Kahdeksan rinkelin ohjeessa 155 g seesamia mitataan lautaselle. Täydellä tartunnalla erän teoreettinen keskiarvo olisi 19,375 g/kpl. | Pintaan tarttuva seesami ja kappalevaihtelu, käytetyn rypälepekmezin etiketti ja pintaan jäävä määrä. |
| Gougères, `d64f39e` | Lebovitzin ohjeessa on 90 g raastettua juustoa ja Gruyère on yksi vaihtoehto. Erillinen 24–30 kpl:n sovitus käyttää eri alkupaistoa. | Käytetyn juuston pakkaus, munien syötävä massa sekä toteutunut kappalesaanto ja kypsän erän syötävä massa. |
| Raejuustoleipä, `641246e` | [Lähdevertailu](#231-ohuen-raejuustoleivän-paisto-ja-saanto) tukee yhden levyn menetelmää. Kahdessa erillisessä ohjeessa parmesaani sekoitetaan taikinaan. | Alkuperäisen ohjeen pysyvä osoite tai vastaava yhtenäinen näyttö. Luonnoksen levykoko, parmesaanimäärä ja syötävä saanto ovat avoimia. |
| Lohi-katkarapupaprikat, `e7c4905` | [Lähdevertailu](../reviews/new-recipes/lohi-katkaraputaytteiset-paprikat-paisto-ja-saanto-2026-12-12.md) vahvistaa Kellyn alkuperäisestä ohjeesta kuuden puolikkaan jaon eri täytteellä. Fit and Healthier tukee kermamääriä ja alustavaa paistoa, mutta sen puolikasmäärä on ristiriitainen. | Luonnoksen täsmäkoostumuksen paisto ja syötävä saanto sekä mahdollisen erillisvuoan tarve ja kypsyminen. |
| Graavisiika, `3d26ab8` | 500 g ja noin vuorokauden kylmägraavaus saavat lähdetukea. | Käytetyn fileen alkuperä, raakakäyttö- ja säilytystieto sekä varmennettu loisjäädytys tai dokumentoitu poikkeus. |
| Cantuccini, `3cfdf66` | Catese tukee noin 30 kappaleen tavoitetta, 10 g Marsalaa taikinaan ja kahta paistoa. | Toteutunut kappalemäärä ja syötävä saanto, muna ja voitelu, käytetty Marsala sekä alkoholijäännöksen rajaus laskentaan. |
| Lohikroketit, `18fbf5f` | Paula Deenin 14,75 oz tarkoittaa pakkauksen nimellismassaa. Ohje tukee kahden pihvin paistamista kerralla ja 5 + 5 minuutin paistoa. | Valutettu lohimassa, muna, käytetty korppujauho ja suihkeöljy. FI:n lämpö ja kokonaisaika ovat toimituksellisia sovituksia. |

#### 2.3.1 Ohuen raejuustoleivän paisto ja saanto

Lähteet tarkistettu 12.12.2026. [FI-luonnos](../../reseptit/leivonnaiset/ohut-raejuustoleipa.md)
(`641246ec974662a780f1f994f6031eb0f59d4e69`) kuvaa yhden leipälevyn,
200 g raejuustoa, kaksi munaa ja ripauksen parmesaania. Paisto on
200 °C:ssa 20–25 minuuttia. Levyn mittaa ja kypsän levyn massaa ei tiedetä.

| Julkaistu vertailu | Määrät, levitys ja paisto | Lähteen ilmoittama saanto |
| --- | --- | --- |
| [Mari Harjula, Maku](https://www.meillakotona.fi/reseptit/raejuustorieska) | 200 g pehmeää raejuustoa ja 2 munaa. Öljytyllä leivinpaperilla noin 25 × 35 cm:n levy. Paisto 180 °C:ssa 20–30 min. Taikinassa ei ole parmesaania. | Yksi levy rullataan täytteen kanssa ja leikataan kahdeksi annokseksi. |
| [Marc Winer](https://marcwiner.com/flatbread-au-cottage-cheese/) | 200 g raejuustoa ja 2 munaa. Vuoan pohja 16 × 24 cm. Paisto 200 °C:ssa noin 30–35 min. Taikinassa ei ole parmesaania. | Reseptikortti ilmoittaa kaksi pientä leipää. |
| [Elysia Cartlidge, Haute &amp; Healthy Living](https://www.hauteandhealthyliving.com/cottage-cheese-flatbread/) | 1 cup raejuustoa ennen valuttamista, 2 isoa munaa ja 2 rkl raastettua parmesaania taikinaan. Noin ½ tuuman paksuinen levy 9 × 13 tuuman pellillä. Paisto 350 °F:ssa (noin 175 °C) 30–40 min. | Paisto-ohjeessa yksi levy. Kypsän levyn massaa ei ilmoiteta. |
| [Kristen McCaffrey, Slender Kitchen](https://www.slenderkitchen.com/recipe/cottage-cheese-flatbread) | 1 cup raejuustoa, 2 munaa ja haluttaessa 3 rkl parmesaania taikinaan. Tasainen levy 9 × 13 tuuman pellillä. Paisto 350 °F:ssa (noin 175 °C) 30–40 min, kirjoittajan mukaan noin 35 min hänen uunissaan. | Yksi levy ja neljä annosta. Kypsän levyn massaa ei ilmoiteta. |

Harjula tukee 200 g:n ja kahden munan levittämistä ohueksi levyksi. Winer
tukee samaa pohjaa ja 200 °C:n lämpöä, mutta ilmoittaa pidemmän paiston.
Parmesaanivertailut tukevat juuston sekoittamista taikinaan omilla
määrillään ja paistoillaan. Näistä ohjeista ei saa yhtenäistä perustetta
luonnoksen 200 °C:n ja 20–25 minuutin yhdistelmälle, levymitalle ja
parmesaanimäärälle.

Alkuperäisen carnivorekaken Facebook-julkaisun pysyvää osoitetta ei saatu
varmennettua hakemalla tekijää ja julkaisun otsikkoa. Julkaisua varten
tarvitaan alkuperäinen lähde tai yhtenäinen näyttö samalla
aineskoostumuksella, levityksellä ja paistolla. Jos syötävä saanto
dokumentoidaan punnitsemalla, kirjaa käytetyt tuotteet, munien syötävä massa,
parmesaanin massa, levyn mitat, paistoaika, jäähtyneen levyn syötävä massa
ja todellinen annosjako. Vertailuohjeiden annosmäärät kuvaavat niiden omaa
annosjakoa. FI-luonnos ja sen julkaisuesteet säilyvät.

### 2.4 Seuraavat P1-työt omistajittain

Järjestys etenee pienimmästä riippuvuudesta suurimpaan. Ryhmät voi tehdä
rajattuina PR-erinä, ei yhtä PR:ää per resepti.

1. **Chat 3 (ravinto/GK):** varmista käytetyn tahinin tuotekohtainen
   pakkausnäyttö ja syöty määrä. Käsittele Finelin FIBC ja FIBT erillään.
2. **Chat 3:** varmista Disas-muikunmäti, Feldt's Blue -selkäfilee,
   Pirkka 16 % kaurasekoite ja John West -sardiinit käytettyjen pakkausten
   ja syötävien määrien perusteella. Toimita C2:lle vain muuttunut näyttö.
3. **Chat 2 (lähteet):** raejuustoleivän kirjallinen vertailu on kohdassa
   2.3.1 ja lohi-katkarapupaprikoiden vertailu lähdemuistiossa (ks. kohta 2.3).
   Raejuustoleivältä puuttuu alkuperäinen lähde tai yhtenäinen paisto- ja
   saantonäyttö. Paprikoilta puuttuu luonnoksen täsmäversion paisto- ja
   saantonäyttö. Reseptit pysyvät luonnoksina avoimien esteiden ajan.
4. **Chat 2/3 (ruokaturva):** raakakalareseptit `muikunmati-rieskarullat` ja
   `graavisiika-tillilla` ([#1162](https://github.com/ozirix-dev/Reseptit/pull/1162)
   raakakalainventaario).
5. **Käännökset:** vain kahdella reseptillä on käännösluonnokset. Katselmointi
   kannattaa vasta, kun FI-lähdeversio on lukittu, koska FI-muutos mitätöi
   käännöskatselmoinnin semanttisen hashin.
6. **Chat 4 (kuvat):** yhdeksältä reseptiltä puuttuu kuva. AI-havainnekuvat
   merkitään havainnekuviksi nykyisen kuvapolitiikan mukaan.

### 2.5 Ravintoarvopohja

Projektin tiedostoihin on laadittu täytettävä taulukko
`julkaisuera-12-ravintopohja-20261210.xlsx`. Se ei kulje Gitissä. Siinä on
yksi rivi kutakin 12 FI-luonnostiedoston 115 ainesosariviä kohden
suoraan reseptitiedostoista, ja #1150:n tuote-ehdokkaat on merkitty huomioihin.
Pohjassa ei ole ravintoarvoja. Omistaja täyttää tuotteet, EAN:t, punnitukset,
syödyn osuuden ja pakkausarvot. Annoskohtaiset summat lasketaan vasta, kun
reseptin kaikki rivit on täytetty. Täytetty pohja on C3:n laskennan syöte
eikä yksin hyväksy makroja tai GK:ta.

## 3. P2 – suljettujen PR:ien haarat

Kaikki kolme haaraa ovat yhä olemassa. GitHub-vertailu on sidottu
yllä nimettyyn tarkistuspohjaan. [Paikallisen inventaarion kuitti](https://github.com/ozirix-dev/Reseptit/pull/1176#issuecomment-7593479208)
kirjaa työpuut ja niiden avoimet säilytystarkistukset.

| PR | Haara / HEAD | Suhde mainiin | Sisältö mainissa? | Suositus |
| --- | --- | --- | --- | --- |
| [#1152](https://github.com/ozirix-dev/Reseptit/pull/1152) (Grok) | `grok/verify-1126-main-combine-20261208` / `d773b65d` | 1 edellä, 137 jäljessä | **Kyllä.** Kaikki viisi muutettua tiedostoa ovat blob-identtisiä mainin kanssa ([#1126](https://github.com/ozirix-dev/Reseptit/pull/1126) yhdistetty) | `KEEP`. Viisi muutettua Git-tiedostoa täsmäävät mainiin. Rekisteröity työpuu on säilytystarkistuksen piirissä. |
| [#1151](https://github.com/ozirix-dev/Reseptit/pull/1151) (Grok) | `grok/fix-flaky-focus-timeout-20261208` / `ded94f02` | 9 edellä, 131 jäljessä | Osittain. `SiteNavigation.tsx` on identtinen mainin kanssa ([#1165](https://github.com/ozirix-dev/Reseptit/pull/1165)). `RecipeBookDialog.tsx`:n reclaim ja viisi testiä eivät ole mainissa; ne hylättiin tarkoituksella epävakaina, ja [#1167](https://github.com/ozirix-dev/Reseptit/pull/1167) korjasi juurisyyn toisin | `KEEP`. Ainutkertainen, tietoisesti hylätty koodi sekä erikseen tarkistettava paikallinen työpuu. Grokin vuoro säilyy. |
| [#1159](https://github.com/ozirix-dev/Reseptit/pull/1159) (Claude) | `claude/1151-focus-diag-1796803351` / `d048f61e` | 10 edellä, 131 jäljessä | Sisältää #1151:n kaikki commitit ja yhden väliaikaisen diagnostiikkacommitin ("not for merge") | `KEEP`. Paikallista työpuumerkintää ei löytynyt tarkistetusta yhteisestä Git-reposta. Uniikki muutos on väliaikainen lokitus. |

[Silakkarullat #1175](https://github.com/ozirix-dev/Reseptit/pull/1175) on
yhdistetty tarkistuspohjaan. Inventaario #1176 jatkaa Draftina.

**Poistohistoria 10.12.2026.** Aiemman inventaariokirjauksen mukaan omistaja
hyväksyi #1152:n ja #1159:n poistoyrityksen. GitHub esti sen HTTP 403:lla,
ja molemmat haarat ovat edelleen olemassa. Kolmen haaran nykyinen tila on KEEP. Mahdollinen erillinen siivous käyttää
[työpuun elinkaariohjetta](../worktree-lifecycle.md) ja edellyttää ajantasaista
omistajuus- ja poistokelpoisuusnäyttöä sekä soveltuvaa hyväksyntää.

## 4. Mitä tämä ei tee

- Ei resepti-, käännös-, kuva-, CI- eikä sovellusmuutoksia.
- Ei ravinto- tai GK-arvoja, ei julkaisua, ei haarojen poistoa.
- Ei P0 Windows-QA:ta (vaatii omistajan koneen) eikä #1155/#1156-toteutusta.
