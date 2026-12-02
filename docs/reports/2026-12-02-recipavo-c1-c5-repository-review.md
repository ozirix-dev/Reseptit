# Recipavo – repon kokonaisarvio C1–C5, 2.12.2026

**Kokonaisarvosana 8,4/10 (42/5).** Käyttäjän pyytämä Chat 3:n laaja, otantaan perustuva tilannearvio viidestä vastuunäkökulmasta. Ei viiden itsenäisen keskustelun hyväksyntä, uusi normatiivinen toimintamalli tai julkaisulupa.

## 1. Lähtötilanne ja näyttö

Repo [ozirix-dev/Reseptit](https://github.com/ozirix-dev/Reseptit), tarkistettu main [acb95c35bef9d0fed1ff8ac44ac3c4268b065b01](https://github.com/ozirix-dev/Reseptit/commit/acb95c35bef9d0fed1ff8ac44ac3c4268b065b01). Luettu GitHubin repo- ja PR-metatiedot, nykyiset ylläpito-, tuote-, ravinto-, kieli-, SEO- ja UX-ohjeet, valitut toteutus- ja katselmointinäytöt sekä CI:n ja tuotannon alkuperäisiä lokeja. Hyödynnetty aiempaa #1093:n C3-koodikatselmointia sen todellisessa rajauksessa.

| Kohde | Todettu näyttö |
| --- | --- |
| Main | [Recipe site 46723207116](https://github.com/ozirix-dev/Reseptit/actions/runs/46723207116) SUCCESS täsmä-mainille; lokissa 2 304 esirenderöityä reittiä ja 89/89 staattista testiä. Reittimäärä ei ole reseptimäärä. |
| Tuotanto | [46669601566](https://github.com/ozirix-dev/Reseptit/actions/runs/46669601566) SUCCESS; live-SHA c471c763f7ec5e589a8e459b94f667af5b4e8ef0, alreadyLive=true. Main ja live ovat eri revisioita. |
| Terveystarkistus | [46798262573](https://github.com/ozirix-dev/Reseptit/actions/runs/46798262573), 2.12. klo 04.52 Suomen aikaa, PRODUCTION HEALTH PASS ja sama live-SHA. Monitorin offline-testit 19/19. Rajattu julkinen GET-otos, ei koko tuotannon tai yksityisen pilotin hyväksyntä. |
| Toimitusmalli | [#1087](https://github.com/ozirix-dev/Reseptit/pull/1087) mainissa: yksi kirjoittaja, vaikutuksen mukainen riippumaton arvio ja näytön uudelleenkäyttö. Repo Guard tilapäisesti keskeytetty omistajan päätöksellä; muut portit säilyvät. |
| Reseptikirja ja UI | #1079 ja #1092 MERGED; #1093 on Draft. Merge ei todista pilotin julkista aktivointia. |
| Avoin jono | Seitsemän Draftia ennen tämän raportin avaamista: #1080, #1089, #1093, #1094, #1097, #1098, #1099. |

Arvosanat ovat harkintaan perustuvia: 10 = vahva toteutus ja riittävä ajantasainen näyttö koko alueesta; 8 = hyvä toimiva perusta, mutta rajattua keskeneräisyyttä tai näyttövajetta; 6 = olennaisia, todettuja tai ratkaisemattomia puutteita. Painot ovat yhtä suuret. Arvio koskee repon tilaa, ei henkilöiden arvosanoja. Puuttuva näyttö ei ole itsessään todettu tuotantovika.

## 2. Arvosanat

| Vastuu | Arvosana | Vahvuus | Keskeinen puute |
| --- | ---: | --- | --- |
| C1 – tuote, integraatio ja julkaisu | **8,5/10** | Selkeä ydintuote ja toimiva main-/tuotantopolku | Työjono, ominaisuuksien todellinen aktivointi ja tuotemittarit kaipaavat yhtenäistä tilannekuvaa. |
| C2 – laatu, turvallisuus, yksityisyys | **8,5/10** | Riskiperusteiset portit ja riippumaton, virheitä löytävä katselmointi | Uusien lähteiden epävarmuudet ja yksityisen pilotin käyttöönottovalmius vaativat tapauskohtaista näyttöä. |
| C3 – reseptit, ravinto/GK ja kielet | **8,5/10** | Lähde- ja versiosidonta, rehellinen puuttuvan tiedon käsittely | Ajantasaiset kattavuusluvut eivät ole tässä varmennettuja; julkinen ravintosopimus rajallinen, uusia lähdepuutteita avoinna. |
| C4 – tekniikka, CI ja toimitusympäristö | **8,0/10** | Staattinen julkaisu, revision varmennus, riskiperusteinen CI ja valvonta | Oikean selainympäristön ja onnistuneen tulostusartefaktin saatavuudessa kitkaa; ylläpidon monimutkaisuusriski. |
| C5 – UX ja saavutettavuus | **8,5/10** | Käyttäjälähtöinen suunnittelu, toimivat peruspolut ja regressiosuoja | #1093:n aito zoom-/apuväline- ja TH-tulosten näyttö vielä avoin. |
| **Kokonaisuus** | **8,4/10** | Vahva sisällöllinen ja tekninen perusta | Viimeistely, mitattava käyttäjähyöty ja työn yksinkertaistaminen. |

## 3. C1 – tuote, integraatio ja julkaisu

**Vahvuudet:** julkinen nelikielinen palvelu ilman kirjautumispakkoa, versionhallittu sisältö ja erilliset main-CI-, tuotantojulkaisu- ja aktivointivaiheet. Toimitusmalli vähentää tarpeettomia roolikohtaisia välikuitteja. Tuotesuunnitelma erottaa suunnitellun ominaisuuden todennetusta käyttöarvosta.

**Kehitettävää:** avointen töiden määrä kasvoi neljästä seitsemään viimeisen tarkistuksen jälkeen; osa on perusteltua erävalmistelua ja #1099 ratkaisee #1093:n todellista estettä. Älä käytä PR-määrää yksin työn onnistumisen mittana. #1089:n hyöty on käyttäjän uuden GitHub-ensisijaisen linjauksen jälkeen kyseenalainen. #1098 on vasta yhden reseptin aloitus 10–20 reseptin tavoitteesta. README:n reseptikirjan suunnitteilla-kuvaus kaipaa todellisen toteutus-/pilotti-/aktivointitilan täsmennystä. GSC/Plausible/CrUX:n ajantasaista tilidataa ei tässä luettu; tekninen SEO-kelpoisuus ei todista hakukonenäkyvyyttä eikä kysyntää.

**C1-R01:** koordinoi nykyinen PR-jono luvun 8 mukaisesti, ratkaise #1089:n tarpeellisuus ja käytä jo annettua valtuutusta. Päivitä README vasta todennetun tilan perusteella. Valmis, kun jokaisella aktiivisella PR:llä on yksi seuraava askel, omistaja ja mahdollinen täsmällinen HOLD sekä main/live/aktivointi erotettu; yksi tarkoituksenmukainen tuotemittarien lähtötaso kirjataan saatavilla olevista nykyisistä välineistä. Ei uutta dashboard-järjestelmää eikä massamergeä.

Näyttö: [README](../../README.md), [toimitusmalli](../architecture/recipavo-feature-delivery-model-v2.md), [tuotestrategia](../product/recipavo-product-strategy.md), [SEO-ohje](../seo-monitoring.md), yllä nimetyt ajot.

## 4. C2 – laatu, turvallisuus ja yksityisyys

**Vahvuudet:** FI-lähde-, allergeeni-, ruokaturvallisuus-, F25-, ravinto/GK- ja julkaisuehdot säilyvät. Käännöksissä edellytetään merkitysvertailua, ei vain vihreää CI:tä. Oma koekeittiö ei ole olemassa eikä omaa valmistuskokeilua väitetä. #1093:n riippumattomissa C2/C4-arvioissa löytyi lisukepainon näkyvän nimikkeen ja yksityisen dialogin tulostusrajauksen regressioita; korjaukset tehtiin samaan PR:ään, C2:n uusi delta-arvio PASS.

**Kehitettävää:** Preflightin lähteet eivät aina ole täydellisiä. #1097:n kuvakaappauksesta raportoitu lähdevertailu on PASS, mutta permalinkki avoin. #1098:n Reel ei sisällä koko ohjetta; muu valmistuslähde on erillinen versio. Lähteen käyttöoikeus, todellinen reseptivastaavuus ja toimituksellinen sovitus erotettava. Yksityisen reseptikirjan RLS/auth/CRUD- ja tietosuojanäyttö kuuluu soveltuvaan käyttöönottopäätökseen; julkinen GET-terveys ei todista sitä. Tällä kierroksella ei ajettu uutta tietokanta- tai tietoturvatestiä.

**C2-R01:** katselmoi #1099:n rajattu CI-/artefaktiturvallisuus ja nykyisen reseptierän todelliset lähde-, allergeeni- ja ruokaturvallisuusriskit. Hyödynnä pätevät aiemmat arviot, älä avaa uudelleen #1093:n suljettuja C2-löydöksiä ilman muutosta. Valmis, kun julkaisuun etenevien FI-reseptien lähde, annos/määrät, allergeenit, kypsennys/säilytys ja riippumaton päätös on kirjattu. Avoin riski jää sille reseptille tai toimitusvaiheelle, jota se koskee.

Näyttö: [AGENTS.md](../../AGENTS.md), [käännöspolitiikka](../translation-review-policy.md), [#1093](https://github.com/ozirix-dev/Reseptit/pull/1093), [#1097](https://github.com/ozirix-dev/Reseptit/pull/1097), [#1098](https://github.com/ozirix-dev/Reseptit/pull/1098).

## 5. C3 – sisältö, ravinto, glykeeminen kuorma ja kielet

**Vahvuudet:** ravintoevidenssi edellyttää yksilöityä tietuetta, syötävää painoa, saantoa, annosjakoa, hiilihydraattimääritelmää, laskentakaavaa, epävarmuutta ja tarkistajaa. EU-pakkausmerkinnän hiilihydraatista ei vähennetä kuitua automaattisesti uudelleen. GK:n puuttuva näyttö ei muutu nollaksi; laskennan ja julkisen hyväksynnän ero säilyy. SQLite on uudelleen rakennettava hakemisto, ei uusi kanoninen ravintolähde tai julkaisulupa. #1093:n ravinto/GK- ja annosperusteet ovat aiemmin katselmoituja eikä korjausdelta muuta laskentaa.

**Kehitettävää:** julkisessa RecipeEntry-ravintosopimuksessa neljä nullable-makrokenttää; energia/mikrot eivät ole hyväksyttyjä julkisia kenttiä. #1093 näyttää puuttuvan energian rehellisesti. #1080 tarvitsee valkuaisjauheen grammamäärän, tuotetiedon ja annosjaon; #1094 leipäpainon, valutetun sardiinimäärän ja muut olennaiset syötteet tai hyväksytyn pidätyspaketin. #1097:n parmesaanin ripaus ja annosjako sekä #1098:n valutettu lohimassa, korppujauhon grammamäärä, munamassa ja öljysuihke ovat avoimia. Kaikki puutteet eivät estä FI-draftia, mutta hyväksyttävä julkaisu ei seuraa pelkistä nulleista. Resepti-, makro-, GK- ja kieliparikattavuuksien nykyisiä kokonaislukuja ei tässä varmennettu inventaarioartefakteista; vanhoja lukuja ei esitetä nykyisinä.

**C3-R01:** käytä olemassa olevia inventaario-, ravinto-/GK-auditointi- ja käännösjonoaineistoja. Kirjaa yksi täsmärevisioon sidottu kattavuustilanne: julkiset FI-identiteetit, FI/EN/SV/TH-reitit, makrokenttien kattavuus, hyväksytyt numeeriset ja kvalitatiiviset GK:t, määrittämättömät/odottavat ja todelliset kieliparit. Käytä oikeita nimittäjiä, ei kaikkia 2 304 reittiä. Ratkaise ensin uusien draftien todelliset painot, tuotteet ja annokset; muulloin perusteltu pidätys. Valmis, kun julkaisuun ehdotetut reseptit täyttävät nykyiset sisältöehdot ja muu jono sisältää konkreettisen seuraavan syötteen. Ei uutta laskentamallia, massalaskentaa tai mikroainelupausta.

Näyttö: [ravintoevidenssi](../nutrition-evidence.md), [GI/GK-ylläpito](../nutrition/gi-gk-yllapito.md), [C3:n #1093-arvio](https://github.com/ozirix-dev/Reseptit/pull/1093#pullrequestreview-6137714651), [käännöspolitiikka](../translation-review-policy.md).

## 6. C4 – arkkitehtuuri, CI ja tekninen toimitus

**Vahvuudet:** Markdown/YAML + validoitu build, React/Vite, esirenderöinti, reittikohtainen data, WebP ja kuvamanifestit muodostavat selkeän tuotantoputken. Main-CI:n todellinen loki osoittaa 2 304 esirenderöityä reittiä ja 89/89 staattista testiä. Nykyinen CI valitsee tarkistukset riskin mukaan; julkaisussa varmennetaan revision ja suojatun ympäristön ehdot. Read-only-tuotantoterveys läpäisi tarkistuksen. #1099 muuttaa vain olemassa olevaa pages.yml:ää, ei uutta palvelua.

**Kehitettävää:** #1093:n aidon preview-/zoom-/apuvälinepolun saatavuus ja onnistuneen PDF-ajon artefaktin puuttuminen hidastivat viimeistelyä. TH-tulosteiden neliöt eivät yksin osoita tuotannon fonttivikaa. #1099:n paikalliset fixturet ja fontconfig ovat hyödyllistä näyttöä, eivät vielä WP-05-tuloksen hyväksyntä. Repossa on runsaasti historiallisia ja nykyisiä laskenta-, testaus- ja tutkimuspolkuja; määrää ei käytetä laadun mittarina. Tarpeeton monimutkaisuus vähennetään todellisten riippuvuuksien perusteella, ei massapoistolla. Tuotannon nykyisiä suorituskykymittauksia tai riippuvuuksien täydellistä tietoturvatilaa ei tässä mitattu.

**C4-R01:** viimeistele #1099:n nykyinen rajaus: soveltuva CI, oikeat thai-fontit ja vain neljä sovittua julkista PDF:ää + SHA-/ajo-/fonttievidenssi. Käytä sitä #1093:n seuraavaan normaaliin varmennukseen C1:n koordinoinnilla. Valmis, kun artefakti on oikean revision, luettavuus voidaan arvioida ja nykyiset portit säilyvät. Ratkaise selainympäristö olemassa olevilla välineillä tai kirjaa täsmällinen tekninen este. Ei Local Dev Bridgeä, MCP-tunnelia, käyttäjän PowerShell-komentokierrosta tai uutta yleistä QA-arkkitehtuuria. Mahdolliset CI-optimoinnit perustellaan saman tarkistusjoukon mitatuilla ajoajoilla.

Näyttö: [julkaisuarkkitehtuuri](../julkaisuarkkitehtuuri_github_pages.md), [kuvatyönkulku](../image-lifecycle-workflow.md), [#1099](https://github.com/ozirix-dev/Reseptit/pull/1099), yllä nimetyt ajot.

## 7. C5 – UX ja saavutettavuus

**Vahvuudet:** UI-linja säilyttää toimivan ilmeen, typografian, sisällön, näppäimistön ja näkyvän fokuksen. #1092 priorisoi ruoanlaittoa, ravintotiedon luettavuutta ja reseptikirjan löydettävyyttä. #1093 pitää kiinteän reseptiannoksen ja syötävän annoksen tiedot erillään, näyttää luotettavuuden ja suojaa yksityisen dialogin tulostusta. Korjattu HEAD 27d5698e on Draft; [46723315509](https://github.com/ozirix-dev/Reseptit/actions/runs/46723315509) SUCCESS, raportoitu 33/33 selaintestiä. C2:n korjausdeltan PASS löytyy PR:stä.

**Kehitettävää:** aito 200 % selainzoom, apuvälinepalaute ja luettava TH-PDF ovat vielä dokumentoidusti avoimia. CSS-fonttikoon muutos tai rooli-/nimitesti ei ole natiivi zoom tai ruudunlukijakoe. FI/EN/SV:n aiempi visuaalinen tulostusnäyttö käytetään uudelleen sen kattamalla muuttumattomalla sisällöllä. Käyttäjän todellista selausta ja yksityisen reseptikirjan pilotin käyttökokemusta ei tässä katselmoinnissa itse testattu.

**C5-R01:** toteuta jo #1093:een kirjatut [kolme jatkotehtävää](https://github.com/ozirix-dev/Reseptit/pull/1093#pullrequestreview-6144154446): todellinen käyttöpolku/zoom/apuväline, C4:n tukema luettava TH-otos ja napakka luovutus C1:lle. Valmis, kun tulos ja puuttuva näyttö on kirjattu samaan PR:ään; C1 ratkaisee etenemisen nykyisten hyväksyntäehtojen mukaisesti. Ei laajaa redesignia tai uutta teknistä sivuhanketta.

Näyttö: [UI-linja](../ulkoasu-ja-kaytettavyys.md), [#1092](https://github.com/ozirix-dev/Reseptit/pull/1092), [#1093](https://github.com/ozirix-dev/Reseptit/pull/1093).

## 8. MERGE FIRST – yhteinen etenemisjärjestys

| Järjestys | Työ | Omistaja / seuraava askel | Sulkemisehto |
| --- | --- | --- | --- |
| 1 | [#1099](https://github.com/ozirix-dev/Reseptit/pull/1099) | C4 viimeistelee CI-/TH-artefaktikorjauksen, pätevä riippumaton arvio, C1 integroi | Soveltuva CI ja rajattu näyttö PASS; ei tietosuojan tai CI-portin heikennystä. |
| 2 | [#1093](https://github.com/ozirix-dev/Reseptit/pull/1093) | C5 viimeistelee UX-näytön korjatulla testipolulla, C1 integroi | Sovitut zoom-/apuväline-/TH-ehdot ratkaistu; ajantasainen HEAD/base/CI. |
| 3 | [#1089](https://github.com/ozirix-dev/Reseptit/pull/1089) | C1/C5 arvioivat suunnitelman lopettamisen käyttäjän uusimman linjauksen mukaisesti | Tarpeettomaksi käynyt suunnitelma suljetaan toteuttamatta, jos omistajan päätös kattaa sen. Ei automaattista haaran poistoa. |
| 4 | [#1080](https://github.com/ozirix-dev/Reseptit/pull/1080), [#1094](https://github.com/ozirix-dev/Reseptit/pull/1094), [#1097](https://github.com/ozirix-dev/Reseptit/pull/1097) | Nykyiset omistajat, C2/C3 tarvittavien riskien osalta | Valmistele sovittuun Draft- tai julkaisukandidaattitavoitteeseen; puuttuva lähde, kuva, määrä tai hyväksyntä ratkaistaan tai jää täsmälliseksi HOLDiksi. |
| 5 | [#1098](https://github.com/ozirix-dev/Reseptit/pull/1098) | Preflight kokoaa käyttäjän 10–20 reseptin erän, C1 koordinoi | Nykyinen RELEASE HOLD säilyy; erän koko ei korvaa reseptikohtaista näyttöä. Tarkista ettei erään synny päällekkäisiä resepti-identiteettejä. |

#1099 ja #1093 ovat konkreettinen riippuvuusketju; turvallisia muita töitä ei tarvitse jäädyttää. Tämä on priorisointiehdotus, ei automaattinen käsky siirtää HOLDia tai toisen PR:n omistajuutta. Käytä alkuperäisiä PR:iä tehtävien ja näyttöjen kirjaamiseen. Ei viittä uutta PR:ää, ylimääräistä roolihyväksyntäketjua tai raporttitehdasta.

## 9. Mittarit nykyisillä välineillä

- C1: valmiit merge/main-CI/julkaisu/aktivointi-vaiheet, todelliset HOLDit, main/live-ero ja käyttäjäarvo.
- C2: ratkaisemattomat olennaiset laatu-/turvallisuuslöydökset ja niiden todellinen sulkeminen; lähdevertailun kattavuus, ei katselmointimääräkiintiötä.
- C3: hyväksytyn ravinto- ja GK-tiedon kattavuus oikeilla nimittäjillä, nykyiset kieliparit ja perustellut pidätykset. Tavoite ei ole pakottaa GK-lukua joka reseptille.
- C4: vaadittu CI, mitattu läpimeno samalle tarkistusjoukolle, toistettavat artefaktit ja tuotannon terveystila. Ohitettuja testejä ei nimetä PASSiksi.
- C5: ydinkäyttöpolkujen onnistuminen, saavutettavuus- ja tulostusnäyttö sekä regressioiden sulkeminen, ei sertifiointiväitettä.

**GitHub ensin.** Ei uusia PowerShell-himmeleitä, tunneleita, yleistä QA-arkkitehtuuria tai käyttäjän koneesta oletusarvoista testipalvelinta. Hyödynnä nykyisiä PR:iä, CI-artefakteja, raportteja ja hyväksyttyjä mittausvälineitä.

## 10. Rajat ja hyväksymisraja

Ei kaikkien tiedostojen tai reseptien rivi riviltä tarkistusta, uutta buildia, tunkeutumistestausta, reaaliaikaista selaintestiä, ravintoaineiden ulkoisten lähteiden uudelleenlaskentaa, täydellistä saavutettavuusauditointia tai GSC/Plausible/CrUX-tilien suoraa lukua. Main ja tuotanto eivät ole sama revisio. Arvosanat eivät ole tuotannon hyväksyntä.

Ehdotettu luokka A: ei-normatiivinen tilannearvio. Jos myöhemmin muutetaan normatiivista työnkulkua, vaikutusluokka arvioidaan uudelleen. Yksi soveltuva riippumaton dokumenttiarvio, vaadittu CI ja C1:n normaali integraatiopäätös. Ei muutoksia resepteihin, hyväksyntärekistereihin, sovellukseen, CI:hin tai tuotantoon. Raportti ei saa pysäyttää nykyisiä töitä.

Repo Guardin keskeytys voimassa olevan [AGENTS.md:n](../../AGENTS.md) mukainen; ohitettua tarkistusta ei ilmoiteta PASSiksi. GitHubin omistajuus, etä-HEAD ja nykyiset soveltuvat portit säilyvät.
