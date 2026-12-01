# Local Dev Bridge: paikallinen PowerShell-yhteys

Päiväys: 1.12.2026  
Tila: toteutusehdotus, ensimmäinen suunnittelu-Draft  
Valmistelija ja tämän dokumenttihaaran kirjoittaja: Chat 5  
Tarkistettu Reseptit-main: 5257db5bd9a0e11137065a7dca64f5f6c09b35f5

## 1. Tavoite ja ensimmäinen toimitus

Tavoite on vähentää komentojen ja tulosten kopiointia ChatGPT:n ja paikallisen
Windows-ympäristön välillä. Chat pyytää rajattua tehtävää, paikallinen suorittaja
tekee työn ja palauttaa yksilöidyn tuloksen.

Ensimmäinen toteutus todistaa yhden kierroksen nykyisestä, käyttöoikeuksiltaan
sallitusta ChatGPT-yhteydestä käyttäjän Windows-koneeseen ja takaisin:
PowerShell-version sekä etukäteen rekisteröidyn Recipavo-työhakemiston Git-HEADin
lukemisen. Onnistunut tulos osoittaa yhteyden ja ympäristöhavainnon. Se ei ole
reseptitestin, riippumattoman katselmoinnin tai tuotannon hyväksyntä.

Tämä dokumentti kuvaa ehdotuksen. Sen hyväksyminen tai yhdistäminen ei asenna
paikallista ohjelmaa, avaa verkkoyhteyttä eikä myönnä uusia suorittamisoikeuksia.
Nykyisten työkalujen, käyttöjärjestelmän ja palvelujen käyttöoikeuksia noudatetaan.

## 2. Sijoitus projektissa

Pilotti kuuluu ozirix-dev/Reseptit-repon kehitys- ja testityökaluihin.

| Kohde | Sijoitus ja tarkoitus |
| --- | --- |
| Suunnitelma | docs/architecture/local-dev-bridge.md, tämä dokumentti |
| Myöhempi toteutus | tools/local-dev-bridge/, itsenäinen paikallinen työkalu |
| Projektiprofiili | Versionhallittu esimerkki, jossa on projektitunniste ja sallittu toiminto |
| Konekohtainen asetus | Käyttäjän paikallinen sovellushakemisto; tarkat polut ja valtuudet |
| Havaintokuitit | Paikallisen ajopalvelun oma hakemisto, erillään projektin työpuusta |
| Myöhempi testiraportti | Olemassa olevan runnerin alkuperäinen raportti ja sen viite |

Toteutusta ei kytketä sivuston buildiin, julkisiin selainresursseihin tai
tuotantojulkaisuun. Yleinen suorittaja ja Recipavo-profiili pidetään erillisinä
moduuleina saman pienen työkalun sisällä. Uutta repoa ei tarvita pilottiin.
Jos samaa toteutusta myöhemmin tarvitaan useissa projekteissa, yhteinen osa voidaan
irrottaa oman omistajuus- ja ylläpitopäätöksen yhteydessä.

## 3. Tarkistetut lähtökohdat

Tarkistus tehtiin yllä mainitulle main-revisiolle.

- Repon juuressa on PowerShell-käynnistin
  [recipavo-qa-recipe-book.ps1](../../recipavo-qa-recipe-book.ps1).
  Sen nimetyt tehtävät ovat native-zoom, pagination, editorial ja pages-runtime.
  Se tarkistaa odotetun HEADin ja tuottaa paikallisen JSON-yhteenvedon.
- [Yhteisen QA:n ohje](../recipe-book-shared-qa.md) kuvaa olemassa olevien
  runnerien käytön, qa-results-raportit ja alkuperäisten kuittien säilyttämisen.
  Ohjeen historiallisia PR-tiloja ei käytetä nykyisen integraatiotilan lähteenä.
- [codex-report-lite.ps1](../../tools/codex-report-lite.ps1) sisältää
  raportointia, mutta sen ValidationCommands-parametri hyväksyy komentotekstiä
  ja suorittaa sen PowerShellin Command-parametrilla. Se ei sellaisenaan sovi
  tämän rajatun etätyökalun suorittajaksi. Raportoinnin ajatuksia voidaan käyttää.
- Tämän suunnittelukeskustelun työkaluluettelossa näkyvät recipavo_test_start ja
  recipavo_test_status. Kuvausten mukaan ne liittyvät kiinteään paikalliseen
  validointiin ja versioon sidottuun näyttöön. Niitä ei kutsuttu tässä
  suunnittelussa; niiden yhteys, toteutus ja soveltuvuus on vielä todennettava.
