# Reseptikirjan löydettävyys ja reseptisivun UX-päätökset

Päiväys: 1.12.2026
Tila: Chat 5:n tekemät suunnittelupäätökset; sovellustoteutus ja julkaisu erikseen
Lähtö-main: c471c763f7ec5e589a8e459b94f667af5b4e8ef0

Käyttäjä valtuutti 1.12.2026 Chat 5:n arvioimaan kaikki toimitetut näkymät ja tekemään UI-muutospäätökset itsenäisesti. Ajantasaiset päätökset ovat tämän muistion lopun osiossa **Reseptisivun suunnittelupäätökset**. Aiemmat kuvahavainnot säilyvät näyttönä; tätä dokumenttipäivitystä ei nimetä toteutetuksi käyttöliittymäksi.

Samana päivänä käyttäjä täydensi rajausta: suunnitelmaan varataan tila energialle (kcal), vitamiineille sekä kivennäis- ja hivenaineille. Niiden esityspaikka, annosperuste ja puuttuvan tiedon tila on päätetty kohdassa **4a**. Tämä on esitysrakenteen varaus, ei väite uusien ravintotietojen saatavuudesta tai hyväksytystä laskennasta.

## Havainto

Käyttäjän toimittamassa paikallisen Recipavon kuvakaappauksessa (127.0.0.1:4173) **Oma reseptikirja** on etusivun footerissa tietosuoja- ja palautelinkkien vieressä. Kuvassa näkyy myös linkki "Selaa kaikkia reseptejä (559)". Tämä on kuvakaappaukseen perustuva havainto, ei toiminnallinen Playwright-testi tai väite tuotantosivun nykyisestä tilasta.

Näissä paikallisen sivun havainnoissa keskeinen henkilökohtainen toiminto löytyi vasta sivun alaosasta. Käyttäjä pyysi kirjaamaan parannuksen ja avaamaan PR:n sekä pohtimaan muitakin UI-asioita.

## Ensisijainen ehdotus: reseptikirjan näkyvä toiminto

1. Lisää tekstillinen **Oma reseptikirja** -toiminto pääasialliseen ylänavigaatioon, mieluiten kirjanmerkki- tai kirjakuvakkeen kanssa. Kuvake ei korvaa näkyvää nimeä.
2. Näytä sama toiminto mobiilinavigaatiossa. Varmista 320 px leveys, 200 % zoom, näppäimistö, fokusjärjestys ja ruudunlukijan nimi.
3. Säilytä footerin nykyinen toiminto toissijaisena pääsynä reseptikirjaan. Vältä turhia saman toiminnon kopioita aivan vierekkäin.
4. Näytä kirjautumattomalle käyttäjälle selkeä kirjautumis- tai käyttöönotto-ohje. Älä esitä suljettua pilottia yleisesti käytössä olevana.
5. Jos käyttäjällä on käyttöoikeus, avaa nykyinen oma kokoelma; säilytä paluu selaamiseen.
6. Käytä reseptikirjan avaamiseen painiketta: mainin `RecipeBookButton.tsx` avaa nykyisen `RecipeBookDialog`-dialogin. Tämä on varmistettu koodista, ei vuorovaikutustestillä. Varmista tilan ilmaisu, fokus ja ettei tallentamattomia muutoksia katoa huomaamatta. URL-osoitteeseen siirtyvät muut toiminnot säilyvät linkkeinä.
7. Käytä olemassa olevaa avaustapaa, reittiä ja käyttöoikeusmallia. Älä muuta tietokantaoikeuksia, Supabase-asetuksia tai julkaisulippuja tämän UX-työn perusteella.

## Avoimet UI-aiheet yhteistä pohdintaa varten

Taulukko kokoaa tarkasteltavat aiheet. Alla tehdyt suunnittelupäätökset ratkaisevat niistä nyt käsitellyn osuuden; muut aiheet jäävät myöhempään työhön. Sovellustoteutus ei kuulu tähän dokumentti-PR:ään.

| Aihe | Kysymys käyttäjän kannalta | Ehdotettu tarkistus |
| --- | --- | --- |
| Etusivun ensimmäinen näkymä | Näkyvätkö haku, reseptit ja oma kokoelma ymmärrettävässä järjestyksessä? | Desktop/mobiili, 200 % zoom |
| Haku ja suodattimet | Onko aktiivinen suodatus ja tulosten määrä selvä? | Nollatulokset, suodattimien nollaus, näppäimistö |
| Reseptikortit | Erottuvatko ruokavaliomerkinnät, aika ja reseptin nimi? | Korttien semantiikka, tekstit ja pitkä nimi |
| Reseptikirjan tyhjä tila | Ymmärtääkö ensikäyttäjä, miten ensimmäinen oma resepti lisätään? | Ensimmäinen käyttö, toimintakehote |
| Tallennus ja virheet | Näkeekö käyttäjä, tallentuiko resepti varmasti? | Epävarma tallennus, uusi yritys, fokus ja palaute |
| Omat vs. julkiset reseptit | Erottuvatko henkilökohtaiset reseptit julkaistuista? | Otsikointi ja tietosuojan ymmärrettävyys |
| Kielivalinta | Pysyykö sijainti ja toiminto ymmärrettävänä FI/EN/SV/TH? | Toiminnon nimi, avaustapa ja kielenvaihto |
| Mobiilinavigaatio | Löytyvätkö tärkeimmät toiminnot ilman footerin etsimistä? | Kapea näyttö, valikon avaus/sulku ja fokus |

## Ensimmäisen toteutus-PR:n hyväksymisraja

