# Recipavon ominaisuuksien toimitusmalli – Chat ja Codex 1–5

**Tila: pilotin käyttöönottoversio.** Valmisteltu 1.12.2026. Valmistelun ja integraation omistaja: Chat 1.

**Voimaantulo:** [PR #1087:n](https://github.com/ozirix-dev/Reseptit/pull/1087) yhdistämishetki GitHubissa, kun lopullinen käyttöönottodiffi on katselmoitu ja nykyiset integraatioportit täyttyvät. Ennen yhdistämistä tämä työhaaraversio on ehdotus. Pilotti koskee seuraavia kolmea soveltuvaa ominaisuustoimitusta.

Käyttäjän toimeksianto: suunnittele joustavampi ominaisuuksien lisäämisen malli, joka toimii Chat 1–5:llä ilman Codexia sekä Codex 1–5:n kanssa. Avaa draft-PR Chat 2–5:n oman vastuualueen katselmointiin. Roolijakoa saa ehdottaa muutettavaksi.

Tämä dokumentti kokoaa yhteisen työnjaon ja toimitusprosessin. Voimassa olevat käyttäjäpäätökset, [AGENTS.md](../../AGENTS.md) ja GitHubin suojaukset ohjaavat työtä. Käyttäjän 1.12.2026 päättämä Repo Guardin tilapäinen keskeytys on kirjattu [AGENTS.md:n poikkeuskohtaan](../../AGENTS.md#temporary-repo-guard-policy); sitä sovelletaan myös tämän mallin Repo Guard -viittauksiin. Malli ei siirrä olemassa olevien haarojen omistajuutta, käynnistä vanhoja toimeksiantoja tai myönnä muita poikkeuksia teknisiin portteihin. Yhteensovitetut ohjeet ja käyttöönoton katselmointi on kuvattu luvussa 10.

## 1. Päivittäinen toimintamalli

1. **Sovi käyttäjälle näkyvä lopputulos.** Kirjaa PR-kuvaukseen muutama havaittava hyväksymisehto, rajaus ja tavoiteltu toimitusvaihe. Tavallinen ominaisuus ei tarvitse erillistä suunnittelu-PR:ää. Laajan kokonaisuuden voi jakaa itsenäisesti hyödyllisiin toimituksiin.
2. **Nimeä yksi toteutusomistaja ja yksi kirjoittaja.** Toteutusomistaja vie työn toteutuksesta korjauksiin ja tukee käyttöönottoa. Chat 1 huolehtii kokonaisuuden integraatiosta ja julkaisusta. Muut osallistuvat osaamisensa mukaan; käyttäjä ei kuljeta työpakettia roolilta toiselle.
3. **Varmista suorituskyky ennen laajaa toteutusta.** Missä koodi kirjoitetaan, testit suoritetaan ja käyttöpolku tarkistetaan? Tarvitaanko migraatio, ympäristöasetus tai erillinen aktivointi? Codexin puuttuminen ei yksin ole este. Puuttuva välttämätön suoritusympäristö tunnistetaan heti.
4. **Toteuta pienin hyödyllinen kokonaisuus omassa draft-PR:ssä.** Pyydä asiantuntijan neuvo ajoissa, jos se ratkaisee rajapinnan, tietoturvan, tiedon tai käyttöliittymän epävarmuuden. Toteutus, testaus ja rajatut arviot voivat edetä rinnakkain.
5. **Katselmoi vaikutusten mukaan.** Yksi pätevä, tekijästä riippumaton katselmoija riittää tavalliseen muutokseen. Mukaan otetaan vain muutoksen tarvitsemat erityisalat. Korjaukset ja uusintatarkistus kohdistuvat havaittuun ongelmaan.
6. **Jatka hyväksytyn tavoitteen loppuun.** Chat 1 tarkistaa ajantasaiset portit, koordinoi yhden integraation kerrallaan ja jatkaa main-CI:stä sovittuun julkaisuun. Jo annettua valtuutusta ei kysytä uudelleen. Pakollinen järjestelmän hyväksyntä suoritetaan sen omassa portissa.
7. **Todenna todellinen toimitusvaihe.** Päähaaraan yhdistetty, tuotantoon asennettu ja käyttäjälle käytettävissä oleva ominaisuus kirjataan erikseen. Tavallisen ominaisuustyön lopputulos on sovittu toimiva käyttäjäpolku.
8. **Pidä yksi ajantasainen tilannekuva.** PR-kuvaus kertoo omistajan, näytön, seuraavan toimen ja mahdollisen esteen. Katselmointikommentit säilyvät alkuperäisinä todisteina. Älä tee samoista tiedoista erillisiä luovutus-, hyväksyntä- ja loppuraporttiketjuja.

Malli otetaan käyttöön ilman uutta palvelua, pakollista lomakejärjestelmää tai yleistä kaikkien roolien kuittauskierrosta. Valmiin työn viimeistely ja todellisten vikojen korjaaminen menevät uuden keskeneräisen työn avaamisen edelle.

## 2. Mitä nykyisestä muutetaan ja miksi

Nykyinen [autonomiavaltuutus](https://github.com/ozirix-dev/Reseptit/issues/969#issuecomment-7212803624) sallii jo rutiinityön ilman toistuvia käyttäjäpäätöksiä. AGENTS.md edellyttää jo riskiperusteista katselmointia ja muuttumattoman näytön uudelleenkäyttöä. Tämä malli tekee niistä yhtenäisen käytännön ja korjaa hajanaisia rooli- ja suorittajaoletuksia. Uutta yleistä lupaa kaikkeen ei tarvita.

| Havaittu kitka | Ehdotettu toimintatapa |
| --- | --- |
| Työ odottaa Chat–Codex-luovutusta, vaikka sama vaihe on tehtävissä Chatissa. | Rooli ja käytettävä suorittaja erotetaan. Käytössä oleva valtuutettu suorittaja tekee työn samoilla hyväksymisehdoilla. |
| Usea chatti tarkistaa saman asian tai odottaa muiden kuittausta. | Yksi koordinoiva katselmoija ja selvästi rajatut lisäarviot vain vaikutusalueille. |
| Jokainen commit tai mainin eteneminen aloittaa hyväksymiskierroksen alusta. | Valtuutus säilyy. Näytön kelpoisuus arvioidaan muuttuneen sisällön ja testatun yhdistelmän perusteella. |
| Testiympäristön, tuotantoasetusten tai aktivoinnin tarve paljastuu lopuksi. | Toteutuksen ja toimituksen käytännön edellytykset selvitetään työn alussa. |
| Käyttäjä kokoaa ZIP-paketteja, välittää viestejä ja toistaa lupia. | Tekijä ja integraatio-omistaja hankkivat näytön ja hoitavat sallitut työvaiheet. Käyttäjälle jää vain asia, joka todella vaatii hänen päätöksensä tai käyttöoikeutensa. |
| Ohjeita täydennetään uusilla kerroksilla. | Käyttöönotossa korvataan vanhat päällekkäiset työnkulkuosuudet; tämä ei jää kuudenneksi rinnakkaiseksi toimintatavaksi. |

[PR #1079](https://github.com/ozirix-dev/Reseptit/pull/1079) on havaintoesimerkki: GitHubin 1.12.2026 tilannekuvassa 98 committia, 136 keskustelukommenttia ja 30 muuttunutta tiedostoa. Nämä määrät eivät yksin kerro, mitkä tarkistukset olivat tarpeettomia, eivätkä ne mittaa aktiivista työaikaa. [Tuotantoajo](https://github.com/ozirix-dev/Reseptit/actions/runs/46595978457) onnistui revisiolle `a220deac0cbca3eea133c7bb7c1bc32bf2a967fb`, mutta [pilotointiohje](../product/recipavo-private-recipe-book-pilot.md) määrittelee ominaisuuden oletuksena pois päältä. Asennuksen onnistumisesta ei voi päätellä aktivointia. Tämä ehdotus ei tarkista tai muuta kyseisen ominaisuuden nykyistä aktivointitilaa.

Myös avustajan toiminta kuuluu korjattavaan prosessiin: valtuutetun työn pysäyttäminen pelkkään väliraporttiin tai dokumentoimattoman lisähyväksynnän vaatiminen on toimintavirhe. Odottavan CI:n seuraaminen kuuluu keskeneräiseen tehtävään, kun suoritusympäristö sallii seurannan. Jos ajo keskeytyy tai työkalut eivät salli jatkamista, talleta täsmällinen jatkokohta; älä lupaa seurantaa, jota ei ole käynnissä.

## 3. Viisi roolia, käytössä olevat suorittajat

| Rooli | Vastuu ominaisuustyössä | Osallistumisen raja |
| --- | --- | --- |
| **1 – Tuote, integraatio ja julkaisu** | Rajaa käyttäjän tavoitteen, nimeää omistajan, järjestää integraation, tekee toimivaltansa mukaiset Ready-/merge-/julkaisupäätökset ja varmistaa lopputuloksen. | Chat 1:n nykyinen integraatio- ja julkaisuvastuu säilyy. Se käyttää kelvollista katselmointia eikä toista sitä. Codex 1 voi toimia nimettynä suorittajana voimassa olevan valtuuden ja porttien puitteissa. |
| **2 – Riippumaton laatu, turvallisuus ja yksityisyys** | Tarkistaa hyväksymisehdot, vikatilanteet, testinäytön ja muutoksen riskit. Tavallisen ominaisuuden oletuskatselmoija. | Ei ole kaikkien PR:ien pakollinen välityspiste. Voi myös toteuttaa, jolloin oman muutoksen riippumaton arvio tulee toiselta pätevältä tekijältä. |
| **3 – Sisältö, ravinto/GK ja tiedon oikeellisuus** | Vastaa resepti- ja korpustiedon merkityksestä, ravinto/GK-näytöstä sekä muutoksen koskemasta lähde- ja kielivastaavuudesta. | Tarvitaan, kun data, laskenta, väitteet, merkitys tai niiden käsittely muuttuu. Ei uutta ravintokatselmointia ominaisuuteen, jolla ei ole näihin vaikutusta. |
| **4 – Sovellustekniikka, testit ja toimitusympäristö** | Toteuttaa sovellus- ja palvelinratkaisuja, auttaa arkkitehtuurissa ja vastaa sovitusti testiympäristöistä, migraatioista, CI:stä ja teknisestä julkaisuvalmiudesta. | Rooli sisältää teknisen valmistelun ja toteutusvastuun. Kaikki koodimuutokset eivät kuitenkaan tarvitse Chat 4:n erillistä hyväksyntää. |
| **5 – Käyttökokemus ja saavutettavuus** | Suunnittelee, toteuttaa ja arvioi käyttäjäpolut, mobiilikäytön, näppäimistön, fokuksen, palautteen ja virheistä toipumisen. Arvioi myös käytön yksinkertaisuutta ja käyttäjän tarpeetonta työkuormaa. | Osallistuu käyttäjän toimintaan tai esitystapaan vaikuttavaan muutokseen. Tekijä ja riippumaton arvioija erotetaan myös käyttöliittymätyössä. |

### Rooli 5: käyttäjän työkuorman vähentäminen

Chat 5 ja Codex 5 arvioivat sovitun käyttöpolun lisäksi, aiheuttaako tekninen toteutus käyttäjälle tarpeettomia klikkauksia, hyväksyntäkyselyitä, uudelleenkirjautumisia, käsin tehtäviä siirtoja tai virheistä palautumisen työvaiheita. Tavoitteena on, että käyttäjä voi antaa tehtävän ja saada ymmärrettävän, toimivan lopputuloksen ilman tarpeetonta ylläpitotyötä.

- Tee toimintatila ja seuraava toiminto selviksi. Erota helposti sekoittuvat toiminnot, ehkäise vahinkoklikkauksia ja tarjoa tarvittaessa turvallinen peruutus tai palautuminen. Käyttäjän virhe ei yksin osoita käyttöliittymävirhettä, mutta toistuva tai helposti vältettävä erehdys on tutkittava.
- Arvioi todellinen käyttöpolku sekä tarvittaessa työvälineiden käyttäjälle aiheuttama kitka. Suhteuta näyttö muutoksen vaikutukseen; erota käyttöliittymän todettu vika, testausympäristön este ja parannusehdotus toisistaan. Älä väitä suorittamatonta saavutettavuustestiä läpäistyksi.
- Chat 5 voi määrittää hyväksymisehdot ja välittää rajatun toteutus- tai korjaustarpeen Codex 5:lle nykyisen PR:n kautta. Nimetty toteuttaja vie työn eteenpäin ja kirjaa todellisen tuloksen samaan PR:ään. Käytä yhtä omistajaa ja kirjoittajaa; älä tee Chat–Codex-luovutuksesta pakollista lisäporrasta.
- Jos kitkan juurisyy on autentikoinnissa, CI:ssä, työvälineessä tai muussa toisen roolin vastuulla olevassa järjestelmässä, välitä havainto ja tarvittava hyväksymisehto vastuulliselle omistajalle nykyisen GitHub-jonon kautta. Älä rakenna rinnakkaista infrastruktuuria tai poista oikeita turvallisuus-, riippumattomuus- tai julkaisuportteja. Chat 1:n integraatio- ja julkaisuvastuu säilyy.

Rooli on osaamisvastuu. PR:n kirjoitusomistajuus on työkohtainen. Toteutusomistaja on oletuksena myös kirjoittaja; eri kirjoittaja nimetään vain todellisessa työnjaossa. Toteutusomistaja voi olla mikä tahansa rooli; esimerkiksi Chat 5 voi tehdä koko rajatun käyttöliittymäominaisuuden ja Chat 4 palvelinominaisuuden. Katselmoijan pätevyys ja riippumattomuus ratkaisevat, ei pelkkä numero. Saman roolin Chat ja Codex eivät muodosta kahta pakollista hyväksyntäporrasta. Pelkkä roolinumeron tai nimikkeen vaihtaminen ei tee saman tekijän itsearviosta riippumatonta katselmointia.

| Käyttötila | Käytännön toteutus |
| --- | --- |
| **Chat 1–5, ei Codexia** | Nimetty Chat kirjoittaa omalla sallitulla GitHub-/työtilavälineellään, testit suoritetaan käytettävissä olevassa CI:ssä tai hyväksytyssä testiympäristössä ja selainpolku tarkistetaan käytettävissä olevalla selaimella. Puuttuva Codex ei edellytä uutta toimeksiantoa. |
| **Codex 1–5 käytössä** | Codex suorittaa sille nimetyn roolin työn omassa työpuussa ja haarassa. Sama PR-kuvaus, näyttö ja katselmointivaatimus kelpaavat. Käyttämätöntä Chat-työparia ei tarvitse käynnistää kuittaamaan jokaista vaihetta; Chat 1:n integraatiovastuu ja tallennettu valtuutus säilyvät. |
| **Sekatyö tai suorittajan vaihtuminen** | Säilytä PR, rajaus ja kelvollinen näyttö. Kirjaa uusi kirjoittaja vasta, kun vanhan kirjoitukset ovat päättyneet ja haara/HEAD sekä mahdollinen varaus on varmennettu. Epäselvä omistajuus pysäyttää kyseisen haaran kirjoitukset. |

Kun roolin 1 suoritus on voimassa olevalla valtuutuksella osoitettu nimetylle Codex 1:lle, tämä hoitaa saman toimitusketjun ilman erillistä Chat 1:n joka-vaiheen kuittausta. Pelkkä nimi tai keskustelun vaihtuminen ei anna tätä valtuutta. Chat 1:n projektitason vastuu ja nykyiset portit säilyvät. PR-kuvauksesta käyvät ilmi nimetty suorittaja, tehtävän rajaus ja soveltuva valtuutus. Pelkkä tämän mallin käyttöönotto ei delegoi yksittäistä operaatiota tai muuta autentikoituja oikeuksia.

Kaikilla suorittajilla ei ole samoja työkaluja tai oikeuksia. Tee alussa tarpeeseen suhteutettu kyvykkyystarkistus: repo, kirjoitusreitti, testien suorituspaikka ja tarvittava käyttöpolun tarkistus. Jos välttämätön paikallis- tai palvelinympäristö puuttuu, Chat 4 selvittää sallitun suorituspaikan; tavallinen vihreä sivustobuild ei korvaa puuttuvaa tietokantatestiä. Käyttäjän koneesta ei tehdä oletusarvoista testipalvelinta.

Varmista tarvittavan ajon runtimeversio, lukitut riippuvuudet, aineisto- ja kuvalähteet sekä tuotosta ohjaavat asetukset työn tarpeen mukaan olemassa olevilla valmistelukeinoilla. Generoidun aineiston ajantasaisuus varmennetaan erikseen; checkoutin HEAD tai puhdas Git-tila ei yksin todista sen vastaavan testattavaa revisiota ja asetuksia. Aiempi kelvollinen varmennus voidaan käyttää uudelleen, kun sen kattamat edellytykset eivät ole muuttuneet.

[Käännöspolitiikka](../translation-review-policy.md) käyttää pätevää, tekijästä riippumatonta Chat- tai Codex-merkitysvertailua samalla lähde/käännös-hashien ja havaintojen näytöllä. Rekisteripolut ja nykyiset `codex_review`-kenttänimet säilyvät yhteensopivina. Todellinen arvioija ja kattavuus luetaan alkuperäisestä `reference`-viitteestä; Chat-arviota ei nimetä Codexin tai ihmisen tekemäksi. Tarvittava ihmispäätös säilyy erillisenä.

Nykyisiä `Kokki-Codex`-tunnisteita, haaroja tai omistajuuksia ei nimetä takautuvasti uudelleen. Uusien `Codex N` -töiden merkinnät ja nykyisen Chat-metadata-tarkistimen rajat on kuvattu [omistajuusohjeessa](../rinnakkaisten-chatien-omistajuus.md). Roolimerkintä ei ole autentikoitu henkilöllisyys. Samalla GitHub-tilillä toimivat Chatit voivat kirjata sisällöllisen arvion, mutta ne eivät voi teeskennellä eri GitHub-käyttäjien muodollisia hyväksyntöjä.

Aktiivisia projektikeskusteluja on käyttäjän päätöksen mukaan enintään viisi. Käytetään nykyisiä Chat 1–5 -keskusteluja; 102 arkistoitua keskustelua ei haeta, lueta tai aktivoida. Keskustelun vaihtuminen ei itsessään siirrä tehtävää. `#CODEX`-viesti tulkitaan asiayhteydestään työviestiksi: se ei automaattisesti käynnistä toteutusta, rinnakkaistyötä tai GitHub-muutosta.

## 4. Katselmoinnin laajuus

Luokittelu perustuu vaikutukseen ja todelliseen diffiin. Tekijä ehdottaa luokan, riippumaton katselmoija tarkistaa sen oman arvionsa yhteydessä. Chat 1 ratkaisee epäselvän rajauksen; erillistä luokitteluhyväksyntäkokousta ei ole.

| Luokka | Esimerkki | Riittävä käsittely |
| --- | --- | --- |
| **A – pieni vaikutus** | Ei-normatiivinen dokumentti tai teksti-/tyylikorjaus ilman merkitys-, toiminta-, tietosuoja- tai julkaisumuutosta. | Yksi rajattu riippumaton tarkistus ja vaikutukseen soveltuva näyttö. GitHubin vaatimat tarkistukset säilyvät. |
| **B – tavallinen ominaisuus** | Rajattu toiminnallisuus olemassa olevien oikeuksien ja rajapintojen sisällä. | Yksi pätevä riippumaton katselmoija, havaittavat hyväksymisehdot sekä muuttuneen toiminnan testit. Tarvittava UX- tai muu osaaminen voidaan kattaa samalla arviolla. |
| **C – herkkä tai epäselvä vaikutus** | Tunnistautuminen, käyttöoikeus, henkilötieto, migraatio, ravinto/GK, ruokaturvallisuus, julkaisulogiikka, CI-/turvaportti tai normatiivinen toimintamalli. | Koordinoiva riippumaton katselmoija ja vain kyseisten riskialueiden tarvitsemat lisäarviot. Jo voimassa olevat sisältö- ja julkaisuhyväksynnät säilyvät. |

Yhden pätevän riippumattoman arvion kattamia kysymyksiä ei tarkisteta uudelleen vain toisen roolin nimissä. Yhdistelmämuutoksen korkein todellinen riski määrää sen käsittelyn. Epäselvän osa-alueen ratkaiseminen ei vaadi automaattisesti kaikkien muiden osien uudelleentarkistusta. Muutoksen pilkkominen ei saa piilottaa sen yhteistä vaikutusta.

### Riskialueen näyttö, kun kyseinen käyttäytyminen muuttuu

| Vaikutusalue | Mitä näytön on ratkaistava |
| --- | --- |
| **Auth, RLS ja yksityiset tiedot** | Anonyymin, käyttäjien A/B ja tarvittavan toimitusroolin oikeudet palvelimella; toisen tietojen lukemisen ja muuttamisen esto; muuttuneet CRUD/RPC/palvelinpolut; yksityisten vastausten, lokien ja välimuistin käsittely. Soveltuvin osin istunnon päättyminen, toistettu kirjoitus ja vanhan revision päivitys. |
| **Tietokanta ja ympäristö** | Muuttunut migraatio suoritetaan puhtaaseen ympäristöön sekä käytössä olevan skeeman päivityspolkuun, jos sellainen on. Testattu koodi, skeema, olennaiset asetukset ja runtime tunnistetaan. Palautus/deaktivointi suunnitellaan; koodin rollback ei automaattisesti peru jo kirjoitettua dataa. |
| **Reseptit, ravinto, GK, korpus ja kielet** | Muuttuneiden lähteiden, yksiköiden, annosten, saannon, laskennan ja merkitysvastaavuuden näyttö. Puuttuva arvo ei muutu nollaksi. Nykyiset F25-, karanteeni-, FI-lähde-, ravinto-, GK-, kuva- ja käännösportit säilyvät vaikutuksensa mukaisesti. Koko korpuksen uudelleenarviointi perustellaan yhteislogiikan tai aineiston vaikutuksella. |
| **Käyttöliittymä ja saavutettavuus** | Muuttunut pääpolku sekä tyhjä, odottava, virheellinen ja onnistunut tila; näppäimistö, fokus, ymmärrettävät nimet ja palaute; pieni näyttö ja tarvittava zoomaus. Automaattinen testi ja kohdennettu selainhavainto täydentävät toisiaan. |
| **CI, hyväksyntä- tai julkaisulogiikka** | Sekä sallittu tapaus että väärän revision, puuttuvan näytön, muuttuneen oikeuden ja epäselvän tilan torjunta. Vaadittu tarkistus ei saa kadota, tulla ohitetuksi tai muuttua vihreäksi tekemättä luvattua työtä. |

Korpus–indeksi-pariteetti osoittaa tuotosten vastaavuuden; se ei yksin osoita FI-lähteen, ravinto/GK-laskennan tai käännöksen merkityksen oikeellisuutta. Sama pätevä riippumaton katselmointi voi kattaa useita vaatimuksia, kun sen näyttö ja päätös kattavat ne nimenomaisesti.

Muuttuneessa käyttöliittymän virhepolussa todennetaan myös, miten käyttäjä korjaa tilanteen, yrittää uudelleen tai peruuttaa. Syötteen käsittely, fokuksen palautuminen ja apuvälineelle välittyvä palaute tarkistetaan soveltuvin osin ja tietosuojarajoja noudattaen. Epäselvää tallennustulosta ei esitetä onnistumisena eikä uudelleenyritys saa tehdä tahattomia kaksoiskirjoituksia. Tarkistus rajataan muuttuneeseen polkuun ja sen riippuvuuksiin; yksityisen syötteen pysyväistallennusta ei edellytetä.

Taulukko ei määrää koko pakettia jokaiselle muutokselle. Reseptikirjan painikkeen pelkkä sanamuotokorjaus ei uusi kaikkia RLS-testejä. Uusi yksityinen kirjoituspolku vaatii oikeusnäytön, vaikka käyttöliittymämuutos olisi pieni. Suunnitelma, testitiedosto ja suoritettu testi ovat eri asioita; raportissa kerrotaan, mikä niistä on olemassa.

## 5. Yksi työkuvaus ja selkeät toimitusvaiheet

Työn tilanne ylläpidetään PR-kuvauksessa. Käytä olemassa olevaa issuea laajan kokonaisuuden tai riippuvuuksien ohjaamiseen, jos sellainen on; jokainen pieni ominaisuus ei tarvitse uutta issuea. Katselmointitulokseen ja alkuperäiseen CI- tai testinäyttöön linkitetään, niitä ei kopioida jokaiseen keskusteluun.

Katselmointipyyntö ja aineisto kirjataan PR:ään. Aktivoituva rooli lukee sille osoitetut avoimet pyynnöt GitHubista. Saatavilla olevaa, valtuutettua viestikanavaa voidaan käyttää ilmoittamiseen, mutta vastaanottokuittaus ei ole uusi hyväksyntäporras. Jos rooli ei ole aktiivinen eikä sitä voi käynnistää käytettävissä olevilla välineillä, tämä on todellinen odotus; automaattista etenemistä ei luvata. Tavalliseen työhön voidaan nimetä toinen pätevä riippumaton arvioija. Tämän mallin valmistelussa käyttäjän erikseen pyytämät Chat 2–5 -arviot hankittiin näiltä todellisilta toimijoilta; sisäinen valmistelupalaute ei korvannut niitä.

Kompakti PR-kuvauksen runko:

```text
Työn omistaja: <todellinen Chat N / nimetty Codex-toimija>
Kirjoittaja ja haara: <yksi aktiivinen kirjoittaja; branch>
Tavoite ja rajaus: <käyttäjän lopputulos; muutospolut; riippuvuudet>
Hyväksymisehdot: <muutama havaittava tulos>
Luokka ja katselmointi: <A/B/C; perustelu; tarvittavat arvioijat>
Näyttö: <HEAD, testattu base/yhdistelmä, ympäristö, run/artifact/review-linkit>
Julkaisu: <tavoitevaihe; migraatio/asetukset/aktivointi/palautus tarpeen mukaan>
Tilanne: <todettu vaihe; seuraava toimi ja omistaja; este tai ei estettä>
```

Koko runkoa ei täytetä tyhjästä uudelleen jokaisessa vaiheessa. Pienessä muutoksessa olemassa oleviin tietoihin saa viitata ja soveltumattomat kohdat jättää pois; omistajuus, tavoite, tarkistuksen näyttö ja seuraava toimi ovat silti selvät. PR:n nykyinen HEAD luetaan GitHubista; aiempien testien ja arvioiden omat revisiot säilyvät linkeissä. Työn omistaja ei muokkaa toisen katselmoijan alkuperäistä päätöstä hyväksyväksi.

Kun hyväksyntä tarvitsee tiedostoartefaktin, suunnittele sen talteenotto osaksi kyseistä ajoa ja varmista katselmoijan pääsy alkuperäiseen aineistoon sen nykyisten tietosuojarajojen mukaan. Sido viite tuottaneeseen ajoon, testattuun revisioon tai yhdistelmään ja tarvittaessa tiedostotiivisteeseen. Pelkkä lokiyhteenveto ei korvaa tarvittavaa tiedostoa. Jo saatavilla oleva kelvollinen artefakti käytetään uudelleen.

| Todettu vaihe | Mitä saa väittää | Jatkosta vastaava |
| --- | --- | --- |
| **Draft** | Toteutus tai katselmointi on kesken; valmiit osat ja puuttuva näyttö nimetään. Draftia voi jo katselmoida. | Toteutusomistaja. |
| **Ready** | Sovittu muutos ja soveltuvat arviot ovat valmiit nykyisten Ready-ehtojen mukaisesti. Tämä ei ole merge tai julkaisu. | Chat 1 koordinoi integraation. |
| **Merged** | Tunnistettu muutos on päähaarassa. Main-CI:n todellinen tila kirjataan erikseen. | Chat 1. |
| **Deployed** | Tunnistettu revisio on kohdeympäristössä ja julkaisun varmennus on suoritettu. | Chat 1 ja nimetty operaattori. |
| **Enabled / valmis** | Sovittu kohderyhmä voi käyttää ominaisuutta ja hyväksymisehtojen mukainen käyttäjäpolku on todennettu. | Chat 1, toteutusomistajan ja tarvittavan arvioijan tuella. |

HOLD on este tietylle siirtymälle, ei uusi pakollinen työnkulkuvaihe. Se kertoo syyn, vaikutuksen, ratkaisuehdon ja seuraavan toimijan. Nimeä tarvittaessa myös sulkemisen vahvistaja: sisällöllisen korjauksen vahvistaa alkuperäinen tai muu pätevä riippumaton arvioija, Chat 1 voi todeta jo sovitun teknisen ehdon täyttyneen ajantasaisesta alkuperäislähteestä, ja käyttäjän nimenomaisen HOLDin poistaminen säilyy käyttäjäpäätöksenä. Riippumaton turvallinen valmistelu jatkuu. Jos tavoite on nimenomaisesti suunnitelma tai pois päältä toimitettava pilottivalmius, sitä arvioidaan sovittuun päätepisteeseen; käyttäjäominaisuutta ei väitetä käytettäväksi.

### Katselmointipäätös

Arvio kirjataan kerran: **tarkistettu revisio ja alue, havaittu näyttö, tulos sekä mahdolliset estävät löydökset**. Erottele toisistaan todettu vika, puuttuva tarpeellinen näyttö ja parannusehdotus. Estävä löydös sisältää vaikutuksen, perustan ja sulkemisehdon. Nykyinen pakollinen sääntö on myös mahdollinen este, mutta siihen liitetään lähde.

Kerro tarvittaessa, perustuuko tulos itse tarkistettuun ajoon tai artefaktiin, toisen toimijan raporttiin vai vielä todentamattomaan väitteeseen. Yhteenveto tai näytön uudelleenkäyttö ei muuta tätä varmennustasoa. Esimerkiksi ”5/5 PASS raportoitu” ei muutu yhteenvedossa itse varmennetuksi tulokseksi. Tämä täsmennys ei edellytä uutta lomaketta tai jo kelvollisen tarkistuksen toistamista.

Tarpeellinen mutta suorittamaton, tulokseltaan tuntematon tai muuttuneen sisällön vuoksi kelpaamaton tarkistus pitää sitä edellyttävän toimitusvaiheen HOLDissa. Vihreä muu CI ei korvaa puuttuvaa näyttöä. Riippumaton turvallinen valmistelu jatkuu.

P0/P1- tai muu sovitun hyväksymisehdon rikkova ongelma korjataan ennen kyseistä toimitusvaihetta. Makuasia tai tulevan version toive ei laajenna valmista muutosta huomaamatta. Turvallisuushavainto voidaan aina nostaa esiin myöhemminkin. Kirjattu tekijästä riippumaton sisällöllinen arvio ei korvaa GitHubin muodollista hyväksyntää, jos GitHub sitä vaatii; toisaalta puuttuvaa muodollista hyväksyntävaatimusta ei keksitä lisäportiksi.

## 6. Näytön uudelleenkäyttö ja mainin eteneminen

Käyttäjän valtuutus koskee tavoitetta ja sallittuja toimia. Testi- ja katselmointinäyttö koskee tunnistettua sisältöä ja ympäristöä. Keskustelun vaihtuminen tai odottaminen ei nollaa valtuutusta; muuttunut sisältö voi muuttaa näytön kattavuutta.

- **Sisältöä muuttamaton korjaus:** todenna ero; säilytä asianmukaiset aiemmat sisällölliset arviot. Rivinvaihtonormalisoinnissa tarkista myös syntyvä blob. Nykyisen HEADin vaadittuja CI-tuloksia ei lainata vanhalta SHA:lta.
- **Rajattu asiamuutos:** katselmoi ja testaa delta sekä sen riippuvuudet. Linkitä aiempi kattavuus ja uusi täydennys; älä merkitse vanhaa testiä uuden koodin suoritukseksi. FI-lähteen merkitysmuutos edellyttää saman reseptin kaikkien julkaistujen käännösten uudelleenvertailua. Laskentasyötteen tai yhteisen aineistolähteen muuttuessa tarkista muuttuneista tiedoista riippuvat ravinto/GK-tulokset. Muuttumaton kohdetiedosto ei yksin osoita aiemman näytön olevan ajantasainen; uusintatarkistus rajataan todelliseen vaikutusalueeseen.
- **Rebase, riippuvuuden tai yhteisen rajapinnan muutos:** selvitä yhteisvaikutus ja testattu base/merge-yhdistelmä; uusi tarvittava CI ja vaikutusalueen arvio. Koko suunnittelua ei aloiteta uudelleen ilman sisällöllistä syytä.
- **Pelkkä mainin eteneminen:** tarkista konfliktit, yhteiset polut ja todelliset ajantasaisuusvaatimukset. Rebase ei ole automaattinen toimitusvaihe. GitHubin, Repo Guardin tai muun voimassa olevan portin vaatima uusi tarkistus tehdään.
- **Tuntematon tai keskeneräinen tarkistustila:** hae ajantasainen tulos. Epäselvää `mergeable`-arvoa ei julisteta todetuksi konfliktiksi, eikä vanha peruttu ajo syrjäytä samalle sisällölle varmennettua uutta onnistunutta ajoa.

Katselmoinnin tekijä tai muu pätevä riippumaton arvioija vahvistaa materiaalisen deltan. Chat 1 voi tarkistaa muuttumattoman näytön kattavuuden toistamatta itse sisältökatselmointia. Ennen mergeä käytetään täsmällistä nykyistä HEADia, ajantasaista base-tilannetta ja tosiasiallisia vaadittuja tuloksia.

## 7. Valtuutukset ja työkaluviat

| Asia | Toimintatapa |
| --- | --- |
| **Käyttäjän pysyvä tai työkohtainen valtuutus** | Käytä jo annettua soveltuvaa valtuutusta. Normaali commit, PR, CI, katselmointi tai hyväksytty integraatio ei tarvitse uutta lupakysymystä. Rajattu poikkeus ei laajene muihin PR:iin tai toimintoihin. |
| **Projektin sisältö- ja työnjakosääntö** | Tarkista soveltuva sääntö ja sen kattama vaikutus. Älä muuta suositusta, vanhaa tilanneraporttia tai käyttöönottoa odottavaa ehdotusta uudeksi pakolliseksi portiksi. |
| **Repo Guard / GitHub / Environment** | Sovella Repo Guardiin AGENTS.md:n voimassa olevaa tilapäistä poikkeusta. GitHubin, suoritusympäristön ja Environmentin todelliset portit sekä SHA- ja omistajuusehdot säilyvät. Chat 1 kirjaa täsmärevision julkaisupäätöksen olemassa olevan valtuuden perusteella. Environmentin vaatiman hyväksynnän antaa siihen oikeutettu hyväksyjä; Chat 1:n PR-kommentti ei korvaa teknistä hyväksyntää. Jo annettua käyttäjän valtuutusta ei kysytä uudelleen. |
| **Suoritusympäristön pakollinen rajoitus** | Noudata rajoitusta. Kerro estetty toimi ja syy täsmällisesti; älä kierrä kieltoa toisella työkalulla tai identiteetillä. Jatka riippumatonta sallittua työtä. |

Käyttäjän uusi päätös tarvitaan [autonomiavaltuutuksen kohdan 4](https://github.com/ozirix-dev/Reseptit/issues/969#issuecomment-7212803624) mukaisesti esimerkiksi olennaiseen oikeus-, tietosuoja-, kustannus- tai laajuusmuutokseen, vaikeasti peruutettavaan toimeen, käyttäjän HOLDin poistoon tai pakolliseen järjestelmähyväksyntään. Valmistele ensin konkreettinen tarkistettava kohde ja yhdistä samaa päätöstä koskevat kysymykset.

### Häiriön ratkaisu

1. Erota **kuljetus-/työkaluhäiriö**, **puuttuva näyttö**, **testissä todettu vika** ja **portin nimenomainen hylkäys**. Katselmointipalvelun käyttöraja ei ole koodista löytynyt vika eikä hyväksyntä.
2. Tilapäisessä häiriössä tee korkeintaan yksi perusteltu uusintayritys, ellei palvelun ohje edellytä muuta. Tarkista epäselvän kirjoitusvastauksen jälkeen ensin etätila; älä luo toista PR:ää, mergeä tai deployta sokkona.
3. Käytä sallittua vaihtoehtoista lukutapaa tai tavallista työkalua, kun kyseinen toimi on sen kautta valtuutettu eikä se ohita toiminnon turvaporttia. Repo Guardin ollessa käytössä sen hylkäämää Ready-/merge-operaatiota ei muuteta suoraksi API-kirjoitukseksi. Voimassa olevan käyttäjäpäätöksen mukaisen keskeytyksen aikana noudatetaan AGENTS.md:n tilapäistä poikkeusta ja GitHubin normaaleja suojauksia.
4. Kirjaa yksi täsmällinen este ja ratkaiseva seuraava toimi. Älä siirrä käyttäjälle komentorivi-, ZIP- tai kuvakaappaustyötä, jonka käytettävissä oleva valtuutettu suorittaja voi tehdä. Jos vain käyttäjä voi suorittaa tarvittavan vaiheen, anna yksi konkreettinen tehtävä perusteluineen.

Repo Guardin nykyisen keskeytyksen perusta on käyttäjän nimenomainen päätös 1.12.2026, ei työkalun virheen tulkitseminen luvaksi. [AGENTS.md:n tilapäinen poikkeus](../../AGENTS.md#temporary-repo-guard-policy) määrittelee voimassa olevan suorituspolun ja paluun normaaliin käyttöön. Sen ulkopuoliseen tulevaan saatavuusongelmaan tarvitaan tarvittaessa **nykyisen välineen korjaus tai etukäteen hyväksytty vastaavat tarkistukset säilyttävä suorituspolku**; malli ei ota käyttöön automaattista ohitusta. Chat 4 arvioi ensin olemassa olevat tuetut toiminnot ja valtuudet; pysyvän ratkaisun pitää todentaa toimija, repo, oma haara/varaus, täsmärevisio, katselmointi, CI ja nykyiset suojaukset sekä torjua puuttuva tai vanhentunut näyttö. Se ei tarvitse uutta yleistä hallintapalvelua. Tällaisen teknisen muutoksen toteutus ja hyväksyntä käsitellään erikseen.

## 8. Julkaisu suunnitellaan ominaisuuden mukana

Toteutusomistaja ja Chat 1 tunnistavat alussa, riittääkö tavallinen julkaisu vai tarvitaanko skeemamuutos, palvelinasetus, salaisuus, erillinen kohderyhmä tai aktivointi. Arkaluonteisia arvoja ei tallenneta PR:ään; näytössä riittävät asetusten nimet, ympäristö, tunnistetut versiot ja tarkistuksen tulos.

Ominaisuuslipun käyttö on perusteltua, jos turvallinen rajattu käyttöönotto tai toimitusten erottaminen sitä tarvitsee. Lipun on ohjattava myös asiaankuuluvaa palvelintoimintaa: pelkkä piilotettu painike ei muodosta käyttöoikeutta. Pois päältä julkaistu koodi tarvitsee silti siihen soveltuvan turvallisuusnäytön.

Ennen sovittua käyttöönottoa valmistellaan samassa PR:ssä olennaiset ehdot: testattu käyttäjäpolku, tarvittavat migraatiot ja asetukset, kohdeympäristö, aktivointi sekä palautus/deaktivointi. Riippumaton tarkistus kohdistetaan riskiin. Tuotantoon kirjoittavat kokeet ja datan muutokset tarvitsevat omat soveltuvat valtuutensa; jälkivarmennusta ei laajenneta huomaamatta testidatan luomiseksi tuotantoon.

Chat 1 jatkaa valmiista integraatiosta sovittuun julkaisuun olemassa olevan valtuutuksen rajoissa. Pakollinen Environment- tai muu ihmisen hyväksyntä pysyy todellisena porttina. Onnistuneen ajon jälkeen tarkistetaan revisio ja sovittu toiminta kohteessa. Epäselvä jälkitarkistus käynnistää tutkimisen, ei automaattista uutta uploadia. Palautus tehdään hyväksytyllä palautussuunnitelmalla ja sen toimivallalla.

Kerro käyttäjälle valmistumisesta lyhyesti: mistä toiminto löytyy, kenelle se on käytössä ja mikä käyttäjän tehtävä on todennettu. Jos sovittu päätepiste on esimerkiksi pois päältä toimitettu pilottivalmius, nimeä se sellaisena.

## 9. Keskeneräisen työn rajaus ja esimerkit

Pilotin suunnitteluoletus on **enintään kaksi aktiivisesti toteutettavaa ominaisuutta ja yksi main-integraatio kerrallaan**. Yksi kirjoittaja keskittyy tavallisesti yhteen toteutukseen. Katselmointi ja rajattu tutkimus voivat edetä rinnakkain. Chat 1 voi järjestää kiirekorjauksen tai perustellun riippumattoman työn ilman uutta käyttäjän WIP-lupaa; se kirjaa prioriteetin ja päällekkäiset polut. Määrä ei ole uusi tekninen esto, eikä vanhoja PR:iä suljeta sen perusteella.

Yhteisiin lockfileihin, workflow'hin, skeemoihin tai hyväksyntärekistereihin osuvat muutokset integroidaan hallitusti. Yksi mainiin yhdistetty PR ei yksin pakota kaikkien riippumattomien PR:ien rebasea. Olemassa olevien töiden omistajuudet ja HOLDit säilyvät.

| Esimerkki | Soveltaminen |
| --- | --- |
| **Hakutulosten tyhjän tilan parannus** | Chat 5 toteuttaa. Yksi muu pätevä arvioija tarkistaa muuttuneen käyttöpolun ja saavutettavuuden. Chat 3:n ravintoarviota tai Chat 4:n erillistä luovutusta ei tarvita, jos vaikutusta ei ole. |
| **Yksityisen reseptin tallennus ja ehdotusjono** | Yksi omistaja vastaa kokonaisuudesta. Chat 2 arvioi oikeus- ja yksityisyysriskin, Chat 4 toteuttaa tai arvioi palvelin/migraatioympäristön ja Chat 5 käyttöpolun. Chat 3 arvioi vain muuttuvan korpus- tai sisältömerkityksen. Arviot tehdään rinnakkain; kukaan ei hyväksy omaa osuuttaan riippumattomana. |
| **Numeerisen ravinto- tai GK-tiedon muutos** | Chat 3 toimii sisällön omistajana tai asiantuntijana, ja pätevä toinen toimija tarkistaa näytön. Chat 4 osallistuu laskenta-/CI-logiikan ja Chat 5 käyttäjälle näkyvän tulkinnan muuttuessa. Nykyisiä sisältöportteja ei kevennetä nimittämällä muutosta pieneksi. |
| **Tämän toimintamallin käyttöönotto** | Luokka C. Käyttäjän pyynnöstä Chat 2, 3, 4 ja 5 arvioivat suunnitelman kukin oman vastuualueensa kautta ennen käyttöönottodiffiä. Neljän arvion ehto koskee tätä toimeksiantoa; sitä ei kopioida tavallisiin ominaisuuksiin. |

## 10. Katselmointi, käyttöönotto ja onnistumisen arviointi

### Suunnitelma-arviot ja käyttöönottodiffin tarkistus

Suunnitelma katselmoitiin käyttäjän valitsemassa järjestyksessä **Chat 2 → Chat 3 → Chat 4 → Chat 5**. Chat 1 käsitteli kunkin palautteen ennen seuraavaa arviota, jotta seuraava katselmoija näki ajantasaisen kokonaisuuden. Tämä järjestys ei ole yleinen kaikkien ominaisuuksien hyväksyntäketju.

Alkuperäiset suunnitelma-arviot ovat [Chat 2:n laatu- ja turvallisuusarvio](https://github.com/ozirix-dev/Reseptit/pull/1087#pullrequestreview-6127166600), [Chat 3:n sisältöarvio](https://github.com/ozirix-dev/Reseptit/pull/1087#pullrequestreview-6127320716), [Chat 4:n tekninen arvio](https://github.com/ozirix-dev/Reseptit/pull/1087#pullrequestreview-6127459841) ja [Chat 5:n UX-arvio](https://github.com/ozirix-dev/Reseptit/pull/1087#pullrequestreview-6127680524). Kukin päätös koskee siinä nimettyä revisiota ja aluetta. Ajantasainen käsittelytilanne, myöhemmät arviot ja näyttö ylläpidetään PR-kuvauksessa.

Ennen Ready-siirtoa **lopullinen käyttöönottodiffi tarkistetaan muuttuneilta osiltaan**. Suunnitelman PASS ei hyväksy vielä kirjoittamattomia ohjemuutoksia. Riippumaton arvio tarkistaa, että alla olevat muutokset toteuttavat katselmoidun mallin ja säilyttävät portit; materiaaliset lisämuutokset saavat vaikutusalueensa arvion. Muuttumattomia suunnitelman osia ei kierrätetä uudelleen kaikilla. Käyttöönotonkin arviot käsitellään yksi keskustelu kerrallaan käyttäjän valitsemassa järjestyksessä.

Sisäinen valmistelupalaute tai apuagentin analyysi ei ole aktiivisen Chat 2–5:n virallinen katselmointi. Yksityisten aktiivisten keskustelujen osoitteet ovat työskentelykontekstissa. GitHub-merkintä ei yksin todista viestin toimitusta toiseen keskusteluun.

### Ohjeiden yhteensovitus

Yhteisen toimitusmallin lähde on tämä dokumentti. Muissa ohjeissa säilyvät niiden erityisehdot ja linkki yhteiseen prosessiin.

| Kohde | Yhteensovitus |
| --- | --- |
| `AGENTS.md` | Viisi aktiivista Chat-roolia, vastaavat Codex-suorittajat, yksi omistaja/kirjoittaja ja viittaus yhteiseen malliin. Chat 1:n vastuu, pysyvä valtuutus sekä turva- ja sisältöportit säilyvät. |
| `docs/rinnakkaisten-chatien-omistajuus.md` | Nykyiset Chat 1–5, todelliset Chat-/Codex-merkinnät, nykyisen metadata-tarkistimen rajat, turvallinen vastuun siirto ja yksi ajantasainen PR-kuvaus. Vanhoja haaroja ei nimetä uudelleen. |
| `docs/rinnakkaiset-codex-ajot.md` | Työpuu-, haara- ja turvallisen siirron erityisohjeet säilyvät. Vanha julkaisija/tutkija-roolijako merkitään historialliseksi, yhteinen prosessi linkitetään. |
| `.github/pull_request_template.md` | Kompakti yhteinen työn kuvaus: todellinen omistaja ja kirjoittaja, vaikutus, näyttö sekä seuraava toimitusvaihe. Nykyinen metadata-tarkistin säilyy. |
| `docs/translation-review-policy.md` ja `docs/translation-human-review.md` | Vastaava pätevä, tekijästä riippumaton Chat-/Codex-merkitysvertailu. Nykyiset tiivisteet, kriittisten havaintojen esto, FI-lähdearvio ja tarvittava ihmispäätös säilyvät. |
| `site/scripts/translation-review.ts` ja `site/scripts/translation-queue.ts` | Kaksi käyttäjälle näkyvää tekstiä tunnistaa Chat-/Codex-vertailun. Rekisteripolut, kentät, skeema, hyväksyntälogiikka ja nykyiset hyväksyntätietueet säilyvät. |
| `docs/architecture/pr-kasittelyluokat-ja-luovutusjono-2026-11-22.md` | Historiallinen ehdotus viittaa tähän korvaavaan yhteiseen malliin. Vanhaa erillistä luovutusketjua tai 10 PR:n pilottia ei aktivoida rinnalle. |

Roolien ja dokumentaation hyväksyminen ei itsessään muuta GitHub-sääntöä, Repo Guardia tai tuotannon ympäristöporttia. Niiden mahdollinen muuttaminen vaatii konkreettisen toteutuksen, testinäytön ja soveltuvan päätöksen. Epäselvää vanhan dokumentin kohtaa ei poisteta porttina ennen sen todellisen nykyisen merkityksen selvittämistä.

Nykyiset erilliset reseptijulkaisun tekniset suunnitelmat säilyvät omassa rajauksessaan. Käyttöönoton jälkeen Chat 1 yhteensovittaa tarvittaessa olemassa olevien työkiertojen ohjeet hyväksytyn mallin kanssa niiden valtuuksien puitteissa. Tämä PR ei muuta ajastuksia tai luo uusia automaatioita. Aktivoituva toimija lukee päivitetyt ohjeet GitHubista; mainiin yhdistäminen ei päivitä toisen keskustelun muistia automaattisesti.

### Pilotti ja mittarit

Kokeile hyväksyttyä mallia seuraavissa **kolmessa soveltuvassa ominaisuustoimituksessa**; mukana tavallinen käyttöliittymämuutos ja herkempi muutos silloin, kun sellaiset kuuluvat oikeaan työjonoon. Pilottia varten ei keksitä uusia ominaisuuksia. Chat 1 vertaa samankaltaisiin aiempiin toimituksiin ja erottaa työkaluhäiriöiden, testien, katselmoinnin ja pakollisten päätösten odotusajan.

Seurataan olemassa olevista PR- ja run-tapahtumista mahdollisimman suoraan:

- aikaa katselmointivalmiista muutoksesta sovittuun käytettävyyteen sekä aikaa merge–deploy–enable-vaiheiden välillä;
- käyttäjän välitystehtäviä ja toistuvia lupakysymyksiä erillään todellisista pakollisista hyväksynnöistä;
- uudelleenkatselmointien ja CI-uusintojen syitä sekä aktiivisten toteutusten määrää;
- tuotantoon päätyneitä olennaisia vikoja, palautuksia ja todentamatta jääneitä valmistumisväitteitä.

Tavoite: **0 jo annetun luvan tarpeetonta uudelleenkyselyä, 0 väärää valmis-väitettä ja 0 turvaportin ohitusta**, vähemmän käyttäjän välitystyötä sekä lyhyempi odotus ilman laadun heikkenemistä. Nämä ovat pilotin tavoitteita, eivät mitattuja nykyisiä tuloksia. Kolmen toimituksen otos antaa suuntaa, ei luotettavaa tilastollista lupausta. Arvio kirjataan kerran olemassa olevaan työjonoon; jokaiselle PR:lle ei perusteta erillistä mittausraporttia. Toimimaton käytäntö korjataan yhteiseen ohjeeseen, ei uudella poikkeuskerroksella.

## 11. Tarkistetut lähtölähteet ja rajat

Valmistelun lähtö-main oli `7516617512581ccecb62e8675d4ae061538006d2`. Lähteet kuvaavat tarkistushetkeä; live-tilaa ei päätellä tästä dokumentista myöhempää operaatiota varten.

- [AGENTS.md lähtörevisiossa](https://github.com/ozirix-dev/Reseptit/blob/7516617512581ccecb62e8675d4ae061538006d2/AGENTS.md): autonomia, riskiperusteinen review, omistajuus ja säilyvät portit.
- [RECIPAVO-AUTONOMIA-V1, omistajan päätös](https://github.com/ozirix-dev/Reseptit/issues/969#issuecomment-7212803624): valtuutetut normaalitoimet, päätöspoikkeukset ja kielto kiertää teknisen portin hylkäystä.
- [Chat-omistajuus](https://github.com/ozirix-dev/Reseptit/blob/7516617512581ccecb62e8675d4ae061538006d2/docs/rinnakkaisten-chatien-omistajuus.md) ja [Codex-työpuut](https://github.com/ozirix-dev/Reseptit/blob/7516617512581ccecb62e8675d4ae061538006d2/docs/rinnakkaiset-codex-ajot.md): nykyiset päällekkäiset rooli-, siirto- ja viestintäohjeet.
- [Aiempi A/B/C-ehdotus](pr-kasittelyluokat-ja-luovutusjono-2026-11-22.md): suunnitelmaksi merkitty luovutusmalli; ei itsessään näyttö sen automaation käyttöönotosta.
- [Käännöspolitiikka lähtörevisiossa](https://github.com/ozirix-dev/Reseptit/blob/7516617512581ccecb62e8675d4ae061538006d2/docs/translation-review-policy.md) ja [semanttisen näytön skeema](https://github.com/ozirix-dev/Reseptit/blob/7516617512581ccecb62e8675d4ae061538006d2/site/scripts/translation-semantic-review.ts): nykyinen Codex-sanamuoto sekä hash-, havainto- ja viitesidonnat.
- [Tuotantotyönkulku lähtörevisiossa](https://github.com/ozirix-dev/Reseptit/blob/7516617512581ccecb62e8675d4ae061538006d2/.github/workflows/recipavo-production-manual.yml): käsin käynnistettävä täsmärevisioon sidottu julkaisu ja suojattu `recipavo-production`-ympäristö.
- [Mainin ruleset 27278903](https://github.com/ozirix-dev/Reseptit/rules/27278903): lukutarkistuksessa 1.12.2026 PR vaadittiin, muodollisten hyväksyntöjen vähimmäismäärä oli 0, vaadittu GitHub Actions -check `build` ja strict-ajantasaisuus pois. Tämä ei poista projektin sisällöllistä review-vaatimusta. Asetukset luetaan uudelleen oikeaa integraatiota varten.
- [PR #1079](https://github.com/ozirix-dev/Reseptit/pull/1079), [tuotantoajo](https://github.com/ozirix-dev/Reseptit/actions/runs/46595978457) ja [pilotointiohje lähtörevisiossa](https://github.com/ozirix-dev/Reseptit/blob/7516617512581ccecb62e8675d4ae061538006d2/docs/product/recipavo-private-recipe-book-pilot.md): tapausesimerkki toimitusvaiheiden erottamisesta. Kommenttimäärä ei todista kaikkien kommenttien tai testien tarpeettomuutta.

Valmistelussa luettiin GitHubin nykytila ja käyttäjän antamat aktiivisten keskustelujen roolit. Aktiivisten keskustelusivujen avaamisen esti selaimen osoiterajaus; niiden uusinta keskustelusisältöä ei ole tämän perusteella varmennettu. Arkistoituja keskusteluja ei käytetty. Repo Guardin lukevan identiteettitarkistuksen työkalu palautti sisäisen virheen; sitä ei kirjata PASSiksi eikä tämä malli ratkaise tai ohita varsinaisen integraation portteja.
