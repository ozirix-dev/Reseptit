# Recipavo – laatuohjelma 9/10 ja 10/10

Päivä: 12.12.2026
Työn omistaja: Chat 1 (tuote, integraatio ja julkaisu)
Tila: suunnitteluehdotus, ei aktiivinen uusi hyväksyntäpolitiikka.
Lähtö-main: 665a2b8a79cdc0fb3ecdc7fbb85985d8afcd3431.
Toteutusjono: [#1189](https://github.com/ozirix-dev/Reseptit/issues/1189).

## 1. Johdon päätösehdotus

Recipavon laadun vähimmäistavoite on **todennettu 9,0/10**; 10/10 on korkein sovittuun rajaukseen sidottu laatuluokka, ei lupaus virheettömästä ohjelmistosta. Ensin toimitetaan turvalliset, aidosti hyödylliset korjaukset. Täydellisyyden tavoittelu ei pysäytä jo hyväksyttyä tuotantojulkaisua.

Laatuohjelma ei ole uusi tuotteen roadmap, agenttijärjestelmä, yleinen hyväksyntäporras tai rinnakkainen työjono. Tämä täsmentää #1189:n toteutusjärjestystä ja mittareita. [Tuotestrategia 2027](../product/recipavo-tuotestrategia-2027-20261212.md) määrittää erikseen kaupallisen suunnan; sen tuotekehitys-, HOLD- ja aktivointipäätöksiä ei muuteta tällä suunnitelmalla.

**Periaate:** oikeellisuus ennen kattavuutta, näyttö ennen pistemäärää, pienet korjauserät ennen isoa refaktorointia, MERGE FIRST ja suojattu DEPLOY. Uusi 9/10-arvio tehdään korjauksen toteutuneesta näytöstä, ei tämän dokumentin hyväksymisestä.

## 2. Lähtötilanne ja näytön rajat

Päälähde on [12.12. laaja laatuauditointi](recipavo-laatuauditointi-2026-12-12.md), [#1188](https://github.com/ozirix-dev/Reseptit/pull/1188). Sen arvioitu revisio on 5115220c79ca3c67aecb971d70f003f8e0eba6a8 ja raportin blob 4f36797c9fcda6539a1a12af76b4cb696eb76864. Auditointi on yhdistetty mainiin. [ReportHub #362](https://github.com/ozirix-dev/ReportHub/pull/362) on erillinen historiallinen raportti, jolla on kaksi riippumatonta PASS-arviota ja CI 2/2; tarkistushetkellä Draft.

| Lähtömittari | Varmennettu näyttö | Merkitys |
| --- | --- | --- |
| Kokonaislaatu | 8,025 / 10 (8,0) | Auditoinnin asiantuntija-arvio, kohtalainen varmuus. |
| Main ja PR-jono | 665a2b8a; avoimia PR:iä 0 | Lähtöhetken GitHub-tila, ei jatkuva lupaus. |
| Main-CI | [48967533459](https://github.com/ozirix-dev/Reseptit/actions/runs/48967533459) SUCCESS | 2 304 reittiä, 560 julkista FI-lähdettä, 93/93 staattista testiä; ei uusia julkisia reseptiehdokkaita. |
| Laaja sovellus-CI | [48889125233](https://github.com/ozirix-dev/Reseptit/actions/runs/48889125233) SUCCESS | 1 048 unit PASS + 1 SKIP; käännös 80, kuva 7, staattinen 93, selain 40 PASS. Tarkka SHA 7d01cf8ec33efdf6dfab91ede5173e337201cc69. |
| Julkisen buildin korpus | 560 FI, 542 EN, 542 SV, 542 TH = 2 186 kieliversiota | 542 nelikielistä; 96,8 % FI-joukosta. Ei reaaliaikainen live-inventaario. |
| Ravintoauditoinnin korpus | 585 = 560 julkista + 25 karanteenissa | 298 lähdenäytöllistä arviota, 13 osittaista, 199 riittämätöntä lähdedataa, 75 puuttuvaa, 0 ristiriitaa, 0 VERIFIED. Ei julkisen 560:n tilajakauma. |
| Tuotanto | [48959130239](https://github.com/ozirix-dev/Reseptit/actions/runs/48959130239) HEALTH PASS, havaittu live e4dbce383ab565ea950fcb99adc584b10f70d78d | Viimeksi varmennettu live, ei nykyisen mainin deploynäyttö. |

Laajan CI:n jälkeen muuttui vain dokumentteja ja FI-luonnos ([delta](https://github.com/ozirix-dev/Reseptit/compare/7d01cf8ec33efdf6dfab91ede5173e337201cc69...665a2b8a79cdc0fb3ecdc7fbb85985d8afcd3431)). Nykyinen CI on riskiperusteinen, ei uusi kaikkien sarjojen täysi ajo.

Auditoinnin 197 täsmäytettyä tiedostoa, 12 FI-reseptin tarkoituksellinen riskiotos, 33/33 kieliparin tiiviste, 12/12 makrolaskelman arvo, 5/5 F25-sidosta ja 191/191 kuvatiedoston polku-/kokotarkistus ovat käyttökelpoista mutta rajattua näyttöä. Ne eivät todista koko korpuksen ruoanvalmistusta, ulkoisten ravintolähteiden alkuperäisyyttä tai kuvien visuaalista oikeellisuutta.

### Integraation erityiset avoimet asiat

- #1186 on yhdistetty, mutta Windows-preflightin puuttuvat ajettavat vastakokeet ja varsinainen Windows-QA ovat NOT VERIFIED. Rajattu viimeistely seuraavan todellisen käyttötarpeen mukaan; ei uutta työkaluketjuhanketta.
- #1187 on yhdistetty aiemmasta PR:n Draft/HOLD-ohjeesta huolimatta. Reseptin status on mainissa draft, neljä makroa null ja GK/HOLD säilyy. Dokumentoidaan valtuuspoikkeaman selvitys; ei automaattista revertiä, uuden julkisen reseptin hyväksyntää tai HOLDin purkua.
- #1112:n Repo Guard -häiriö kuuluu Codex-0:lle. Keskeytysohje #1087 on voimassa Reseptitissä; ei RG PASS -väitettä eikä oikeuksien laajennusta. ReportHubilla on omat porttinsa.
- #1108:n RUM OFF, suostumusraja ja avoin Plausible-vastaanoton varmennus säilyvät. Mittaustavoitteet eivät anna lupaa analytiikan tai pilotin aktivointiin.
- [C1:n nykyinen julkaisuvalmistelu](https://github.com/ozirix-dev/Reseptit/pull/1180#issuecomment-7650659320) koskee jo hyväksyttyä sisäisten linkkien erää. Tätä ei sidota 9/10-tavoitteen valmistumiseen.

## 3. Pisteytys ja todentamisen säännöt

Käytetään auditoinnin samoja painoja, jotta vertailu ei muutu tavoitteen saavuttamisen helpottamiseksi. Taulukon tavoiteluvut ovat ehdotettuja suunnitteluarvoja, eivät toteutuneita tuloksia tai ulkopuolinen sertifiointi.

| Osa-alue | Paino | Lähtö | 9/10-vaiheen tavoite | Korkein laatuluokka edellyttää |
| --- | ---: | ---: | ---: | --- |
| Arkkitehtuuri, toteutus, UI-rakenne | 20 % | 8,4 | 9,1 | Selitettävä julkaisutila, testatut keskeiset käyttäjäpolut ja hallittu muutoksen vaikutus. |
| Reseptit, kielet, ravinto/GK | 20 % | 8,0 | 9,0 | Koko sovitun julkisen korpuksen kattava, ajantasainen lähde- ja esitysnäyttö; rehellisesti rajatut puuttuvat arvot. |
| Testaus, CI ja julkaisu | 25 % | 8,3 | 9,2 | Kaikki sovitut kriittiset portit teknisesti tai todennettavasti menettelyssä pakotettu; palautuminen harjoiteltu. |
| Tietoturva ja tietosuoja | 15 % | 7,8 | 9,2 | Tarkastettu käyttöönotettu kokoonpano ja riskipolut, korjattu yksityisyysraja, elinkaaren näyttö. |
| Suorituskyky ja löydettävyys | 10 % | 7,8 | 8,8 | Edustava laite-, selain-, nopeus- ja live-SEO-näyttö sekä jatkuva regressioseuranta. |
| Ylläpidettävyys ja operointi | 10 % | 7,2 | 8,5 | Yksi selkeä päätösketju, toistettava operointi, hyväksytty palautus- ja vastuunvaihtonäyttö. |
| **Painotettu summa** | **100 %** | **8,025** | **9,03** | **10,0 vain kaikkien sovitun rajauksen korkeimpien kriteerien täyttyessä.** |

### Arviointimenetelmä

- Pidä alkuperäinen arvio muuttumattomana; ennen uusintaa kiinnitä tarkka HEAD, base, testattu puu, julkinen korpus ja toiminnallisuuksien aktivointitila.
- 8 kuvaa vahvaa mutta rajallisen näytön toteutusta. 9 edellyttää todettujen merkittävien puutteiden ratkaisemista, kunkin osa-alueen suunnitellun tavoitetason näyttöä sekä soveltuvia käyttäjä- ja tuotantokokeita. 10 edellyttää koko ennalta sovitun tarkastelurajauksen korkeimman laatutason näyttöä, ei kaikkien mahdollisten vikojen poissulkemista.
- 9-vaiheen tavoite on painotettu vähintään 9,0 ja jokainen osa-alue vähintään 8,5. Osa-alueiden suunnitteluarvot eivät ole automaattisia pistekorotuksia. Anna kullekin uudelle pisteelle kirjallinen perustelu, lähde ja epävarmuus.
- Pakolliset turvallisuus-, ruokaturvallisuus-, ravinto-, yksityisyys- ja release-ehdot eivät kompensoidu korkeilla muilla pisteillä. Uutta arvosanaa ei vahvisteta, jos sovitun tavoitteen kannalta olennainen P0/P1 tai todennettu avoin riskihavainto on ratkaisematta. Pilotin aktivointiehdot arvioidaan erikseen, eikä OFF tarkoita pilotin korjausta.
- Jos osa-alueen keskeinen näyttö on NOT RUN/NOT VERIFIED, älä korota sitä tavoitelukuun pelkän suunnitelman perusteella. Raportoi osa-alueen arvio ja epävarmuus. Käytä riippumatonta katselmointia, joka ei ole korjausten oma itsearvio.
- Älä pyöristä 9,5:tä 10:ksi. Pisteytys ilmoitetaan yhden desimaalin tarkkuudella sekä painotettu laskelma; korkein luokka on ehdollinen rajattuun näyttöön. Hyväksytty 9–9,5/10 tuote saa edetä tuotantoon ilman loputonta täydellisyyshanketta.

## 4. Toteutusohjelma – työpaketit ja riippuvuudet

Kaikki alla olevat paketit ovat #1189:n sisäisiä toteutusehdotuksia, eivät uusia issueita, automaattisia agenttikäynnistyksiä tai haaravarauksia. Ensin olemassa olevan työn loppuunsaattaminen. Todellinen yksi kirjoittaja nimetään vasta paketin aloituksessa. Roolit eivät ole pakollisia peräkkäisiä hyväksyntäasemia. Luokat B/C ja L2/L3 määräytyvät todellisesta muutoksesta.

| Paketti | Prioriteetti | Ehdotettu päävastuu | Riippuvuus | Tavoiteltu päätös |
| --- | --- | --- | --- | --- |
| Q0 – julkaisu ja lähtötilan varmistus | P1, nykyinen jono | Chat 1 | Nykyiset portit | Hyväksytyt linkit live; lähtömittarit kiinnitetty. |
| Q1 – yksityisyysraja SEC-01 | P2 ennen pilotin aktivointia | Chat 4 | Nykyinen pilotti, Q0:n rajaus | Palvelin- ja UI-tulos ei riipu toisesta käyttäjästä. |
| Q2 – ravintotiedon näyttö C-01 | P2 | Chat 3 | Sisältöpäätös ennen UI-toteutusta | Luotettava ja ymmärrettävä tieto kaikissa näkymissä. |
| Q3 – merge/release-varmennus CI-01/02 | P2 | Chat 4 | Olemassa oleva build ja policy | Kriittinen contract ja täsmärevisio todentuvat. |
| Q4 – sisällön todistevelka C-02/C-03 | P2/P3 | Chat 3 | Q2:n tilasopimus | Pienet hyväksytyt erät, toimivat viitteet. |
| Q5 – pilotin elinkaari SEC-02/03 | P2 ennen aktivointia | Chat 4 | Q1 | Rajat, säilytys, informointi ja oikeudet. |
| Q6 – UX, suorituskyky, SEO, CI-03 | P2/P3, havaittuun tarpeeseen | Chat 5 | Käyttäjälle näkyvä korjaus | Pääpolut ja edustavat moottorit varmennettu. |
| Q7 – ylläpidettävyys ja CSP SEC-04 | P3 | Chat 4 | Q2/Q3, mittaus | Vähemmän tulkintakerroksia, hallittu suojaus. |
| Q8 – uusintalaatuauditointi ja julkaisu | Tavoiteportti | Chat 1 | Toteutuneet Q0–Q7 soveltuvin osin | Riippumaton uusi arvosana ja todellinen toimitustila. |

Suositeltu järjestys: Q0 ensin, sitten Q1 ja Q2 eri poluissa vain jos toteuttajat ja testiresurssit ovat erilliset. Q3 heti, kun release-guardin muutos voidaan rajata. Q4 tukee Q2:ta. Q5 ja Q7 eivät laajenna pilotin aktivointia. Q6:n kokeet kohdistuvat todellisiin käyttäjäpolkuihin ja seuraavaan julkaisuun. Enintään kaksi aktiivista ominaisuustoteutusta ja yksi integraatio kerrallaan nykyisen mallin mukaisesti; ei uutta teknistä WIP-porttia.

### Q0 – MERGE FIRST, nykyinen tuotanto ja Windows-QA

Tavoite: aiemmin hyväksytty #1178/#1180 linkityserä tuotantoon erillään auditoinnin pitkän työn korjauksista. Käytä olemassa olevaa [julkaisupäätöstä](https://github.com/ozirix-dev/Reseptit/pull/1180#issuecomment-7650659320) ja tarkista sen ajantasaisuus, älä lähetä vanhaa SHA:ta. Codex 1 säilyy nimettynä julkaisuoperaattorina, kunnes kirjoitus- tai suoritusvuorosta sovitaan.

Hyväksymisnäyttö:

- Oikea nykyinen main, CI, katselmointi, suojattu Environment ja julkaisuportit; yksi julkaisuoperaattori. Tarkista ettei sama ajo ole jo käynnissä tai live.
- Tuotannossa oikea commit, assetit, canonical/hreflang, sivustokartta, kuvat sekä 6 etusivun ja 17 kontekstuaalisen linkin oikeat kohteet; varmista luonnoksen poissulku julkaistusta aineistosta.
- #1186:n väärä paikallinen pin, vaihtunut etämain ja hyväksytty pin koestetaan rajatusti hyväksytyssä ympäristössä. Hylkäys ei saa käynnistää Inspectiä tai testejä; QA ei synkronoi työpuuta. Käytä aiempia PASS-kuitteja ja aja vain puuttuva näyttö, ennen kuin uutta QA-lohkoa käytetään varsinaisessa tehtävässä. Ei uutta yleistä julkaisun estettä dokumentista.
- #1187:n aiempi HOLD-poikkeama selvitetään olemassa olevassa PR/issue-näytössä. Julkaisu-HOLD säilyy, kunnes reseptin nykyiset sisältöportit täyttyvät. UNCERTAIN-duplikaattihavainto käsitellään ennen mahdollista julkaisua.
- #362:n raportti viimeistellään sen omien porttien mukaan, ei Reseptit-poikkeuksen kautta. #1112 ja #1108 jatkavat omissa jonoissaan.

### Q1 – SEC-01: käyttäjien yksityisyysraja

Tavoite: poista auditissa toistettu käyttäjälle näkyvän tilan riippuvuus yksityisen ehdotusjonon tiedoista. Säilytä toimituksen sisäinen duplikaattien käsittely, RLS ja omistajuus. Älä julkaise uutta yksityiskohtaista hyödyntämisohjetta julkiseen työjonoon; käytä olemassa olevaa auditointinäyttöä.

- Suunnittele palvelimen sisäisen päätöstiedon ja käyttäjälle sallitun tuloksen erottelu yhtenäisellä sopimuksella. Käy läpi välitön API-vastaus, myöhempi lukeminen, listaus/sivutus, UI:n tilaviestit, linkit ja toiminnot. Tarkista myös aiemmin tallennettu tila: korjaus ei saa vuotaa vanhan datan lukupoluissa.
- Paritettu regressio, jossa yksityisen jonon muutoksesta huolimatta sama julkinen aineisto ja käyttäjän oma syöte tuottavat saman käyttäjälle näkyvän tuloksen. Paikallinen Supabase Auth/PostgREST -koe käyttäjillä A ja B, anonyymi kontrolli sekä tarvittava toimitusrooli. Testaa myös vanha jonorevisio, toisto ja kielto.
- Negatiiviset kontrollit: toisen käyttäjän luku/kirjoitus ei onnistu; yksityistä dataa ei palauteta API:ssa, lokissa, välimuistissa tai käyttöliittymässä. Sisäinen duplikaattiesto toimii. Jos skeema muuttuu, testaa puhdas ja päivityspolku sekä palautus/deaktivointi.
- Chat 2 tekee riippumattoman tietosuoja- ja käyttöoikeusarvion; Chat 5:n [UX-kriteerit](https://github.com/ozirix-dev/Reseptit/issues/1189#issuecomment-7650549936) käytetään sellaisinaan. L3/C. Pilotti OFF, kunnes sen erillinen aktivointipäätös ja kaikki soveltuvat portit täyttyvät.

### Q2 – C-01: ravintotiedon näyttö ja luotettavuus

Tämä on suurin julkisen tuotteen luotettavuushyöty. Kaksi auditin esimerkkireseptiä ovat kaakao-kookos-chia ja hummus. Niiden nykyisen laskentatodisteen puute ei osoita lukuja virheellisiksi.

**Sisältösopimus:** Chat 3 määrittää käytettävien nykyisten näyttötilojen täsmällisen vastaavuuden. Erota nykyiseen resepti- ja annosrevisioon sidottu laskennallinen arvio, hyväksytty osittainen arvio, dokumentoitu historiallinen arvio sekä puuttuva tai vanhentunut näyttö. Älä nimeä laskennallista arviota laboratoriovarmennetuksi. Puuttuva tieto ei ole nolla. Historiallinen arvo esitetään vain, jos sillä on dokumentoitu hyväksyttävä lähde ja sovittu näkyvä rajaus; muuten kenttä pidätetään nykyisten sääntöjen mukaan. Älä muuta raakareseptin numeroita näytön puuttumisen perusteella automaattisesti.

**Toteutus:** yksi olemassa olevista todisteista johdettu näyttötila, ei uutta käsin ylläpidettävää rinnakkaista hyväksyntärekisteriä. Sama merkitys kortissa ja reseptisivulla, annos- ja oma-annosnäkymissä, tulosteessa, suodattimissa sekä soveltuvassa rakenteisessa datassa. GK:n oma lähdenäyttö säilyy erillisenä. Käyttäjä ei saa suodattimen kautta perusteettomasti varmaksi luokiteltua arvoa.

**Hyväksyntämatriisi:** nykyinen, osittainen, dokumentoitu historiallinen, puuttuva ja vanhentunut tila; neljä kieltä; annosmuutos ja tulostus; F25/GK:n pidätys; soveltuva haku ja SEO. Teksti ei perustu vain väriin. Varmista, että hyväksymättömiä lukuja ei esitetä uutena ravintotietona. Käytä olemassa olevia laskenta- ja käännöstestejä; erillinen riippumaton sisältöarvio ja UX-arvio vain todellisille vaikutusalueille.

**Kattavuus:** laske julkisen buildin oma jakauma ennen ensimmäistä korjauserää. 9-vaiheessa 100 % julkisten numeeristen ravintokenttien esitystilasta on koneellisesti selitettävissä eikä yhtään dokumentoimatonta arvoa esitetä luotettavana. Arvot voivat jäädä hyväksytysti puuttuviksi. Tämä on laadullinen tavoite, ei 100 % laskentakattavuus. 10-vaiheessa jokainen julkaistu numeerinen ravinto/GK-arvo on sidottu nykyiseen hyväksyttyyn laskentaperusteeseen tai erikseen hyväksyttyyn dokumentoituun lähdearvioon ja sen rajoitukseen; puutteelliset kentät pidätetään.

### Q3 – CI-01/02: oikeat testit, oikea revisio

Tavoite: kriittinen release-contract-testinäyttö kuuluu vakaaseen pakolliseen tarkistukseen sitä koskevissa muutoksissa. Säilytä nykyinen required build myös kevyeen dokumenttipolkuun. Älä lisää GitHub APPROVE -vaatimusta vain auditin arvosanan vuoksi.

- Kytke nykyinen release-gate/contract-testisarja olemassa olevaan riskiperusteiseen valitsimeen tai vakaaseen pakolliseen yhteenvetoon. Positiivinen ja tarkoituksella rikottu contract, valitsimen fail-closed, väärä SHA sekä puuttuva näyttö testataan. Ei continue-on-erroria, kadonnutta required-checkiä tai vihreää tyhjää ajoa.
- Lopullinen HEAD/base/testimerge/puu tarkistus ennen mergeä; testaa mainin vaihtuminen onnistuneen ajon jälkeen. Hyväksytyn riippumattoman kommentin tai muodollisen review'n tunnistus nykyisen politiikan mukaan. Ei uutta hallintapalvelua, ei identiteetin arvausta roolitunnuksesta.
- Dokumentoi #1187:n HOLD-poikkeaman ehkäisy olemassa olevassa integraatiopolussa. Jos tarvitaan GitHub-asetusmuutos, käsittele oikeudet, riskit ja vaikutukset erikseen. Tämän suunnitelman hyväksyntä ei valtuuta ruleset- tai Environment-muutokseen.
- Mittaa saman testivalinnan ajot ennen ja jälkeen; docs-only ei muutu tarpeettomasti täydeksi buildiksi. Uudelleenkäytä hyväksyttyä näyttöä vain, kun sen kattamat ehdot ovat samat. C/L3, riippumaton release/CI-arvio.

### Q4 – C-02/C-03: sisältövelka pienissä erissä

- Viiden FI-lähdepilotin tyhjä hyväksyntärekisteri on avoin näyttövaihe, ei kaikkien 560 reseptin laatuvirhe. Käytä nykyisiä viittä tapausta ja voimassa olevaa FI-lähdekatselmoinnin porttia. Tulos per tapaus PASS tai perusteltu HOLD, ei automaattista hyväksyntää.
- Yhdeksän raporttiviitteen korjaus pysyviin, oikeisiin commit-/blob-paikantimiin. Varmista alkuperäisen raportin identiteetti ja sisältö. Älä kirjoita hyväksyntähistoriaa uudelleen tai aktivoi #356:ta.
- Tee julkisen korpuksen koneellinen inventaario erikseen karanteenista, luonnoksista ja GK-varianttien omasta joukosta. Laske tiedon tilat, lähde/annos/hash-sidokset ja kieliparit. Koko korpuksen todisteketjun tarkistukset automatisoidaan olemassa olevilla tarkistimilla, ruoanvalmistus- ja lähdemerkitys tarkastetaan riskiperusteisesti.
- Aloita pienellä esimerkiksi 5–10 reseptin todellisella lähde-erällä. Priorisoi turvallisuutta koskevat havaitut puutteet, sitten suosituimmat reseptit kun käytön näyttö on olemassa; ilman mittausta käytä dokumentoitua riskiperustetta, älä kutsu niitä suosituimmiksi. Kasvata erää vain, jos tuloksen laatu ja läpimeno kestävät.
- Laajenna 10-vaiheessa sovittua julkista korpusta systemaattisesti, mukaan lukien ainesosat, yksiköt, annos, allergeenit, ruoanvalmistusturvallisuus, käännösmerkitys ja laskentaperuste. Älä väitä Recipavon koekeittiötestiä, jos näyttönä on ulkoinen reseptilähde. Kuvaoikeudet ja kuvien visuaalinen vastaavuus arvioidaan riskin mukaan. Ei massajulkaisua pelkän tavoiteprosentin vuoksi.

### Q5 – SEC-02/03: reseptikirjan datan elinkaari

Toteutus ennen pilotin laajempaa aktivointia, ei edellytys tavalliselle julkiselle reseptiselailulle.

- Määrittele todelliseen kapasiteettiin ja käyttötarkoitukseen perustuvat omistajakohtaiset tallennus-, kirjoitus- ja vertailutyön rajat. Rajojen ylitys, rinnakkaiset pyynnöt ja idempotenssi testataan. Rajaa vertailutyö menettämättä sisäisen duplikaattien torjunnan kattavuutta. Mittaa valituilla synteettisillä datajoukoilla, älä kuormita tuotantoa.
- Kuittien ja tietojen säilytys/poisto: dokumentoi hyväksytty säilytyssopimus, omistajuus ja käyttäjän oikeudet; testaa poistopolun ja tietokannan viitesuhteiden toteutuminen. Älä arvaa säilytysaikoja, palvelun kiintiöitä tai oikeusperustaa. Tietosuojainformaatio vastaa todellista tili-, palveluntarjoaja- ja säilytyskäytäntöä.
- Auth/RLS, yksityisten tietojen palautus, välimuisti, lokit, vanhentuneet istunnot sekä tarvittava toimitusrooli katselmoidaan. Tee rajattu palautus/deaktivointiharjoitus testiympäristössä. Q1:n hyväksyntä ja L3/C-tarkistukset säilyvät.
- Tuotestrategian mukaan reseptikirjan aktivointi riippuu myös todellisesta tarpeesta. Ei tuotantotilejä, migraatiota tai aktivointia tämän PR:n perusteella.

### Q6 – CI-03, UX, saavutettavuus, suorituskyky ja SEO

Hyödynnä nykyinen selain-QA-suunnitelma, mutta sen mahdollisia HOLD-kohteita ei aktivoida. Älä tee uutta koko sivuston visuaalista uudistusta.

- Edustavat pääpolut: etusivu, reseptihaku (tyhjä/virhe/uusinta), resepti, annosmuutos, tulostus, kielenvaihto ja tietosuojan valinta. 320–360 px reflow, 200 % zoom, näppäimistö, fokus, tilaviestit ja relevantti ruudunlukija. Nelikieliset sisällöt tarkistetaan riskin mukaan. Kohdennettu Chrome/Brave ja vähintään toinen selainmoottori edustaville poluille; oikean laitteen näyttö tarvittaessa. Jos ympäristö puuttuu, NOT VERIFIED, ei keksittyä PASSia.
- Tavoite 9: ei avointa estävää käyttäjäpolkuvikaa sovitussa matriisissa, kaikki määritetyt pääpolut läpäisevät. Tavoite 10: laajempi laite- ja apuvälinevarmennus, löydösten korjaus ja dokumentoitu saavutettavuusarvio sovitulla WCAG 2.2 -rajauksella. Ei yleistä WCAG-sertifikaattiväitettä.
- Nykyiset etusivun gzip-budjetit HTML 32 000 ja JS 220 000 tavua säilyvät. Ehdotettu lisätavoite on edustava toistettava lähtömittaus ja ilman merkittävää regressiota toimiva etusivu, resepti, ensimmäinen haku ja kielenvaihto mobiiliprofiililla. Käytä vähintään kolmea vertailukelpoista ajoa, ilmoita mediaani ja olosuhteet. Noin 20 % merkittävä hidastuminen tutkitaan Masterin mukaisesti, ei piiloteta keskiarvoon.
- Kenttämittarit: jos saatavilla riittävä hyväksytty data, tavoittele hyvää Core Web Vitals -tasoa (LCP enintään 2,5 s, INP enintään 200 ms, CLS enintään 0,1, 75. persentiili). Nämä ovat ulkoiseen käytettävyysohjeeseen pohjaavat tavoitearvot, eivät Recipavon mitattuja tuloksia. Muussa tapauksessa ilmoita labra- ja kenttänäyttö erikseen, ei arvosanan nostoa keksityillä kenttätiedoilla. [Mittareiden määrittely](https://web.dev/articles/vitals).
- SEO: kaikki julkisen korpuksen generoidut canonical-, hreflang-, sitemap-, Recipe-metadata- ja sisäiset linkit tarkistetaan. Estä luonnokset ja karanteeni julkisesta koonnista. Varmenna tuotannon edustavat reitit ja hakukoneiden todellinen indeksointidata erikseen. Hakukoneen sijoitus ei ole taattu laatumittari.
- Käytä nykyisiä GSC-, Cloudflare- ja Plausible-työkaluja vain #1108:n ja voimassa olevien suostumusrajojen puitteissa; ei uutta seurantaa tai tuotantoaktivointia mittauksen vuoksi.

### Q7 – ylläpidettävyys, SEC-04 ja operointi

- Aloita nykyisestä [julkaisuputken yksinkertaistamisesta](recipe-publication-pipeline-simplification-2026-11-23.md). Selvitä yhden reseptin näkyvä tila nykyisistä porteista, säilytä nykyiset tietolähteet ja hyväksynnät. Tee ensin pieni selittävä koonti tai käytä olemassa olevaa, jos se jo kattaa tarpeen. Vähennä päällekkäisiä sääntöjä vain todistetulla pariteettitestillä: public/draft/quarantine, F25, nutrition/GK, kieli, snapshot, linkitys ja virhetilanteet. Ei massarefaktorointia.
- CSP: nykyinen script-/connect-raja on auditin lähdekonfiguraatiossa Report-Only. Varmenna live-otsakkeet, tarvittavat sallitut yhteydet ja havainnot erikseen. Ehdota pieni pakottavaksi siirrettävä direktiivi vain, kun sen vaikutus on todennettu. Testaa hyväksytty käyttö ja estetty resurssi; suostumus, palaute, reseptikirja ja palautus säilyvät. Ei tuotantoasetusten muuttamista ilman hyväksyttyä valtuutta.
- Tarkista lukittu riippuvuusketju nykyisellä hyväksytyllä skannerilla ja soveltuvat riippuvuuspäivitykset erikseen. Uusiin merkittäviin havaintoihin riskiperusteinen käsittely; ei väitettä haavoittuvuudettomuudesta pelkän npm auditin perusteella. Salaisuudet, lokit ja käyttöoikeudet pysyvät rajattuina.
- Operointi: säilytä yksi nykyinen hyväksyntä- ja julkaisukuitti. Varmenna testiympäristössä palautus aiempaan toimivaan artefaktiin sekä datan palautus vain soveltuvilta osin, todellista dataa muuttamatta. Mittaa palautumisaika ja hyväksytty tietohävikin raja ennen kuin niitä kutsutaan RTO/RPO-tavoitteiksi. Älä poista työpuita, haaroja tai historiallista näyttöä ilman erillistä valtuutta.
- Mittaa yhden korjauksen läpimeno ja CI-kierrokset; raportoi todelliset esteet eikä tavoittele PR-määrää. Ei uusia prosessidokumentteja tai agenttirooleja jokaiselle paketille.

## 5. Mitattava tavoitetaulukko

Mittarit ovat ehdotuksia omistajan laadun ohjaamiseen. Kiinnitä nimittäjät uudelle auditointirevisiolle. Julkaisukelpoisen korpuksen ja karanteenin luvut pidetään aina erillään.

| Mittari | 9/10-taso | 10/10-rajaus / lisänäyttö |
| --- | --- | --- |
| Kriittiset avoimet viat | 0 ratkaisematonta sovitun scope-alueen P0/P1; auditin olennaiset havainnot ratkaistu tai riskiperusteisesti rajattu ja osoitettu turvallisiksi | Ei avointa merkittävää virhettä sovitussa laajemmassa auditointirajauksessa. |
| Ravinnon näyttötilan kattavuus | 100 % julkisten kenttien tiloista tunnistettavissa; 0 dokumentoimatonta luotettavana esitettyä arvoa | Kaikki julkaistut numerot ajantasaisesti jäljitettävissä; puuttuva tieto merkitty tai pidätetty, ei pakotettuja arvoja. |
| Julkisen korpuksen rakenteellinen tarkistus | 100 % julkisen buildin lähteistä ja kielipareista nykyisten porttien piirissä | Laaja lähde- ja valmistusnäyttö koko sovitulle korpukselle, merkitys arvioitu oikeilla tekijöillä. |
| Kieliparien hyväksyntä | 100 % julkaistavista muuttuneista pareista hyväksytty ja SHA/hash-sidottu; ei julkista P0/P1-ristiriitaa | Nykyisen julkisen rekisterin kattavuus ja pysyvät viitteet varmennettu kokonaisuutena. |
| Karanteeni/draft | 0 luvattomasti julkista draft- tai karanteenireittiä | Sama myös jokaisessa sovitussa haussa, indeksissä, sitemapissa ja feedissä; hyväksytyt poikkeukset dokumentoitu. |
| Yksityisyys | Kaikki sovitut A/B/rooli- ja negatiiviset tapaukset läpäisevät ennen kyseisen pilotin aktivointia; OFF ei ole korjaus-PASS | Aktivointiin valitun ympäristön todelliset asetukset ja elinkaari varmennettu, paikallinen integraatio ja riippumaton arvio. |
| CI/release | Required-check ei katoa; väärä SHA, rikkinäinen contract, puuttuva näyttö tai HOLD estää soveltuvan etenemisen | Sama läpi todellisessa hyväksytyssä toimitusketjussa; palautuminen harjoiteltu, poikkeamat suljettu. |
| Pääpolut ja saavutettavuus | 100 % sovitusta edustavasta testimatriisista PASS, ei estävää löydöstä | Laajennettu, perusteltu laite/apuväline-/selainmatriisi ja riippumaton saavutettavuusnäyttö. |
| Nopeus ja SEO | Nykybudjetit ja julkisen reittikorpuksen pariteetti PASS; edustava mitattu nopeus ilman olennaista regressiota | Riittävä todellinen kenttänäyttö, tai perustellusti rajattu labranäyttö ja avoin epävarmuus; todellinen indeksointi arvioitu. |
| Julkaisu ja palautuminen | Tarkka hyväksytty SHA, suojattu deploy ja postflight PASS toimitetulle muutokselle | Toistettu onnistunut toimitus sekä rajattu palautusharjoitus; todellinen operointinäyttö. |

Kattavuutta raportoitaessa näytä N/D ja poissuljetut ryhmät. Älä nosta prosenttia pienentämällä nimittäjää korjauksen takia; kirjaa todellinen sisällön siirtyminen karanteeniin tai kentän pidätys erikseen. Testin ohitus ei ole PASS. Uutta hyväksyttyä reseptiä ei kutsuta tuotannossa olevaksi ilman live-näyttöä.

## 6. Eteneminen ilman tarpeetonta viivettä

| Vaihe | Ehdotettu suunnitteluikkuna | Lopputulos |
| --- | --- | --- |
| A – toimitus ja mittarien lukitus | Ensimmäinen työerä | Q0, nykyisen korjausjonon omistajat, sovittu näyttötilojen kartoitus. |
| B – suurimman riskin ja käyttäjähyödyn korjaukset | Seuraavat 1–3 rajattua korjauserää | Q1/Q2/Q3 vaiheittain; jokainen voi valmistua erikseen mainiin ja soveltuvin osin liveen. |
| C – 9/10-valmius | Seuraavat tarpeelliset sisältö- ja käyttöpolkuerät | Q4/Q5/Q6/Q7:n tavoitetasoon tarvittavat osat; Q8 riippumaton uusinta. |
| D – 10/10-laajennus | Vasta todennetun 9-vaiheen jälkeen | Sovitun laajemman korpuksen, pilotin, palautumisen ja kenttänäytön täydentäminen; uusi riippumaton arvio. |

Ei sitovaa kalenterilupausta ilman suorittajien käytettävyyttä, nykyisen lähdevelan jakaumaa ja puuttuvia testiympäristöjä. Eteneminen määräytyy valmistuneista korjauspaketeista, ei kierrosten määrästä. Jos jokin P2-paketti ei estä jo hyväksyttyä julkaistavaa tuotetta, julkaisu jatkuu nykyisten porttien mukaan.

### Yhden korjauserän määritelmä

1. Lue #1189, live-main, avoimet PR:t, päällekkäisyydet ja HOLDit. Kirjaa yksi omistaja ja kirjoittaja olemassa olevaan työjonoon.
2. Rajaa ongelma, todellinen lähtökoe ja odotettu tulos. Tee pienin oikea korjaus ja sitä suojaava regressio.
3. Tarkista tarvittava CI ja pätevä riippumaton arvio tarkalle HEADille ja testatulle yhdistelmälle; uudelleenkäytä muuttumaton näyttö.
4. Chat 1 tekee toimivaltansa mukaisen integraation; tarkista main-CI ja soveltuva käyttäjä-/tuotantovarmennus. Pidä pilotin aktivointi ja tuotantojulkaisu erillään.
5. Sulje vasta todennettu havainto #1189:ssa. Raportoi todellinen tulos, PR, SHA, tarvittava näyttö ja jäljellä oleva este. Ei uutta ReportHub-mikroraporttia jokaisesta erästä.

## 7. Mitä 9/10- tai 10/10-tavoite ei muuta

Ei uusia ravintolaskennan hyväksyntäsääntöjä ilman sisältöpäätöstä. Ei muutoksia reseptien julkaisutiloihin, RLS:ään, pilottien aktivointiin, tuotannon ympäristöön, kuva-aineistoon, muiden haaroihin, Repo Guardin tilaan tai GitHubin suojauksiin tämän suunnittelu-PR:n perusteella. #1112, #1108, nykyiset omistajan HOLDit ja tuotestrategian STOP-lista säilyvät. Ei mainiin suoraan kirjoittamista, tuotantoon kokeita tai uusia työkaluketjuja pelkän auditointipisteen takia.

Uudet suosikit, maksut, päiväkirja, tekoäly, suuret ulkoasumuutokset ja kaupalliset ominaisuudet kuuluvat tuotestrategian erilliseen valtuutettuun kehitysjonoon. Tämän ohjelman tehtävä on pienentää havaittua laatuteknistä velkaa, ei kasvattaa ominaisuuslistaa. Tuotannon käyttäjäarvo, kustannukset ja palaaminen arvioidaan rinnalla todellisilla mittareilla, ei PR-määrällä.

## 8. Suunnitelman hyväksyntä ja seuraava askel

Tämä PR on suunnitelma. Sen dokumentti-CI ja riippumaton katselmointi varmistavat suunnitelman laadun, eivät alla olevien korjausten toteutusta. Jos hyväksytyssä suunnitelmassa jokin ehdotettu mittari tai porttimuutos tarvitsee erillisen päätöksen, se tehdään asianomaisessa toteutus-PR:ssä. Olemassa olevat portit säilyvät.

Seuraava konkreettinen toimi: Chat 1 varmistaa Q0:n nykyisen julkaisuehdokkaan ja operaattorin tilanteen, sen jälkeen nimeää #1189:ssa yhden toteuttajan ensimmäiselle ratkaistavissa olevalle Q1- tai Q2-erälle. Chat 3 määrittelee ravintoarvojen näyttötilat, Chat 4 rajaa teknisen korjauksen, Chat 5 käyttää jo kirjattuja UX-kriteereitä, Chat 2 tekee tarpeellisen riippumattoman arvioinnin. Toteutusta ei käynnistetä tällä suunnittelu-PR:llä.

Uusinta-arvio tehdään vähintään samalla kuuden osa-alueen painotuksella ja auditoinnin näytön tasojen erottelulla. Lopputulos: tarkka revisio, osa-alueiden pisteet ja perusteet, avoimet riskit, toimitusvaihe sekä päätös 9/10 saavutettu / ei vielä saavutettu. 10/10 edellyttää uuden rajauksen korkeimman näytön; älä lupaa sitä etukäteen.

### Lähteet ja työn rajaus

- [Laaja laatuauditointi #1188](https://github.com/ozirix-dev/Reseptit/pull/1188), raportin alkuperäinen revisio 5115220c79ca3c67aecb971d70f003f8e0eba6a8.
- [Nykyinen korjausjono #1189](https://github.com/ozirix-dev/Reseptit/issues/1189) ja [Chat 5:n UX-täsmennys](https://github.com/ozirix-dev/Reseptit/issues/1189#issuecomment-7650549936).
- [Toimitusmalli v2](recipavo-feature-delivery-model-v2.md), [tuotestrategia 2027](../product/recipavo-tuotestrategia-2027-20261212.md), [julkaisuputken yksinkertaistaminen](recipe-publication-pipeline-simplification-2026-11-23.md) ja [nykyinen selain-QA-suunnitelma](recipavo-browser-qa-coverage-plan-2026-12-08.md). Näitä käytetään taustana; niiden erillisiä HOLD- tai käyttöönottopäätöksiä ei muuteta.
- [Master AGENTS](https://github.com/ozirix-dev/Master/blob/main/AGENTS.md), [testausohje](https://github.com/ozirix-dev/Master/blob/main/handbook/testing-policy.md), [Reseptit AGENTS](../../AGENTS.md).

READ_ACK: Master AGENTS blob 3f6003034c4dcd2e1342093ee42d3162f985cdbe, master-prompt 237f797abe3eb56d2d8ff9be4325d2c2b6bd3736, testing-policy 76ce6ac099fb88b14331b852ca55302d118acecd; Reseptit AGENTS b7288c4c2dfc4f55f29d9c3d58b660397363589c, toimitusmalli 1e6a82068dcb6e312e8b769caf03cb34801b32e6, auditointiblob 4f36797c9fcda6539a1a12af76b4cb696eb76864, strategia b3e669f438944cebf5454baaf06a1fa78a5f899b. Suunnitelman valmistumiskriteeri: yksi rajattu dokumentti omassa Draft-PR:ssä, takaisinluku, dokumentti-CI ja linkki nykyiseen issueen.

Repo Guardin Reseptit-keskeytys on voimassa; aiempi OAuth-eväys on kirjattu #1112:een, tässä ei väitetä uutta RG PASSia. Käytetään AGENTS:n valtuutettua GitHub-native-reittiä. Ei paikallisen työpuun tarkastusta tai ohjelmistotestejä tässä dokumenttityössä.