- Pää- ja mobiilinavigaation reseptikirjatoiminnot ovat näkyvissä ja käyttävät nykyistä avaustapaa sekä käyttöoikeuksia; linkki tai painike valitaan toiminnan perusteella.
- Footerin nykyinen toiminto säilyy, mutta käyttäjälle ei synny epäselviä päällekkäisiä navigaatiokohtia.
- Kirjautumaton, oikeutettu ja pilotin ulkopuolinen käyttäjä saavat oikean, ymmärrettävän näkymän.
- Näppäimistö, ruudunlukijan nimi, fokus ja 200 % zoom tarkistetaan muuttuneissa poluissa.
- Virhepolussa käyttäjä pystyy palaamaan tai yrittämään uudelleen turvallisesti.
- Muuttuneen polun toiminta tarkistetaan oikealla paikallisella käyttöliittymällä; kuvakaappaus yksin ei riitä PASSiksi.
- Ei uusia laajoja testikierroksia ilman muuttunutta riskiä; olemassa oleva kelvollinen näyttö käytetään uudelleen.

## Omistajuus ja rajaus

Tämä on Chat 5:n omistama, yhden tiedoston suunnitelma-Draft. Se ei sisällä sovelluskoodia, UI-komponentteja, käännöksiä, Supabase-migraatioita eikä julkaisua. Muiden avoimien PR:ien kirjoitusomistajuutta ei siirretä. Chat 1 säilyttää integraatiovastuun; varsinainen toteutus voidaan osoittaa sovitulle yhdelle kirjoittajalle erillisellä päätöksellä.

Toteutuksessa tarkistetaan reseptikirjan pilotin tämänhetkinen saatavuus ja säilytetään koodista vahvistettu dialogin avaustapa. Käyttäjä on delegoinut tässä muistiossa käsiteltyjen UI-asioiden suunnittelupäätökset Chat 5:lle; niitä ei jätetä uutta vaihtoehtovalintaa odottamaan.

## Chat 5:n oma rajattu UI-katselmus 1.12.2026

Aineisto: käyttäjän lähettämä paikallisen etusivun alareunan kuvakaappaus sekä Browser-liitännällä luetut avoimet välilehdet:

- Paikallinen etusivu: http://127.0.0.1:4173/
- Tuotannon hakutulos: https://www.recipavo.com/?q=munat
- Tuotannon reseptisivu: https://www.recipavo.com/cajun-taytetyt-kananmunat/

Menetelmä: sivujen tekstin ja semanttisen sisällön luku, ei napsautus-, mobiili-, ruudunlukija- tai Playwright-vuorovaikutustesti. Havaintojen varmuus erotetaan seuraavassa. Tuotannon sivu ja paikallinen sivu eivät välttämättä vastaa samaa commitia.

| Tärkeys | Havainto | Näyttö / rajaus | Ehdotettu toimi |
| --- | --- | --- | --- |
| P1 | Oma reseptikirja löytyy paikallisen etusivun footerista | Käyttäjän kuvakaappaus ja paikallisen sivun sisältö; ei tuotannon aktivointinäyttöä | Tekstillä nimetty toiminto pää- ja mobiilinavigaatioon, nykyinen footer-toiminto säilyy; varmista avaustapa ja pilottitilat |
| P1 – tarkistettava | Cajun-reseptin luettavassa sisältöpuussa esiintyy kahteen kertaan pitkä raaka-ainekohtainen GK-puutelista ja toistuvia ravintoarvo-otsikoita | Tuotantosivun Browser-tekstiluku; piilotettuja tai eri käyttötilojen DOM-solmuja ei voi erottaa tästä | Tarkista visuaalinen näyttö ja saavutettavuuspuu. Jos käyttäjälle toistuu, näytä yksi tiivis yhteenveto ja avattavat perustelut, säilytä todellinen puuttuvan arvon merkitys |
| P2 | Hakunäkymän suodatinjoukko on laaja: kategoria, ruokavalio, gluteeniton, aika, ruokakulttuuri, pääraaka-aine ja GK | Paikallisen ja tuotannon tekstisisältö; todellista pienen näytön tilankäyttöä ei testattu | Pidä perussuodattimet helposti saatavilla, lisärajaukset hallitusti avattavina; älä poista nykyisiä valintoja |
| P2 | Reseptikortin 515 min / Helppo -yhdistelmä (bindaetteok) voi tuntua ristiriitaiselta ilman aktiivisen ja passiivisen ajan eroa | Paikallisen etusivun korttiteksti; ei vahvistettua aikalaskennan virhettä | Selvitä ajan merkitys ja esitä tarvittaessa aktiivinen valmistus sekä odotus/liotus erikseen |
| P2 | Reseptisivulla on paljon aines-, ravinto- ja GK-tietoa | Tuotannon Cajun-sivun sisältöpuu | Säilytä Ainekset ja Valmistus ensisijaisina; tee pitkästä taustaselityksestä toissijainen, mutta saavutettava |
| P3 | Paikallisen ja tuotannon etusivun bränditeksti eroaa: paikallinen Reseptit / Selkeitä reseptejä arkeen, tuotanto Recipavo / Reseptejä joka päivään | Kahden avoimen välilehden tekstisisältö; versiot voivat poiketa | Tarkista onko ero tarkoituksellinen ennen yhdenmukaistamista |

### Säilytettävät hyvät ratkaisut

Tuotannon hakunäkymässä hakusanalla `munat` näkyi 19 tulosta, erillinen haun tyhjennys, kaikkien suodattimien tyhjennys ja poistettava aktiivisen hakurajauksen merkintä. Nämä ovat hyviä löydettävyyden ja palautumisen rakennusosia, eikä niitä pidä poistaa ulkoasua tiivistettäessä. Cajun-reseptillä on näkyvään sisältöön kirjattu valmistusohjeeseen siirtyminen, tulostus, virheilmoitus sekä annosmäärän säätö. Niiden toimintaa ei tällä lukutarkistuksella vahvistettu.

