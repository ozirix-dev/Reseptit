# Recipavo – laajennetun selain-QA:n kattavuussuunnitelma

**Päiväys:** 8.12.2026\
**Tila:** SUUNNITELMA / DRAFT ONLY / EI MANUAALISIA TESTIAJOJA\
**Omistaja:** Chat 4 – sovellustekniikka, testit ja toimitusympäristö\
**Integraatio ja julkaisu:** Chat 1\
**Riippumaton katselmointi:** Chat 2, kun suunnitelma ja sen rajaus on tarkistettu\
**Perusrevisio:** `f99f4235a6b0d2e9e19fa096d5d7bcb641f33619`

## 1. Tavoite

Laajentaa Recipavon selainregressiotestausta nykyisestä Chromium-painotteisesta kattavuudesta moniselaimiseksi, usean laitetyypin ja neljän käyttöliittymäkielen kattavaksi testikokonaisuudeksi. Painotus on oikeissa käyttäjäpoluissa, yksityisen reseptikirjan tietoturvarajoissa, virheistä palautumisessa ja saavutettavuudessa.

Omistajan ilmaistu laatutoive on mieluummin laaja kuin niukka testikattavuus. Tämä suunnitelma sisältää 48 uutta testiehdokasta. Ne ovat testisuunnittelun backlog, eivät väite siitä, että kyseiset testit olisi jo toteutettu tai hyväksytty. Ennen kunkin testin kirjoittamista verrataan sen tarkka väite nykyisiin testeihin ja avoimiin PR:iin, jotta olemassa olevaa näyttöä ei kopioida.

**Tästä suunnitelmasta ei käynnistetä manuaalisia testiajoja, buildia, preview'tä eikä CI-dispatchia; PR:n automaattinen CI ajetaan normaalisti.** PR tallentaa suunnitelman ja ehdotetun toteutusjärjestyksen. Se ei muuta testikoodia, workflow'ta, riippuvuuksia, reseptidataa tai tuotantoa.

## 2. Nykyinen lähtötaso

GitHubin main-revision lukemisen perusteella nykyinen selainajuri on `site/scripts/run-browser-suites.mjs`. Se kokoaa neljä sarjaa:

- `smoke`: `ci-essential.browser.test.ts`
- `ui`: `browser-smoke.test.ts`, `navigation.browser.test.ts`, `content-layout.browser.test.ts`, `feedback.browser.test.ts`, `search-retry-focus.browser.test.ts`
- `routes`: `route-loading.browser.test.ts`
- `images`: `responsive-images.browser.test.ts`

Lisäksi `recipavo-preview.browser.test.ts` ajetaan erillisessä preview-workflow'ssa. Ajurin `launch-browser.ts` käyttää Chromiumia; nykyinen laajennettu workflow asettaa `PLAYWRIGHT_BROWSER_CHANNEL=chrome`. Siten nykyinen automaattinen selainajopolku ei vielä osoita Firefox- ja WebKit-yhteensopivuutta.

Nykyinen koodi kattaa jo merkittävästi esimerkiksi:
- neljän kielen reitit ja valitut ruokavalio-/gluteenisuodattimet
- haku, reseptilistan sivutus ja JavaScriptittömät peruspolut
- navigointivalikot, responsiivisuuden sekä fokuksen palautumisen
- sisältöasettelun, reittien latauksen ja kuvien srcset/DPR-valinnan
- palautedialogin ja sen turvallisesti pois käytöstä olevan lähetyspolun
- brändätyn preview'n indeksointikäytännön ja etusivun käyttäjäpolut.

`run-browser-suites.test.mjs` tarkistaa, että selainkokeet rekisteröidään sarjoihin tai erilliseen preview-workflow'hun. Tämä rekisteröinnin fail-closed-suoja säilytetään.

