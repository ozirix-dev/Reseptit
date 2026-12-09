# Deploy 17 – C3:n alustavat raaka-ainekomponenttien laskelmat

Päiväys: 8.12.2026
Omistaja: Chat 3 – ravinto/GK
Lähtö-main: `f99f4235a6b0d2e9e19fa096d5d7bcb641f33619`
Syöteinventaario: PR #1150, HEAD `ed72a554e112ee72be7d89b48770030ebbe5ac95`
Koostumusrekisteri: `docs/nutrition/food-records.json`, blob `d7d6b83b45ed6b048582850f39425d08eb8d1ec6`

## Päätös ja rajaus

Tämä tiedosto kirjaa C3:n alustavat, raaka-ainekohtaiset laskelmat shortlist-erän nykyisistä reseptiblobeista. Se **ei** ole reseptikohtainen lopullinen ravintoarvio, GK-arvio, reseptimuutos, julkaisuvaltuus eikä frontmatter-arvojen hyväksyntä.

Laskentakaava on `käytetty massa (g) × lähteen arvo / 100 g`. Käytän vain yksilöityjä koostumustietueita tai täsmäpakkaustietoa. Jos reseptin määrä, tuotteen vastaavuus, syötävä osuus tai saanto puuttuu, kyseistä ainesosaa ei täydennetä oletuksella. Komponenttisummia ei saa näyttää koko annoksen ravintosisältönä.

C2:n aiempi katselmointi PR #1150:ssä (kommentti #7517074447) hyväksyi laskentarajauksen ja fail-closed-periaatteet, mutta ei erikseen kuitannut kaikkien 12 lähderivin täydellisyyttä eikä numeerisia laskelmia. Tämä uusi tiedosto on uusi HEAD-delta ja tarvitsee oman riippumattoman katselmointinsa ennen kuin laskelmia käytetään julkaisuun.

## 1. #1144 – Karjalanpiirakat: tunnetun perusmassan syötekomponentti

Reseptiblobi: `3f4e7ad00b8c597936ed151824e5506643af3627`.
Resepti ilmoittaa 24 piirakkaa ja seuraavat punnitut perusraaka-aineet: 210 g täysjyväruisjauhoa, 70 g puolikarkeaa vehnäjauhoa, 200 g kuivaa Pirkka-puuroriisiä ja 800 g täysmaitoa. Vesi ja suola eivät lisää hiilihydraattia, proteiinia tai rasvaa laskennan merkityksellisellä tarkkuudella. Erilliset 20 g kaulintajauhoa ja 30 g pintavoiteluvoita jätetään perussumman ulkopuolelle, koska resepti käskee punnita tarttuneen jauhon ja käytetyn voin erikseen.

| Ainesosa | Massa | Käytetty tietue ja per 100 g (HH / kuitu / P / R) | Erän komponentti (HH / kuitu / P / R) |
| --- | ---: | --- | --- |
| Täysjyväruisjauho | 210 g | Fineli Release 20 #100: 59,391 / 13,6 / 9,56 / 1,93 g | 124,721 / 28,560 / 20,076 / 4,053 g |
| Puolikarkea vehnäjauho | 70 g | Fineli Release 20 #110: 73,998 / 3,5 / 11,6 / 1,56 g | 51,799 / 2,450 / 8,120 / 1,092 g |
| Pirkka puuroriisi, EAN 6410405257864 | 200 g | K-Ruoka tuotetieto: 77 / 0,8 / 7,4 / 0,7 g | 154,000 / 1,600 / 14,800 / 1,400 g |
| Täysmaito, noin 3,5 % | 800 g | Fineli #689: 4,8 / 0 / 3,0 / 3,5 g | 38,400 / 0 / 24,000 / 28,000 g |
| **Tunnetun perusmassan komponenttisumma** | | | **368,920 / 32,610 / 66,996 / 34,545 g** |

Merkinnät: HH = EU:n käytettävissä oleva hiilihydraatti; P = proteiini; R = rasva. Kuitu esitetään erikseen eikä sitä vähennetä HH-luvusta uudelleen.