### Ehdotettu järjestys ja hyväksyntäraja

1. Toteuta reseptikirjan löydettävyys omana pienenä muutoksenaan vasta kun pilottireitti ja näkyvyys ovat selvillä.
2. Varmista GK/ravintotekstin mahdollinen toisto yhdellä rajatulla visuaalisella ja saavutettavuustarkistuksella; korjaa vain vahvistettu käyttäjälle näkyvä ongelma.
3. Arvioi hakusuodattimien pienen näytön tilankäyttö ja aikatietojen selkeys seuraavassa sopivassa UI-toimituksessa.

Näitä havaintoja ei nimetä tuotannon regressioiksi ilman tarvittavaa toiminnallista näyttöä. Ei uusia PR:iä eikä muiden haarojen kirjoituksia näiden kirjaamiseksi.

## Suodattimien visuaalinen UX-arvio – käyttäjän kuvakaappaus 1.12.2026 klo 17.26

Lähde: paikallisen etusivun `http://127.0.0.1:4173/` käyttäjän toimittama noin 1535 × 959 px kuvakaappaus. Ei vuorovaikutustesti eikä vahvistus mobiilin toiminnasta.

**Hyvää:** hakukenttä on ensimmäinen ja leveä, kategoria ja ruokavalio näkyvät heti, gluteeniton on ymmärrettävä, lisäsuodattimet muodostavat oman ryhmän ja tulosmäärä (559) on selkeä.

**Alkuperäinen P1-huomio – avoimen tilan korkeus:** kuvassa lisäsuodattimet ovat auki ja suodatinpaneeli vie suurimman osan ensimmäisestä näkymästä; reseptikorteista näkyy vasta kuvien yläosa. Seuraava kuvakaappaus osoitti, että sopiva suljettu näkymä on jo olemassa. Kyse ei siten ole vahvistetusta puuttuvasta asettelusta tai avoimen oletustilan virheestä. Jatkotarkistus koskee ensimmäisen latauksen tilaa ja aktiivisten rajausten näkyvyyttä; tiivistä välejä vain, jos nykyisessä näkymässä vahvistetaan tarve. Älä sulje käyttäjän juuri avaamaa ryhmää automaattisesti haun päivittyessä.

**P2 – ryhmittely:** gluteeniton-valinnan oma väljä rivi lisää avoimen paneelin korkeutta. Jos suljetussakin näkymässä vahvistetaan tilankäyttöongelma, kokeile pientä ryhmittely- tai välistysmuutosta niin, että valintaruudun nimi, osuma-alue ja saavutettavuus säilyvät.

**P2 – sanasto:** `Alkuperäisen reseptin GK / annos` on täsmällinen mutta pitkä. Lyhyempi näkyvä nimi (esim. `GK / annos`) voi helpottaa silmäilyä vain, jos alkuperäiseen reseptiin viittaava merkitys selitetään samassa yhteydessä. Älä anna ymmärtää, että GK päivittyy automaattisesti annosmuuntimen mukana.

**P2 – suodattimien tila:** näytä aktiiviset lisärajaukset myös suljetun ryhmän ulkopuolella, esimerkiksi poistettavina rajausmerkkeinä. Säilytä tuotannossa jo havaittu haun ja suodattimien nollaus, mutta älä näytä tarpeettomia nollauksia ilman aktiivisia valintoja.

**Toteutuksen hyväksyntä:** vertaa alkuperäistä ja tiivistettyä näkymää työpöydällä sekä 320 px ja 200 % zoomilla; tarkista näppäimistö, avaa/sulje, fokus, aktiiviset rajaukset, nollaus ja tulosmäärän päivittyminen. Ei muutoksia hakulogiikkaan ilman erillistä havaittua virhettä. Ajantasainen suodatinpäätös on säilyttää kuvissa osoitettu suljettu rakenne ja korjata vain kohdennetussa tarkistuksessa vahvistettu puute.

## Vertailuhavainto: lisäsuodattimet suljettuina (kuvakaappaus 1.12.2026 klo 17.27)

Käyttäjän seuraavassa paikallisen sivun kuvakaappauksessa `127.0.0.1:4173` lisäsuodattimet ovat suljettuina. Ensimmäisen näkymän alareunassa näkyy nyt selvästi kolmen reseptikortin kuvia, kun edellisessä avoimessa tilassa näkyi lähinnä niiden yläreuna. Hakukenttä, kategoria, ruokavalio, gluteeniton ja tulosten määrä (559) säilyvät löydettävinä.

**Arvio:** suljettu tila on työpöydällä parempi ensivaikutelma ja riittävän selkeä. Ei tarvetta suurelle asetteluremontille. Aiemman P1-tilankäyttöhavainnon suositeltu asettelu on siis kuvassa jo olemassa; älä tee uutta koodimuutosta vain saman ulkoasun aikaansaamiseksi. Kuvista ei selviä, mikä tila avautuu ensimmäisellä latauksella tai muistetaanko käyttäjän valinta.

**Pieni jatkotarkistus:** selvitä ensimmäisen latauksen tila; varmista, että valitut suodattimet säilyvät lisäsuodatinryhmää suljettaessa ja avattaessa ja että aktiiviset rajaukset näkyvät suljettunakin. Tarkista näppäimistö- ja mobiilikäyttö. Avausvalinnan muistaminen seuraavaan käyntiin on eri ominaisuus, eikä sitä aseteta tässä uudeksi toteutusvaatimukseksi. Pidä reseptikirjan näkyvä toiminto erillisenä tärkeämpänä parannuksena. Tämä on visuaalinen arvio, ei Playwright-PASS.