Käyttäjän toimittama paikallinen inventaario löysi 26 osuvaa tiedostoa staging-kloonista, jonka HEAD oli `cb205b992c1cb98f0730da7177e39d34b8b5d449`. GitHubin main oli tämän inventaarion jälkeen edennyt revisioon `f99f4235a6b0d2e9e19fa096d5d7bcb641f33619`. Paikallisen inventaarion lukumäärää ei siksi pidä käsitellä nykyisen mainin täsmällisenä tiedostomääränä.

## 3. Ehdotetut 48 uutta testiskenaariota

Skenaariot ovat ehdokkaita. Toteuttaja saa yhdistää teknisesti samaan fixtureen kuuluvat tarkistukset, mutta jokaisen alla olevan käyttäytymisväitteen on jäätävä joko testatuksi tai perustellusti jo nykyisellä täsmätestillä katetuksi.

### A. Selainmoottorit, laitteet ja responsiivisuus (1–6)

1. **Kolmen moottorin perussavutesti:** samat kriittiset kotisivu-, haku- ja reseptidetaljipolut Chromiumissa, Firefoxissa ja WebKitissä.
2. **Neljä lokalisaatiota moottoreittain:** FI/EN/SV/TH-etusivu ja syvälinkitetty reseptireitti jokaisessa tuetussa moottorissa.
3. **Syvälinkki ja historia:** suora lataus, sisäinen navigointi, takaisin/eteen ja reload säilyttävät oikean reitin kaikissa moottoreissa.
4. **Breakpoint-rajat:** testaa erityisesti 699/700/701 px sekä 1099/1100/1101 px -rajat ja estä valikoiden päällekkäisyys tai näkymän ulkopuolelle jääminen.
5. **Kosketus ja pikselitiheys:** edustavat puhelin-/tablettiprofiilit, kosketusaktivointi ja DPR 1/2/3; tarkista näkyvyys, osumapinta ja kuvan valinta.
6. **Käyttöjärjestelmän esitystila:** reduced motion sekä 200 % ja 400 % zoom keskeisillä reiteillä; sisältö ja toiminnot pysyvät käytettävissä.

### B. Haku, suodattimet ja reseptilista (7–14)

7. **Hakutermien vastaavuus:** tarkka otsikko, osittainen otsikko ja ainesosatermi tuottavat odotetun tuloksen.
8. **Kirjainkoko ja diakriittiset merkit:** isot/pienet kirjaimet, ääkköset ja kielikohtaiset merkit eivät aiheuta virheellisiä tyhjiä tuloksia.
9. **URL-koodaus ja palautuminen:** välilyönnit, plus-merkit, ääkköset ja erikoismerkit säilyvät URL:ssa, reloadissa ja jaetussa linkissä.
10. **Tyhjä tulos ja nollaus:** ei osumia -tila on ymmärrettävä, suodattimet voi tyhjentää ja alkuperäinen lista palautuu.
11. **Yhdistetyt suodattimet:** ruokavalio, gluteenittomuus, kategoria ja valmistusaika yhdessä; tulosjoukko vastaa suodatettavaa aineistoa.
12. **Sivutus ja suodatinstate:** seuraava/edellinen sivu, reload ja historia säilyttävät suodattimet eikä sivutus näytä tyhjiä tai duplikoituja rivejä.
13. **Nopeat peräkkäiset haut:** vanha hakuvaste ei saa ylikirjoittaa viimeisintä käyttäjän hakua.
14. **Haun virhe ja uudelleenyritys:** katkennut tai hylätty haku näyttää palautuvan virhetilan eikä jää ikuiseen lataukseen.

### C. Reseptidetalji, annoskoko ja tulostus (15–20)

