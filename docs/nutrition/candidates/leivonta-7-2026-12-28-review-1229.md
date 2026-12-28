# #1229 – seitsemän leivontareseptin ehdokasevidenssin lähdevarmennus

Kirjoittaja · Codex · Reseptit #1229 · toteuttaja

**HOLD_NOT_PUBLISHABLE – 7/7; 10/10 kohtaa käsitelty, 1 historiallinen aritmetiikka ratkaistu ja 9 HOLD.** [Tekijästä riippumaton AI-katselmointi](https://github.com/ozirix-dev/Reseptit/pull/1233#issuecomment-8161637881) edelliselle HEADille `7352ec821c12e3ef86d7d3ce4f0aab1213e1da76`: PASS pienin täsmennyshavainnoin ehdokasevidenssin laadulle. Tässä revisiossa korjataan nämä havainnot; uuden revision tarkistus kirjataan PR #1233:een. Julkaisukelpoisuutta ei hyväksytty.

Base `feb817f338657d58414409312b4148d3a04e5c61` · puu `662a0f422c995ccadc5e8deac7138383ba6451da` · [alkuperäinen ehdokas](leivonta-7-2026-12-28.json) blob `38346ebc45ec6182e189c9f630612914356c53ff` · [lähdekuitti](https://github.com/ozirix-dev/Reseptit/issues/1229#issuecomment-8159051667) · [aloitus](https://github.com/ozirix-dev/Reseptit/issues/1229#issuecomment-8160809115).

Koneellinen lähde- ja ainesrivievidenssi: [leivonta-7-2026-12-28-review-1229.json](leivonta-7-2026-12-28-review-1229.json). Alkuperäinen ehdokas ja historialliset muistiot jäävät muuttumattomiksi. Tämä on erillinen ehdokastutkimus, ei `calculations/`-syöte, lähdeinventaarion kanoninen laskentamuistio, hyväksyntä tai julkaisulupa.

## Menetelmä ja rajat

- Lähteiden ja muunnosten ehdollinen raaka-ainetason vertailu, ei kanoninen ravintolaskentasyöte eikä julkaisun hyväksyntä. Lähdeluvut tarkistettu 28.12.2026; ulkoisille sivuille URL ja lähdekuitti, ei luvattu muuttumaton verkkosisältö.
- scenario_mass_g * source_per100g / 100; Decimal, ei välipyöristystä. Laskentajäljen desimaalimerkkijonot eivät väitä lähtötiedon tarkkuutta. Vain ryhmäkohtaiset g/erä-osatulokset.
- Rivimassa on syötävän raaka-aineen vertailumassa, ei mitattu toteuma. Finelin 858 on jo kuoreton; 200 g valutettu mozzarella on reseptin syötävä massa mutta etiketin perustaa ei vahvistettu. Todellista paistoretentiota tai valmistussaantoa ei mitattu. Ei oletettua hyväksyttyä retention kerrointa; paperiöljy jätetään tuntemattomana ilman kontribuutiota. 55/59 rivillä on ehdollinen vertailuaritmetiikka; neljällä sitä ei ole massan/retention vuoksi. Kaikki 59 riviä on merkitty edible_and_retention_verified:false; 55 vertailuriviä ei tarkoita 55 varmennettua syötävää osuutta tai toteutunutta retentiota.
- Fineli CHOAVL (sokeri+tärkkelys) ja EU-pakkaus-C (voi sisältää polyolit, ei kuitua) pidetään erillisinä. Ei toista kuitu- tai polyolivähennystä Fineli CHOAVL:sta. EU-C:stä polyolit vähennetään vasta lähteistettyinä, kokonais-C muodostuu saatavilla olevista hiilihydraateista, kuidusta ja lähteistetyistä polyoleista. Yhteissummaa, netto- tai kokonaishiilihydraattiarvoa ei muodosteta.
- Null = tuntematon/ei sovellu kyseiseen hiilihydraattimääritelmään; ei nolla. Tyhjän lähderyhmän summa null. Lähteessä ilmoitettu nolla säilytetään lähteen arvona.
- Kaikki 7/7 HOLD_NOT_PUBLISHABLE; uudet annosarvot null. Ei päätetä GK/F25:stä, eikä päivitetä acceptance manifestia, calculations-tiedostoja tai sivustoa.

Fineli R20: [viiteaineisto](../fineli-release-20-reference.json) blob `f68c4f3e01a45274fd192cd46a4d9cb9c37761b8`, sidottu yllä olevaan base-SHA:han. Tarkastetut tuotetiedot, EANit, lähde-ID:t, mitat, kuidut/polyolit (null kun puuttuu) ja Finelin komponenttien alkuperä ovat JSONissa. Ulkoiset sivut voivat muuttua, eikä niiden lähdeviite osoita toteutunutta tuotetta tai punnitusta.

### Aiempi lähdehistoria

| Polku | Blob | SHA-256 |
|---|---|---|
| `docs/nutrition/gluteenittomat-fi-kaksikko-2026-11-11.md` | `5b0803cc86f32ee8434f81e54122a53c2a095a88` | `7e1d9eb68f9102e3d7121b153cf083daff6300ac52dabe657f0e7e4c391bf7ed` |
| `docs/nutrition/gluteeniton-uunipannukakku-fi-2026-11-11.md` | `661d68bc8740a36842fbef01ad1ead1c39760a89` | `d05acb9f05b581be73c18fdc20e7ebca88e33c69487aed69c3dd722586955f22` |
| `docs/nutrition/sienikakkupohja-ja-mansikkataytekakku-2026-11-10.md` | `007dbba9945df735f833e89ce708c246f81f577e` | `ce49616980dcb28abd98571dc1756e40e43614510c1300a5096698f0f7d0f654` |
| `docs/nutrition/gluteenittomat-fi-leivat-2026-11-11.md` | `aa0bcf0a3d9c4971fad5436914a4a6329f23ea6b` | `45ef0aed99140bbeb682c2944a6c59802d7a45c8f121b664b4ac8e64923a205c` |
| `docs/nutrition/research/2026-11-18-gk-lahdekatselmus-leivonta-7.md` | `2baaeb322f1fc78ccdc1d846154625054ad49774` | `43d9302c3cc4b99c5a5881378084dd6ebecd764efc672992022fcb36b843605a` |
| `docs/nutrition/research/gluteeniton-uunipannukakku-lahdesyote.json` | `d31dcc496009d8e35878698a560741754a8cdf5d` | `249203b71ca95c57e953ef71d86e947c40187ba4c1423e6c47b79540141cf96b` |

## Reseptikohtaiset laskentamuistiot

Taulukon F/L/P/R = Fineli CHOAVL / EU-etiketin C / proteiinin vertailu / rasvan vertailu, g/erä. Viiva tarkoittaa nullia (ei tietoa tai ei tämän lähderyhmän arvoa). Riveillä näkyvät historiallisen muistion massat ja uudet vertailumassat; kaikki laskelmat ovat ehdollisia. Ei yhdistettyä C-summaa eikä uutta annosarvoa. Lähdeavain viittaa JSONin `sources`-tietueeseen.

### gluteeniton-perunajauhokakkupohja

**HOLD_NOT_PUBLISHABLE**, Vain 10 palan pohja, ei täytettä. Lähderesepti `reseptit/jalkiruoat/gluteeniton-perunajauhokakkupohja.md`, blob `8de57cb20ad8aa888870a6f061a0aa5c7bfe73a6`, SHA-256 `b101dd2391b2f7991a52c17f27a674d49a85fba7d8e6b5201aeac30e636a7467`. Historiallinen muistio `docs/nutrition/gluteenittomat-fi-kaksikko-2026-11-11.md`.

Aiempi erän summa (C/P/R kuten alkuperäisessä muistiossa): `[219.46, 25.309, 18.4]` g/erä. Aiemmat julkaistut arvot, ei hyväksytty uudelleen: `[21.95, 2.53, 1.84]` g/annos.

| # / ainesosa | Reseptin mitta | Vanha g | Vertailu g | Lähde | F / L / P / R |
|---|---|---:|---:|---|---|
| 1. kananmunaa | 4 kpl | 200 | 220 | `fineli:858` | 0.66 / — / 27.742 / 20.328 |
| 2. sokeria | 1.5 dl | 132 | 127.5 | `fineli:1` | 127.3725 / — / 0.000 / 0.000 |
| 3. Finnamyl Helmi -perunajauhoa | 1.5 dl | 105 | 105 | `label:helmi` | — / 86.10 / 0.105 / 0.00 |
| 4. gluteenittomaksi merkittyä Dr. Oetker -leivinjauhetta | 1 tl | 4 | — | `label:oetker` | — / — / — / — |

**Vertailu: 3/4 riviä**, F/L/P/R = 128.0325 / 86.10 / 27.847 / 20.328 g/erä. Massa/retentio HOLD-rivit: 4.

- **RN-01: HOLD — Perunajauhokakku / muunnokset — HOLD.**
  - Alkuperäinen tarkistustarve: Vahvista munien syötävä paino ja sokerin tilavuuspaino. Tässä muistiossa 1,5 dl sokeria on 132 g. Sienikakkupohjan eri oletus on 85 g/dl.
  - Lähdenäyttö: [Fineli R20](https://github.com/ozirix-dev/Reseptit/blob/feb817f338657d58414409312b4148d3a04e5c61/docs/nutrition/fineli-release-20-reference.json) blob `f68c4f3e01a45274fd192cd46a4d9cb9c37761b8`, 858 kuoreton M-muna 55 g/kpl, C/P/R 0,3/12,61/9,24. Neljä M-munaa 220 g vs muistion 200 g; todellista kokoa ei lukittu. Fineli 1 ja [Martat](https://www.martat.fi/ruoka/ruoanvalmistus/ruoka-aineiden-mitat-ja-painot/) yleinen sokeri 85 g/dl; [Dansukker Taloussokeri](https://www.dansukker.fi/fi/tuotteet/kaikki-tuotteet/suomalainen-taloussokeri) 88 g/dl, C/P/R 100/0/0. 1,5 dl = 127,5 tai 132 g. Ei hiljaista tuotteen valintaa.
  - Seuraava: Punnitse kuorettomat munat ja valitse sokerituote sekä sen g/dl; 127,5 ja 132 g eivät ole saman lähteen arvoja.
- **RN-02: HOLD — Perunajauhokakku / koostumus — HOLD.**
  - Alkuperäinen tarkistustarve: Varmista kananmunan ja sokerin koostumuslähteet sekä leivinjauheen 4 g/tl. Käytä Helmi-perunajauhon tuotetietoa ilman erillistä tärkkelysvähennystä.
  - Lähdenäyttö: [Finnamyl Helmi](https://finnamyl.fi/tuotteet/perunajauhot-kuluttajille/) 70 g/dl, 105 g, C/P/R 82/0,1/0; ei resistentin tärkkelyksen uutta vähennystä. [Dr. Oetker EAN 5701073066485](https://www.k-ruoka.fi/kauppa/tuote/dr-oetker-160g-leivinjauhe-5701073066485) 19/0,1/0. K-Ruoka merkitsee perusteen 100 g ”Valmistettuna”; raakaan jauheeseen soveltuvuus sekä tuotekohtainen 4 g/tl jäivät vahvistamatta, Finelin yleinen 74 käyttää 5 g/tl ja toista koostumusta — ei voi yhdistää merkkiä ja yleisluokan muunnosta varmaksi.
  - Seuraava: Varmenna EAN 5701073066485 g/tl punnitsemalla, sekä muna ja sokeri edellisen kohdan mukaan. Helmi 70 g/dl on lähteistetty, mutta ei mitattu tässä reseptissä.

Uudet julkaistavat netto-, kokonais-C-, proteiini- ja rasva-annosarvot: **null**.

### gluteeniton-uunipannukakku

**HOLD_NOT_PUBLISHABLE**, 13 annosta; taikina, mansikat, metsämustikat, vaahdotettu kerma ja tomusokeri. Lähderesepti `reseptit/jalkiruoat/gluteeniton-uunipannukakku.md`, blob `060baa3ae58e0c9318a88451f1a8b72ea3c45de3`, SHA-256 `c0f00b3f1d99e6489f3fb2c8cad6299db3fb1da6bca9e2290b553bd7edfde5ee`. Historiallinen muistio `docs/nutrition/gluteeniton-uunipannukakku-fi-2026-11-11.md`.

Aiempi erän summa (C/P/R kuten alkuperäisessä muistiossa): `[201.35, 71.1, 145.87]` g/erä. Aiemmat julkaistut arvot, ei hyväksytty uudelleen: `[15.49, 5.47, 11.22]` g/annos.

| # / ainesosa | Reseptin mitta | Vanha g | Vertailu g | Lähde | F / L / P / R |
|---|---|---:|---:|---|---|
| 1. Valio kevytmaitoa | 800 g | 800 | 800 | `label:milk` | — / 38.4 / 25.6 / 12.0 |
| 2. kananmunaa | 3 kpl | 150 | 150 | `fineli:858` | 0.45 / — / 18.915 / 13.860 |
| 3. suolaa | 0.667 tl | — | 4.3355 | `fineli:35555` | 0.000000 / — / 0.01344005 / 0.000000 |
| 4. Pirkka tummaa gluteenitonta jauhoseosta | 90 g | 90 | 90 | `label:dark` | — / 63.0 / 6.3 / 3.87 |
| 5. Myllärin gluteenitonta kaurajauhoa | 120 g | 120 | 120 | `label:oatflour` | — / 69.6 / 16.8 / 7.80 |
| 6. Keiju Juoksevaa rypsiöljyvalmistetta | 90 g | 90 | 90 | `label:keiju` | — / 0.0 / 0.0 / 72.0 |
| 7. mansikoita | 100 g | 100 | 100 | `fineli:447` | 7.656 / — / 0.529 / 0.313 |
| 8. metsämustikoita | 100 g | 100 | 100 | `fineli:442` | 10.182 / — / 0.821 / 1.059 |
| 9. Valio Keittiön kuohukermaa | 100 g | 100 | 100 | `label:cream` | — / 3 / 2.2 / 35 |
| 10. Dansukker-tomusokeria | 9 g | 9 | 9 | `label:icing` | — / 9.00 / 0.00 / 0.00 |

**Vertailu: 10/10 riviä**, F/L/P/R = 18.288000 / 183.00 / 71.17844005 / 145.902000 g/erä. Kaikilla riveillä vertailuaritmetiikka; se ei vahvista tuotteita, massoja tai retentiota.

- **RN-03: HOLD — Uunipannukakku / tuotteet — HOLD.**
  - Alkuperäinen tarkistustarve: Vahvista kananmunien 150 g ja tuotekohtaiset arvot lisukkeineen. Suolan massaa ei tiedetä. Muistion mukaan sen osuus näissä kolmessa kentässä on nolla.
  - Lähdenäyttö: Resepti 3 kpl munaa; huomautus ”laskennassa noin 150 g syötävää osaa” tarkoittaa laskenta-arviota, ei punnittua massaa (Fineli M-vertailu 165 g), suola 0,667 tl ilman tuotetyyppiä; Fineli 35555 vertailu 6,5 g/tl, 0/0,31/0 per 100 g, ei oleteta proteiinia nollaksi. Maito [Valio](https://www.valio.fi/tuotteet/valio-kevytmaito/) 4,8/3,2/1,5; [Pirkka tumma EAN 6410405221872](https://www.k-ruoka.fi/kauppa/tuote/pirkka-tumma-jauhoseos-1kg-gluteeniton-6410405221872) 70/7/4,3; [Myllärin kaurajauho EAN 6415000163565](https://myllarin.fi/tuotteet/myllarin-gluteeniton-kaurajauho-950-g/) 58/14/6,5; [Keiju](https://www.keiju.fi/tuote/keiju-juokseva-rypsioljyvalmiste/) 0/0/80; [Valio kuohukerma 35%](https://www.valio.fi/tuotteet/valio-keittion-kuohukerma-laktoositon/) 3/2,2/35, EAN 6408430014477 vertailu eikä reseptin lukittu EAN; [Dansukker tomusokeri](https://www.dansukker.fi/fi/tuotteet/kaikki-tuotteet/tomusokeri) 100/0/0 ja 60 g/dl tukee 9 g/rkl. Fineli 447 mansikka 7,656/0,529/0,313, 442 metsämustikka 10,182/0,821/1,059. Kaikki lisukkeet mukana, 13 annosta.
  - Seuraava: Varmenna kolmen kuorettoman munan syötävä massa (aiempi noin 150 g on vain laskenta-arvio), suolan laatu ja massa, kerman sekä muiden nimettyjen tuotteiden täsmävastaavuus. Pidä reseptin kaikki lisukkeet mukana.
- **RN-04: HOLD — Uunipannukakku / aikaisempi tutkimussyöte — HOLD.**
  - Alkuperäinen tarkistustarve: Vertaa aiempaan tutkimussyötteeseen. Tarkista hiilihydraattimääritelmä ja tuote- sekä koostumustietueet ennen yhdistämistä.
  - Lähdenäyttö: [Aiempi syöte](https://github.com/ozirix-dev/Reseptit/blob/feb817f338657d58414409312b4148d3a04e5c61/docs/nutrition/research/gluteeniton-uunipannukakku-lahdesyote.json), blob `d31dcc496009d8e35878698a560741754a8cdf5d`: 201,332 g sekamääritelmätoisto, normalisoitu C/netto/total null. EU-pakkauksen C (polyolit voivat sisältyä) eri kuin Fineli CHOAVL. Puuttuva polyoli, kuitu, kerman täsmätuote ja tietueen soveltuvuus vaativat ratkaisun; ei nollaolettamaa tai toista kuituvähennystä.
  - Seuraava: Ratkaise prior research -syötteen ja uusien tietueiden hiilihydraattimääritelmät sekä puuttuvat polyolit/kuitu; ei normalisoitua summatulosta.

Uudet julkaistavat netto-, kokonais-C-, proteiini- ja rasva-annosarvot: **null**.

### perinteinen-mansikkataytekakku-sienikakkupohjalla

**HOLD_NOT_PUBLISHABLE**, 10 palaa; sienipohja, kostutus, täyte sekä kuorrutus. Lähderesepti `reseptit/jalkiruoat/perinteinen-mansikkataytekakku-sienikakkupohjalla.md`, blob `521511c302724f77a89f8b4f2edbbe4f56dadd31`, SHA-256 `fd0988172c03ef6de1cf9f11fc1b0325dc4b378d54d2c35ad2d2ae313db5d511`. Historiallinen muistio `docs/nutrition/sienikakkupohja-ja-mansikkataytekakku-2026-11-10.md`.

Aiempi erän summa (C/P/R kuten alkuperäisessä muistiossa): `[418.388, 60.312, 163.32]` g/erä. Aiemmat julkaistut arvot, ei hyväksytty uudelleen: `[41.84, 6.03, 16.33]` g/annos.

| # / ainesosa | Reseptin mitta | Vanha g | Vertailu g | Lähde | F / L / P / R |
|---|---|---:|---:|---|---|
| 1. kananmunaa | 4 kpl | 200 | 220 | `fineli:858` | 0.66 / — / 27.742 / 20.328 |
| 2. sokeria | 2 dl | 170 | 170 | `fineli:1` | 169.83 / — / 0.0 / 0.0 |
| 3. vettä | 1 dl | 100 | 100 | `fineli:922` | 0 / — / 0 / 0 |
| 4. puolikarkeita vehnäjauhoja | 3 dl | 195 | 195 | `fineli:110` | 144.29610 / — / 22.620 / 3.0420 |
| 5. leivinjauhetta | 1.5 tl | 6 | 7.5 | `fineli:74` | 2.8350 / — / 0.3900 / 0.000 |
| 6. kuohukermaa | 4 dl | 400 | 400 | `fineli:29066` | 12 / — / 8 / 140 |
| 7. vaniljasokeria | 1 rkl | 13 | — | `label:vanilla` | — / — / — / — |
| 8. mansikkahilloa | 150 g | 150 | 150 | `label:jam` | — / 64.5 / 0.30 / 0.15 |
| 9. tuoreita mansikoita | 300 g | 300 | 300 | `fineli:447` | 22.968 / — / 1.587 / 0.939 |
| 10. maitoa | 0.5 dl | 50 | 50 | `fineli:684` | 2.40 / — / 1.5 / 0.75 |

**Vertailu: 9/10 riviä**, F/L/P/R = 354.98910 / 64.5 / 62.1390 / 165.2090 g/erä. Massa/retentio HOLD-rivit: 7.

- **RN-05: HOLD — Täytekakku — HOLD.**
  - Alkuperäinen tarkistustarve: Pohjan muunnosten lisäksi tarkista kerman ja kostutusmaidon laatu ja tiheys, hillon tuote sekä vaniljasokerin 13 g/rkl. Pidä täyte ja kostutus mukana.
  - Lähdenäyttö: Pohja kuten #6, 4 dl kermaa ja 0,5 dl maitoa yleinen 100 g/dl (Fineli 29066, 684; 35% kuohukerma 3/2/35 vs 38% Fineli 631, kevytmaito 4,8/3/1,5). Ei lukittuja tuotteita; [Pirkka mansikkahillo EAN 6410405112873](https://www.k-ruoka.fi/kauppa/tuote/pirkka-mansikkahillo-400g-6410405112873) 43/0,2/0,1; [Meira vaniljasokeri](https://meira.fi/tuote/vaniljasokeri/) 99 g C, [EAN 6414203406202](https://www.s-kaupat.fi/tuote/meira-vaniljasokeri-40g/6414203406202) P/R 0/0; 13 g/rkl ei lähdevarmennettu. 150g hillo, 300g mansikka, kostutus, täytteet ja kuorrutus mukana.
  - Seuraava: Punnitse pohjan ainekset, lukitse kerman rasvapitoisuus ja tiheys sekä kostutusmaidon laatu ja tiheys. Varmenna hillon tuote sekä vaniljasokeri g/rkl.

Uudet julkaistavat netto-, kokonais-C-, proteiini- ja rasva-annosarvot: **null**.

### sienikakkupohja

**HOLD_NOT_PUBLISHABLE**, Vain 10 palan sienikakkupohja, ei täytteitä. Lähderesepti `reseptit/jalkiruoat/sienikakkupohja.md`, blob `8288569d6a696f1c0945b2fb8181df36ed4b62c3`, SHA-256 `fd18a9ec16bdbf71e3649fc50bd9074c8bdbd16aeafea710435dcf34cd49e83b`. Historiallinen muistio `docs/nutrition/sienikakkupohja-ja-mansikkataytekakku-2026-11-10.md`.

Aiempi erän summa (C/P/R kuten alkuperäisessä muistiossa): `[303.518, 48.912, 21.52]` g/erä. Aiemmat julkaistut arvot, ei hyväksytty uudelleen: `[30.35, 4.89, 2.15]` g/annos.

| # / ainesosa | Reseptin mitta | Vanha g | Vertailu g | Lähde | F / L / P / R |
|---|---|---:|---:|---|---|
| 1. kananmunaa | 4 kpl | 200 | 220 | `fineli:858` | 0.66 / — / 27.742 / 20.328 |
| 2. sokeria | 2 dl | 170 | 170 | `fineli:1` | 169.83 / — / 0.0 / 0.0 |
| 3. vettä | 1 dl | 100 | 100 | `fineli:922` | 0 / — / 0 / 0 |
| 4. puolikarkeita vehnäjauhoja | 3 dl | 195 | 195 | `fineli:110` | 144.29610 / — / 22.620 / 3.0420 |
| 5. leivinjauhetta | 1.5 tl | 6 | 7.5 | `fineli:74` | 2.8350 / — / 0.3900 / 0.000 |

**Vertailu: 5/5 riviä**, F/L/P/R = 317.62110 / — / 50.7520 / 23.3700 g/erä. Kaikilla riveillä vertailuaritmetiikka; se ei vahvista tuotteita, massoja tai retentiota.

- **RN-06: HOLD — Sienikakkupohja — HOLD.**
  - Alkuperäinen tarkistustarve: Tarkista munien syötävä paino, sokerin ja jauhon tilavuuspainot sekä leivinjauheen tuote ja määrä. Täytteet eivät kuulu laskentaan.
  - Lähdenäyttö: Fineli 110 yleinen puolikarkea 65 g/dl, C/P/R 73,998/11,6/1,56; [Raisio Sunnuntai puolikarkea 4kg](https://www.raisiofoodsolutions.fi/tuotteet/sunnuntai-puolikarkea-vehnajauho-4kg) 67/12/1,6, kuitu 4,3 g/100 g, EAN 6416597116743 (valmistajan vaihtoehto, ei reseptin lukittu tuote). Molemmat mahdollisia vertailuja, erotus 13,6461 g C/erä 195 g:lla. Sokerin 170 vs 176 g, muna 200 vs 220 g, leivinjauhe Fineli 74 37,8/5,2/0, 5 g/tl = 7,5 g vs 6 g. Tuotetta/punnitusta ei lukittu; resepti 10 annosta; vain pohja.
  - Seuraava: Lukitse tai punnitse munien syötävä massa, sokerin ja jauhon g/dl ja käytetty leivinjauhe; varmista vastaavuus.

Uudet julkaistavat netto-, kokonais-C-, proteiini- ja rasva-annosarvot: **null**.

### gluteeniton-durrapizzapohja

**HOLD_NOT_PUBLISHABLE**, 4 annosta; taikina, kaksi erillistä öljyriviä, kastike, valutettu mozzarella, tomaatti ja basilika. Lähderesepti `reseptit/leivonnaiset/gluteeniton-durrapizzapohja.md`, blob `284f68dacbdae1d2d5ca5c969c697e85a84f2708`, SHA-256 `11ee5ea6e77a87974d504526718e9169dffdef6b0c5fece46f7de6406b95e8f3`. Historiallinen muistio `docs/nutrition/gluteenittomat-fi-kaksikko-2026-11-11.md`.

Aiempi erän osasumma (C/P/R kuten alkuperäisessä muistiossa): `[2.28, 0.012, 0]` g/erä. Aiemmat julkaistut arvot, ei hyväksytty uudelleen: `[44.09, 17.07, 32.83]` g/annos.

| # / ainesosa | Reseptin mitta | Vanha g | Vertailu g | Lähde | F / L / P / R |
|---|---|---:|---:|---|---|
| 1. Valio turkkilaista ruokajogurttia | 3.5 dl | 350 | 350 | `label:jogurt` | — / 14.35 / 12.60 / 35.0 |
| 2. Sunnuntai-kuivahiivaa | 10 g | 10 | 10 | `label:yeast` | — / 1.9 / 4.4 / 0.57 |
| 3. suolaa | 1 tl | — | 6.5 | `fineli:35555` | 0.000 / — / 0.02015 / 0.000 |
| 4. gluteenitonta Virtasalmen Viljatuotteen durrajauhoseosta | 3 dl | 195 | 195 | `label:durra` | — / 137.670 / 14.430 / 5.070 |
| 5. gluteenittomaksi merkittyä Dr. Oetker -leivinjauhetta | 3 tl | 12 | — | `label:oetker` | — / — / — / — |
| 6. oliiviöljyä | 2 rkl | 27 | 27 | `fineli:536` | 0.00 / — / 0.00 / 27.00 |
| 7. oliiviöljyä | 2 rkl | 27 | — | `fineli:536` | — / — / — / — |
| 8. Hungry Chef gluteenitonta pizzakastiketta | 150 g | 150 | 150 | `label:sauce` | — / 11.70 / 1.35 / 4.35 |
| 9. Lactalis-mozzarellajuustoa | 200 g | 200 | 200 | `label:mozz` | — / 4 / 34 / 32 |
| 10. kirsikkatomaatteja | 120 g | 120 | 120 | `label:tomato` | — / 4.20 / 0.72 / 0.36 |
| 11. tuoretta basilikaa | 10 g | 10 | 10 | `fineli:11134` | 0.106 / — / 0.313 / 0.065 |

**Vertailu: 9/11 riviä**, F/L/P/R = 0.106 / 173.820 / 67.83315 / 104.415 g/erä. Massa/retentio HOLD-rivit: 5, 7.

- **RN-07: RESOLVED_HISTORICAL_ARITHMETIC_ONLY — Durra-pizza / historiallisen muutoksen aritmetiikka — RATKAISTU rajatusti.**
  - Alkuperäinen tarkistustarve: Muistiosta voidaan toistaa leivinjauheen vaihdon vaikutus. Aiempi annosarvo on jo pyöristetty, joten siitä ei voi palauttaa koko erän tarkkaa arvoa.
  - Lähdenäyttö: 12 × (19–17,6) / 100 / 4 = 0,042 g/annos muistion 12 g oletuksella. Ei todiste 12 g:n oikeellisuudesta eikä koko erän tarkasta määrästä. Pyöristettyä aiempaa 44,05:tä ei käännetä eräarvoksi.
  - Seuraava: Ei lisätointa vain historiallisen 0,042 g/annos aritmetiikan osalta. Massan/lähteen ja koko reseptin hyväksyntä kuuluu kohtaan 08.
- **RN-08: HOLD — Durra-pizza / koko syöte — HOLD.**
  - Alkuperäinen tarkistustarve: Vahvista jauhon 195 g ja jogurtin 350 g, valutettu mozzarella ja käytetyn öljyn osuus. Täydennä puuttuvat rivit täytteineen ja säilytä kaksi öljyriviä erillään.
  - Lähdenäyttö: [Virtasalmen 500g durrajauhoseos](https://www.virtasalmenviljatuote.fi/tuote/gluteeniton-durrajauhoseos-500g/) 65g/dl, 70,6/7,4/2,6; 195g vertailu, 3kg-pakkaus ilmoittaa 60–65g/dl. [Valio 10% jogurtti](https://www.valio.fi/tuotteet/valio-turkkilainen-ruokajogurtti-sanko/) 4,1/3,6/10, kuitu 0 g/100 g nimenomaisesti Valion sivulla; 350g yleisen Fineli 32201 100g/dl:n perusteella, ei tuotekohtainen punnitus. [Sunnuntai kuivahiiva](https://sunnuntai.fi/tuotteet/sunnuntai-kuivahiiva/) 19/44/5,7, 10g. Fineli 536 öljy 13,5g/rkl, 100g R; taikinaan 27g, paperille 27g erikseen, paperilta ruokaan jäävä määrä epävarma; vertailuskenaarion 27 g kokonaan ruokaan jäävänä vastaisi 6,75 g rasvaa/annos, ei vahvistettu toteuma eikä sallittu nollaus. [Hungry Chef kastike](https://lejos.fi/tuotteet/hungry-chef-pizzakastike/) 7,8/0,9/2,9; [Lactalis Mozzarella EAN 3228023050285](https://www.k-ruoka.fi/kauppa/tuote/mozzarella-125g-3228023050285) 2/17/16 vertailutuote; resepti 200g valutettuna, K-Ruoka ilmoittaa 100 g ”Tuote myyntihetkellä”, ei nimenomaisesti valutettua ravintoperustaa; valutetun juuston vastaavuus edelleen HOLD. [Hetki kirsikkatomaatti](https://hetkessa.fi/tuote/26185/) 3,5/0,6/0,3; Fineli 11134 tuore basilika 1,06/3,13/0,65. 4 annosta; Oetkerin tl-massa ja ilmoituksen peruste (”Valmistettuna”) sekä paperiöljyn retentio ovat avoinna.
  - Seuraava: Punnitse käytetty jauho/jogurtti/leivinjauhe, varmista valutetun juuston ravintosisällön perusta ja käytössä säilyvä paperiöljy; säilytä täytteet.

Uudet julkaistavat netto-, kokonais-C-, proteiini- ja rasva-annosarvot: **null**.

### gluteeniton-siemenvuokaleipa

**HOLD_NOT_PUBLISHABLE**, 12 viipaletta; kaikki ainekset, mukaan lukien myös pinnalle varattu osa auringonkukansiemenistä. Lähderesepti `reseptit/leivonnaiset/gluteeniton-siemenvuokaleipa.md`, blob `c988c1b6e749f7848c99b999b1fcee46256a951f`, SHA-256 `03b8bd4b47b73aba3d1b7853f3d994581e0041792698bfcc04061f5d64dd1c4f`. Historiallinen muistio `docs/nutrition/gluteenittomat-fi-leivat-2026-11-11.md`.

Aiempi erän osasumma (C/P/R kuten alkuperäisessä muistiossa): `[326.19, 38.49, 14.855]` g/erä. Aiemmat julkaistut arvot, ei hyväksytty uudelleen: `[27.45, 3.98, 3.08]` g/annos.

| # / ainesosa | Reseptin mitta | Vanha g | Vertailu g | Lähde | F / L / P / R |
|---|---|---:|---:|---|---|
| 1. vettä | 600 g | 600 | 600 | `fineli:922` | 0 / — / 0 / 0 |
| 2. gluteenittomaksi merkittyä FiberHusk-psylliumkuorijauhetta | 8 g | 8 | 8 | `label:fiber` | — / 0.00 / 0.120 / 0.048 |
| 3. pellavansiemeniä | 20 g | 20 | 20 | `fineli:30991` | 0.4836 / — / 4.42 / 8.76 |
| 4. auringonkukansiemeniä | 27 g | 27 | 27 | `fineli:11212` | 0.7344 / — / 6.561 / 15.147 |
| 5. suolaa | 8 g | 8 | 8 | `fineli:35555` | 0.00 / — / 0.0248 / 0.00 |
| 6. Myllärin gluteenittomia kaurahiutaleita | 70 g | 70 | 70 | `label:oats` | — / 40.6 / 9.8 / 4.55 |
| 7. Sunnuntai-kuivahiivaa | 11 g | 11 | 11 | `label:yeast` | — / 2.09 / 4.84 / 0.627 |
| 8. Pirkka vaaleaa gluteenitonta jauhoseosta | 210 g | 210 | 210 | `label:light` | — / 157.5 / 11.13 / 1.89 |
| 9. Pirkka tummaa gluteenitonta jauhoseosta | 180 g | 180 | 180 | `label:dark` | — / 126.0 / 12.6 / 7.74 |

**Vertailu: 9/9 riviä**, F/L/P/R = 1.2180 / 326.19 / 49.4958 / 38.762 g/erä. Kaikilla riveillä vertailuaritmetiikka; se ei vahvista tuotteita, massoja tai retentiota.

- **RN-09: HOLD — Siemenleipä — HOLD (lähteet löydetty, vastaavuus vahvistettava).**
  - Alkuperäinen tarkistustarve: Selvitä pellavan ja auringonkukansiementen koostumus sekä veden ja suolan käsittely. Käytä reseptin 210 ja 180 gramman jauhomääriä.
  - Lähdenäyttö: Fineli 30991 kokonainen pellava 2,418/22,1/43,8, 11212 kuorittu auringonkukka 2,72/24,3/56,1, 922 vesijohtovesi kaikki nolla lähteessä, 35555 yleinen suola kuten yllä (0/0,31/0). [FiberHusk EAN 7320880010146](https://www.k-ruoka.fi/kauppa/tuote/fiber-husk-psylliumsiemenkuori-100g-jauh-7320880010146) 0/1,5/0,6; [Myllärin hiutale](https://myllarin.fi/tuotteet/myllarin-gluteeniton-kaurahiutale-500-g/) 58/14/6,5; hiiva kuten #8, [Pirkka vaalea EAN 6410405221858](https://www.k-ruoka.fi/kauppa/tuote/pirkka-vaalea-jauhoseos-1kg-gluteeniton-6410405221858) 75/5,3/0,9 210g, tumma 180g. 12 viipaletta, siemenet ml. pinnalle varattu osa, ei ylimääräistä öljyä. Pakkauspolyolit ja nimeämättömien siemen-/suolaversioiden vastaavuus pidettävä avoimena.
  - Seuraava: Varmenna siementen muoto ja suola- sekä jauho-/hiutaletuotteiden nykyinen erä/vastaavuus, polyolit. Pinta sisältyy reseptin massoihin, ei toista siemenannosta.

Uudet julkaistavat netto-, kokonais-C-, proteiini- ja rasva-annosarvot: **null**.

### gluteenittomat-kauralesesampylat

**HOLD_NOT_PUBLISHABLE**, 16 sämpylää; kaikki ainekset, perunakuitu ja pintakaura mukaan lukien. Lähderesepti `reseptit/leivonnaiset/gluteenittomat-kauralesesampylat.md`, blob `45e9bfe04897eaee8ed7c01590d88f33c663b124`, SHA-256 `75b38ac9ea32ff034105606f855c5b98d3a16a0e4e6ab06374340162b31d2a96`. Historiallinen muistio `docs/nutrition/gluteenittomat-fi-leivat-2026-11-11.md`.

Aiempi erän osasumma (C/P/R kuten alkuperäisessä muistiossa): `[145.59, 34.15, 13.965]` g/erä. Aiemmat julkaistut arvot, ei hyväksytty uudelleen: `[10.14, 2.13, 3.69]` g/annos.

| # / ainesosa | Reseptin mitta | Vanha g | Vertailu g | Lähde | F / L / P / R |
|---|---|---:|---:|---|---|
| 1. vettä | 500 g | 500 | 500 | `fineli:922` | 0 / — / 0 / 0 |
| 2. Sunnuntai-kuivahiivaa | 11 g | 11 | 11 | `label:yeast` | — / 2.09 / 4.84 / 0.627 |
| 3. gluteenittomaksi merkittyä FiberHusk-psylliumkuorijauhetta | 4 g | 4 | 4 | `label:fiber` | — / 0.00 / 0.060 / 0.024 |
| 4. siirappia | 21 g | 21 | 21 | `fineli:3` | 15.561 / — / 0.021 / 0.00 |
| 5. suolaa | 5 g | 5 | 5 | `fineli:35555` | 0.00 / — / 0.0155 / 0.00 |
| 6. Myllärin gluteenitonta kauralesettä | 100 g | 100 | 100 | `label:bran` | — / 48 / 18 / 7.7 |
| 7. gluteenitonta Schär Pofiber -perunakuitua | 43 g | 43 | 43 | `label:pofiber` | — / 8.60 / 2.15 / 0.129 |
| 8. Pirkka tummaa gluteenitonta jauhoseosta | 120 g | 120 | 120 | `label:dark` | — / 84.0 / 8.4 / 5.16 |
| 9. rypsiöljyä | 45 g | 45 | 45 | `fineli:535` | 0.00 / — / 0.00 / 45.00 |
| 10. Myllärin gluteenittomia kaurahiutaleita | 5 g | 5 | 5 | `label:oats` | — / 2.90 / 0.70 / 0.325 |

**Vertailu: 10/10 riviä**, F/L/P/R = 15.561 / 145.59 / 34.1865 / 58.965 g/erä. Kaikilla riveillä vertailuaritmetiikka; se ei vahvista tuotteita, massoja tai retentiota.

- **RN-10: HOLD — Kauralesesämpylät — HOLD.**
  - Alkuperäinen tarkistustarve: Yksilöi siirappi, öljy sekä veden ja suolan käsittely. Käytä nykyisiä määriä, joissa on mukana 43 g perunakuitua ja 5 g pintakauraa.
  - Lähdenäyttö: Fineli 3 yleinen siirappi 74,1/0,1/0, [Dansukker vaalea](https://www.dansukker.fi/fi/tuotteet/kaikki-tuotteet/vaalea-siirappi) 81/0/0, valmistajan 140 g/dl; 21 g → 15,561 vs 17,01 g C/erä; resepti ei nimeä tuotetta. Fineli 535 rypsiöljy 0/0/100, 45g; 922 vesi ja 35555 suola kuten yllä. [Myllärin kauralese](https://myllarin.fi/tuotteet/myllarin-gluteeniton-kauralese-450-g/) 48/18/7,7; [Schär Pofiber EAN 8008698049129](https://www.s-kaupat.fi/tuote/schar-pofiber-perunakuitujauhe-gluteeniton-125g/8008698049129) 20/5/0,3 (kuitu 65), 43g; 5g pintakauraa, 16 kpl. Ei perunajauhokorvausta, ei poisjättöä. Nimeämätön siirappi ja pakkauspolyolit jäävät avoimiksi.
  - Seuraava: Yksilöi siirappi ja öljy sekä suolan laatu; varmista pakkauspolyolit ja valitun veden koostumus. 43 g perunakuitu ja 5 g pintakaura mukana.

Uudet julkaistavat netto-, kokonais-C-, proteiini- ja rasva-annosarvot: **null**.

## Tarkistus ja seuraava päätös

- 7/7 reseptiä, 10/10 `review_needed`-kohtaa; 1 ratkaistu vain historiallisen delta-laskun osalta, 9 HOLD, 55/59 ehdollista vertailuriviä ja 4 riviä ilman vertailuaritmetiikkaa; kaikilla 59 rivillä syötävän osuuden ja retention todennus on false.
- Tarkistus luetuista exact-blob-kopioista: alkuperäinen ehdokas ja 7 reseptiä (8/8 Git blob SHA-1), reseptien 7/7 SHA-256, kuuden historiallisen lähteen blob ja SHA-256, 7/7 historiallisen eräsumman toisto, annosluvut, ainesrivien määrä/järjestys/grammamäärät sekä uusi Decimal-aritmetiikka ja pizza-delta. Nämä olivat irrallisten lukukopioiden testejä, eivät paikallinen repo strict audit tai CI; Windows ACTIVE/TASK_WORKTREE ei ollut käytössä. [Edellisen HEADin automaattinen strict audit ja CI PASS](https://github.com/ozirix-dev/Reseptit/pull/1233#issuecomment-8161400055); uudelle HEADille vaaditaan oma CI.
- Päätösraja: ei `VERIFIED` eikä `ESTIMATE WITH EVIDENCE` -luokitusta tässä erillisessä ehdokkaassa; ei lähdedigestin tai `calculations/`-syötteiden muutosta. Mahdollisessa erikseen hyväksytyssä jatkossa käytetään yhteistä `nutrition-model.ts`-mallia, lähdeinventaarion sääntöjä ja strict-auditointia oikeasta työpuusta.
- Edellisen HEADin erillinen AI-lähde- ja aineistokatselmointi kattoi 25/25 verkkolähdettä, 24/24 C/P/R-kolmikkoa, 17/17 Fineli-tietuetta, 236/236 ravintotekijäkenttää nulleineen ja kaikki 10 päätöstä. Pyydetään tästä täsmennysdeltasta uusi exact HEAD/base -katselmointi PR #1233:ssa. Issue jää auki. Ei henkilön palkkaamista, ei väitettä fyysisestä mittauksesta tai ammattilaisarviosta.
- Ei julkaisua, deployta, mergeä tai käsin käynnistettyjä hosted Actions -ajoja.
