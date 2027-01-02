# Recipavo – yhteinen QA (PR #1079)

Käytä **repon juuren** `recipavo-qa-recipe-book.ps1`-käynnistintä. Se kutsuu olemassa olevia, repon versionhallinnassa olevia testejä; se ei perusta uutta testijärjestelmää. Käyttö on sama ChatGPT:lle ja Codexille. Älä aja samaa hyväksyttyä testiä uudelleen ilman regressioriskiä tai uutta HEADia.

```powershell
pwsh ./recipavo-qa-recipe-book.ps1 -List
pwsh ./recipavo-qa-recipe-book.ps1 -Task pages-runtime -ExpectedHead (git rev-parse HEAD)
pwsh ./recipavo-qa-recipe-book.ps1 -Task editorial -ExpectedHead (git rev-parse HEAD)
pwsh ./recipavo-qa-recipe-book.ps1 -Task pagination -CheckOnly -ExpectedHead (git rev-parse HEAD)
```

| Valitsin | Olemassa oleva runner | Tarkoitus |
| --- | --- | --- |
| `native-zoom` | `recipavo-qa-native-brave.ps1` | Brave 200 % / browserFlow |
| `pagination` | `recipavo-qa-pagination.ps1` | 101 reseptiä + 101 ehdotusta, siivous |
| `editorial` | `recipavo-qa-editorial.ps1` | 101 toimitusehdotusta, kolme päätöstä, roolin peruutus |
| `pages-runtime` | `recipavo-qa-pages-runtime.ps1` | Aito paikallinen Pages/Supabase-runtime (HOLD kunnes PASS) |

Valitse selaimen kieli ennen ajoa muuttujalla `$env:RECIPAVO_QA_LOCALE = "th"`.
Sallitut arvot ovat `fi` (oletus), `en`, `sv` ja `th`. Aja jokaiselle kielelle
`native-zoom`, `pagination` ja `editorial` peräkkäin. Tarkista kunkin lapsiraportin
`locale`, `head` ja siivoustulos ennen seuraavaa ajoa. Toimituskokeessa
`revokedSession` kertoo, estyivätkö jonon kaikki kolme lukutapaa ja päätöksenteko vanhassa istunnossa
ja poistuiko jono näkymästä päivityksen jälkeen. `pages-runtime` tarkistaa yhteisen
rajapinnan. Selaintestit käyttävät vahvistettuja testitilejä. Tarkista ensirekisteröinti
ja palaavan käyttäjän viesti erikseen. Erillisessä paikallisessa Supabase-ajossa
`SUPABASE_WORKDIR` osoittaa testiprojektin juureen. Käytä samaa asetusta
kaikissa vaiheissa ja palauta muuttujat ajon jälkeen.

**Ympäristö:** nykyinen paikallinen Supabase (API 127.0.0.1:58521), Mailpit (58524), selainpreview (4173), Brave, Node.js ja Playwright. Käytä esimerkiksi Node.js 24 LTS:ää. Node.js 22 -sarjan vähimmäisversio on 22.18.0, koska `recipe-book-qa-locale.cjs` lataa TypeScript-tiedostot suoraan. Pages-testi käyttää myös Wrangleria (4174) ja paikallista `site/dist`-rakennetta. Runnerit tekevät omat tiukemmat ympäristötarkistuksensa. `-CheckOnly` tarkistaa vain repon HEADin ja käynnistimen olemassaolon; se ei ole täydellinen palvelutarkistus.

**Testiaineisto:** synteettiset yksityiset käyttäjät ja reseptit; runnerien `finally`-siivous. Tarkista raportin `cleanup` ja `editorGrantCleanup` ennen uusintaa. Jos siivous epäonnistuu, älä käynnistä testiä uudelleen ennen jäännöstietojen selvittämistä. Älä käytä tuotantoavaimia tai nollaa DB:tä.

**Raportit:** `qa-results` (paikallinen, ei commitoida). Yhteinen käynnistin tallentaa HEADiin sidotun JSON-yhteenvedon ja tulostaa sen SHA-256:n. Runnerin omat yksityiskohtaiset JSON-raportit säilyvät. Aiemmat GitHubin hyväksyntäkuitit pysyvät voimassa omille HEAD-versioilleen. Raportti ei yksin ole riippumaton hyväksyntä.