15. **Annoskoon rajat:** annoskoon kasvatus/pienennys toimii minimi- ja maksimitilanteissa eikä tuota nollaa, negatiivista tai epäkelpoa arvoa.
16. **Määrien skaalautuminen:** ainesosamäärien desimaalit, yksiköt ja pyöristys säilyvät ymmärrettävinä eri annoskoilla.
17. **Sisällön eheys kielittäin:** ainesosat, valmistusvaiheet, osiot ja reseptin lähde-/toimitukselliset tiedot eivät katoa tai sekoitu kieliversioissa.
18. **Tulostuksen sisältö:** tulosteessa näkyvät reseptin nimi, annosmäärä, ainesosat ja ohjeet; navigointi ja toimintopainikkeet eivät vie tulostustilaa.
19. **Tulostuksen neljä kieliversiota:** FI/EN/SV/TH-tulostusasettelu, fontit, merkit ja sivunvaihdot; erityisesti thai-fonttien peittyminen tai puuttuminen havaitaan.
20. **Virheellinen tai puuttuva reitti:** tuntematon resepti näyttää saavutettavan virhetilan eikä tyhjää tai ristiriitaista reseptidetaljia.

### D. Yksityinen reseptikirja ja tunnistautuminen (21–31)

21. **OTP:n vanheneminen:** vanhentunut kirjautumislinkki ei luo istuntoa ja käyttäjä saa uuden kirjautumispolun.
22. **Istunnon uusinta ja vanheneminen:** voimassa oleva istunto uusiutuu oikein; vanhentunut istunto ohjaa turvalliseen kirjautumiseen.
23. **Uloskirjautuminen:** paikallinen ja palvelimen istuntotila tyhjenevät; vanhat reseptit eivät jää näkyviin välimuistista.
24. **Käyttäjien eristys:** käyttäjä A ei voi lukea, muuttaa tai päätellä käyttäjän B yksityisiä reseptejä, myöskään suoran API-/reittipääsyn kautta.
25. **Luku- ja kirjoitusoikeudet:** ei-editori ei saa käyttöliittymän eikä palvelinpyynnön kautta kirjoitusoikeutta.
26. **Samanaikainen muokkaus:** vanhentuneella revisiolla tehty tallennus aiheuttaa hallitun konfliktin eikä ylikirjoita uudempaa sisältöä.
27. **Idempotentti tallennus:** saman pyyntö-ID:n uusinta ei luo kaksoisreseptiä tai kaksoistoimintoa.
28. **Kadonnut vastaus:** palvelin voi tallentaa pyynnön, vaikka vastaus katoaa; uusinta palauttaa alkuperäisen kuitin eikä tee kaksoiskirjoitusta.
29. **Cursor-sivutuksen vakaus:** samanaikainen lisäys/poisto ei ohita tai toista rivejä seuraavalla sivulla.
30. **Vanhentuneen listan palautus:** epäonnistunut tai vanhentunut listapäivitys ei kadota keskeneräisiä muokkauksia tai fokuskohtaa.
31. **Ehdotuksen yksilöinti:** samannimisten ehdotusten uusinta/peruutus kohdistuu täsmälleen valittuun pysyvään ID:hen. Tarkista ensin #1145:n ja vastaavan fixture-testin lopullinen kattavuus; älä tee rinnakkaista testiä samasta väitteestä.

Yksityisen reseptikirjan testit jaetaan mockattuihin selainkäyttöliittymätesteihin sekä paikallisen Supabase-/Pages-runtime-polun integraatiotesteihin. Mock ei saa esiintyä näyttönä todellisesta RLS-, Auth- tai tietokantarajasta.

### E. Saavutettavuus ja näppäimistökäyttö (32–37)

