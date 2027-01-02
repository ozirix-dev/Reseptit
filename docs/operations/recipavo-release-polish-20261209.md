# Recipavo – julkaisun varmennus ja seuraava viimeistelyerä

- Päivä: 9.12.2026
- Tila: DRAFT – suunnitelma, ei toteutus- tai julkaisulupa.
- Suunnitelman omistaja ja kirjoittaja: Chat 0.
- Integraatio- ja julkaisuvastuu: Chat 1.
- Tavoite: varmista nykyinen julkaisu ensin ja viimeistele seuraava sisältöerä
  hallitusti. Ei uusia rinnakkaisia toteutuksia eikä turhaa PR-ruuhkaa.

## 1. Varmennettu lähtötilanne

Tarkistushetken main:
`cc470e65791977663c0be7e9c8088ab0493b494c`.

- [Recipe site CI](https://github.com/ozirix-dev/Reseptit/actions/runs/48360545188)
  ja [KMC recovery selftest](https://github.com/ozirix-dev/Reseptit/actions/runs/48360545494):
  SUCCESS.
- [#1157](https://github.com/ozirix-dev/Reseptit/pull/1157) on yhdistetty.
  Chat 0:n väliaikainen omistajuustuki on mainissa.
  [#1163:n metadata-CI](https://github.com/ozirix-dev/Reseptit/actions/runs/48360521341):
  SUCCESS. Aiempi väite yleisestä Chat 0 -metadataesteestä ei enää vastaa
  tätä varmennettua tilannetta.
- [#1162](https://github.com/ozirix-dev/Reseptit/pull/1162) ja
  [#1163](https://github.com/ozirix-dev/Reseptit/pull/1163) on yhdistetty.
  Selftest ei yksin todista todellisen Windows-QA/Repair-ajon onnistumista.
- [#1151](https://github.com/ozirix-dev/Reseptit/pull/1151),
  [#1159](https://github.com/ozirix-dev/Reseptit/pull/1159) ja
  [#1152](https://github.com/ozirix-dev/Reseptit/pull/1152) ovat suljettuja,
  yhdistämättömiä PR:iä. Ei avata uudelleen.
- [#1155](https://github.com/ozirix-dev/Reseptit/pull/1155) ja
  [#1156](https://github.com/ozirix-dev/Reseptit/pull/1156) ovat yhdistettyjä
  suunnitelmia. Suunnitelmien toteutus-HOLD säilyy.

Avoimia PR:iä oli alkuperäisellä tarkistushetkellä nolla ennen tämän
suunnitelman avaamista. Päivitys 9.12.2026: tuotantojulkaisu on varmennettu
[ajossa 48320313700](https://github.com/ozirix-dev/Reseptit/actions/runs/48320313700).
Julkaistu SHA `a27493da6e9aa14e22ee21c8bf69b660e8568c0d`, live-SHA sama
9.12. klo 19.12.58 EET. Suojattu portti, build, deploy ja jälkivarmennus
SUCCESS; bookMode off ja feedback GET 405 (ei POST-kutsua).
[Vertailu nykyiseen mainiin](https://github.com/ozirix-dev/Reseptit/compare/a27493da6e9aa14e22ee21c8bf69b660e8568c0d...cc470e65791977663c0be7e9c8088ab0493b494c)
sisältää vain `tools/kmc/Invoke-ReseptitQaNpmRecovery.ps1`-muutoksen.
Ei uutta sivustodeployta pelkästään tämän eron vuoksi.

## 2. P0 – nykyinen julkaisu ja todellinen Windows-QA

Chat 1 koordinoi. Claude Cowork ja Chat 4 ovat ehdotetut Windows-QA:n
suorittaja ja tekninen tuki. Ensin tarkistetaan, onko tarvittava näyttö jo
olemassa; hyväksyttyä ajoa ei toisteta ilman syytä.

- [x] Varmista toteutuneen julkaisun SHA ja sen suojattu julkaisuportti.
  Nykyinen main-CI SUCCESS; julkaistun revision näyttö edellä.
- [ ] Tarkista oikea Windowsin QA-klooni, työpuun tila, runtime ja nykyisen
  ohjeen mukaiset repository-, HEAD- ja omistajuustarkistukset. Älä koske LEGACY-klooniin.
- [ ] Tee tarvittava oikean ympäristön QA/Repair voimassa olevalla
  hyväksytyllä menettelyllä. Aloita lukutarkistuksista. Varmista
  kuvajuuri, fail-closed-käyttäytyminen ja tarvittavat hyväksyntäportit.
  Ei suojausten ohitusta, tuotannon salaisuuksia tai tuhoavia toimia.
- [ ] Tallenna ajojen todellinen tulos, SHA, ympäristö, lokiviitteet
  ja mahdollinen rajattu blocker. Pelkkä simulaatio ei ole oikean ajon PASS.
- [x] Nykyinen tuotantojulkaisu ja sen jälkivarmennus: SUCCESS.
  Uusi deploy vain, kun seuraava hyväksytty julkaistava muutos sitä edellyttää.
  Chat 1 säilyttää julkaisu- ja integraatiovastuun.

Tämä lista ei lisää uusia pakollisia julkaisuportteja. Windows-QA:n
mahdollinen vaikutus nykyiseen julkaisuun ratkaistaan voimassa olevien
porttien ja todellisen riskin perusteella. Keskeneräisiä sisältöluonnoksia
ei tarvitse julkaista nykyisen teknisen julkaisun mukana.

## 3. P1 – seuraavan reseptierän viimeistely

Claude Coworkin sisältökatsaus ilmoitti 12 reseptiluonnosta ja puuttuvia
ravintoarvoja, lähteisiin liittyviä epävarmuuksia, katselmoimattomia käännöksiä
sekä AI-havainnekuvia. Nämä havainnot ovat työjonon lähtötietoja, eivät
tässä PR:ssä tehtyjä uusia reseptikohtaisia varmennuksia.

Chat 3: ravinto ja GK. Chat 2: riippumaton sisältö- ja lähdekatselmointi.
Chat 4: kuvat ja tekniset tarkistukset. Chat 5: käyttöliittymä ja
saavutettavuus tarvittaessa. Chat 1: sisältöerän koordinointi ja hyväksyntä.
Cowork voi auttaa nykyisen omistajan rajauksessa.

### 3.1 Ravintolaskenta

- [ ] Muodosta 12 reseptin täsmällinen inventaario nykyisestä mainista,
  lähde-PR:istä ja [#1150:stä](https://github.com/ozirix-dev/Reseptit/pull/1150).
- [ ] Tarkista ainesosat, syötteet, tuotetiedot, painot ja saanto.
  Ratkaise esimerkiksi tahinin kuituarvojen 12,3 vs. 6,8 g / 100 g
  ristiriita tuotekohtaisen lähdenäytön perusteella.
- [ ] Täydennä puuttuvat laskettavissa olevat ravintoarvot ja GK nykyisen
  mallin mukaan. Säilytä lähdeviitteet, laskennan perusteet ja epävarmuudet.
  Älä keksi puuttuvia arvoja tai ohita hyväksyntää.
- [ ] Teetä riippumaton ravinto/GK-katselmointi ja dokumentoi näyttö.

### 3.2 Reseptit ja käännökset

- [ ] Varmenna lähteet, määrät, valmistusvaiheet, turvallisuus ja allergeenit.
  Arvioi heikot Facebook- ja kuvakaappauslähteet reseptikohtaisesti.
- [ ] Älä väitä reseptiä itse testatuksi ilman näyttöä. Sovella nykyisiä
  reseptien julkaisuvaatimuksia; älä aseta uutta yleistä testikeittopakkoa.
- [ ] Katselmoi EN-, SV- ja TH-käännökset FI-lähtöversion perusteella.
- [ ] Pidä resepti draft-tilassa, jos sen soveltuvat julkaisuesteet eivät
  ole ratkenneet.

### 3.3 Kuvat ja julkaisu

- [ ] Tarkista kuvan vastaavuus reseptiin, kuvalähde, hyväksyntä,
  tarvittavat WebP-tiedostot ja kielireitit.
- [ ] AI-havainnekuvia arvioidaan voimassa olevan kuvapolitiikan mukaan;
  niitä ei kuvata oikeiksi valmistuskuviksi ilman näyttöä.
- [ ] Ryhmittele toisiinsa liittyvät muutokset rajatuiksi PR-eriksi.
  Ei automaattisesti yhtä PR:ää per resepti.
- [ ] Julkaise vain erikseen hyväksytyt ja kaikki soveltuvat portit
  läpäisseet reseptit. Kirjaa jäljelle jäävät esteet reseptikohtaisesti.

## 4. P1 – omistajuus ja CI

Chat 0 ja Chat 1 tarkistavat väliaikaisen omistajuusmallin edelleen
toimivaksi uusille PR:ille. #1157:n ja #1163:n varmennetun näytön vuoksi
ei avata uutta korjausta ilman todellista regressiota.

- [ ] Jos uusi metadata-virhe ilmenee, varmista oikea omistaja, otsikko,
  haara, päätösviite ja workflow-revisio.
- [ ] Korjaa todettu juurisyy oikeassa repossa. Ei CI-ohitusta tai väärää
  omistajamerkintää.
- [ ] Pysyvä Master-muutos vain todetusta tarpeesta, erillisellä
  omistajuudella ja nykyisen hyväksyntämenettelyn mukaisesti.

## 5. P2 – turvallinen haarojen siivous

Cowork voi inventoida #1151:n, #1159:n ja #1152:n suljetut haarat.
Tarkista myös mahdollinen paikallinen työ, avoimet viitteet,
riippuvuudet, säilytystarpeet ja vaihtoehtoisiin PR:iin siirtynyt sisältö.
Ei vanhojen PR:ien uudelleenavausta. Poistot vain omistajan nimenomaisella
hyväksynnällä ja voimassa olevan turvallisen menettelyn mukaisesti.
Tämä suunnitelma ei valtuuta poistamaan haaroja tai tiedostoja.

## 6. HOLD – myöhempi kehitys

- Snapshot CI v2 (#1155).
- Laajennettu selain-QA (#1156).

Chat 4 tarkentaa toteutusrajauksen tarvittaessa. Chat 1 ja Chat 2
käsittelevät suunnitelmien katselmoinnin ja HOLDin erikseen.
Ei toteutusta tai uutta rinnakkaista hanketta tämän dokumentin perusteella.

## 7. Yhteinen työjärjestys ja hyväksyntä

1. Varmenna nykyisen mainin julkaisutilanne ja estävät portit.
2. Poista vain todelliset julkaisuesteet ja suorita hyväksytty julkaisu.
3. Viimeistele seuraava sisältöerä koordinoidusti.
4. Siivoa turvallisesti hyväksytyssä laajuudessa.
5. Ota HOLD-työt käsittelyyn vasta erillisen päätöksen perusteella.

Yksi kirjoittaja per haara; yksi integraatio-operaattori kerrallaan.
Claude Chat ja Cowork voivat auttaa, mutta eivät muuta omistajuutta tai
hyväksyntäportteja. Sovitetaan työ nykyiseen jonoon ennen uuden PR:n
avaamista. Dokumentin hyväksyntä ei yksin käynnistä toteuttajia,
mergetä muuta työtä tai julkaise tuotantoa.

## 8. Tarkistusnäyttö

Suunnitelman laatimisessa luetut ohjeet:

- Reseptit main `cc470e65791977663c0be7e9c8088ab0493b494c`;
  AGENTS.md blob `b7288c4c2dfc4f55f29d9c3d58b660397363589c`.
- Master main `328b2856d035be63dff427ee9298c62b878c688a`.
- Repo Guardin read-only-identiteettitarkistus palautti PASS;
  tarkistus palautti LEGACY-kloonin polun, ei aktiivisen QA-kloonin näyttöä.
  Todellinen Windows-QA/Repair on edelleen NOT VERIFIED; KMC hoitaa
  tarvittavan paikallisvaiheen hyväksytyllä menettelyllä. #1087:n
  tilapäinen menettely on edelleen voimassa.

Tämä PR sisältää vain tämän suunnitelman. Ei resepti-, CI-, sovellus-,
kuva-, julkaisu- tai käyttöoikeusmuutoksia.
