# Recipavon tekninen arvio 10.12.2026

**8,3/10** — Reseptit-repon tekninen taso arvioidulla main-revisiolla.

Arvioitu lähde: [`cc470e65791977663c0be7e9c8088ab0493b494c`](https://github.com/ozirix-dev/Reseptit/commit/cc470e65791977663c0be7e9c8088ab0493b494c).
Tuotanto-otos: [`a27493da6e9aa14e22ee21c8bf69b660e8568c0d`](https://github.com/ozirix-dev/Reseptit/actions/runs/48320313700).
Main oli viisi committia tuotantoa edellä. Arvio perustuu lähdekoodin
pistokokeisiin, alkuperäisiin CI-lokeihin ja julkisiin lukuoperaatioihin.
Toistettavia suorituskykymittauksia, kirjautunutta tuotantokäyttöä,
laajaa saavutettavuusarviointia tai palautusharjoitusta ei tehty.

## Arvosanan laskenta

Painotettu keskiarvo on 8,335, pyöristettynä 8,3/10.
Asteikolla 5 tarkoittaa toimivaa perustoteutusta, 8 hyvin testattua ja
ylläpidettävää tuotantototeutusta ja 10 jatkuvasti mitattua sekä
käytännössä todennettua tuotanto- ja palautuskykyä.
Painot ja osapisteet ovat arvioijan harkintaa.

| Osa-alue | Paino | Pisteet | Peruste |
| --- | ---: | ---: | --- |
| Arkkitehtuuri | 20 % | 8,7 | Zod-validoitu reseptisisältö, staattinen julkinen sivusto ja erilliset rajapinnat. |
| Sisältö ja tietomalli | 20 % | 9,1 | Julkaisutilat, kielisidokset sekä ravinto- ja GK-näyttö tarkistetaan koneellisesti. |
| Testaus ja toimitus | 25 % | 8,8 | Täsmärevision CI, riskiin perustuva testivalinta ja erillinen tuotannon julkaisuvaihe. |
| Tietoturva ja yksityisyys | 15 % | 7,3 | Reseptikirjan tietokantarivit on suojattu ja yksityiset API-vastaukset estävät välimuistitallennuksen. Julkisen etusivun suojausotsakkeissa on aukkoja. |
| Suorituskyky ja käytettävyys | 10 % | 8,0 | Esirenderöinti, koon budjetit, nelikielinen reititys ja selaimen tulostustestit. Käyttäjäkohtaista tuotantomittausta ei varmennettu. |
| Käyttö ja ylläpidettävyys | 10 % | 6,8 | Tuotannon lukuvalvonta toimii. Paikallinen QA nojaa useaan ympäristöedellytykseen ja Repo Guardin palautuksesta puuttuu tässä otoksessa varmennettu päätös. |

## Todennettu näyttö

- Täsmä-mainin Recipe site -ajon koonti läpäisi. Lokissa 1 043 valitun
  yksikkö- ja integraatiotestin, 80 käännöstestin, 90 staattisen tarkistuksen
  ja 39 selaintestin läpäisy. WP-05:n tulostusnäyttö läpäisi. Build kesti
  8 min 48 s. Saman main-SHA:n erillinen Windows-pohjainen KMC:n
  npm-palautuksen testi läpäisi. Recipe site -otoksessa kymmenestä
  viimeisestä valmistuneesta main-push-ajosta kahdeksan onnistui ja kaksi
  peruttiin. [Recipe site -loki](https://github.com/ozirix-dev/Reseptit/actions/runs/48360545188/job/148505576445) ·
  [KMC-tarkistus](https://github.com/ozirix-dev/Reseptit/actions/runs/48360545494)
- Koonti valmistelee sisällön, ajaa TypeScript-tarkistuksen ja esirenderöi
  HTML:n. Käännöksiä sidotaan julkaistuun reittiin ja suomenkielisen
  lähteen muutokseen. Etusivun koontibudjetit ovat 32 000 tavua gzipattua
  HTML:ää ja 220 000 tavua gzipattua aloitus-JavaScriptiä.
  [Koontikomennot](https://github.com/ozirix-dev/Reseptit/blob/cc470e65791977663c0be7e9c8088ab0493b494c/site/package.json) ·
  [Sisältörakentaja](https://github.com/ozirix-dev/Reseptit/blob/cc470e65791977663c0be7e9c8088ab0493b494c/site/scripts/build-content.ts) ·
  [Kokobudjetti](https://github.com/ozirix-dev/Reseptit/blob/cc470e65791977663c0be7e9c8088ab0493b494c/site/scripts/check-home-size.mjs)
- Tuotannossa neljä kanonista kielireittiä palautti HTTP 200:n, oman
  `lang`-arvonsa ja saman tuotanto-SHA:n. Sivukartassa oli 2 304 osoitetta
  samalla isäntänimellä. Reseptikirjan tarkistusrajapinnan GET oli 404
  ja palautteen GET 405, molemmat `no-store`. Havainto koskee näitä
  julkisia pyyntöjä. Viimeisin tarkistettu ajoitettu tuotannon
  lukuvalvonta läpäisi.
  [FI](https://www.recipavo.com/) · [EN](https://www.recipavo.com/en/recipes/) ·
  [SV](https://www.recipavo.com/sv/recept/) · [TH](https://www.recipavo.com/th/recipes/) ·
  [Sivukartta](https://www.recipavo.com/sitemap.xml) ·
  [Tuotannon terveystarkistus](https://github.com/ozirix-dev/Reseptit/actions/runs/48462849502)
- Julkaisutyönkulku on käsin käynnistettävä, sidottu odotettuun SHA:han ja
  GitHubin tuotantoympäristöön. Reseptikirjan lähteessä on rivitason
  käyttöoikeudet ja rajapinnan yksityinen `no-store`-vastaus.
  [Julkaisutyönkulku](https://github.com/ozirix-dev/Reseptit/blob/cc470e65791977663c0be7e9c8088ab0493b494c/.github/workflows/recipavo-production-manual.yml) ·
  [Käyttöoikeudet](https://github.com/ozirix-dev/Reseptit/blob/cc470e65791977663c0be7e9c8088ab0493b494c/supabase/migrations/20261130105208_private_recipe_book.sql) ·
  [Reseptikirjan rajapinta](https://github.com/ozirix-dev/Reseptit/blob/cc470e65791977663c0be7e9c8088ab0493b494c/site/functions/api/recipe-book-check.ts)

## Kolme parannusta

1. **Varmenna julkisten sivujen suojausotsakkeet.** Etusivun GET- ja
   HEAD-otoksissa näkyivät `X-Content-Type-Options` ja `Referrer-Policy`.
   CSP, HSTS ja kehystystä rajoittava otsake puuttuivat. Aloita CSP:n
   raportointitilassa, tarkista sivuston tarvitsemat resurssit ja lisää
   tarkoituksenmukaiset otsakkeet sekä niitä valvova tuotantotesti.
   [Tuotanto-otos](https://www.recipavo.com/) ·
   [Lukuvalvonnan työnkulku](https://github.com/ozirix-dev/Reseptit/blob/cc470e65791977663c0be7e9c8088ab0493b494c/.github/workflows/recipavo-production-health.yml)
2. **Tee puhtaasta työkopiosta ajettava QA ja yhdenmukaista ohje.**
   Kuvien tiivistevarmennus, oikea työpöytärooli, lukitut
   riippuvuudet ja paikalliset palvelut ovat olennaisia, mutta
   valmistelu jakautuu usealle komennolle. Repo Guard -ohjeessa
   on yhä väliaikainen keskeytys, vaikka paikallinen identiteettiluku
   läpäisi tässä tarkistuksessa. Kirjaa omistajan voimassa oleva
   päätös yhteen paikkaan. Hyväksymisnäytöksi riittää toistettava
   puhtaan työpuun QA-ajo ja selkeä virhetulos puuttuvalle edellytykselle.
   [KMC:n valmistelu](https://github.com/ozirix-dev/Reseptit/blob/cc470e65791977663c0be7e9c8088ab0493b494c/tools/kmc/README.md) ·
   [Repo Guard -ohje](https://github.com/ozirix-dev/Reseptit/blob/cc470e65791977663c0be7e9c8088ab0493b494c/AGENTS.md#temporary-repo-guard-policy)
3. **Mittaa julkaisun jälkeinen käyttäjäpolku ja palautus.**
   Täydennä nykyistä julkista lukuvalvontaa yhdellä toistettavalla
   mobiililla reseptipolulla. Kirjaa lähde-SHA, latauksen ja
   vuorovaikutuksen mittarit sekä palautuksen harjoiteltu kesto.
   Tämän otoksen koontikokobudjetti osoittaa siirtokoon rajan.
   [Kokobudjetti](https://github.com/ozirix-dev/Reseptit/blob/cc470e65791977663c0be7e9c8088ab0493b494c/site/scripts/check-home-size.mjs) ·
   [Julkaisuarkkitehtuuri](https://github.com/ozirix-dev/Reseptit/blob/cc470e65791977663c0be7e9c8088ab0493b494c/docs/julkaisuarkkitehtuuri_github_pages.md)