32. **Yksilölliset saavutettavat nimet:** saman otsikon reseptikorteilla ja ehdotuksilla on erottuvat toimintanimet. Tarkista #1145:n nykyinen kattavuus ennen lisätestiä.
33. **Fokus reitinvaihdossa:** fokus siirtyy oikeaan pääsisältöön, palaa takaisin ja säilyy oikein laajennetun/supistetun valikon breakpoint-vaihdoksessa.
34. **Dialogin fokusmalli:** dialogi saa fokuksen avattaessa, pysyy fokusoitavana, sulkeutuu Escape-näppäimellä ja palauttaa fokuksen avaajaan.
35. **Näppäimistön koko polku:** skip-link, valikot, haku, suodattimet, kortit ja sivutus ovat käytettävissä ilman hiirtä ja näkyvä fokus ei katoa.
36. **Semanttinen rakenne:** otsikkotasot, landmarkit, lomakekenttien nimet, kieliattribuutit ja dialogiroolit tarkistetaan valituilla tärkeillä sivuilla.
37. **Automaattinen WCAG-skannaus:** arvioi axe-core- tai vastaavan tarkistimen lisäämistä. Rajaa tunnetut poikkeukset yksilöidyiksi; kontrasti-, zoom- ja ruudunlukijatuloksia ei saa kuitata pelkällä automaattiskannauksella.

### F. Verkko, virhetilat ja palautuminen (38–42)

38. **Offline ennen käynnistystä:** käyttäjä näkee selkeän virhe-/uudelleenyritystilan eikä tyhjää sovellusta.
39. **Lazy chunk -lataus epäonnistuu:** navigoinnin jälkeen epäonnistunut sivumoduuli voidaan ladata uudelleen ilman pysyvää rikkinäistä tilaa.
40. **Hidas chunk ja fokus:** viivästetty reittilataus ei varasta tai hävitä käyttäjän fokusta eikä näytä väärää reittiä.
41. **401/istunnon vanheneminen:** API:n auth-virhe käsitellään hallitusti eikä yksityinen sisältö jää näkyviin.
42. **429/5xx ja katkaisuraja:** rajattu uudelleenyritys, ymmärrettävä virhe ja käyttäjän tekemän syötteen säilyminen; ei loputonta pyyntöluuppia.

### G. Kuvat, indeksointi ja julkaistun sivun tarkistus (43–48)

43. **Kuvan variantin puuttuminen:** epäonnistunut AVIF/WebP-variantti käyttää sallittua fallbackia ilman rikkinäistä kuvakehystä.
44. **Kuvan layout shift:** varattu kuvasuhde estää merkittävän asetteluhypyn kuvan latautuessa kriittisillä näkymillä.
45. **Hitaan yhteyden kuvavalinta:** mobiilin ja desktopin srcset/sizes-valinta ei lataa tarpeettoman suuria kuvia eikä tee duplikaattihakua.
46. **SEO-/kielisignaalien pariteetti:** canonical, hreflang, robots ja JSON-LD vastaavat kohderevision julkaisu-/preview-tilaa kaikilla kielillä.
47. **Tuntematon reitti ja HTTP-tila:** reitin virhetilan, statuskoodin, canonicalin ja robots-tietojen yhdistelmä ei vahingossa indeksoi virhesivua.
48. **Tuotannon read-only jälkivarmennus:** julkaisun jälkeen tarkista täsmä-SHA, kriittiset reitit, console/pageerror ja ydinkäyttäjäpolku. Ei kirjoituksia, kirjautumisen ohitusta tai tuotantodatan muutoksia.

## 4. Testien ajostrategia

Testimäärää kasvatetaan, mutta kaikkia raskaita yhdistelmiä ei ajeta jokaisessa PR:ssä. Tämä noudattaa Masterin riskiperusteista testauspolitiikkaa: konkreettinen lisäkattavuus ratkaisee, ei pelkkä testimäärä.