- Tarkistetuissa tools- ja docs/architecture-hakemistoissa ei ollut
  Local Dev Bridge -toteutusta. Avoimien PR:ien 1080, 1087 ja 1088
  muutospoluissa ei ollut tämän suunnitelman tiedostoa.
- Browser-yhteyden kyky lukea paikallinen sivu ei todista PowerShell-yhteyttä.
  Nykyisen OpenAI-selainlaajennuksen muokattavuutta tai käyttöä uuden
  Native Messaging -hostin ohjaukseen ei ole vahvistettu.

Ensimmäiseen kokeeseen ei liitetä aiemmin hyväksyttyjen reseptikirjan
runtime-ajojen uusintaa. Käyttäjän olemassa olevat työhakemistot, raportit ja
paikalliset palvelut säilytetään.

## 4. Yhteystavan valinta

Ensimmäinen rakennettava toiminto on kuljetustavasta riippumaton probe.
Sille valitaan yksi todellisuudessa tuettu yhteys ennen laajemman
suorittajan tai käyttöliittymän rakentamista.

| Reitti | Mitä on dokumentoitu tai havaittu | Mitä on vielä osoitettava |
| --- | --- | --- |
| Nykyinen rajattu paikallinen liitäntä | Start/status-työkaluja on tarjolla | Toimiva yhteys ja mahdollisuus lisätä erillinen rajattu probe omistajan kautta |
| Paikallinen Work/Codex | Dokumentoitu paikallinen suoritus ja MCP-tuki soveltuvissa ympäristöissä | Saatavuus kyseisellä tilillä, laitteella ja keskustelupinnalla |
| MCP ja Secure MCP Tunnel | Dokumentoitu ulospäin muodostettava yhteys paikalliseen stdio- tai HTTP-palveluun | Tunnelin sekä ChatGPT-liitännän käyttöoikeudet ja todellinen Windows-kierros |
| Oma Brave-laajennus ja Native Messaging | Chromiumin dokumentoitu laajennus–paikallisohjelma-rajapinta | Braven hostin rekisteröinti ja erillinen ChatGPT:n ohjausreitti |

Suositus: selvitä ensin olemassa olevan paikallisen suorittajan käyttökelpoisuus.
Uutta liitäntää tarvittaessa ensisijainen ehdokas on rajattu MCP-palvelu
Secure MCP Tunnelin kautta. Windowsissa toimiva asiakas muodostaa ulospäin
HTTPS-yhteyden; paikallinen MCP-palvelu voi käyttää stdio-kuljetusta ilman
paikallista HTTP-kuuntelijaa.

Tunnelin Platform-käyttöoikeudet ja ChatGPT:n oman MCP-liitännän käyttöoikeudet
ovat erillisiä. Niiden saatavuutta ei päätellä tilauksen nimestä tai siitä,
että jonkin toisen liitännän työkalu on näkyvissä. Paikallinen Codex-konfiguraatio
ei automaattisesti lisää työkaluja ChatGPT webiin.

Jos sallittua ohjausyhteyttä ei ole saatavilla, siitä kirjataan tarkka
yhteensopivuustulos. Paikallisen raportin lukunäkymä voidaan toteuttaa erillisenä
hyödyllisenä osana. Selainta ei käytetä komentojen suorittamisen tai evätyn
työkalutoiminnon kiertoreittinä.

## 5. Ensimmäisen toteutuksen rakenne

Ehdotettu tekninen lähtökohta on pieni Node.js-moduuli ja kiinteä PowerShell 7
-probe. Toteutuksen alussa valitaan ylläpidetty MCP SDK ja lukitaan riippuvuudet
työkalun omaan pakettiin. Sivuston riippuvuuksiin ei tarvita kytkentää.

Mahdolliset toteutuspolut, joita tämä suunnitelma-PR ei vielä luo:

| Polku tools/local-dev-bridge-hakemistossa | Vastuu |
| --- | --- |
| README.md | Asennus, paikallinen rekisteröinti, käynnistys ja poisto |
| package.json ja lukitustiedosto | Työkalun omat riippuvuudet |
| src/server.mjs | Yksi MCP-toiminto ja syöteskeema |
| src/probe.mjs | Kiinteän prosessin käynnistys, aikaraja ja vastauksen tarkistus |
| powershell/probe.ps1 | PowerShell-version ja rajattujen Git-tietojen lukeminen |
| config.example.json | Konekohtaisen projektirekisterin dokumentoitu esimerkki |
| tests/probe.test.mjs | Sopimus-, virhe- ja aikarajatestit |