Jos nämä neljä punnittua syötettä jaetaan reseptin 24 tavoitepiirakalle tasan, niiden **komponenttiosuus** olisi 15,372 g HH, 1,359 g kuitua, 2,792 g proteiinia ja 1,439 g rasvaa piirakkaa kohti. Tämä ei ole lopullinen piirakan ravintoarvo: siihen eivät sisälly tarttunut kaulintajauho, todellisuudessa piirakoihin jäävä voi, mahdolliset prosessijäännökset tai koeleivonnassa varmennettu paistosaanto.

Lisäkomponentit, joita ei vielä lukita:
- Kaulintaan varattu enintään 20 g ruisjauhoa voisi kokonaan piirakoihin tarttuessaan lisätä erään enintään 11,878 g HH, 2,720 g kuitua, 1,912 g proteiinia ja 0,386 g rasvaa. Todellinen tarttunut määrä on punnittava.
- Pintavoiteluun varattu 30 g voi voisi kokonaan piirakoihin jäädessään lisätä enintään 0,240 g HH, 0 g kuitua, 0,357 g proteiinia ja 24,390 g rasvaa. Todellinen käyttöön jäävä määrä punnitaan ennen/jälkeen.
- Puuroriisin tuotetieto on sidottu reseptin EANiin ja tuotteen ravintosisältöön, mutta tarkista käytetyn pakkauksen etiketti ennen laskennan lopullista hyväksyntää.

**C3-tulos:** perusmassan lähdekomponentit laskettu; koko piirakan ravintoarvo ja GK HOLD. Lisäksi APT-/nimitys- ja koeleivontaportti pysyy erillisenä.

## 2. #1144 – Lohi-katkaraputäytteiset paprikat: kala- ja äyriäiskomponentti

Reseptiblobi: `e7c4905eb3f6e3b17b867d687096b518d130bd43`.
Reseptiin on kirjattu 225 g lohifileetä ja 225 g kuorittuja katkarapuja. Koostumusrekisterin soveltuvat vertailutietueet ovat Fineli #34255 (kasvatettu lohifilee, raaka syötävä filee) ja Fineli #835 (tavallinen katkarapu, raakamuotoinen syötävä osa).

| Ainesosa | Massa | Lähdearvot per 100 g | Komponentti |
| --- | ---: | --- | --- |
| Kasvatettu lohifilee, Fineli #34255 | 225 g | HH 0 g, P 20 g, R 16,4 g | HH 0 g, P 45,000 g, R 36,900 g |
| Katkarapu, Fineli #835 | 225 g | HH 0 g, P 14,44 g, R 0,8 g | HH 0 g, P 32,490 g, R 1,800 g |
| **Kala- ja äyriäiskomponentti** | **450 g** | | **HH 0 g, P 77,490 g, R 38,700 g** |

Jos komponentti jaettaisiin kolmelle reseptin suunnitellulle annokselle, kala/äyriäinen tuottaisi 25,830 g proteiinia ja 12,900 g rasvaa annosta kohti. Se ei sisällä paprikoita, kermaa, tuorejuustoa, sipulia, öljyä tai muita aineksia eikä ole koko aterian makroarvio. Lohitietue kuvaa kasvatettua lohta; tuotekohtainen vastaavuus varmistetaan. Katkaraputietueen polyolitieto on puuttuva, mutta koostumusrekisterin käytettävissä oleva hiilihydraatti on 0 g. Energiatietoa ei lasketa tälle yhteissummalle, koska käytetty katkaraputietue ei sisällä vastaavaa energiatietoa.

**C3-tulos:** kala-/äyriäiskomponentin ehdollinen vertailulaskelma valmis; koko täytetyn paprikan ravintoarvo ja GK HOLD, kunnes tuotetiedot, paprikoiden syötävä massa ja kokonaissaanto vahvistetaan.

## 3. #1146 – Cantuccini: täsmäpainotettujen kolmen raaka-aineen komponentti