| Taso | Sisältö | Käynnistys |
| --- | --- | --- |
| **PR / nopea** | Nykyinen Chromium smoke + muutoksen kohteen täsmätestit; kriittinen navigointi-/haku-/reseptipolku. | Relevantit PR:t, riskiperusteinen path selector. |
| **PR / rajattu cross-browser** | Firefox + WebKit valituilla smoke-, navigointi- ja reseptidetaljitesteillä; täysi kattavuus vain muutoksen sitä vaatiessa. | Selainajurin, selaintuen tai keskeisen UI-komponentin muutos. |
| **Yöajo / laaja** | Kaikki soveltuvat selainkokeet Chromium/Firefox/WebKit-moottoreilla, neljällä kielellä sekä edustavalla viewport/DPR-matriisilla. | Ajastus; ei estä jokaisen dokumentti- tai pienen sisältö-PR:n etenemistä. |
| **Manuaalinen laaja ajo** | Koko matriisi, WCAG-automaattiskannaus, tulostus, yksityisen kirjan integraatiopolut ja tuotantotarkistuksen read-only-osuus. | Julkaisua edeltävä tai tutkiva ajo, nimenomaisella workflow_dispatchilla. |
| **Julkaisun jälkeen** | Kevyt read-only smoke julkaistulle täsmä-SHA:lle. | Chat 1:n hyväksymän julkaisuprosessin jälkivarmennus. |

### Matriisin hallinta

- Kaikki neljä kieltä kuuluvat kriittisen käyttöpolun testaukseen. Kaikkia 48 ehdokasta ei tarvitse monistaa mekaanisesti jokaiseen kieli-/selain-/viewport-yhdistelmään, jos jaettu komponentti ja kielikohtainen ero on erikseen katettu.
- Firefox- ja WebKit-ajot lisätään vasta, kun Playwrightin selainbinäärit, CI-asennus, välimuisti ja versiot on määritelty toistettavasti.
- Käytä nimettyjä selainprofiileja ja vakaita viewport-arvoja; älä perusta testin tulosta epämääräiseen automaattiseen laitevalintaan.
- Pidä testien rinnakkaisuus hallittuna. Testeillä on omat porttinsa, satunnaistetut tai käyttöjärjestelmän varaamat paikallisportit, ja resurssien sulkeminen kuuluu fixtureen.
- Epäonnistumisesta tallennetaan tarpeen mukaan screenshot, Playwright trace, selainkonsoli ja verkkovirheet. Artefaktit eivät saa sisältää kirjautumistunnuksia, OTP-linkkejä, käyttäjän oikeita reseptitietoja tai salaisuuksia.
- Flaky-, infra- ja tuotteen regressio erotellaan. Flaky ei muutu PASSiksi sokkouusinnalla eikä `continue-on-error`-asetuksella.
- Laajennettu testiajo ei saa sisältää deployment-komentoja tai Cloudflare-kirjoitusoikeuksia. Julkaisuprosessi pysyy erillisenä.

## 5. Toteutusvaiheet ja vastuut

