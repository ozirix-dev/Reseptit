# Recipavo – yhteinen QA (PR #1079)

Käytä **repon juuren** `recipavo-qa-recipe-book.ps1`-käynnistintä. Se kutsuu olemassa olevia, repon versionhallinnassa olevia testejä; se ei perusta uutta testijärjestelmää. Käyttö on sama Chat 1–5:lle ja Codex 1–5:lle. Älä aja samaa hyväksyttyä testiä uudelleen ilman regressioriskiä tai uutta HEADia.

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

**Ympäristö:** nykyinen paikallinen Supabase (API 127.0.0.1:58521), Mailpit (58524), selainpreview (4173), Brave, Node, Playwright. Pages-testi käyttää myös Wrangleria (4174) ja paikallista `site/dist`-rakennetta. Runnerit tekevät omat tiukemmat ympäristötarkistuksensa. `-CheckOnly` tarkistaa vain repon HEADin ja käynnistimen olemassaolon; se ei ole täydellinen palvelutarkistus.

**Testiaineisto:** synteettiset yksityiset käyttäjät ja reseptit; runnerien `finally`-siivous. Tarkista raportin `cleanup` ja `editorGrantCleanup` ennen uusintaa. Jos siivous epäonnistuu, älä käynnistä testiä uudelleen ennen jäännöstietojen selvittämistä. Älä käytä tuotantoavaimia tai nollaa DB:tä.

**Raportit:** `qa-results` (paikallinen, ei commitoida). Yhteinen käynnistin tallentaa HEADiin sidotun JSON-yhteenvedon ja tulostaa sen SHA-256:n. Runnerin omat yksityiskohtaiset JSON-raportit säilyvät. Aiemmat GitHubin hyväksyntäkuitit pysyvät voimassa omille HEAD-versioilleen. Raportti ei yksin ole riippumaton hyväksyntä.

**Paikalliset viiteskriptit:** `qa-results/reference` ei ole repon kanoninen testilähde. Sen sisältö voi olla konekohtainen ja keskeneräinen. Inventoi lukemalla:
```powershell
Get-ChildItem ./qa-results/reference -File -ErrorAction SilentlyContinue |
  Select-Object Name,Length,LastWriteTime
```
Vertaa löytyviä tiedostoja repon testeihin ja siirrä vain katselmoidut, toimivat, turvallisesti siivoavat testit repon nykyiseen testirakenteeseen. Älä suorita `editorial-pagination.cjs`-luonnosta: aiemmin tarkastettu versio jättää fixturet ja toimitusroolin siivoamatta. Tämän työistunnon GitHub-työkalut eivät pääse suoraan Windows-koneen `qa-results/reference`-hakemistoon; **täydellistä paikallista inventaariota ei ole vielä varmennettu**.

**Työnjako:** yksi QA-operaattori kerrallaan, Repo Guard -varaus ennen PR-kirjoituksia, Chat 2 riippumaton katselmointi, Chat 1 merge/julkaisu. PR #1079 pysyy Draft/HOLD kunnes Pages-runtime ja kaikki pakolliset portit ovat PASS.

## Paikallisesta ZIP-inventaariosta (2026-12-01)

Käyttäjän toimittamasta `recipavo-qa-scripts(4).zip`-paketista löytyi ennestään käytössä oleva `recipavo-qa.ps1` (`status/pages/browser/integration/all`), lisäksi `recipavo-qa-run.ps1`, `recipavo-qa-publish.ps1` ja `recipavo-qa-sql.ps1`. Ne ovat eri QA-työnkulku kuin reseptikirjan uusi valitsin; siksi uusi valitsin nimettiin `recipavo-qa-recipe-book.ps1`:ksi eikä vanhaa juurikäynnistintä ylikirjoiteta. Vanhoja paikallisia skriptejä ei ole vielä versioitu tästä ZIPistä; niiden PR-/ympäristösidonnaisuus on katselmoitava ennen mahdollista siirtoa.

`reference/editorial-pagination.cjs` on keskeneräinen ja jättää kirjoituksia/roolimyöntöjä ilman siivousta; älä aja. `reference/brave-native200.cjs` ja `reference/recipe-book-native200.playwright.js` ovat vanhoja kokeita, eivät korvaa repon hyväksyttyä native-zoom-runneria. ZIP sisältää myös kokonaisen `reference/brave-qa-profile`-selainprofiilin (eväste-, kirjautumis- ja historiatietokantoja), jota **ei saa commitoida tai levittää**. `reference/qa-environment.json` sisältää vanhan HEADin ja konekohtaisia polkuja; se on historiallista näyttöä, ei yhteinen konfiguraatio.
