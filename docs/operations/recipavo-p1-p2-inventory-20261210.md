# Recipavo – P1-reseptierän ja P2-haarojen inventaario

- Päivä: 10.12.2026
- Tila: inventaario ja työjono. Ei julkaisu-, ravinto-, käännös- tai poistopäätöstä.
- Kirjoittaja: Claude (Ossin pyynnöstä). Ei Chat-numeroa; Chat 1 säilyttää
  integraatio- ja julkaisuvastuun.
- Peruste: [julkaisusuunnitelma](recipavo-release-polish-20261209.md) luvut 3 ja 5.
- Luettu main: `2dc67dc58c6405c98bd29d4643f84c041c324d35`.
- Lähtöaineisto: [#1150](https://github.com/ozirix-dev/Reseptit/pull/1150)
  (`docs/nutrition/reviews/release-batch-12-ingredient-inputs-2026-12-08.md`
  ja `release-batch-component-calculations-2026-12-08.md`).

## 1. HOLD-tila: #1155 ja #1156

Molemmat ovat yhdistettyjä **suunnitelma**-PR:iä (Snapshot CI v2 ja laajennettu
selain-QA). Julkaisusuunnitelman luku 6 pitää niiden toteutuksen HOLDissa,
eikä HOLDin purusta ole kirjattua päätöstä. Tämä inventaario ei koske niihin.

## 2. P1 – 12 reseptin tila nykyisessä mainissa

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
| `rapeat-tofutikut-seesamidipilla` | draft | null | ei tiedostoja | ei | Pellava + tahini öljysiemenraja; **tahinin kuitu 12,3 vs. 6,8 g/100 g** ratkaisematta |
| `graavisiika-tillilla` | draft | kentät puuttuvat frontmatterista | luonnokset EN/SV/TH, ei katselmointinäyttöä | AI-havainnekuva, WebP versioitu | Raaka kala: siian loisriskikäsittely; semanttinen duplikaattitarkistus kesken; natrium vain syödystä suolasta |
| `ohut-raejuustoleipa` | draft | null | ei tiedostoja | ei | **Ainoa lähde Facebook-julkaisu ja kuvakaappaus**, pysyvä URL puuttuu |
| `lohi-katkaraputaytteiset-paprikat` | draft | null | ei tiedostoja | ei | Facebook-reel on merkitty AI-sisällöksi; täyte vertailuohjeesta; määräsuhteiden toistettavuus HOLD |
| `karjalanpiirakat-riisipuurolla` (raakileet) | draft | null | raakileen frontmatterissa `draft`; kielitiedostot ovat julkaistun version (`published`) eivätkä koske raakiletta | sama `src` kuin julkaistulla versiolla; WebP ei ole Git-puussa (ulkoinen kuvajuuri, ks. README) | **Sama recipe_id on jo julkaistu** tiedostossa `reseptit/leivonnaiset/` (ks. 2.2) |
| `cantuccini-mantelikorput` | draft | null | ei tiedostoja | ei | Saanto (30 kpl toimituksellinen); Marsalan alkoholijäännös |
| `gougeres-juustotuulihatut` | draft | null | ei tiedostoja | ei | Saanto (24 kpl toimituksellinen); Gruyère-tuote |
| `uuniturska-pinaatti-juustokastikkeessa` | draft | null | ei tiedostoja | ei | Kaurasekoite 4 dl ilman massanäyttöä; sulatejuuston tuote; `servings: 5` toimituksellinen |
| `sardiinileipa` | draft | null | ei tiedostoja | ei | Leivän paino ja sardiinien valutettu massa puuttuvat lähteestä; neljä ripausmäärää |

`meta/kaannokset/codex-review-evidence.json` ei sisällä tietueita yhdellekään
erän 11 avoimesta luonnoksesta, joten niiden käännöksillä ei ole kirjattua
riippumatonta katselmointia. Rekisterissä on kolme kielikohtaista tietuetta
tunnisteelle `karjalanpiirakat-riisipuurolla`, mutta ne koskevat julkaistua
versiota (`reseptit/leivonnaiset/`). Niitä ei sovelleta FI-raakileeseen.

### 2.1 Johtopäätös: mikään erän resepti ei ole julkaisuvalmis

Jokaisella 11 luonnoksella on vähintään yksi avoin ravinto/GK-, lähde- tai
käännöseste. Ravintoarvoja ei voi täydentää ilman tuotekohtaisia syötteitä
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

**Ehdotus:** poista raakile erillisessä, rajatussa siivous-PR:ssä. Siirrä sitä
ennen julkaistuun versioon raakileen ainoa lisäsisältö eli GK/julkaisuesteiden
erittely (puuroriisin lajike ja GI-näyttö, voitelun imeytymä, munavoin rajaus)
Muistiinpanoihin. Silloin samalla recipe_id:llä on yksi lähdetiedosto. Ravinto
ja GK pysyvät julkaistussa versiossa näkyvästi puuttuvina. C3 vahvistaa
siirrettävän tekstin ja Chat 1 integroi. Tämä inventaario ei muuta kumpaakaan
tiedostoa.

### 2.3 Seuraavat P1-työt omistajittain

Järjestys etenee pienimmästä riippuvuudesta suurimpaan. Ryhmät voi tehdä
rajattuina PR-erinä, ei yhtä PR:ää per resepti.

1. **Chat 3 (ravinto/GK):** tahinin kuituristiriidan ratkaisu
   tuotekohtaisella pakkausnäytöllä tai Finelin nykyisen julkaisun
   tarkistuksella. Tätä ei voitu tarkistaa tässä ympäristössä, koska
   `fineli.fi` ei ollut verkon sallimissa osoitteissa.
2. **Chat 3:** tuotelukitukset, joilla on jo ehdokas #1150:ssä: Disas
   muikunmäti, Feldt's Blue -turska, Pirkka 16 % kaurasekoite ja John West
   -sardiinit. Vaatii tuotteen käytön vahvistuksen reseptissä ja C2-deltan.
3. **Chat 2 (lähteet):** `ohut-raejuustoleipa` ja
   `lohi-katkaraputaytteiset-paprikat` ovat heikoimmin lähteistetyt.
   Suositus: etsi tunnistetun kirjoittajan julkaistu vastine tai pidä draftina.
4. **Chat 2/3 (ruokaturva):** raakakalareseptit `muikunmati-rieskarullat` ja
   `graavisiika-tillilla` ([#1162](https://github.com/ozirix-dev/Reseptit/pull/1162)
   raakakalainventaario).
5. **Käännökset:** vain kahdella reseptillä on käännösluonnokset. Katselmointi
   kannattaa vasta, kun FI-lähdeversio on lukittu, koska FI-muutos mitätöi
   käännöskatselmoinnin semanttisen hashin.
6. **Chat 4 (kuvat):** yhdeksältä reseptiltä puuttuu kuva. AI-havainnekuvat
   merkitään havainnekuviksi nykyisen kuvapolitiikan mukaan.

### 2.4 Ravintoarvopohja

Projektin tiedostoihin on laadittu täytettävä taulukko
`julkaisuera-12-ravintopohja-20261210.xlsx`. Se ei kulje Gitissä. Siinä on
yksi rivi kutakin 12 reseptin 115 ainesosariviä kohden suoraan
reseptitiedostoista, ja #1150:n tuote-ehdokkaat on merkitty huomioihin.
Pohjassa ei ole ravintoarvoja. Omistaja täyttää tuotteet, EAN:t, punnitukset,
syödyn osuuden ja pakkausarvot. Annoskohtaiset summat lasketaan vasta, kun
reseptin kaikki rivit on täytetty. Täytetty pohja on C3:n laskennan syöte
eikä yksin hyväksy makroja tai GK:ta.

## 3. P2 – suljettujen PR:ien haarat

Kaikki kolme haaraa ovat yhä olemassa (`delete_branch_on_merge` on pois
päältä). Tarkistettu GitHubista 10.12.2026; paikallisia klooneja tai
työpuita ei voitu tarkistaa tästä ympäristöstä (**NOT VERIFIED**).

| PR | Haara / HEAD | Suhde mainiin | Sisältö mainissa? | Suositus |
| --- | --- | --- | --- | --- |
| [#1152](https://github.com/ozirix-dev/Reseptit/pull/1152) (Grok) | `grok/verify-1126-main-combine-20261208` / `d773b65d` | 1 edellä, 133 jäljessä | **Kyllä.** Kaikki viisi muutettua tiedostoa ovat blob-identtisiä mainin kanssa ([#1126](https://github.com/ozirix-dev/Reseptit/pull/1126) yhdistetty) | `MANUAL_REVIEW` → poistettavissa, jos omistaja hyväksyy. Ei menetettävää sisältöä Git-puussa. |
| [#1151](https://github.com/ozirix-dev/Reseptit/pull/1151) (Grok) | `grok/fix-flaky-focus-timeout-20261208` / `ded94f02` | 9 edellä, 127 jäljessä | Osittain. `SiteNavigation.tsx` on identtinen mainin kanssa ([#1165](https://github.com/ozirix-dev/Reseptit/pull/1165)). `RecipeBookDialog.tsx`:n reclaim ja viisi testiä eivät ole mainissa; ne hylättiin tarkoituksella epävakaina, ja [#1167](https://github.com/ozirix-dev/Reseptit/pull/1167) korjasi juurisyyn toisin | `KEEP`, kunnes omistaja hyväksyy. Uniikki, tietoisesti hylätty koodi. Grokin haara on lepotilassa, eikä sitä muuteta ilman kirjoittajan siirtoa. |
| [#1159](https://github.com/ozirix-dev/Reseptit/pull/1159) (Claude) | `claude/1151-focus-diag-1796803351` / `d048f61e` | 10 edellä, 127 jäljessä | Sisältää #1151:n kaikki commitit ja yhden väliaikaisen diagnostiikkacommitin ("not for merge") | `MANUAL_REVIEW` → poistettavissa, jos omistaja hyväksyy. Ainoa uniikki sisältö on väliaikainen lokitus, ja #1151:n haara säilyttää muun. |

Avoimia PR:iä on yksi ([#1175](https://github.com/ozirix-dev/Reseptit/pull/1175),
silakkarullat). Se ei koske näitä haaroja eikä erän 12 reseptiä.

**Päivitys 10.12.2026:** omistaja hyväksyi #1152:n ja #1159:n haarojen
poiston. HEADit tarkistettiin ennen poistoa (`d773b65d`, `d048f61e`, ei
avoimia PR:iä). Tämän työympäristön GitHub-yhteys kuitenkin esti poiston
(HTTP 403), eikä estoa kierretty. Haarat ovat yhä olemassa. Omistaja voi
poistaa ne suljetun PR:n "Delete branch" -painikkeella. #1151:n haara säilyy.

## 4. Mitä tämä ei tee

- Ei resepti-, käännös-, kuva-, CI- eikä sovellusmuutoksia.
- Ei ravinto- tai GK-arvoja, ei julkaisua, ei haarojen poistoa.
- Ei P0 Windows-QA:ta (vaatii omistajan koneen) eikä #1155/#1156-toteutusta.
