# Recipavon yksityinen reseptikirja

Pilotin FI-käyttöliittymä. Sivuston näkymä ja ehdotusvertailun palvelinrajapinta ovat oletuksena poissa käytöstä. Kirjautuminen käyttää Supabasen sähköpostikertakoodia. Käyttöliittymä pitää kirjautumistunnuksen vain avoimen valintaikkunan muistissa.

Oman reseptin tietokantatoiminnot tunnistavat omistajan todennetusta istunnosta. Tallennuksen pyyntötunniste estää uusintojen tuplaamisen ja revisio estää vanhan muokkauksen kirjoittamisen tuoreemman päälle. Julkaisuehdotus jää ensin tarkistukseen. Vain palvelin voi tallentaa samankaltaisuusarvion. Epävarma tai yksityiseen jonoon osuva vertailu ei paljasta toisen käyttäjän reseptiä. Toimitus saa nähdä vain arviointiin edenneen snapshotin ja voi hyväksyä jatkovalmisteluun, pyytää muutoksia tai hylätä. Sivuston julkaisut kulkevat aiemman prosessin kautta.

## Paikallinen toisto

Omassa työkopiossa suorita Supabase CLI 3.4.0:lla `npx supabase@3.4.0 start --exclude realtime,storage-api,imgproxy,postgres-meta,studio,edge-runtime,logflare,vector,supavisor`. Paikallinen projektitunnus ja portit ovat `supabase/config.jsonc`:ssa. Aja site-hakemistossa `npx tsx ../supabase/tests/recipe-book-local-test.mjs` asettamalla `BOOK_TEST_PUBLISHABLE` ja `BOOK_TEST_SERVICE` vain testiprosessiin paikallisen stackin status-tiedoista. Käytä Docker- ja psql-yhteyksiä vain tässä paikallisessa projektissa. Testi käyttää kahta synteettistä osoitetta. Paikallisen sähköpostinäkymän voi avata osoitteesta `http://127.0.0.1:58524`. Brave-mobiilitestin voi ajaa Playwright CLI:llä tiedostosta `supabase/tests/recipe-book-browser.playwright.js`, kun paikallinen Supabase ja portin 4173 esirenderöity Vite-esikatselu ovat käynnissä.

Vite-kehityspalvelimessa yksityisen näkymän voi avata asettamalla `VITE_RECIPAVO_BOOK_LOCAL_TEST=true`, `VITE_RECIPAVO_BOOK_ENABLED=true`, `VITE_RECIPAVO_BOOK_URL=http://127.0.0.1:58521` ja paikallisen julkisen avaimen arvoon `VITE_RECIPAVO_BOOK_PUBLISHABLE_KEY`. Tarkistuksen palvelinraja pitää varmentaa omana integraationaan ennen pilottia.

## Listaus ja UX-hyväksynnän rajat

Resepti-, ehdotus- ja toimituslistat avaavat 100 tietuetta kerrallaan. Näytä lisää -toiminnot hakevat seuraavan erän omistajaan tai toimitusoikeuteen sidotulla `recipe_book_page`-RPC:llä. Rajapinta hylkää virheelliset sivusiirtymät; selain ei saa palvelinavainta. Offset-pohjaisessa listassa samanaikaiset lisäykset voivat siirtää sivurajaa, joten erityisesti aktiivisen toimitusjonon pitkäkestoisen käytön keyset-sivutus tai muuttumaton snapshot tulee arvioida ennen tuotantopilottia.

Paikallisen Brave-testin CSS-zoomaus ei korvaa selaimen natiivia 200 % zoomausta. Ehdotuksen käsittelypolun selainvarmennus on osittainen: oikeusvahvistus, tallennus, puuttuvan Pages Function -tarkistuksen jälkeinen odotustila ja peruminen; toimituksen kolmen päätöksen päästä päähän -selaintesti sekä oikean Cloudflare Functions -ympäristön testi puuttuvat. Ennen Ready-porttia vaaditaan nämä ja riippumaton UX-katselmointi.

## Pilotin käyttöönoton rajat

Tarkasta migraatio ja palvelinrajapinnan ympäristö ennen erillistä käyttöönottoa. Tuotantopolku on rajattu Recipavon omaan Frankfurtin Supabase-projektiin. Sekä uuden käyttäjän vahvistusviestin että palaavan käyttäjän kirjautumisviestin tulee toimittaa kertakoodi. Toimitusoikeus annetaan tietokannan `recipe_book.editorial_users`-listaan erillisen omistajapäätöksen perusteella.

Cloudflare Functions tarvitsee `RECIPAVO_BOOK_ENABLED`, sovitun `RECIPAVO_BOOK_ALLOWED_ORIGIN`-originsidonnan, julkisen `RECIPAVO_BOOK_PUBLISHABLE_KEY`-avaimen, palvelinsalaisuuden `RECIPAVO_BOOK_SERVICE_KEY` sekä julkisen vertailukorpuksen commitin `RECIPAVO_BOOK_RELEASE_SHA`. Vertailukorpus luodaan ainoastaan pilotin buildissa, jossa `VITE_RECIPAVO_BOOK_ENABLED=true` ja `RECIPAVO_BOOK_RELEASE_SHA` vastaa Git-katselua. Functions hakee sen saman Pages-julkaisun ASSETS-sidonnasta ja tarkistaa revision Functions-ympäristöön erikseen asetettuun `RECIPAVO_BOOK_RELEASE_SHA`-sidontaan nähden. Sidonta on pilotille oma ajonaikainen muuttuja. Puuttuva tai väärän revision korpus jättää ehdotuksen tarkistukseen. Suorita ennen hyväksyttyä pilotin siirtoa `node site/scripts/verify-recipe-book-corpus.mjs` samalla, toimittajan ajonaikaisesta sidonnasta varmennetulla `RECIPAVO_BOOK_RELEASE_SHA`-arvolla. Tarkista sidonnan ja korpuksen vastaavuus hyväksytyssä preview'ssa ennen tuotantoaktivointia. Palvelinsalaisuudelle ei ole Vite-muuttujaa. Käyttöönotto edellyttää erillistä hyväksyntää ja #969:n integraatiovuoroa.