1. **C4 – testiaukkojen tarkka kartoitus:** vertaa 48 skenaariota mainin nykyisiin testeihin ja avoimiin PR:iin (#1151, #1154, #1145 sekä muut relevantit muutokset). Merkitse jokainen `NEW`, `ALREADY COVERED`, `PARTIAL` tai `BLOCKED`.
2. **C4 – testiajurin moniselaintuki:** suunnittele Playwright-konfiguraatio ja selainbinäärien asennus. Älä toteuta tässä suunnitelma-PR:ssä.
3. **C4 – kriittiset uudet käyttäjäpolut:** toteuta ensin yksityisen kirjan rajat, verkko-/palautumistilanteet ja selainten väliset kriittiset polut erillisissä rajatuissa muutoksissa.
4. **C5 + C2 osaamisensa mukaan:** UX-/saavutettavuuspolut ja niiden riippumaton arvio. Oman toteutuksen tekijä ei arvioi itseään riippumattomana.
5. **C1 – integraatiojärjestys:** sovittaa muutokset julkaisu- ja snapshot-CI:n nykytilaan, säilyttää yhden main-integraation kerrallaan ja käyttää täsmä-HEADin CI-näyttöä.
6. **C2 – riippumaton laadunvarmistus:** tarkistaa suunnitelman toteutuskelpoisuuden sekä myöhemmin testien assertionien todellisen merkityksen. Pelkkä testin vihreä status ei todista kattavuutta.
7. **C1 – julkaisuportit:** päättää erikseen käyttöönotosta ja jälkivarmennuksesta. Tämä suunnitelma ei anna Ready-, merge- tai deploy-lupaa.

## 6. Hyväksymisehdot ennen toteutuksen valmistumista

- Jokaisella 48 ehdokkaalla on yksiselitteinen tila ja viite nykyiseen testiin, toteutettavaan testiin tai perusteltuun hylkäykseen.
- Firefox ja WebKit käynnistyvät toistettavasti CI:ssä; selainversiot ja testattu commit ovat kirjattavissa.
- Kriittiset käyttäjäpolut kattavat neljä kieltä, mobiili-/desktop-näkymät ja näppäimistökäytön.
- Yksityisen reseptikirjan suojaus testataan oikealla paikallisella integraatiorajalla, ei vain mockilla.
- Kaikki uudet testit rekisteröidään olemassa olevaan fail-closed-sarja-/allowlist-tarkistukseen tai perustellusti nimettyyn erilliseen workflow'hun.
- CI:n nopea PR-polku säilyy käytännöllisenä ja laaja matriisi on erikseen ajettavissa.
- Virheen artefaktit ovat käyttökelpoisia mutta eivät sisällä salaisuuksia tai yksityistä käyttäjädataa.
- Täsmä-HEADin testitulokset, riippumaton katselmointi ja Chat 1:n integraatiopäätös on kirjattu ennen käyttöönottoa.

## 7. Ympäristöhuomio 8.12.2026 – ei testiajoa

Käyttäjän toimittamassa PowerShell-tulosteessa staging-kloonissa `D:\Projects\Staging\KMC\Reseptit-QA\site` komento `npm ci` pysähtyi Windowsin `EPERM: unlink`-virheeseen tiedostossa:

`node_modules\@rolldown\binding-win32-x64-msvc\rolldown-binding.win32-x64-msvc.node`

Tämän jälkeen `npm run build` ei päässyt varsinaiseen buildiin, koska `tsx` ei ollut käytettävissä, ja `npm run preview` epäonnistui, koska `vite` ei ollut käytettävissä. Tämä on yhden keskeneräisen riippuvuusasennuksen seurausketju; se ei osoita selainregressiota eikä onnistunutta buildia.

Tulosteen staging-kloonin HEAD oli `cb205b99`, kun GitHubin main oli `f99f4235a6b0d2e9e19fa096d5d7bcb641f33619`. Repo-ohje määrittää erikseen ACTIVE- ja LEGACY-kloonit. Tätä staging-kansiota ei saa tulkita nykyiseksi aktiiviseksi työtilaksi eikä sen riippuvuuksia saa tänään poistaa tai korjata sokkona. Seuraavassa erillisessä toteutusvaiheessa varmennetaan oikea ACTIVE-/TASK_WORKTREE KMC-preflightilla ja selvitetään, mikä prosessi lukitsi natiivin Rolldown-tiedoston. Ei `node_modules`-poistoa tai prosessien pakkosulkua ilman käyttötilan tarkistusta.

**Tämän suunnitelman valmistelussa ei ajettu npm-, Playwright-, build-, preview- tai GitHub Actions -testejä.** Tämä on dokumentaatioehdotus, ei testitulos.

## 8. Rajaus

- Ei muutoksia sovelluskoodiin, testikoodiin, `package.json`/lockfileen tai GitHub Actions -workflow'hun.
- Ei uusia selainriippuvuuksia ennen niiden vaikutuksen, lisenssin, version ja CI-kustannuksen arviointia.
- Ei main-mergeä, Ready-tilaa, käyttöönottoa tai tuotantotarkistusta tässä PR:ssä.
- Ei muutoksia Chat 1:n, Chat 2:n, Chat 3:n tai Chat 5:n omistamiin haaroihin.
- Chat 1 säilyttää integraatio- ja julkaisuvaltuudet.