**Paikalliset viiteskriptit:** `qa-results/reference` ei ole repon kanoninen testilähde. Sen sisältö voi olla konekohtainen ja keskeneräinen. Inventoi lukemalla:
```powershell
Get-ChildItem ./qa-results/reference -File -ErrorAction SilentlyContinue |
  Select-Object Name,Length,LastWriteTime
```
Vertaa löytyviä tiedostoja repon testeihin ja siirrä vain katselmoidut, toimivat, turvallisesti siivoavat testit repon nykyiseen testirakenteeseen. Älä suorita `editorial-pagination.cjs`-luonnosta: aiemmin tarkastettu versio jättää fixturet ja toimitusroolin siivoamatta. Tämän työistunnon GitHub-työkalut eivät pääse suoraan Windows-koneen `qa-results/reference`-hakemistoon; **täydellistä paikallista inventaariota ei ole vielä varmennettu**.

**Työnjako:** yksi QA-operaattori kerrallaan, yksi valtuutettu kirjoittaja per PR-haara, riippumaton katselmointi sekä ChatGPT:n koordinoima omistajan valtuuttama merge/julkaisu. PR #1079 pysyy Draft/HOLD kunnes Pages-runtime ja kaikki pakolliset portit ovat PASS.

## Paikallisesta ZIP-inventaariosta (2026-12-01)

Käyttäjän toimittamasta `recipavo-qa-scripts(4).zip`-paketista löytyi ennestään käytössä oleva `recipavo-qa.ps1` (`status/pages/browser/integration/all`), lisäksi `recipavo-qa-run.ps1`, `recipavo-qa-publish.ps1` ja `recipavo-qa-sql.ps1`. Ne ovat eri QA-työnkulku kuin reseptikirjan uusi valitsin; siksi uusi valitsin nimettiin `recipavo-qa-recipe-book.ps1`:ksi eikä vanhaa juurikäynnistintä ylikirjoiteta. Vanhoja paikallisia skriptejä ei ole vielä versioitu tästä ZIPistä; niiden PR-/ympäristösidonnaisuus on katselmoitava ennen mahdollista siirtoa.

`reference/editorial-pagination.cjs` on keskeneräinen ja jättää kirjoituksia/roolimyöntöjä ilman siivousta; älä aja. `reference/brave-native200.cjs` ja `reference/recipe-book-native200.playwright.js` ovat vanhoja kokeita, eivät korvaa repon hyväksyttyä native-zoom-runneria. ZIP sisältää myös kokonaisen `reference/brave-qa-profile`-selainprofiilin (eväste-, kirjautumis- ja historiatietokantoja), jota **ei saa commitoida tai levittää**. `reference/qa-environment.json` sisältää vanhan HEADin ja konekohtaisia polkuja; se on historiallista näyttöä, ei yhteinen konfiguraatio.

## Paikallinen QA-käynnistin (#1081)

Aja repon juuresta PowerShell 7:llä puhtaassa, erillisessä QA-kopiossa. Asenna ensin
`site`-hakemiston lukitustiedoston mukaiset riippuvuudet komennolla `npm ci`.
Paikallinen käynnistin tarkistaa Git-juuren, originin, HEADin ja työpuun. Se ei kirjoita GitHubiin.

```powershell
pwsh -NoProfile -File ./recipavo-qa-local.ps1 -RepoPath (Get-Location).Path -ExpectedHead (git rev-parse HEAD) -Task pages-safety
```

| Valitsin | Tarkistus |
| --- | --- |
| `status` | Git-juuri, origin, tarkka HEAD ja puhdas työkopio |
| `pages-safety` | Pages Functionin fail-closed-testit synteettisillä syötteillä |
| `pages` | Nykyinen Pages-runtime-runner, joka tarvitsee revision mukaisen `site/dist`-koonnin sekä paikallisen Supabasen ja Wranglerin |
| `integration` | Nykyinen reseptikirjan editorial-runner |
| `browser` | Nykyinen reseptikirjan pagination-runner |
| `nutrition` | `test:nutrition` |
| `glycemic` | GK-aineiston valmistelu ja `test:glycemic`. `-ImageRoot` tarvitaan manifestilla varmennetuille kuville. Generoidut koontitiedostot päivittyvät QA-kopiossa |
| `all` | Kaikki kuusi testiä sarjassa. Ensimmäinen FAIL tai BLOCKED pysäyttää ajon |