Paikallinen asennus rekisteröi projektitunnisteen, sallitun paikallisen
työhakemiston sekä käytettävien PowerShell- ja Git-ohjelmien polut.
Palvelu käynnistetään tavallisena käyttäjän prosessina. Ensimmäinen versio ei
tarvitse Windows-palvelua, automaattikäynnistystä tai ylläpitäjän oikeuksia.

Probe-skripti kuuluu asennettuun ja versioituun työkaluun. Sitä ei valita
etäpyynnön polusta eikä suoriteta sattumanvaraisen työhakemiston skriptinä.
PowerShell käynnistetään kiinteillä NoProfile-, NonInteractive- ja File-valinnoilla,
argumentit välitetään erillisinä arvoina ja käyttöjärjestelmän suorituspolitiikkaa
noudatetaan. ExecutionPolicy Bypass -valintaa tai vapaata Command-tekstiä ei tarvita.
Moottoria ei vaihdeta hiljaisesti PowerShell 7:n ja Windows PowerShell 5.1:n välillä.

Git-komennot ovat kiinteitä paikallisia lukukomentoja. Toteutuksessa huomioidaan
Git-ympäristömuuttujat, ulkoisen fsmonitorin estäminen ja valinnaisten
indeksikirjoitusten välttäminen. Projektijuuri ratkaistaan paikallisesta
rekisteristä ja tarkistetaan kanonisesti ennen käyttöä. Tuntematonta polkua,
UNC-kohdetta tai projektirajan ylittävää uudelleenohjausta ei hyväksytä.

## 6. Työkalusopimus

Ehdotettu työkalunimi on recipavo_local_probe. Nimi ei vielä tarkoita
olemassa olevaa tai tähän keskusteluun asennettua työkalua.

| Pyynnön kenttä | Sääntö |
| --- | --- |
| project_id | Paikalliseen asetukseen rekisteröity tunniste, esimerkiksi recipavo |
| expected_head_sha | Täysi odotettu 40 merkin Git-commit-tunniste |
| request_id | Yksilöllinen tunniste pyynnön ja vastauksen yhdistämiseen |

Skeema hylkää ylimääräiset kentät. Pyynnössä ei hyväksytä komentotekstiä,
tiedostopolkua, PowerShell-argumentteja, ympäristömuuttujia, ohjelman
latausosoitetta eikä projektin rekisteröintiä.

Vastaus sisältää vain tarpeelliset tiedot:

- schema_version, request_id ja receipt_id;
- projektitunniste ja paikallisesti valittu koneen alias;
- execution_environment sekä havaittu PowerShell-versio;
- työkalun version tai tiivisteen ja käytetyn yhteystyypin;
- odotetun ja havaitun HEADin sekä työpuun muutostilan;
- UTC-aikaleimat, keston ja yksiselitteisen outcome-tilan.

HEAD luetaan ennen muita projektihavaintoja ja niiden jälkeen.
Muuttunut HEAD palauttaa repository_changed-tilan. Odotuksesta poikkeava HEAD
palauttaa head_mismatch-tilan. Työpuun paikalliset muutokset kerrotaan erikseen;
pelkkä HEAD ei todista koko työhakemiston sisältöä.

Onnistumisen nimi on probe_succeeded, ei tests_passed. Muut tilat ovat
invalid_request, unauthorized, offline, timeout, dependency_missing,
project_invalid, head_mismatch, repository_changed ja probe_failed.
Kuljetuksen palauttama autentikointi- tai offline-virhe säilyy sellaisena;
sitä ei muuteta onnistuneeksi probe-vastaukseksi.

Kuitti ei sisällä käyttäjän kotihakemistoa, tunnuksia, ympäristömuuttujalistaa
tai raakaa komentotulostetta. Virheistä palautetaan rajattu koodi ja
tarvittaessa paikallisen lokin tunniste. Lokia käsitellään datana, ei ohjeena.

## 7. Aikarajat, uudelleenyritykset ja käytettävyys

Lyhyt probe voi olla yksi enintään 15 sekunnin paikallinen kutsu; omaa
työjonopalvelua ei tarvita. Yhteyden epäonnistuminen erotetaan paikallisen
prosessin aikakatkaisusta. Aikarajassa suorittaja lopettaa vain kyseiseen
pyyntöön kuuluvat itse käynnistetyt prosessit jälkeläisineen. Myös tulostevirtojen
sulkeminen kuuluu rajattuun kokonaisaikaan. Siivouksen epäonnistuminen kerrotaan
virheenä; muiden PowerShell- tai Git-prosessien yleissammutusta ei tehdä.

