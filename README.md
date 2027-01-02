# Recipavo

[Recipavo](https://www.recipavo.com/) on nelikielinen reseptipalvelu, joka
yhdistää käytännön ruoanlaiton, kansainvälisen reseptikirjaston ja
lähteistetyn ravitsemustiedon. Tavoitteena on helpottaa sopivien ruokien
löytämistä, annosten suunnittelua ja perusteltuja ruokavalintoja.

Tämä repo on reseptisisällön ja verkkosovelluksen kanoninen lähde.

## Palvelun ominaisuudet

- Reseptit suomeksi, englanniksi, ruotsiksi ja thaiksi. Suomi on lähdekieli,
  ja käännökset liittyvät samaan resepti-identiteettiin.
- Sivutettu reseptikirjasto, kielikohtainen haku sekä raaka-aine-, aluekeittiö-
  ja ruokavaliosuodattimet.
- Annoslaskuri, joka mukauttaa ainesosien määrät valittuun annosmäärään.
- Lähteistetyt annoskohtaiset ravintoarviot silloin, kun laskentaan on
  riittävä näyttö.
- Glykeemisen kuorman (GK) arviot ja erillinen
  [glykeemisen kuorman opas](https://www.recipavo.com/glykeeminen-kuorma/).
- Responsiiviset reseptikuvat, mobiilikäyttöön mukautuva käyttöliittymä
  ja ilman JavaScriptiä selattava reseptikirjasto.

Kieliversioiden ja ravintotietojen kattavuus vaihtelee resepteittäin.
Yksityisen reseptikirjan ja julkaisuehdotusten käsittelyn rajattu
[pilottitoteutus](docs/product/recipavo-private-recipe-book-pilot.md) on mainissa.
Pilotin FI-käyttöliittymä ja ehdotusvertailu ovat oletuksena poissa käytöstä;
käyttöönotto edellyttää erillistä ympäristö- ja käyttöönottovarmennusta.
Mainiin yhdistäminen ei tarkoita yleistä saatavuutta. Julkisten reseptien
selaaminen ei edellytä reseptikirjan käyttöönottoa.

## Ravintolaskenta ja glykeeminen kuorma

Ravintoarvioita muodostetaan reseptin ainesosista, määristä ja annosjaosta
lähteisiin sidotulla laskennalla. Arvot ovat laskennallisia arvioita,
eivät valmiista ruoasta tehtyjä laboratoriomittauksia.

- Julkinen reseptin ravintosopimus sisältää nettohiilihydraatit,
  kokonaishiilihydraatit, proteiinin ja rasvan yhtä reseptiannosta kohti.
  Kenttäkohtainen näyttö mahdollistaa myös osittaiset ravintoarviot.
  Energia ja mikroaineet eivät vielä kuulu tähän julkiseen tietosopimukseen.
- Valmistettavan erän annosmäärä muuttaa ainesmääriä, ei yhden
  reseptiannoksen kiinteitä ravintoarvoja. Oma syötävä annos vaikuttaa
  hiilihydraatti- ja GK-arvioihin, kun kyseinen näyttö sallii skaalauksen.
  Sanallinen tai pyöristetty GK-arvio voi koskea vain tavallista annosta.
- Glykeemisen indeksin (GI) lähteet ja reseptin imeytyvien hiilihydraattien
  määrät tukevat glykeemisen kuorman arviointia, kun näyttö riittää.
- Laskenta ja hyväksyntä sidotaan tarkastettuun reseptiversioon.
- Puuttuvaa, epäluotettavaa tai julkaisematta pidettyä arvoa ei korvata
  nollalla. Numeerinen GK jätetään perustellusti määrittämättä, jos luotettava
  arvio ei ole mahdollinen.
- GK-luokitus, lähdenäytön luotettavuus ja hiilihydraattikattavuus ovat
  eri asioita. Suuri kattavuus ei yksin osoita luotettavaa GK-lukua.
  Katso [ravintoevidenssi](docs/nutrition-evidence.md) ja
  [GI/GK-ylläpito](docs/nutrition/gi-gk-yllapito.md).

Tiedot tukevat myös verensokeriaan seuraavien käyttäjien annosvalintoja.
GK on arvio, ei ennuste yksittäisen henkilön verensokerivasteesta eikä
yksilöllinen hoito-ohje.

## Sisällön laadunvarmistus

Sisältöä valmistellaan myös tekoälyavusteisesti. Toimituksellisessa
katselmoinnissa arvioidaan lähteitä, ainesosia, määriä, valmistusmenetelmiä,
ruokaturvallisuutta, allergeeneja, kieliversioiden vastaavuutta ja kuvia.
Ravinto- ja GK-tietojen laskentaevidenssi tarkistetaan erikseen.

Recipavolla ei ole omaa koekeittiötä. Kirjallinen lähde- ja
menetelmävarmennus ei tarkoita, että Recipavo olisi itse valmistanut,
maistanut tai laboratoriotestannut jokaisen reseptin.

Automaattiset tarkistukset täydentävät sisällöllistä katselmointia.
Olennaiset ratkaisemattomat virheet ja puuttuvat vaaditut hyväksynnät
estävät julkaisun. Katso [käännösten tarkistuskäytäntö](docs/translation-review-policy.md)
ja [projektin ylläpito-ohjeet](AGENTS.md).

## Tekninen arkkitehtuuri

Reseptit ja niiden YAML-metatiedot ovat versionhallinnassa. Node.js- ja
TypeScript-pohjainen sisältöbuild validoi tietomallin Zodilla ja käsittelee
kuvat Sharpilla. React- ja Vite-sovellus tuottaa esirenderöidyt HTML-sivut
sekä selaimessa tarvittavan toiminnallisuuden.

```text
Markdown + YAML + ravintoevidenssi + varmennetut kuvat
    -> sisällön validointi ja build
    -> staattinen HTML, reittidata ja kuva-assetit
    -> GitHub Actions -tarkistukset
    -> erikseen hyväksytty Cloudflare Pages -tuotantojulkaisu
```

[Julkinen tuotanto](https://www.recipavo.com/) toimii Cloudflare Pagesissa.
Esikatselut tehdään paikallisesti tai
[erillisessä Cloudflare Pages -esikatselussa](https://final-recovery.recipavo-v1-preview.pages.dev/).
Katso [julkaisuarkkitehtuuri](docs/julkaisuarkkitehtuuri_github_pages.md).

## Sisältö ja rakenne

- `reseptit/{aamupalat,alkuruoat,paaruoat,jalkiruoat,leivonnaiset,valipalat}/`: lähdereseptit.
- `kaannokset/{en,sv,th}/`: kieliversiot samalla `recipe_id`-tunnuksella.
- `kuvat/`: versionoidut WebP-kuvat ja hyväksytyt kuva-overlayt.
- `assets/`: tarkistussummiin sidottu kuva-aineiston manifesti.
- `site/`: Vite/React-sovellus, sisältöbuild, esirenderöinti ja testit.
- `meta/`: luokitukset, ravintokentät ja käännössanasto.
- `supabase/`: yksityisen reseptikirjapilotin migraatiot ja testit.
- `docs/`: ylläpito-ohjeet ja päivätyt tarkistusraportit.
- `reseptit/raakileet/`, `arkisto/`, `reseptit/_mallipohjat/` ja `tmp/` eivät ole julkaisulähteitä.

Aamupalat ja välipalat ovat omia selailukategorioita. Keskeneräisiä välipaloja
säilytetään `status: draft` -tilassa eikä niitä julkaista automaattisesti.
Ruokavalioluokka ja tagit tallennetaan metatietoihin.
Pelkkä `status: published` ei ohita karanteenia, lähde- tai hyväksyntäportteja.

Reseptillä on edelleen yksi **pääkategoria** (`category`). Samaa reseptiä voi
näyttää muissakin kategorioissa lisäämällä suomenkielisen lähteen metatietoihin
`additional_categories`-listan. Esimerkiksi:

```yaml
category: alkuruoka
additional_categories:
  - aamupala
  - valipala
```

Lisäkategoriat eivät saa toistaa pääkategoriaa tai toisiaan. Build kopioi
lisäkategoriat FI-lähteestä julkaistuihin EN/SV/TH-kieliversioihin; niiden
ei tarvitse ylläpitää erillistä listaa. Yksi reseptitunnus ja ravintolaskenta säilyvät; lisäkategoria ei luo uutta
reseptireittiä tai muuta julkaisuporttia. Kategoriat vaikuttavat selailuun ja hakusuodattimeen,
eivät ruokavalio- tai GK-luokitukseen.

Ajantasainen määrä saadaan lähteistä, ei tästä dokumentista. Ennen
`report:inventory`- tai `build`-ajoa varmista, että julkaistun sisällön koko
kuvajoukko on saatavilla: `PROJECT_IMAGE_ROOT` osoittaa varmennettuun
kuvajuureen, tai kuvat löytyvät repon `kuvat/`-hakemistosta. Katso
[kuva-aineiston työnkulku](docs/image-lifecycle-workflow.md). Pelkkä puhdas
checkout ei riitä, jos tarvittavat kuvat puuttuvat.

```powershell
cd site
npm ci
npm run report:inventory
```

Komento suorittaa `content:sync`-ajon ja raportoi uniikit resepti-identiteetit,
julkaistut kieliversiot ja uniikit kuvaviitteet. Inventaarion `staticRoutes`
sisältää reseptireitit sekä reseptejä sisältävien kielten etusivut, ei kaikkia
sivuston reittejä (esimerkiksi tietosuoja, GK-opas ja kirjaston sivutus).
Päivätyt raportit ovat oman tarkistushetkensä tilannekuvia.

## Uuden reseptin lisääminen

1. Käytä `reseptit/_mallipohjat/resepti/`-pohjaa. Valitse oikea sisältökansio.
2. Valitse pysyvät `recipe_id` ja `url_slug`: pienet ASCII-kirjaimet ja
   yhdysmerkit. Älä muuta julkaistua URL-osoitetta toimituksellisen korjauksen vuoksi.
3. Tallenna ainekset frontmatterin `ingredients`-riveiksi: `amount`, `unit`,
   `item` ja tarvittaessa `note`. Määrät ovat numeroita tai `null`.
4. Kirjoita yksilöllinen ingressi, kuvaus, numeroidut valmistusvaiheet ja
   valmistamista auttavat muistiinpanot. Tarkista annokset, työjärjestys ja ajat.
5. Ilmoita ravintoarvot vain perustellusta ja reseptiversioon sidotusta
   laskennasta; puuttuvia arvoja ei saa esittää nollina. Numeerista GK:ta
   ei julkaista ilman hyväksyttyä laskentaa; käytä sallittua
   `GK: ei määritetty` -tilaa, kun se on perusteltu. Tavallista riisiä,
   pastaa tai perunaa sisältävä ruoka ei saa keto-luokitusta.
6. Lisää ja varmenna WebP-kuva nykyisen
   [kuva-aineiston työnkulun](docs/image-lifecycle-workflow.md) mukaisesti.
   `image.src` on suhteellinen polku kuvan juureen; `alt`, `width` ja `height`
   vastaavat oikeaa kuvaa. Build generoi responsiiviset lisäresoluutiot
   automaattisesti; niitä ei tarvitse ylläpitää reseptien metatiedoissa.
7. Pidä keskeneräinen resepti luonnoksena. Varmista valmistus, allergeenit,
   lähde- ja ravintoevidenssi sekä kuvan vastaavuus. Suorita muutoksen
   edellyttämät tarkistukset ennen PR:ää.

Metatietojen tarkka sopimus on [schema.ts](site/src/content/schema.ts).
Kuvien build validoi polut ja tiedostot ja käsittelee vain julkaistun sisällön kuvat.
Katso [responsiivisten kuvien ylläpito](docs/responsive-images.md).

Hakemiston raaka-aineryhmät johdetaan suomenkielisistä `main_ingredient`-arvoista
ja aluekeittiöt tageista. Tunnistetut arvot ovat tiedostossa
[recipe-facets.ts](site/src/content/recipe-facets.ts).
Kun lisäät uuden sanamuodon olemassa olevaan ryhmään, päivitä sen arvolista
ja hakusuodattimen regressiotesti. Ryhmät eivät kata kaikkia aineksia:
esimerkiksi riisi, jauhot ja kerma eivät kuulu nykyisiin seitsemään ryhmään.
Luokittelua ei päätellä kuvasta tai ravintoarvoista.

## Käännöksen lisääminen

Kopioi rakenne saman luokan kielikansioon. Säilytä `recipe_id`, määrät,
annokset, valmistuksen merkitys ja ravintoarvot. Aseta `language`,
`translation_of`, `source_recipe` ja kohdekielen pysyvä `url_slug`.
Käännä myös kuvaus, huomiot ja kuvan vaihtoehtoinen teksti.

Päivitä lähteen `translation_languages` ja `translation_status` samassa
muutoksessa. Noudata [käännösten tarkistuskäytäntöä](docs/translation-review-policy.md)
ja [ruokasanastoa](meta/kaannokset/ruokasanasto.md).
Käytä ajantasaista käännösjonoa (`cd site && npm run queue:translations`).
Käännösten katselmointinäyttö ja merkitystiivisteet sidotaan täsmälliseen
FI-lähteeseen; ks. `meta/kaannokset/codex-review-evidence.json`.
Osaa lähteistä koskee lisäksi
[F25:n erillinen hyväksyntäportti](meta/kaannokset/f25-release-gate.json):
vihreä käännöstesti tai FI:n `published`-merkintä ei yksin riitä.
Automaattinen läpäisy ei korvaa sisällöllistä kielikatselmointia.

## Kehitys ja tarkistukset

Valitse ensin muutoksen riskin mukaiset kohdennetut tarkistukset.
Käytä CI:n tavoin Node.js 22:ta. Pidä mainin Git-historia saatavilla ilman
`--depth`-rajausta. Chef- ja Brioche-kontrollit käyttävät versionhallinnassa
olevia fixtureja ja neljän GK-version hyväksyntätarkistus käyttää mainin historiaa.
Aja komennot `site/`-kansiossa. Build generoi testien tarvitseman datan
ja tarkistaa etusivun HTML:n ja JavaScriptin kokorajat.

```powershell
npm ci
npm run build
npm test
npm run test:translations
npm run test:image
npm run test:static
npm run test:browser
npm audit --audit-level=low
npm run preview
```

Yksikkö- ja käännöstesteille voi valmistella sisällön komennolla
`npm run content:prepare` (sisältösynkronointi ja GK-auditointi).
Se ei suorita TypeScript-tyyppitarkistusta; `npm run build` suorittaa sen.
`npm test` ei kata erillisiä käännös-, kuva-, staattisia ja selaintestisarjoja.
Staattiset testit ja selaintestit ajavat valmista buildia.
`content:sync` luo `site/public/data/`-hakemiston uudelleen, joten älä säilytä
siellä käsin ylläpidettävää aineistoa. Reseptikirjan corpus syntyy vain
käyttöönottolipun ollessa päällä ja `RECIPAVO_BOOK_RELEASE_SHA`-arvon
vastatessa lähdecheckoutin täyttä HEADia; tämä ei itsessään aktivoi pilottia.

Selaintestit tarvitsevat Playwrightin Chromiumin (`npx playwright install chromium`)
tai ympäristömuuttujan `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, joka osoittaa
asennettuun Braveen. Repon juuressa suoritetaan myös `git diff --check` ja
`scripts/lint-markdown.ps1`. Testit eivät julkaise tuotantoon.
GitHub Actions valitsee PR:n testit muutosriskin perusteella; pakollista
CI:tä ei ohiteta. CI SUCCESS koskee ajettuja tarkistuksia, ei riskivalinnan
perusteella ohitettuja testejä. Työhaarojen, kirjoitusomistajuuden ja GitHub-porttien säännöt ovat
[AGENTS.md](AGENTS.md)-tiedostossa ja
[rinnakkaisten Codex-ajojen ohjeessa](docs/rinnakkaiset-codex-ajot.md).

## Suorituskyky, SEO ja saavutettavuus

Build tuottaa jokaiselle julkaistulle reitille valmiin HTML:n ja turvallisesti
upotetun lähtödatan. Etusivulla ja kirjaston sivuilla on rajattu määrä
kortteja. Haku lataa tarvittaessa yhden kielen hakuindeksin ja kohdistuu koko
kielivalikoimaan. Ilman JavaScriptiä koko kirjasto on selattavissa sivutuslinkeillä.
Reseptisivu saa vain oman reseptinsä sisällön ja GK-tiedot. GK-opas on oma
reittinsä, jonka data sisältää koko GK-aineiston. Siirtyminen toiselle reitille
hakee tarvittaessa sisältötiivisteellä nimetyn JSON-tiedoston.

HTML sisältää reseptit ja linkit myös ilman JavaScriptiä. Hydraation jälkeen
annoslaskuri, haku ja query-osoitteet toimivat. Canonicalit, hreflang,
Recipe-JSON-LD ja sitemap syntyvät julkaistusta sisällöstä.

Saavutettavuuden ylläpidossa huomioidaan näppäimistökäyttö, näkyvä fokus,
tekstin skaalautuvuus, kontrasti, vaihtoehtoiset kuvatekstit ja otsikkohierarkia.
Katso [ulkoasu- ja käytettävyyslinja](docs/ulkoasu-ja-kaytettavyys.md).

## Eräjulkaisut ja tuotannon valvonta

GitHub Actions tarkistaa PR:t. `main`-haaran sivustomuutokset käynnistävät
julkaisusta riippumattoman buildin ja staattiset tarkistukset. Cloudflare-tuotantoon siirretään erikseen hyväksytty, testattu revisio.
Cloudflare Pages -esikatselu varmennetaan erikseen täsmälliseen versioon
sidottuna. Hyväksyttävät, toisistaan riippumattomat reseptit voidaan julkaista
mukautuvissa erissä; vaikea GK- tai turvallisuustapaus ei saa estää muita
valmiita reseptejä. Merge tehdään voimassa olevan [AGENTS.md:n](AGENTS.md)
menettelyllä, omistajan tapauskohtaisella merge-valtuudella.
Katso [julkaisuarkkitehtuuri](docs/julkaisuarkkitehtuuri_github_pages.md),
[SEO-seuranta ja Search Console](docs/seo-monitoring.md),
[eräjulkaisujen toimintatapa](docs/rinnakkaiset-codex-ajot.md) ja
[V1.4:n historialliset suorituskykymittaukset](docs/reports/2026-10-22-v1-4-performance.md).

Toimituksellisessa eräjulkaisussa voidaan valmistella ja tarkistaa useita
reseptejä yhdellä PR:llä. `npm run recipe:publish` tukee erän valmistelua ja
julkaisutilan tarkistamista. Yhdistäminen, onnistunut CI ja tuotantojulkaisu
ovat erillisiä vaiheita; tuotanto edellyttää erillistä hyväksyntää.

Kuva-aineiston tuotantobuild varmentaa hyväksytyn kuvajoukon ennen sivuston
rakentamista. Tarvittaessa aineisto palautetaan tarkistussummiin sidotusta
lähteestä. Katso [kuvien elinkaaren työnkulku](docs/image-lifecycle-workflow.md).

```powershell
cd site
npm ci
npm run build:production
```

Tuotantobuild tarvitsee Python 3:n (`python` Windowsissa, `python3` muissa
ympäristöissä). Se varmentaa kuva-aineiston manifestin ja soveltuvat overlayt,
rakentaa sivuston ja suorittaa tiukan ravintoauditoinnin. Automaattisesti
luotu tilapäinen kuvajuuri poistetaan ajon lopuksi; tuotantobuild ei siis
valmistele pysyvää kuvajuurta seuraavaan `content:sync`-ajoon.
Tuotantobuildin onnistuminen ei itsessään anna julkaisulupaa. Suojattu
tuotantojulkaisu ja jälkivarmennus on kuvattu
[käsijulkaisun ohjeessa](docs/product/recipavo-actions-manual-release-2026-11-21.md).

Tuotannon kevyt, vain luku -terveystarkistus on ajastettu neljä kertaa
vuorokaudessa. Se tarkistaa julkisia reittejä, julkaisurevision yhtenäisyyttä,
robots.txt:n, sivukartan ja JavaScript-aloitustiedoston sekä odotetut
virhevastaukset. Se ei julkaise tai muuta tuotantoa.
Katso [terveystarkistuksen ohje](docs/product/recipavo-production-health-2026-11-22.md).

## Dokumentaatio

| Aihe | Ohje |
| --- | --- |
| Reseptin tietomalli | [schema.ts](site/src/content/schema.ts) |
| Käännösten laadunvarmistus | [Tarkistuskäytäntö](docs/translation-review-policy.md) |
| Kuvaputki | [Responsiiviset kuvat](docs/responsive-images.md), [kuva-aineiston työnkulku](docs/image-lifecycle-workflow.md) |
| Käytettävyys ja saavutettavuus | [Ulkoasu- ja käytettävyyslinja](docs/ulkoasu-ja-kaytettavyys.md) |
| Julkaisut | [Julkaisuarkkitehtuuri](docs/julkaisuarkkitehtuuri_github_pages.md) |
| SEO | [SEO:n seuranta](docs/seo-monitoring.md) |
| Ylläpito ja osallistuminen | [AGENTS.md](AGENTS.md) |

## Lisenssi ja ylläpidon rajat

Tämä julkinen repo ei ole salaisuuksien tai yksityisten muistiinpanojen
säilytyspaikka. Reseptit ja tekninen toteutus kuuluvat tänne; ReportHub
kokoaa päätös- ja luovutuskontekstin.

Recipavon omisteinen oikeuksienpidätys on kuvattu
[LICENSE-tiedostossa](https://github.com/ozirix-dev/Reseptit/blob/main/LICENSE).
Julkinen saatavuus ei tarkoita avoimen lähdekoodin tai avoimen sisällön
lisenssiä. Oikeudet pidätetään siltä osin kuin aineisto on sovellettavan
lain suojaamaa ja oikeudet kuuluvat Recipavon oikeudenhaltijoille.

Oikeuksienpidätys ei rajoita sovellettavan lain, [GitHubin käyttöehtojen](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)
tai erillisen lisenssin sallimaa käyttöä, kuten käyttöehtojen mukaista
katselua ja forkkia, reseptien tavallista lukemista ja niiden mukaan
ruoanlaittoa. Suojaamattomiin tietoihin, ainesosaluetteloihin, määriin,
tavanomaisiin valmistusmenetelmiin tai muuhun lain suojaamattomaan aineistoon
(mukaan lukien tekoälyn tuottama aineisto siltä osin kuin se on suojaamatonta)
ei vaadita yksinoikeutta.

Kolmansien osapuolten aineistoon sovelletaan niiden omia oikeuksia ja
lisenssiehtoja. Erikseen lisensoitujen tiedostojen, komponenttien ja
riippuvuuksien lisenssit ja oikeusmerkinnät säilyvät, eikä oikeuksienpidätys
peruuta aiemmin pätevästi myönnettyjä oikeuksia.