Reseptiblobi: `3cfdf66ccffbf0836c5e2e1deac7eba4e508e60d`.
Seuraavien kolmen aineksen määrä on reseptissä grammoina ja koostumustietue on saatavilla: sokeri 180 g (Fineli #1), mantelit 110 g (Fineli #379) ja voi 30 g (Fineli #500).

| Ainesosa | Massa | Komponentti (HH / kuitu / P / R) |
| --- | ---: | ---: |
| Sokeri | 180 g | 179,820 / 0 / 0 / 0 g |
| Manteli | 110 g | 7,260 / 7,920 / 26,466 / 56,364 g |
| Voi | 30 g | 0,240 / 0 / 0,357 / 24,390 g |
| **Kolmen ainesosan komponenttisumma** | | **187,320 / 7,920 / 26,823 / 80,754 g** |

Tämä on vain kolmen punnitun aineksen summa. Se ei sisällä 265 g vehnäjauhoja, kananmunaa, voitelukeltuaista, Marsalaa eikä appelsiininkuorta. Vehnäjauhon täsmälaatu, munien syötävä massa, Marsalan koostumus/kypsennyksen jälkeinen jäämä, kuoriraasteen massa ja todellinen korppusaanto ovat avoinna. `servings: 30` on tavoitesaanto, ei mitattu saanto. Siksi erää tai annosta kohti ei esitetä kokonaisarvoa.

**C3-tulos:** kolmen aineksen komponenttisumma laskettu; koko cantuccinin ravintoarvo ja GK HOLD.

## 4. #1143 – Rapeat tofutikut: tahinikomponentti

Reseptiblobi: `09a54f20968e06dcf2a58a440aa2f002652cdd67`.
Aineslistan tahini 2 rkl voidaan muuntaa 30 grammaksi vain ehdollisena muunnoksena: vanha Fineli-poiminta `fineli-11087-2026-10-24` antaa 15 g/rkl, mutta samaan Fineli-tuotetunnisteeseen liittyvä Release 20 -tietue `fineli-11087-release-20` ei sisällä annospainoa. Lisäksi vanhan poiminnan kuitu on 12,3 g/100 g ja Release 20 -tietueen 6,8 g/100 g. Näitä eri poimintoja ei yhdistetä yhdeksi hyväksytyksi laskennaksi. Käytän alla vain vanhan tietueen sisäisesti johdonmukaista 30 g skenaariota, ja lähderistiriita pitää ratkaista punnitsemalla tahini sekä lukitsemalla tuotteen ajantasainen koostumus.

| Ainesosa | Massa | Komponentti (HH / kuitu / P / R) |
| --- | ---: | ---: |
| Tahini, vanha Fineli-poiminta `fineli-11087-2026-10-24` | 30 g (2 rkl × 15 g, ehdollinen) | 0,270 / 3,690 / 6,540 / 17,400 g |

Tofun 450 g on reseptissä nimenomaisesti valutettu paino. AFCD:n tällä hetkellä rekisteröity kiinteä tofu -tietue kuvaa tuotetta ostomuodossa, joten sitä ei soviteta valutettuun 450 grammaan ilman valutus-/saantonäyttöä. Marinadin soijakastikkeen osa voi jäädä pois ja dippiä voi jäädä syömättä; niitä ei summata lisättyjen määrien perusteella.

**C3-tulos:** 30 g:n vanhan Fineli-poiminnan skenaario laskettu sisäisesti yhtenäisillä arvoilla; samaan tuotetunnisteeseen liittyy kuituarvoristiriita (vanha 12,3 vs. Release 20 6,8 g/100 g) ja käytetty tuote/punnitus puuttuu. Tahinin komponentti ja koko tofuannoksen ravintoarvo/GK jäävät HOLDiin.

## 5. Yhteenveto 12 reseptin laskennan etenemisestä

| PR | Resepti | C3:n nykyinen tulos |
| --- | --- | --- |
| #1143 | Muikunmäti-rieskarullat | Punasipulin, tillin ja sitruunamehun komponenttisumma 3,019 / 1,030 / 1,338 / 0,177 g (HH/kuitu/P/R) laskettu; mädin ja rieskan täsmätuotteet/painot sekä annossaanto HOLD |
| #1143 | Simit | Seesamin 155 g:n tarjotun määrän teoreettinen yläraja ja 0,25 tl sokerin lisäkomponentti laskettu; tarttunut/syöty seesami ja hiivan käyttämä sokeri HOLD; lisäksi pekmez-tuote ja pintaseoksen kulutus HOLD |
| #1143 | Lohikroketit | HOLD: lohisäilykkeen valutettu massa, korppujauho ja öljy |
| #1143 | Tofutikut | Tahinin 30 g:n vanhan Fineli-poiminnan skenaariokomponentti laskettu; kuituarvon lähderistiriita ja tuotteen/painon varmennus HOLD; tofu-/marinadi-/kuorrutussyötteet HOLD |
| #1144 | Graavisiika | 14 g lisätyn sokerin yläraja 13,986 g HH ja 20 g tillin komponentti 0,180 / 0,560 / 0,738 / 0,160 g laskettu; siian tuotetietue, graavauksen jälkeinen syöty suola/sokeri ja saanto HOLD |
| #1144 | Raejuustoleipä | HOLD: raejuuston täsmätuote, munamassa ja parmesaanin paino |
| #1144 | Lohi-katkarapupaprikat | Kala-/äyriäiskomponentti sekä 2,4 dl kuohukerman syötekomponentti 6,960 / 0 / 4,560 / 91,200 g laskettu; muut tuotteet ja kokonaissaanto HOLD |
| #1144 | Karjalanpiirakat | Perusmassan komponenttisumma laskettu; kaulintajauho, voi ja prosessisaanto HOLD |
| #1146 | Cantuccini | Kolmen punnitun aineksen komponenttisumma laskettu; koko resepti HOLD |
| #1146 | Gougères | HOLD: Gruyère-tuote, munamassa ja kappalesaanto |
| #1146 | Uuniturska | HOLD: turskan ja täsmätuotteiden tiedot sekä annosperuste |
| #1146 | Sardiinileipä | 50 g Maitokolmio Sipaisu -komponentti laskettu tuotekohtaisella valmistajalähteellä; leivän paino, sardiinien valutettu massa ja tuntemattomat lisukemäärät HOLD |


## 6. Ylärajatut lisäainesosakomponentit – simit ja graavisiika

Nämä laskelmat kuvaavat reseptiin tarjottuja tai lisättyjä määriä ennen syödyn osuuden varmistamista. Ne eivät ole reseptin lopullisia ravintoarvoja.

### #1143 – Simit: pintaseokseen tarjotut seesaminsiemenet

Reseptiblobi: `0bb41d705622e33a249647aaed4472da67505ae4`. Resepti ilmoittaa 155 g seesaminsiemeniä pintaseokseen. Fineli Release 20 -tietue `fineli-385-release-20` kuvaa kuorellisia seesaminsiemeniä (per 100 g: HH 0,9 g, kuitu 4,9 g, proteiini 23,5 g, rasva 54,8 g).

| Ainesosa | Tarjottu massa | Yläraja, jos koko määrä kiinnittyisi ja tulisi syödyksi (HH / kuitu / P / R) |
| --- | ---: | ---: |
| Seesaminsiemenet, Fineli Release 20 #385 | 155 g | 1,395 / 7,595 / 36,425 / 84,940 g |

155 g on reseptissä pintaan tarjottu määrä, ei osoitettu syöty määrä. Todellinen tarttunut ja syöty massa pitää punnita; taikinaan ja pellille jäävä osuus ei kuulu annoksen makroon. Rekisterin vanhempi poiminta `fineli-385-2026-10-24` ilmoitti kuiduksi 12,3 g/100 g, kun Release 20 -tietue `fineli-385-release-20` antaa 4,9 g/100 g. Käytän tässä vain yksilöityä Release 20 -arvoa ja merkitsen vanhan poiminnan ristiriidan; tuotekohtainen etiketti on silti tarkistettava.

### #1143 – Simit: taikinaan lisätty sokeri

Reseptiblobi: `0bb41d705622e33a249647aaed4472da67505ae4`. Reseptin sokeri 0,25 tl voidaan muuntaa 1,0 grammaksi käyttäen Fineli-tietuetta `fineli-1-2026-10-25` (4 g/tl); sokerikoostumus Fineli Release 20 #1 on 99,9 g hiilihydraattia/100 g.

| Ainesosa | Lisätty massa | Lisätyn sokerin hiilihydraattikomponentti |
| --- | ---: | ---: |
| Sokeri | 1,0 g | 0,999 g |

Tämä on taikinaan lisätty määrä. Hiivan käyttämän sokerin määrä ja kypsennyksen jälkeinen jäännös eivät ole tiedossa. Arvo ei ole valmisrinkelin tai annoksen mitattu hiilihydraattimäärä.

### #1144 – Graavisiika: graavausseokseen lisätty sokeri

Reseptiblobi: `3d26ab88755d4baac9d0d886cfe18f7f8d73f8c0`. Resepti lisää 14 g sokeria 500 g siikafileelle. Fineli Release 20 #1: 99,9 g hiilihydraattia/100 g.

| Ainesosa | Lisätty massa | Lisätyn sokerin hiilihydraattikomponentti |
| --- | ---: | ---: |
| Sokeri | 14 g | 13,986 g |

13,986 g on graavausseokseen lisätyn sokerin yläraja koko erälle, ei kalaan jäävä tai syöty hiilihydraattimäärä. Graavausnesteeseen jäävä ja pois valutettu sokeri sekä kalan pintaan/annoksiin jäävä osuus on vielä määrittämättä. Vastaavasti 22 g:n lisättyä suolaa ei voi kirjata suoraan syödyksi natriumiksi.

## 7. Muut täsmälliset ainesosakomponentit (ei koko reseptin makrot)

Seuraavien rivien reseptimäärät ja tuotteet ovat täsmällisempiä kuin edellä olevissa HOLD-tapauksissa. Laskelmat kuvaavat kuitenkin edelleen yksittäisten ainesosien panosta koko valmistuserän syötepuolella. Ne eivät ratkaise muiden aineksien tuotetietoja, syötävää osuutta tai saantoa.

### #1143 – Muikunmäti-rieskarullat: punasipuli, tilli ja sitruunamehu

Reseptiblobi: `b3f9e4df41560d258677947dbdbbaafe681c199f`. Määrät: punasipuli 50 g, tuore tilli 15 g ja sitruunamehu 10 ml. Fineli-tietueiden annospaino muuntaa 10 ml sitruunamehua 10 grammaksi (2 × 5 g/tl); punasipuli ja tilli on ilmoitettu jo grammoina.

| Ainesosa | Massa | Tietue per 100 g (HH / kuitu / P / R) | Komponentti (HH / kuitu / P / R) |
| --- | ---: | --- | --- |
| Punasipuli, `fineli-34234-2026-10-25` | 50 g | 5,447 / 1,2 / 1,506 / 0,114 g | 2,724 / 0,600 / 0,753 / 0,057 g |
| Tilli, tuore, `fineli-369-release-20` | 15 g | 0,9 / 2,8 / 3,69 / 0,8 g | 0,135 / 0,420 / 0,554 / 0,120 g |
| Sitruunamehu, laimentamaton, `fineli-11557-2026-10-25` | 10 g | 1,6 / 0,1 / 0,31 / 0 g | 0,160 / 0,010 / 0,031 / 0 g |
| **Kolmen lisäaineksen komponenttisumma** | | | **3,019 / 1,030 / 1,338 / 0,177 g** |

Sitruunatietueen massa: 5 g/tl, 15 g/rkl. Tämä antaa 10 ml:lle 10 g:n muunnoksen kahdella teelusikallisella. Muunnos käyttää tietueen annospainoa; mitattua punnitusta ei ole. Komponenttisumma ei sisällä rieskaa, muikunmätiä, tuorejuustoa tai smetanaa eikä ole kahdeksan annoksen ravintoarvo.

### #1144 – Graavisiika: tuoreen tillin komponentti

Reseptiblobi: `3d26ab88755d4baac9d0d886cfe18f7f8d73f8c0`. Tuoretta tilliä 20 g. Fineli Release 20 #369: HH 0,9 g, kuitu 2,8 g, proteiini 3,69 g ja rasva 0,8 g / 100 g.

| Ainesosa | Massa | Komponentti (HH / kuitu / P / R) |
| --- | ---: | ---: |
| Tilli, tuore, Fineli #369 | 20 g | 0,180 / 0,560 / 0,738 / 0,160 g |

Tämä on graavausseokseen lisätyn tillin komponentti. Kaikki tilli ei välttämättä jää syötävään kalaan, joten tämä ei ole syödyn annoksen lisäys eikä koko reseptin makro.

### #1144 – Lohi-katkaraputäytteiset paprikat: kuohukerma

Reseptiblobi: `e7c4905eb3f6e3b17b867d687096b518d130bd43`. Reseptissä on 2,4 dl kuohukermaa. Fineli #631 (38 % kuohukerma) antaa annospainon 100 g/dl, joten syöte-erä on 240 g. Käytetty tietue on `fineli-631-2026-10-24` (per 100 g: HH 2,9 g, kuitu 0 g, proteiini 1,9 g, rasva 38 g).

| Ainesosa | Massa | Komponentti (HH / kuitu / P / R) |
| --- | ---: | ---: |
| Kuohukerma 38 %, Fineli #631 | 240 g | 6,960 / 0 / 4,560 / 91,200 g |

Fineli-tietue antaa 100 g/dl:n massamuunnoksen. Tämä on lisätyn kerman laskennallinen komponentti, ei väite siitä että koko kastike tai kerma tulee syödyksi. Tuotteen pakkaus/rasvapitoisuus pitää tarkistaa käytetystä kermasta ennen lopullista reseptilaskentaa; 38 % vastaa yleistä kuohukermaa mutta reseptissä ei ole tuotemerkkiä.


## 8. #1146 – Sardiinileipä: Maitokolmion Sipaisu-rasvaseos

Reseptiblobi: `c3848c197e996210a65f4d3ec552fdde7530d07d`. Resepti nimeää tuotteen täsmällisesti: 50 g Maitokolmion Sipaisu-rasvaseosta. Valmistajan tuotetiedon mukaan Sipaisu sisältää 80,0 g rasvaa, hiilihydraatteja alle 1,0 g, proteiinia alle 1,0 g ja suolaa 0,9 g / 100 g; energia 720 kcal / 100 g. Valmistajan sivu: https://www.maitokolmio.fi/tuotteet/sipaisu/ (tuotteen EAN 6417777032334).

| Ainesosa | Massa | Tuotetiedon arvo / 100 g | 50 g:n komponentti |
| --- | ---: | --- | --- |
| Maitokolmio Sipaisu, EAN 6417777032334 | 50 g | rasva 80,0 g; HH <1,0 g; proteiini <1,0 g; suola 0,9 g; energia 720 kcal | rasva 40,0 g; HH <0,50 g; proteiini <0,50 g; suola 0,45 g; energia 360 kcal |

Valmistaja ei ilmoita kuidun määrää; sitä ei kirjata nollaksi. K-Ruoka pyöristää tuotteen hiilihydraatti- ja proteiinitiedon 1 grammaan/100 g, mutta tässä komponentissa käytetään valmistajan tarkempaa `<1,0 g`-ilmaisua eikä pyöristettyä arvoa. Laskelma koskee ainoastaan reseptiin lisättyä levitettä; leivän, sardiinien ja yrttien tiedot, purkkien valutettu massa sekä tuntemattomat ripaus-/kaprismäärät ovat edelleen HOLDissa.


## 9. Täsmätuote-ehdokkaat puuttuville kala- ja kauratuotteille – ehdolliset skenaariot

Nämä ovat ulkoisista tuotetiedoista löydettyjä **mahdollisia vastaavia tuotteita**, eivät todiste siitä, että reseptin tekijä käytti juuri niitä. Siksi alla olevia lukuja ei siirretä reseptien makroihin tai hyväksyttyihin laskentasyötteisiin ennen kuin tuote/EAN/pakkaus täsmää lähdereseptiin tai tekijän käyttämään tuotteeseen.

### #1143 Muikunmäti-rieskarullat – Disas muikunmäti 100 g (EAN 6405405770000)

K-Ruoka listaa Disas-muikunmädin, jossa on muikunmätiä ja suolaa 3 %. Tuotetiedon ravintoarvot per 100 g: 128 kcal, rasva 2,3 g, hiilihydraatit 1,5 g, proteiini 25 g ja suola 3 g. Tuotesivu: https://www.k-ruoka.fi/kauppa/tuote/disas-muikunmati-100g-6405405770000

Jos reseptin 140 g muikunmäti olisi juuri tätä tuotetta, komponenttiskenaario olisi:

| Määrä | Energia | HH | Proteiini | Rasva | Suola |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 140 g Disas-muikunmätiä | 179,2 kcal | 2,10 g | 35,00 g | 3,22 g | 4,20 g |

**Tila: HOLD.** Tuotetta/EANia ei ole vahvistettu reseptin tekijältä. Suolakomponentti on merkittävä ja mäti on tuotekohtainen muuttuja. Tätä skenaariota ei saa tulkita yleiseksi muikunmädin koostumukseksi.

### #1146 Uuniturska – Feldt's Blue ruodoton turskafilee, pakaste (EAN 7392497002111)

K-Ruoka ilmoittaa tuotteen ainesosaksi 100 % turskafileetä. Ravintoarvot per 100 g: 78 kcal, rasva 0,5 g, hiilihydraatit 0 g, proteiini 18,2 g ja suola 0,2 g. Tuotesivu: https://www.k-ruoka.fi/kauppa/tuote/feldts-blue-turskafilee-5kg-msc-pa-7392497002111

Jos reseptin 800 g turskafilee olisi tätä tuotetta ja punnitus vastaisi myyntimuotoista tuotetta, raaka-ainekomponentti olisi:

| Määrä | Energia | HH | Proteiini | Rasva | Suola |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 800 g Feldt's Blue -turskaa | 624 kcal | 0 g | 145,60 g | 4,00 g | 1,60 g |

**Tila: HOLD.** Tuotemerkkiä/EANia tai käytetyn fileen sulatus-/valutuspunnitusta ei ole vahvistettu. Laskelma koskee vain myyntimuotoisen tuotteen syötekomponenttia eikä uuniturskan valmista annosta. Kypsennyksen jälkeistä massaa ei korvata raakapainolla ilman saantonäyttöä.

### #1146 Uuniturska – Pirkka kaura kasvirasvasekoite 16 % 2 dl (EAN 6410405178800)

Tämä on täsmälleen 16 % rasvaa sisältävä kaurapohjainen ruoanvalmistustuote, joka vastaa reseptin tuotetyyppikuvausta mutta ei ole tekijän vahvistama valinta. K-Ruoan ravintoarvot per 100 g: 175 kcal, rasva 16 g, hiilihydraatit 6,6 g, proteiini 1 g ja suola 0,25 g. Ainesosaluettelossa on kaura; allergeenitiedoissa mainitaan kaura ja gluteenia sisältävät viljat. Tuotesivu: https://www.k-ruoka.fi/kauppa/tuote/pirkka-kaura-kasvirasvasekoite-2dl-16-6410405178800

Resepti käyttää 4 dl, mutta tuotteen sivu ei anna grammoina massaa per desilitra. **En tee 4 dl → 400 g -oletusta.** Tuotekohtainen komponentti voidaan laskea, kun käytetyn pakkauksen nettomassa/tilavuus tai punnittu 4 dl:n massa on vahvistettu. 16 %:n rasvapitoisuuden vastaavuus ei yksin riitä.

**Tila: HOLD tuotemassan ja tuotemerkin varmistukseen.** Tuote sisältää kauraa, joten gluteenittomuus ei seuraa pelkästä "kaurapohjainen"-nimityksestä.

### #1146 Sardiinileipä – John West sardiinit oliiviöljyssä 120/90 g (EAN 5000171002808)

K-Ruoka listaa John Westin oliiviöljysardiinit pakkausmerkinnällä 120 g / valutettu 90 g. Tuotesivu: https://www.k-ruoka.fi/kauppa/tuote/john-west-sardiini-12090g-oliivioljyssa-5000171002808

**Hylätty lähdehavainto:** K-Ruoan tuotesivun hiilihydraattimerkintä `< 0 g` ei ole kelvollinen ravintoarvo, eikä sitä käytetä syötteenä tai tulkita nollaksi.

**Ehdollinen tuoteskenaario (ei lukittu syöte):** sama EAN [S-kaupoissa](https://www.s-kaupat.fi/tuote/john-west-sardiinit-oliivioljyssa-12090g/5000171002808) per 100 g: 218 kcal, rasva 14 g, hiilihydraatit 0 g, proteiini 23 g, suola 1 g. [BB Foodservice](https://www.bbfoodservice.co.uk/product/808556-1) ilmoittaa samalle EANille samat arvot nimenomaan valutetulle 100 g:lle. Valmistajan Suomen pakkauksen etikettiä ei ole varmennettu.

**Lukittu syöte:** hiilihydraatit ja muut ravintoarvot = `unknown`, kunnes valmistajan tai pakkauksen merkintä ja sen painoperuste on vahvistettu.

Tämä on mahdollinen vastine reseptin kahdelle oliiviöljysardiinipurkille. Kahdesta pakkauksesta saataisiin nimellisesti 240 g myyntipainoa ja 180 g valutettua massaa, **jos** tämä EAN on käytetty tuote ja molempien pakkausten valutettu sisältö vastaa 90 g:aa. Tuotesivun "per 100 g" -ravintotiedon tarkkaa valutettu/myyntimuoto-perustetta ei kuitenkaan ole tässä eritelty, joten laskelmaa ei muodosteta vielä.

**Tila: HOLD.** Tuote/EAN, ravintotiedon painoperuste ja reseptissä käytetty valutustapa on vahvistettava. Öljyn syötyä osuutta ei voi olettaa pakkauksen nimellispainosta.

## 10. Täsmärekisterin poimintaristiriita – tahini

Koostumusrekisterissä on samalla Fineli-tuotetunnisteella kaksi eri sisältöpoimintaa: `fineli-11087-2026-10-24` (kuitu 12,3 g/100 g; sisältää annospainon 15 g/rkl) ja `fineli-11087-release-20` (kuitu 6,8 g/100 g; ei annospainoa). Hiilihydraatti, proteiini ja rasva ovat lähes samat. Tämä ero muuttaa 30 g:n kuitukomponentin 3,690 grammasta 2,040 grammaan. Siksi tahinin laskelmaa ei käytetä julkaistavana eikä hyväksyttynä ravintoarvona ennen kuin tuote punnitaan ja koostumuksen lähdeversio ratkaistaan.

## 11. Lähteet ja laskentatietueet

Koostumusrekisterin alkuperäiset tietueet ovat tiedostossa `docs/nutrition/food-records.json` (THL/Fineli, CC BY 4.0 soveltuvissa tietueissa). Tässä käytetyt tunnisteet:
- Täsmärekisteriblobissa käytetyt tietueet: `fineli-100-release-20` (täysjyväruisjauho), `fineli-110-release-20` (puolikarkea vehnäjauho), `fineli-689-2026-10-24` (täysmaito), `fineli-500-release-20` (voi), `fineli-1-release-20` (sokeri), `fineli-379-release-20` (manteli), `fineli-11087-2026-10-24` (vanha tahinipoiminta skenaariossa; ristiriita `fineli-11087-release-20`-poiminnan kanssa), `fineli-34234-2026-10-25` (punasipuli), `fineli-369-release-20` (tuore tilli), `fineli-11557-2026-10-25` (laimentamaton sitruunamehu), `fineli-631-2026-10-24` (38 % kuohukerma), `fineli-385-release-20` (kuorellinen seesaminsiemen), `fineli-1-2026-10-25` (sokerin tl-massamuunnos), `fineli-34255-search-snapshot-2026-10-22` (kasvatettu lohifilee) ja `fineli-835-release-20` (katkarapu).
- Pirkka puuroriisi EAN 6410405257864: K-Ruoka tuotetieto, ravintosisältö per 100 g. https://www.k-ruoka.fi/kauppa/tuote/pirkka-puuroriisi-1kg-6410405257864

**Ei julkaistavia makroja tässä tiedostossa.** Reseptien neljä makrokenttää pysyvät null-arvoina ja GK määrittämättömänä, kunnes koko syötävä resepti, tuotteet, saannot, valmistus ja annosperusteet on vahvistettu ja C2/C1:n vaaditut portit täyttyvät.