## Ehdotusten täsmennys ja Ossi-tausta 1.12.2026

Ossin omistaja täsmensi 1.12.2026, että **Ossi on koottu ajan kanssa useista erillisistä syvätutkimuksista**. Tämä kuvaus tutkimustyön synnystä perustuu omistajan kertomaan. Chat 5:n tässä työssä tekemä luku kattoi README- ja quickstart-ohjeet sekä valittuja kohtia taittoa, komponenttien tiloja ja saavutettavuutta käsittelevistä muistioista. Se ei ollut koko tutkimuskirjaston, sen menetelmien tai kaikkien lähteiden laadunarviointi; rajatun lukemisen perusteella ei anneta kokonaisarvosanaa.

Recipavon ratkaisut sovitetaan [projektin nykyiseen ulkoasu- ja käytettävyyslinjaan](../ulkoasu-ja-kaytettavyys.md). Ossi tukee valittujen parannusten perustelua. Nykyinen värimaailma, typografia, komponentit ja toimiva suodatinrakenne säilyvät tämän suunnitelman lähtökohtana. Yksityisiä tutkimusmuistioita tai aineistoja ei kopioida tähän julkiseen PR:ään.

### Ehdotettu pieni etenemisjärjestys

| Järjestys | Ehdotus | Rajaus ja nykyinen näyttö |
| --- | --- | --- |
| 1 | Nosta Oma reseptikirja näkyviin pää- ja mobiilinavigaatioon. | Säilytä nykyinen dialogin avaava painike, footer-toiminto ja käyttöoikeudet. Avaustapa on nyt varmistettu mainin koodista. |
| 2 | Varmista nykyisten lisäsuodattimien tilan ymmärrettävyys. | Suljettu asettelu on jo nähty kuvassa. Tarkista ensimmäinen lataus, aktiivisten rajausten näkyminen ja valintojen säilyminen avattaessa/suljettaessa. Korjaus tarvitaan vain vahvistettuun puutteeseen. |
| 3 | Tarkista tarvittaessa paikallinen väljyys ja ryhmittely. | Kokeile pientä välistysmuutosta vain todettuun tilankäyttöongelmaan; älä pienennä luettavaa tekstiä tai käyttökelpoisia osuma-alueita tilan säästämiseksi. |
| 4 | Vahvista erikseen GK-/ravintotekstin mahdollinen toisto. | Sisältöpuun havainto ei vielä osoita käyttäjälle näkyvää toistoa. Mahdollinen esitysmuutos säilyttää tiedon merkityksen ja kuuluu toteutusrajauksen erilliseen arvioon. |

Taulukko priorisoi jo kirjattuja ehdotuksia. Se ei avaa uutta kokonaisuudistusta, muuta GK:n laskentaa tai aseta kaikkien avoimien UI-aiheiden ratkaisemista ensimmäisen pienen parannuksen ehdoksi.

### Ossi-taustakirjaston erilliset ylläpitoehdotukset

- Nosta olemassa oleva quickstart-linkki README:n alkuun, jotta oikea aloituskohta löytyy myös laajasta aineistosta.
- Täydennä puuttuvat suorat lähdelinkit tarpeen mukaan, kun kyseistä tutkimuskohtaa käytetään päätöksen perusteena; varmista täsmällinen ajantasainen standardiväite sen alkuperäislähteestä.

Nämä ovat Ossin ylläpitoa varten kirjattuja ehdotuksia, eivät tämän Recipavo-PR:n toteutuksia tai ehtoja. Ne eivät edellytä tutkimusten uudelleenkirjoittamista. Tässä päivityksessä Ossi-repoon ei kirjoiteta.

## Reseptisivun suunnittelupäätökset – seitsemän kuvaa 1.12.2026

### Näyttö ja johtopäätös

Katselmus kattaa kaikki seitsemän käyttäjän toimittamaa kuvaa paikallisesta reitistä `http://127.0.0.1:4173/vietnamilainen-banh-mi-munalla/`. Osa kuvista on selaimen koko näytön tilasta. Kuvista ei päätellä selaimen zoomia, paikallisen buildin committia, tuotannon tilaa tai saavutettavuustestien tulosta. Kuvan 2 musta Esc-ilmoitus on selaimen koko näytön ohje, ei sivuston elementti.

**Päätös:** säilytä nykyinen ilme ja korjaa reseptisivun palstajako, tiedon järjestys ja toistuvat toiminnot. Ruoan valmistaminen sekä oman annoksen tietojen ymmärtäminen ohjaavat esitysjärjestystä.