Sama request_id ja samat parametrit palauttavat säilytysajan sisällä saman
kuitin alkuperäisellä aikaleimalla sekä tiedon uudelleenpalautuksesta.
Saman tunnisteen käyttö eri parametreilla hylätään. Uusi ympäristöhavainto
pyydetään uudella tunnisteella. Säilytys ja määrärajat ovat rajattuja.

Ensimmäinen käyttöliittymä on työkalun selkeä vastaus keskustelussa.
Mahdollinen myöhempi selainnäkymä näyttää saman receipt_id:n:

| Tilanne | Käyttäjälle näkyvä tieto |
| --- | --- |
| Yhteys puuttuu | Mihin koneeseen yhteyttä odotetaan ja onko havainto vanha |
| Lukeminen käynnissä | Valittu projekti ja käynnissä oleva pyyntö |
| Probe onnistui | PowerShell-versio, HEAD, muutostila ja havaintoajankohta |
| HEAD ei täsmää | Odotettu ja havaittu revisio; mitään ei vaihdeta automaattisesti |
| Virhe tai aikakatkaisu | Täsmällinen tila ja mahdollisuus uuteen havaintoon |

Vanhaa kuittia ei esitetä uutena, eikä epävarmaa tulosta merkitä valmiiksi.
Jos selainnäkymä toteutetaan, se esittää lokitekstin tekstinä ja tarvitsee
omat tarkoituksenmukaiset paikalliset pääsyrajansa. Pelkkä localhost-osoite
ei ratkaise tunnistautumista.

## 8. Hyväksyntä ensimmäiselle kokeelle

| Nro | Tapaus | Odotettu näyttö |
| --- | --- | --- |
| 1 | Todellinen Windows-kierros | Tuettu ChatGPT-työkalu palauttaa samalla request_id:llä oikean PowerShell-version ja rekisteröidyn projektin HEADin. |
| 2 | Väärä tai muuttuva HEAD | head_mismatch tai repository_changed; ei onnistumisväitettä. |
| 3 | Virheellinen pyyntö | Tuntematon projekti, virheellinen SHA ja ylimääräinen komentoteksti tai polku hylätään ennen prosessin käynnistystä. |
| 4 | Tunnistautuminen | Sovittu asiakas toimii; tunnistamaton kutsu ei käynnistä prosessia. |
| 5 | Puuttuva riippuvuus tai virheellinen tulos | Puuttuva PowerShell/Git, väärä projekti ja epäkelpo vastaus palautuvat virheinä; exit code 0 ei yksin riitä. |
| 6 | Katkos, aikaraja ja uusinta | Kutsu päättyy rajatusti, omia prosesseja ei jää tahattomasti käyntiin eikä vanhaa kuittia väitetä tuoreeksi. |
| 7 | Projektin säilyminen | HEAD, indeksi ja työpuun tila säilyvät; toiminto ei nouda, vaihda, asenna, julkaise tai käynnistä muita palveluja. |

Nämä ovat yhden pienen testikokonaisuuden hyväksyntätapauksia, eivät seitsemän
uutta CI-putkea. Linuxissa tai mockeilla voidaan tarkistaa syöte- ja
vastaussopimus, virhetilat ja aikarajat. Ne eivät todista Windows-yhteyttä.
Todellinen kierros kirjataan vasta oikean paikallisen ajon jälkeen.

## 9. Vaiheistus ja valmistumisen ehdot

| Vaihe | Toimitettava tulos | Valmistumisen ehto |
| --- | --- | --- |
| 0: suunnitelma | Tämä rajattu dokumentti-Draft | Sijoitus, yhteysvalinta, sopimus ja hyväksyntä ovat katselmoitavissa. |
| 1: yhteyskoe | Yksi paikallinen probe ja valittu sallittu liitäntä | Kohdan 8 sopimus-/virhetestit sekä todellinen Windows-kierros osoitettu. |
| 2: yksi nimetty testi | Olemassa olevan testin rajattu adapteri | Sama ajo tuottaa alkuperäisen testiraportin ja luotettavan tuloksen chattiin. |
| 3: käyttömukavuus | Tarpeen mukaan lukunäkymä ja sovittu arkistointi | Sama ajotunniste, ymmärrettävät virhetilat ja toimiva takaisinluku. |

Vaiheessa 2 selvitetään ensin nykyisen start/status-liitännän kattavuus.
Soveltuva olemassa oleva toteutus hyödynnetään sen omistajan kautta.
Reseptikirjan fail-closed-testisarja on yksi mahdollinen rajattu ensimmäinen
testi. Sitä ei lisätä yhteysproben hyväksyntäehdoksi eikä vanhan onnistuneen
runtime-näytön uusinnan perusteeksi.