`integration` ja `browser` käyttävät paikallista Supabasea, Mailpitia ja
Brave-esikatselua. Tarkka HEAD tarkistetaan esikatselun
`/data/recipe-book-corpus.json`-vastauksesta ennen testiä ja sen jälkeen.
Aja QA-koonti `site`-hakemistossa komennolla `npm run build:qa`. Käytä
paikallisia reseptikirjan asetuksia, `VITE_RECIPAVO_BOOK_LOCAL_TEST=true`
ja koonnin koko HEADia arvossa `RECIPAVO_BOOK_RELEASE_SHA`. Komento tarkistaa puhtaan työpuun ja HEADin ennen tavallista koontia
ja sen jälkeen. Sama ajo tallentaa HEADin ja HTML-, JavaScript-, CSS- sekä korpustiivisteet
`site/dist.recipavo-qa-build.json`-tiedostoon jakeluhakemiston viereen.
Selaimen lataamat vastaukset verrataan näihin tiivisteisiin. Älä korvaa
yksittäisiä tiedostoja tai siirrä vain korpusta eri koonnista.
Nykyiset runtime-runnerit hoitavat synteettisten testitietojen siivouksen.

Oletusajo tallentaa kuitin omaan tilapäishakemistoon. Anna tarvittaessa
`-PrNumber <numero>`, jolloin avoin oikean repon PR ja sen tarkka HEAD
varmistetaan ennen testausta ja sen jälkeen. `-WhatIf` pysähtyy lukutilan
esitarkastukseen: CHECKED, valitut testit NOT_RUN. Vanhaksi jäänyt `-Publish`
valitsin estetään ennen testien käynnistystä
(`QA_PUBLICATION_REQUIRES_AUTHORIZED_GITHUB_HANDOFF`); se ei kutsu poistettua
Repo Guardia eikä uutta automaattista kirjoitusreittiä.

Käytä ajoa ilman `-Publish`. Valtuutettu toimija voi kirjata redaktoidun
PASS-yhteenvedon olemassa olevaan PR:ään tai issueen #1081 tavallisella
GitHub-yhteydellä, kun PR:n nykyinen HEAD ja kuitin SHA-256 on tarkistettu.
Älä lähetä raakalokeja tai yksityisiä lapsiraportteja. Epäselvän kirjoitusvasteen
jälkeen tarkista etätila ennen mahdollista uutta kirjoitusta; QA-kuitti ei
ole riippumaton review, merge- tai tuotantolupa.

Windows-CI testaa paikalliset kuitit, vanhan julkaisuvalitsimen eston,
väärän HEADin, väärän PR:n ja esikatselun revision vaihtumisen ilman
selaimen käyttäjäprofiilia tai paikallisia palveluja.

### Ajokohtainen runtime-kuitti ja natiivi Brave

Runtime-lapsi saa käynnistimeltä ajotunnisteen ja yksilöllisen JSON-polun.
PASS edellyttää oikeaa testiä, HEADia, ajotunnistetta, tuoretta kuittia,
onnistunutta prosessipaluuta ja vaadittuja siivoustiloja. Yhteenveto
sisältää lapsiraportin SHA-256:n. GitHub-kuitti sisältää ainoastaan
rajatun testiyhteenvedon.

Pakotettu aikakatkaisu jättää kuitin tilaan FAIL ja siivouksen tilaan
UNVERIFIED. Säilytä saman ajon yksityinen palautusloki, jonka nimi ja SHA-256
näkyvät kuitissa, jos loki ehdittiin kirjoittaa. Tarkista lokin nimeämät
synteettiset testitunnukset, roolit, tietueet ja Pagesin tilapäisresurssit ennen
uutta ajoa. Loki ei sisällä avaimia eikä anna poistovaltuutta. Varmista
omistajuus, tiedoston identiteetti ja prosessin käynnistystieto ennen siivousta.

Pages testaa normaalin pyynnön Wranglerilla ja paikallisella Supabasella.
Eristetyt workerd-instanssit tarkistavat sidonnat, julkaisurevision ja
korpuksen sekä simuloivat paikallisen Supabasen HTTP 503 -vastauksen.
Ajot eivät pysäytä yhteistä palvelua. Miniflare tulee asennetusta Wranglerista.

Natiivin 200 % zoomin voi ajaa repon juuresta PowerShell 7:llä:

    pwsh -NoProfile -File ./recipavo-qa-native-brave.ps1 -ExpectedHead (git rev-parse HEAD)

Ajo tarvitsee yllä kuvatun `npm run build:qa` -koonnin ja sen paikallisen
esikatselun, lukitustiedoston mukaisen Playwrightin sekä paikalliset
Supabase- ja Mailpit-palvelut. Testi käyttää asennettua Bravea ja omaa
väliaikaista profiilia. Se varmistaa korpuksen tavut ennen testiä ja sen
jälkeen sekä vertaa selaimen lataamia HTML-, JavaScript- ja CSS-vastauksia
koontikuittiin. Se mittaa aidon selainzoomin ennen mobiiliemulointia ja
tarkistaa omien synteettisten Auth-tilien sekä profiilin siivouksen.