| Kuva | Näkymä | Vahvistettu kuvahavainto | Suunnitteluratkaisu |
| --- | --- | --- | --- |
| 1 – `155651` | Reseptin yläosa | Sama neljän kielen valinta näkyy kahdessa paikassa; otsikon, toimintojen ja kuvan välissä on useita rivejä. | Yksi kielivalitsin ylätunnisteeseen; tiiviimpi yläosa, selkeä päätoiminto ja rauhallinen metatietorivi. |
| 2 – `155714` | Ainekset ja valmistus | Palstat ovat tasaleveät ja lyhyt aineskortti venyy pitkän valmistuskortin korkuiseksi. | Leveällä näytöllä noin 40/60-jako ja korttien luonnolliset korkeudet; kapealla yksi palsta. |
| 3 – `155737` | Ravinto- ja GK-yhteenveto | Pitkä kortti käyttää vain vasenta puolikasta; oikea puoli jää tyhjäksi. | Ravintotiedoille oma koko sisältöalueen levyinen osio ruoanvalmistusalueen jälkeen. |
| 4 – `155748` | Suljetut lisätiedot ja footer | Tavalliset ravintoarvot ovat viimeinen avattava osa; reseptikirjapainike poikkeaa muiden toimintojen tyylistä. | Ravintotaulukko näkyviin ennen lisätietoja; reseptikirjalle nykyiseen ilmeeseen sopiva painiketyyli. |
| 5 – `155833` | Miten arvio laskettiin | Oman verensokerivasteen vaihtelua koskeva sama lause näkyy osion alussa ja lopussa; menetelmää selitetään useaan kertaan. | Yksi ymmärrettävä laskentaperustelu; olennaiset epävarmuudet näkyviin yhteenvedossa. |
| 6 – `155844` | Tutkimuslähteet ja tekniset tiedot | Tunnisteet tulevat ennen ymmärrettäviä lähdenimiä; lähdehuomautukset ovat osin englanniksi. | Luettavat lähdenimet ja käyttötarkoitus ensin, alkuperäiset tunnisteet ja versiot viimeiseksi erilliseen avattavaan osaan. |
| 7 – `155900` | Avattu ravintotaulukko | Netto- ja kokonaishiilihydraatit, proteiini ja rasva löytyvät vasta pitkien lisätietojen jälkeen. | Nykyiset arvot näkyvään, selvästi yhden reseptiannoksen taulukkoon. |

Näyttökuvia tai niissä näkyvää selaimen muuta sisältöä ei lisätä julkiseen repoon. Taulukon kuvatunnisteet viittaavat tämän katselmuksen käyttäjäaineistoon.

### Nykyisestä koodista varmistetut lähtökohdat

Tarkistettu main: `c471c763f7ec5e589a8e459b94f667af5b4e8ef0`. Koodihavainnot selittävät kuvien rakennetta, mutta eivät todista paikallisen buildin revisiota.