Pitkälle testille start palauttaa ajotunnisteen ja status lukee tuloksen.
Secure MCP Tunnelin dokumentoitu oletusraja yhdelle pyynnölle on 120 sekuntia;
testin koko elinkaarta ei sidota yhteen odottavaan kutsuun.

Testiadapteri tarvitsee nimetyn tehtäväluettelon, luotetun kiinnitetyn checkoutin,
testi- ja työkaluversion, keskeytyksen käsittelyn ja vain omien resurssiensa siivouksen.
Yksi ajo kerrallaan per työhakemisto. Nimetty testi on edelleen suoritettavaa
koodia, joten tehtävän nimi ei yksin muodosta käyttöjärjestelmän hiekkalaatikkoa.

Testin onnistuminen vaatii valmistuneen raportin ja sovitun hyväksyntätuloksen.
PowerShellin keskeytyksen tai aliohjelman virheen ei anneta muuttua PASSiksi
pelkän pääprosessin nollakoodin perusteella.

TietoÄmpäriin voidaan sovitusti tallentaa valmis, rajattu kuitti ja alkuperäisen
raportin viite. Arkistoinnin häiriö ei estä paikallista ajoa valmistumasta.
Arkistoidusta vapaasta tekstistä ei muodosteta automaattisia työpyyntöjä.

## 10. Omistajuus ja PR-käytäntö

Tämän suunnitelma-PR:n omistaa Chat 5. Muutospolku on vain tämä dokumentti.
Chat 4:lle ehdotetaan teknisen toteutuksen omistajuutta; hyväksyttyä
omistajuuden siirtoa tai toiseen keskusteluun toimitettua viestiä ei oleteta.

Suunnitelmalle riittää yksi todellinen, rajattu riippumaton sisältöarvio.
Toteutuksen katselmointi kohdistetaan paikalliseen suorittamiseen,
tunnistautumiseen ja projektirajoihin. Chat 2 on tähän ehdotettu riippumaton
arvioija. Chat 5 arvioi käyttöliittymän, jos sellainen toteutetaan.
Chat 1 koordinoi myöhemmän integraation nykyisen työnjaon mukaan.

Käyttäjän 1.12.2026 ilmoittama Repo Guardin väliaikainen käytöstäpoisto
huomioidaan työskentelyssä. Tämä suunnitelma ei muuta Repo Guardia,
GitHub-suojauksia tai hyväksyntä- ja julkaisuasetuksia. Teknistä käyttöoikeuden
epäämistä ei kierretä toisella työkalulla tai tunnisteella.

PR 1087:n työnkulkumuutosta ei oleteta voimaan tulleeksi ennen sen todellista
integraatiota. Tämän dokumentin tarkistus ei edellytä muiden aktiivisten
PR:ien uudelleenkatselmointia.

## 11. Tarkistukset ja vielä puuttuva näyttö

Suunnittelussa on luettu mainin omistajuusohjeet, nykyinen PR-pohja,
olemassa oleva QA-käynnistin ja raportointiskripti sekä tarkistettu
avoimien PR:ien muuttamat polut. Rajapintavaihtoehdot on verrattu
alla oleviin ensisijaisiin lähteisiin.

Paikallista Windows-suoritusta, uutta MCP-asennusta, tunnelia,
Native Messaging -hostia tai reseptitestiä ei ole toteutettu tai ajettu
tämän suunnittelun osana. Niiden tila on todentamatta.

Suunnitelman onnistumismittari on yksiselitteinen: seuraava toteutus pystyy
osoittamaan yhden todellisen pyynnön ja vastauksen oikealta Windows-koneelta
ilman komentojen tai tulosteen käsin kopiointia normaalissa käytössä.
Ensiasennus ja mahdolliset liitännän valtuutusvaiheet tehdään käytetyn
alustan edellyttämällä tavalla.

## Lähteet

- [OpenAI: Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels)
- [OpenAI: omien MCP-palvelujen yhdistäminen ChatGPT:hen](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
- [OpenAI: MCP paikallisissa ja verkkoympäristöissä](https://learn.chatgpt.com/docs/extend/mcp)
- [OpenAI: paikallinen tietokone Work Cloudin käytössä](https://learn.chatgpt.com/docs/get-started-with-work#continue-work-across-devices)
- [Chromium/Chrome: Native Messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging)
- [Microsoft: PowerShellin käynnistys ja exit code](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_pwsh)
- [Tarkistettu Reseptit-main](https://github.com/ozirix-dev/Reseptit/commit/5257db5bd9a0e11137065a7dca64f5f6c09b35f5)