- [Reseptisivu](https://github.com/ozirix-dev/Reseptit/blob/c471c763f7ec5e589a8e459b94f667af5b4e8ef0/site/src/features/recipes/RecipePage.tsx) sijoittaa ainekset, valmistuksen ja ravintopaneelin samaan `recipe-layout`-ruudukkoon. [Tyylit](https://github.com/ozirix-dev/Reseptit/blob/c471c763f7ec5e589a8e459b94f667af5b4e8ef0/site/src/styles.css) tekevät siitä 740 CSS-pikselistä lähtien kaksi tasaleveää palstaa; korttien venymistä rivin korkeuteen ei estetä.
- [Ylänavigaatio](https://github.com/ozirix-dev/Reseptit/blob/c471c763f7ec5e589a8e459b94f667af5b4e8ef0/site/src/SiteNavigation.tsx) osaa jo siirtyä saman reseptin käännökseen. Puuttuvan käännöksen varakohde nimetään reseptihakemistoksi. [Reseptikirjapainike](https://github.com/ozirix-dev/Reseptit/blob/c471c763f7ec5e589a8e459b94f667af5b4e8ef0/site/src/features/recipe-book/RecipeBookButton.tsx) avaa dialogin ja sisältää sulkemisen jälkeisen fokuksen palautuksen.
- Reseptisivun `nutritionContent` käyttää suoraan `recipe.nutrition`-arvoja. [Oman annoksen yhteenveto](https://github.com/ozirix-dev/Reseptit/blob/c471c763f7ec5e589a8e459b94f667af5b4e8ef0/site/src/features/recipes/RecipePortionSummary.tsx) ja reseptisivun GK-yhteenveto käyttävät erillistä `eatenPortion`-kerrointa. Nämä eivät ole sama annossidonta.
- [GK-perustelukomponentissa](https://github.com/ozirix-dev/Reseptit/blob/c471c763f7ec5e589a8e459b94f667af5b4e8ef0/site/src/features/glycemic-load/GlycemicLoadEvidence.tsx) on tarkoituksellinen piilotettu tulostusvastine. Sitä ei poisteta pelkän sisältöpuun toiston perusteella. Banh mi -kuvan 5 näkyvä tekstitoisto on eri havainto kuin aiemman Cajun-tekstipuun mahdollinen kaksoiskappale.

### 1. Säilytettävä ilme ja reseptin yläosa

Säilytä tumma vihreä, vaalea tausta, nykyiset serif-otsikot, leipätekstikoko, reseptikuva ja lukupalstan nykyinen enimmäisleveys. Kuvista ei johdeta yleistä tarvetta pienentää fontteja tai leventää koko sivustoa.

Tiivistä vain reseptisivun ylätilaa: tavoite `recipe-page`-osion ylätäytteelle on 1,75 rem nykyisen 2,5 remin sijaan. Rajaa sääntö reseptisivuun. Otsikon nykyinen koko ja luonnollinen rivittyminen säilyvät; ensin poistetaan toisteinen käyttöliittymä. Reseptikuva säilyy nykyisellä kuvanhallinnalla, eikä sitä piiloteta oletuksena.

Yläosan järjestys on murupolku ja kategoria → otsikko ja ingressi → aika sekä vaikeustaso yhtenä rauhallisena rivinä → toiminnot → kuva. `Siirry valmistusohjeeseen` säilyy vihreänä päätoimintona. `Tulosta resepti` säilyy toissijaisena painikkeena. `Ilmoita reseptivirhe` esitetään kevyempänä tekstipainikkeena, joka avaa nykyisen palautetoiminnon; sen nimi, näkyvä fokus ja vähintään 44 CSS-pikselin korkuinen käyttöalue säilyvät. Pelkkiä kuvakkeita ei käytetä näiden nimien korvikkeena.

### 2. Yksi kielivalinta ja löydettävä reseptikirja

Poista reseptin otsikkoalueen toinen kielirivi. Käytä nykyistä ylätunnisteen kielivalitsinta myös reseptisivulla. Käännöksen tulee avata sama resepti; puuttuva käännös säilyttää näkyvän reseptihakemisto-merkinnän. Mobiilivalikon, näppäimistön ja kielenvaihdon toiminta tarkistetaan tällä muutetulla polulla.

Lisää `Oma reseptikirja` tekstillä nimettynä painikkeena pää- ja mobiilinavigaatioon. Säilytä footerin painike. Käytä nykyisten toissijaisten toimintojen typografiaa, reunusta, kulmia ja fokusilmaisua. Nykyinen dialogi, asetuksiin perustuva saatavuus ja käyttöoikeusrajat säilyvät. Ylävalikkoon lisääminen ei aktivoi toimintoa tuotannossa tai laajenna käyttäjäjoukkoa. Jos avaajia on useita, sama dialogi avautuu ja sulkeminen palauttaa fokuksen juuri käytettyyn avaajaan.

### 3. Ainekset ja valmistus: noin 40/60, luonnolliset korkeudet

Leveässä reseptinäkymässä ainekset saavat noin 40 % ja valmistus noin 60 % käytettävissä olevasta sisällön leveydestä. Ruudukon kortit kohdistetaan yläreunaan; lyhyen aineskortin taustaa ei venytetä valmistuskortin alareunaan. Nykyinen väli, otsikkotyyli ja tekstin luettavuus säilyvät.

Kapeassa näkymässä järjestys on ainekset → valmistus. Kahden palstan ratkaisu sallitaan vain, kun pitkät ainesnimet ja ohjeteksti mahtuvat luettavasti; nykyinen 740 CSS-pikselin vaihtumiskohta on toteutuksen lähtökohta, ei vaatimus pitää kahta palstaa väkisin. Sama looginen järjestys säilyy myös DOMissa ja näppäimistökäytössä.

Työvaiheiden numerot, valintaruudut ja etenemislaskuri säilyvät. Valintaruudun saavutettava nimi kertoo työvaiheen numeron ja sen yhteys vaiheen tekstiin varmistetaan myös ohjelmallisesti. `Nollaa työvaiheet` jää toissijaiseksi ja on poissa käytöstä, kun mitään ei ole merkitty tehdyksi. Normaalia nollausta varten ei lisätä vahvistusdialogia. Nykyistä valmistustilan säilymistä, fokuksen palautumista tai tulostusta ei muuteta asettelun sivuvaikutuksena.

### 4. Ravintotiedot omaksi koko sisältöalueen levyiseksi osioksi

Ruoanvalmistusalueen jälkeen tulee oma `Ravintotiedot ja GK-arvio` -osio. Se käyttää molempien ruoanvalmistuspalstojen yhteisen leveyden. Selittävän tekstin rivipituus rajataan silti noin 65–75 merkkiin; koko selaimen levyistä tekstiseinää ei tehdä.

Oletuksena näkyvä järjestys:

1. **Yksi reseptiannos:** energialle (kcal) ensimmäinen paikka, sen jälkeen nykyinen nettohiilihydraatti-, kokonaishiilihydraatti-, proteiini- ja rasvataulukko sekä lyhyt nykyinen arvioita koskeva huomautus. Taulukon yhteyteen varataan kaksi avattavaa ryhmää: **Vitamiinit** ja **Kivennäis- ja hivenaineet**. Koko kokonaisuus kuvaa yhtä reseptiannosta; tavallinen ravintotaulukko ei enää ole alimmaisessa suljetussa osiossa. Uusien tietojen näyttämisehdot ovat kohdassa 4a.
2. **Oma syötävä annos:** nykyinen valitsin sekä siihen sidotut hiilihydraatti- ja GK-tiedot. Näkyvä teksti ilmaisee, että nämä luvut koskevat valittua määrää.
3. **Arvion rajat:** GK-luokan epävarmuus, arvion luotettavuus ja kyseisen arvion olennainen kattavuusrajaus luvun yhteydessä.
4. **Miten arvio muodostuu?** avattavana.
5. **Lähteet** avattavana.
6. **Tekniset tiedot** viimeisenä avattavana.

### 4a. Tilavaraus energialle, vitamiineille sekä kivennäis- ja hivenaineille

**Suunnittelupäätös 1.12.2026:** uudet tiedot kuuluvat samaan **Yksi reseptiannos** -kokonaisuuteen ennen erillistä oman syötävän annoksen valitsinta. Varaus tehdään rakenteeseen, ei suureksi tyhjäksi kortiksi. Nykyisen ravintotaulukon ilme ja selkeä nimi–arvo–yksikkö-rakenne riittävät.

| Tieto | Paikka ja oletustila | Esitysehto |
| --- | --- | --- |
| Energia | Näkyvän yhden reseptiannoksen yhteenvedon ensimmäinen rivi: **Energia**, arvo ja **kcal**. | Näytä luku vain käytettävissä olevasta, hyväksytystä saman annosperusteen tiedosta. Jos arvo puuttuu, riveillä käytetään tekstiä **Ei tietoa**, ei nollaa tai keksittyä esimerkkilukua. |
| Vitamiinit | Oma oletuksena suljettu **Vitamiinit**-ryhmä kiinteän ravintotaulukon jälkeen. | Näytä ryhmän avaus, kun siinä on esitettävää tietoa. Aineen nimi, määrä ja oma yksikkö ovat samassa rivissä; esimerkiksi mg- ja µg-arvoja ei muotoilla automaattisesti grammoiksi. |
| Kivennäis- ja hivenaineet | Oma oletuksena suljettu **Kivennäis- ja hivenaineet** -ryhmä vitamiinien jälkeen, edelleen saman annosotsikon alla. | Sama annos- ja lähdeperuste kuin muilla kiinteillä arvoilla. Älä esitä puuttuvia aineita nollapitoisuuksina tai päättele ryhmän kattavuutta pelkästä rivimäärästä. |

Kun mikroaineiden ryhmästä ei ole yhtään arvoa, sen tyhjää avauspainiketta ei näytetä. Jos tietoja puuttuu tai kattavuus on osittainen, yksi tiivis yhteinen ilmoitus **Kaikkia ravintotietoja ei ole saatavilla** kertoo tilanteen. Tunnetut arvot saavat silti näkyä; pitkä tyhjien ravintoainerivien luettelo tai jatkuvaa latausta näyttävä koriste ei kuulu näkymään. Aineistossa vahvistettu nolla ja puuttuva tieto säilyvät eri tiloina. Nykyinen julkaisematta pidetyn tiedon merkitys säilyy erikseen.

Arvojen lähde, annosperuste ja tarvittava epävarmuus on pystyttävä jäljittämään nykyisestä lähdeosasta. Kunkin aineen oma yksikkö ja mahdollinen tarkempi muoto säilyvät; eri ravintoaineiden tai niiden muotojen arvoja ei yhdistetä tällä UI-muutoksella. Energiaa ei lasketa tässä työssä makroriveistä, eikä vitamiini- tai kivennäisainelukuja tuoteta arvaamalla. Olemassa olevien energiakenttien ja mikroainetietojen saatavuus selvitetään toteutuksen alussa; tiedon puute ei estä sovittuja taittokorjauksia.

Tämän varauksen yhteydessä ei lisätä saantisuositusprosentteja, henkilökohtaisia ravitsemustavoitteita, uutta tietolähdeintegraatiota tai laskentamallia. Mahdollinen uusi ravintotieto tarkistetaan nykyisen ravintotyön työnjaon mukaan ennen sen näyttämistä. Käyttöliittymätekstit sekä arvojen ja yksiköiden luettava esitys suunnitellaan FI/EN/SV/TH:lle.

### 5. Annosperusteet erotetaan, laskentaa ei yhdistetä ulkoasulla

Aineksien `Valmistettavat annokset` ja ravintoyhteenvedon `Oma syötävä annos` säilyvät eri valintoina ja nykyisillä nimillään. Ensimmäinen muuttaa valmistettavaa erää, jälkimmäinen omaan syötävään määrään sidottuja arvioita.

Kiinteä ravintotaulukko sekä energian, vitamiinien ja kivennäis- ja hivenaineiden varaukset merkitään nimenomaisesti **yhdelle reseptiannokselle** ja sijoitetaan oman annosvalitsimen ulkopuolelle. Niitä ei esitetä valitsimen mukana skaalautuvina. Tarvittaessa käytetään lyhyttä selitettä: `Annosvalinta koskee alla olevia hiilihydraatti- ja GK-tietoja. Yllä olevat ravintotiedot kuvaavat yhtä reseptiannosta.`

Kuvissa näkyviä arvoja ei pyöristetä uudelleen, lasketa yhteen tai korvata tässä UX-muutoksessa. Puuttuvia tai pidätettyjä arvoja ei muuteta nolliksi eikä lisätä näkyvään taulukkoon. Molempien annosvalintojen riippuvuudet tarkistetaan toteutuksessa; makrojen uuden annosskaalauksen lisääminen ei kuulu tähän rajaukseen.

### 6. Epävarmuus näkyviin, toisteiset selitykset yhteen

Näytä **Arvion luotettavuus: matala** kokonaisena nimikkeenä GK-arvion vieressä silloin, kun tämä on aineiston nykyinen luotettavuus. `GK-luokka on epävarma` ilmaisee eri asian ja säilyy tarvittaessa erikseen. Pelkkää vihreää `Matala`-merkkiä ei käytetä, koska se voisi näyttää matalalta GK-luokalta tai myönteiseltä luokitukselta.

Kuvan yhden reseptiannoksen valinnalla näkyvä 0,17 g on esimerkki nykyisestä kattavuusrajauksesta. Rajaus säilyy tiiviinä GK-arvion yhteydessä ja päivittyy nykyisen annossidonnan mukaisesti; sitä ei kovakoodata eikä sen laskentaa muuteta. Tähän katselmukseen ei sisälly luvun oikeellisuuden varmentamista. Merkityksellistä epävarmuutta ei siirretä kokonaan avattavan osion taakse.

Avattavassa laskentaselityksessä kukin asia kerrotaan kerran. Oman verensokerivasteen vaihtelua koskeva toistuva lause yhdistetään yhdeksi nykyisen merkityksen säilyttäväksi huomautukseksi. Yleinen vanhojen ja uusien laskentamallien historia kuuluu menetelmäsivulle; reseptillä kerrotaan oman arvion peruste ja rajaus. Historiallista tietoa tai lähdeviitteitä ei poisteta. Tulostusversiossa tarvittava huomautus säilyy myös silloin, kun näyttöesityksen kappaleita järjestellään.

### 7. Ymmärrettävät lähteet ennen teknisiä tunnisteita

Lähteissä esitetään ensin luettava ainesosan tai lähteen nimi, sen käyttötarkoitus ja alkuperäinen linkki. Hiilihydraattitiedon lähde ja GI-vertailuarvon lähde erotetaan; sama lähde ei saa näyttää todistavan molempia, ellei se sitä tee.

Alkuperäiset lähdenimet, käyttöehdot, tunnisteet ja versiot säilyvät saatavilla. Sivuston omat selitteet kirjoitetaan käyttöliittymän kielellä; alkuperäistä lähdetekstiä ei nimetä huomaamatta omaksi käännökseksi. `CATEGORY_MEAN`-tyyppiset luokituskoodit sekä pitkät aineistotunnisteet esitetään viimeisessä teknisessä osiossa. Pitkät merkkijonot rivittyvät myös kapealla näytöllä.

Nykyiset `Arvion perusteet ja lähteet` ja ruokakohtaisen huomion lähdelinkki nimetään käyttötarkoituksensa mukaisesti. Niitä ei yhdistetä pelkän samankaltaisen sanamuodon vuoksi, jos kohteet tai todistettavat asiat eroavat.

### 8. Valmistustekstin toimituksellinen selkeys

Työvaiheissa näkyvä `luettelon paistoöljy`, `ainesosaluettelon mukaisessa versiossa` ja valmispatongin taikinaa koskeva selitys tekevät helposta työvaiheesta raskaan. Suunnittelupäätös on käyttää lyhyttä tekemistä kuvaavaa lausetta ja sijoittaa tarpeellinen reseptikohtainen huomautus välittömästi asianomaisen vaiheen yhteyteen.

Esimerkiksi `Kuumenna öljy pannulla ja paista kananmunat kypsiksi. Mausta tarvittaessa suolalla.` on tavoiteltu esitystapa. Tuoreen porkkanan, etikan ja korianterin rajaus säilytetään merkitykseltään samana, kun sen tekstiä tiivistetään. Tämä esimerkki on toimituksellinen tavoite, ei tämän PR:n reseptimuutos. Reseptin hyväksyttyyn sisältöön tai käännöksiin kohdistuva muutos tarkistetaan niiden nykyisen työnjaon mukaan.

### Toteutuksen rajaus ja järjestys

1. **Taitto ja löydettävyys:** 40/60-valmistusalue, luonnolliset korttikorkeudet, koko sisältöalueen levyinen ravinto-osio, yksi kielivalitsin, yläosan tiivistys sekä reseptikirjan näkyvä ja yhtenäinen painike.
2. **Tietojen esitys:** näkyvä yhden reseptiannoksen ravintotaulukko, energian kcal-paikka sekä vitamiinien ja kivennäis- ja hivenaineiden avattavat ryhmät tietojen saatavuuden mukaan; erillinen oman annoksen yhteenveto, näkyvät epävarmuusmerkinnät sekä menetelmän, lähteiden ja teknisten tietojen järjestys.
3. **Sanamuodot:** toiston poisto ja rajatut käyttöliittymäselitteet. Reseptikohtainen toimitustyö ei estä ensimmäisten taittoparannusten etenemistä.

Tekniset kohteet ovat nykyinen `RecipePage.tsx`, reseptiin rajatut tyylit, `SiteNavigation.tsx`, `RecipeBookButton.tsx` sekä tarpeen mukaan nykyiset annos- ja GK-esityskomponentit. Lopulliset kirjoituspolut ja yksi toteutusomistaja tarkistetaan toteutusvaiheen alussa. Tässä PR-päivityksessä muutetaan edelleen vain tätä muistiota.

### Kohdennettu hyväksymisraja

- Työpöydällä aineskortti ei veny tyhjänä ja ravintotiedot eivät jää yksin puolikkaaseen palstaan. Pitkät otsikot ja lähdenimet mahtuvat nykyisellä tekstikoolla.
- Kapealla 320–360 CSS-pikselin näkymällä ja 200 % zoomilla järjestys säilyy ymmärrettävänä ilman sivusuuntaista vierityspakkoa. FI/EN/SV/TH:n muuttuneet polut tarkistetaan.
- Päätoiminto, kielivalinta, reseptikirjadialogi, annosvalitsimet, työvaiheet ja lisätietojen avaus/sulku toimivat näppäimistöllä; fokus pysyy näkyvissä ja palautuu asianmukaisesti. Painikkeiden ja avattavien otsikoiden käyttöalueita ei pienennetä.
- Vaihdettaessa valmistettavaa erää tai omaa syötävää annosta arvot, niiden annosperuste ja apuvälinepalaute vastaavat nykyisiä laskentasidontoja. Puuttuva tieto ja julkaisematta pidetyt arvot säilyvät oikein merkittyinä.
- Energia-, vitamiini- ja kivennäis- ja hivenainevaraus ei sekoitu oman annoksen valitsimeen. Tarkista tiedon puuttuminen, osittainen aineisto, vahvistettu nolla ja omat yksiköt. Kapealla näytöllä nimi, määrä ja yksikkö pysyvät ymmärrettävästi yhdessä; tyhjät ryhmät eivät vie suurta tilaa. Näytettävän ja tulostettavan tiedon annosperuste säilyy samana.
- Lähteet, epävarmuus ja tulostuksen tarvittavat sisällöt säilyvät. Tulostusvastineita ei poisteta sisältöpuun perusteella, eikä aiemmin hyväksyttyä valmistustilan/fokuksen palautumista rikota.
- Dokumentin tarkistus ja kuvakatselmus eivät ole vuorovaikutus-, ravintolaskenta- tai saavutettavuushyväksyntä. Tulevan toteutuksen testit rajataan muuttuneisiin polkuihin ja pakolliseen CI:hin.
