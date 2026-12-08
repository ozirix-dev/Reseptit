# Julkaisuerän ravinto- ja GK-laskennan lähtötietojen lukitus

Tämä on Chat-3:n **laskennan toteutusaineisto**, ei reseptin julkaisu- tai makrohyväksyntä. Lähteenä ovat 8.12.2026 luetut PR-haarojen reseptiblobit. Kaikki 12 reseptiä ovat Draft/HOLD. Kirjoittaja Chat 3; Chat 1 vastaa reseptihaarojen kirjoituksista ja integraatiosta.

## Syötteiden kattavuus ja lukitut reseptimäärät

Alla oleva inventaario on tarkistettu lähde-PR:ien reseptitiedostoihin. Määrämerkintä on lähdetiedoston määrä, ei väite siitä että koko määrä päätyy syötyyn annokseen. `null`, "maun mukaan", tilavuusmitat ja pakkausten nimellispainot pysyvät ratkaisemattomina, kunnes ne punnitaan tai sidotaan täsmätuotteeseen. Kaikki luetellut ainesosat on huomioitava laskennassa tai perustellusti rajattava pois.

| PR / recipe_id | Reseptiin kirjatut syötteet (täysi inventaario) | Avoimet laskennan lukitukset |
| --- | --- | --- |
| #1143 `muikunmati-rieskarullat` | 4 pientä perunarieskaa; muikunmäti 140 g; maustamaton tuorejuusto 180 g; smetana 90 g; punasipuli 50 g; tilli 15 g; sitruunamehu 10 ml | Rieskan täsmätuote ja syötävä kappalepaino; mädin, tuorejuuston ja smetanan pakkauksen ravintoarvot; sitruunamehun muunnos tai punnitus; koko erän todellinen annos-/palasaanto. |
| #1143 `simit-seesamirinkelit` | Sokeri 0,25 tl; kuivahiiva 1 rkl; vesi 3,7 dl taikinaan ja 0,6 dl pintaseokseen; vehnäjauho 500 g; merisuola 1,5 tl; oliiviöljy 1 tl kulhoon; pekmez 1,25 dl; seesaminsiemenet 155 g | Pekmezin täsmätuote/tiheys; pintaseoksen pekmezin ja veden todellinen kulutus; siirapin ja seesamin tarttunut massa (155 g on tarjolla oleva enimmäismäärä, ei syöty määrä); kulhoöljyn määrä joka jää taikinaan; kahdeksan rinkelin toteutunut saanto. |
| #1143 `rapeat-lohikroketit-airfryerissa` | Lohisäilyke 420 g nimellispainona ennen valutusta; 1 iso kananmuna; kevätsipuli 2 rkl; korppujauho 1,2 dl (massa + kuorrutus); paistoöljysuihke määrä `null` | Lohen valutettu syötävä massa ja pakkausarvot; kananmunan syötävä massa; korppujauhojen grammapaino ja käytetty/tarttunut osuus; kevätsipulin punnittu massa; öljysuihkeen todellinen kulutus; 4 pihvin saanto. |
| #1143 `rapeat-tofutikut-seesamidipilla` | Kiinteä tofu 450 g valutettuna; soijakastike 3 rkl marinadiin + 1 rkl dippiin; riisiviinietikka 1 rkl marinadiin + 1 rkl dippiin; valkosipuli 1 kynsi; täysjyväkorppujauho 1,8 dl; jauhettu pellava 0,6 dl; persilja 2 rkl; paprikajauhe 1 tl; suola 0,5 tl; mustapippuri 0,5 tl; cayenne 0,125 tl; mantelijauho 3 rkl; vesi 6 rkl kuorrutukseen + 2 rkl dippiin; rypsiöljy 1 tl pellille; tahini 2 rkl; sokeri 1 tl; kevätsipuli 1 rkl | Tofun valutettu punnitus ja täsmätuote; soijan, tahinin, etikan ja korppujauhon täsmätuotteet; dl/rkl-mittojen grammapainot; kuorrutuksen tarttunut osuus; dipin koko määrä ja neljälle jaettu todellinen syöty osuus; pellille jäävä öljy; pellavan ja tahinin yhteinen öljysiemenmäärä ja Ruokaviraston käyttöraja. |
| #1144 `graavisiika-tillilla` | Siikafile 500 g; karkea merisuola 22 g; sokeri 14 g; tuore tilli 20 g; valkopippuri 0,5 tl | Siian täsmätuote ja syötävä massa; suolan ja sokerin määrät, jotka jäävät syötyyn kalaan (ei oleteta koko graavausseoksen syödyksi); valkopippurin punnittu määrä; graavauksen jälkeinen saanto ja kahdeksan annoksen todellinen annospaino. Natriumia ei voi laskea koko lisätystä suolasta sellaisenaan. |
| #1144 `ohut-raejuustoleipa` | Raejuusto 200 g; 2 kananmunaa; parmesaani "ripaus"; suola ja mausteet määrältään `null` / maun mukaan | Raejuuston täsmätuote ja valutuksen jälkeinen massa; munien syötävä massa; parmesaanin punnittu massa ja tuote; mahdollisen suolan/mausteiden määrä; koko levyn syötävä paistosaanto. Perusannos on koko levy; päälliset eivät kuulu laskentaan. |
| #1144 `lohi-katkaraputaytteiset-paprikat` | 3 isoa paprikaa; lohifilee 225 g; kuoritut katkaravut 225 g; valkosipuli 2 kynttä; salottisipuli 1 kpl; kuohukerma 2,4 dl; tuorejuusto 115 g; sitruunamehu 1 rkl ja kuori 1 rkl; persilja 0,6 dl; oliiviöljy 1 rkl; suola 1 tl; mustapippuri 0,5 tl; savupaprika 1 tl (valinnainen); vuoan voiteluöljy määrä `null` | Paprikoiden syötävä massa; kala- ja katkaraputuotteen täsmätiedot/punnitus; kerman ja tuorejuuston tuotetiedot; dl/rkl/maustemittojen punnitukset; paistoöljyn todellinen kulutus; täytteen/paprikojen ja mahdollisen erikseen kypsennetyn ylijäämän syötävä kokonaissaanto. Kolmen annoksen jako on toimituksellinen, kunnes punnittu. |
| #1144 `karjalanpiirakat-riisipuurolla` | Täysjyväruisjauho 210 g kuoreen + 20 g kaulintaan varattuna; puolikarkea vehnäjauho 70 g; vesi 200 g kuoreen + 220 g täytteeseen; suola 4 g kuoreen + 5 g puuroon; Pirkka puuroriisi 200 g kuivana; täysmaito 800 g; voi 30 g pintavoiteluun | Varmista riisin täsmätuote/pakkausarvo; mittaa kaulintajauhosta tarttunut osuus; punnitse voiteluvoi ennen/jälkeen ja arvioi vain todellisuudessa piirakoihin jäävä määrä; vahvista 24 piirakan toteutunut koko ja saanto; täysmaidon täsmätuote. GI/GK jää HOLDiin ilman tuotetta ja valmistustapaa vastaavaa tutkimusnäyttöä. |
| #1146 `cantuccini-mantelikorput` | Sokeri 180 g; 1 kananmuna; hirvensarvisuola 0,5 g; vehnäjauho 265 g; mantelit 110 g; Marsala 10 g; puolen appelsiinin raastettu kuori; suola 0,125 tl; voi 30 g; 1 kananmunan keltuainen voiteluun | Koko munan ja voitelukeltuaisen syötävä massa; Marsalan tuotetieto ja kypsennyksen jälkeinen alkoholijäännös (ei oleteta nollaksi); appelsiininkuoren punnittu massa; suolan punnitus; toteutunut korppujen kappalemäärä ja syötävä saanto (30 on toimituksellinen tavoite). |
| #1146 `gougeres-juustotuulihatut` | Vesi 1,25 dl; voi 40 g; suola 0,25 tl; mustapippuri 0,125 tl; vehnäjauho 70 g; 2 isoa kananmunaa; Gruyère 90 g | Munien syötävä massa; Gruyèren täsmätuote; mausteiden punnittu määrä; toteutunut kappalesaanto (24 on toimituksellinen tavoite) ja kappaleiden kokovaihtelu. |
| #1146 `uuniturska-pinaatti-juustokastikkeessa` | Turska 800 g; suola 1 tl kalalle + 1 tl kastikkeeseen; rypsiöljy 1 rkl; vehnäjauho 1 rkl; kaurapohjainen kasvirasvasekoite 4 dl (16 % rasvaa); sulatejuusto 250 g; pakastepinaatti 200 g; sitruunamehu 1 rkl; inkivääri 2 tl; curryjauhe 1 tl; vuoan voiteluöljy määrä `null` | Kaurasekoitteen ja sulatejuuston täsmätuote/pakkausarvot; turskan syötävä massa; kaikkien dl/rkl/tl-mittojen punnitukset; pinaatin valutettu massa; voiteluöljyn kulutus; viiden annoksen jako on toimituksellinen ja vahvistettava. |
| #1146 `sardiinileipa` | Maalaisleipä 4 viipaletta; sardiinit oliiviöljyssä 2 purkkia; Sipaisu-rasvaseos 50 g; tilli 2 rkl levitteeseen; ruohosipuli 2 rkl; sitruunankuori 1 tl; valkosipulijauhe määrä `null`; suola määrä `null`; kaprikset määrä `null`; tilliä tai ruohosipulia viimeistelyyn määrä `null` | Leipäviipaleiden täsmätuote ja punnittu paino; sardiinipurkkien koko, pakkausarvot ja valutettu syötävä massa (öljy erotettava syödystä kalasta); Sipaisu-täsmätuote ja pakkausarvot; yrttien, sitruunankuoren ja kapristen todellinen käyttömäärä sekä mausteiden määrä; neljän leivän todellinen annoskoko. |

## Laskennan menettely ja julkaisupysäytykset

1. Käytä ainesosien alkuperäisiä grammoja tai täsmällisesti dokumentoitua muunnosta. Tilavuusmittoja ei muuteta grammoiksi yleisellä oletuksella, jos tuotekohtainen tiheys vaikuttaa tulokseen.
2. Laske ensin koko syötävän valmistuserän ravintosisältö. Jaa vasta todennetulla ja reseptissä hyväksytyllä annosmäärällä. Erota kuitu, polyolit ja EU:n hiilihydraattimääritelmä.
3. Älä tulkitse graavaus-/marinointisokeria, suolaa, dippiä, kuorrutetta, leivän pintaan jäänyttä siirappia, paistoöljyä tai voitelua kokonaan syödyksi ilman näyttöä. Dokumentoi ennen/jälkeen-punnitukset tai jätä vaikutus avoimeksi.
4. GI/GK:ta ei päätellä hiilihydraattimäärästä yksin. GI-lähteen on vastattava nimenomaista tuotetta ja valmistustapaa. Ei yleistä GI=50-oletusta eikä raaka-aineen GI:n siirtämistä valmiiseen ruokaan ilman perustetta.
5. Jos syötyä annosta, tuotetta tai määrää ei voida vahvistaa, pidä reseptin makrot `null` tai poissa skeeman hyväksymällä tavalla. Osasummat jäävät laskentatodisteisiin; epävarmaa arvoa ei esitetä täsmällisenä ravintotietona.
6. Natriumin laskennassa erotetaan lisätty suola, marinadi-/graavausnesteeseen jäävä osa ja todellisuudessa syöty määrä. Erityisesti graavisiian 22 g suolaa ei saa kirjata suoraan koko erän syödyksi määräksi.
7. C1/Grok kirjoittaa omistamiinsa reseptihaaroihin, C2 tekee riippumattoman riskikatselmoinnin ja C1 vastaa integraatiosta. Tämä Chat-3:n dokumentti ei valtuuta muiden PR-haarojen muutoksia.

## Rakenteen havainto

8.12.2026 tehdyssä 12 reseptin lukutarkistuksessa `muikunmati-rieskarullat` ja `graavisiika-tillilla` eivät sisältäneet neljää eksplisiittistä `null`-makrokenttää; `karjalanpiirakat-riisipuurolla` on raakile ilman tavanomaista `## Lähteet`-otsikkoa. Näitä ei saa automaattisesti luokitella virheiksi ilman skeeman ja raakileiden rakennesopimuksen tarkistusta.

**Ei uusia numeerisia ravintoarvoja, GI/GK-arvoja tai julkaisuvaltuuksia tässä dokumentissa.**


## C3:n lähdeblob-auditointi – 12/12 shortlist-reseptiä

Päivitetty 8.12.2026. Chat 3 luki jokaisen alla olevan tiedoston GitHubista suoraan kyseisen resepti-PR:n tarkistetusta HEADista. Ainesosanimet, määrät, yksiköt, annosmäärät sekä avoimet `null`-määrät täsmäytettiin tämän dokumentin inventaarioriviin. Tässä taulukossa oleva blob-SHA yksilöi luetun tiedoston sisällön; PR HEAD yksilöi lähdehaaran tarkistetun revision.

| PR | recipe_id | Lähdetiedosto | PR HEAD | Tiedoston blob-SHA |
| --- | --- | --- | --- | --- |
| #1143 | `muikunmati-rieskarullat` | `reseptit/alkuruoat/muikunmati-rieskarullat.md` | `de272f5c577fcf4961be71a511e95c5540a28712` | `b3f9e4df41560d258677947dbdbbaafe681c199f` |
| #1143 | `simit-seesamirinkelit` | `reseptit/leivonnaiset/simit-seesamirinkelit.md` | `de272f5c577fcf4961be71a511e95c5540a28712` | `0bb41d705622e33a249647aaed4472da67505ae4` |
| #1143 | `rapeat-lohikroketit-airfryerissa` | `reseptit/paaruoat/rapeat-lohikroketit-airfryerissa.md` | `de272f5c577fcf4961be71a511e95c5540a28712` | `18fbf5ff2120ec15fc823dbd11308d883a8cf390` |
| #1143 | `rapeat-tofutikut-seesamidipilla` | `reseptit/valipalat/rapeat-tofutikut-seesamidipilla.md` | `de272f5c577fcf4961be71a511e95c5540a28712` | `09a54f20968e06dcf2a58a440aa2f002652cdd67` |
| #1144 | `graavisiika-tillilla` | `reseptit/alkuruoat/graavisiika-tillilla.md` | `3d64f88d7b8baeed94c72859ba70bce78fc4c50d` | `3d26ab88755d4baac9d0d886cfe18f7f8d73f8c0` |
| #1144 | `ohut-raejuustoleipa` | `reseptit/leivonnaiset/ohut-raejuustoleipa.md` | `3d64f88d7b8baeed94c72859ba70bce78fc4c50d` | `641246ec974662a780f1f994f6031eb0f59d4e69` |
| #1144 | `lohi-katkaraputaytteiset-paprikat` | `reseptit/paaruoat/lohi-katkaraputaytteiset-paprikat.md` | `3d64f88d7b8baeed94c72859ba70bce78fc4c50d` | `e7c4905eb3f6e3b17b867d687096b518d130bd43` |
| #1144 | `karjalanpiirakat-riisipuurolla` | `reseptit/raakileet/karjalanpiirakat-riisipuurolla.md` | `3d64f88d7b8baeed94c72859ba70bce78fc4c50d` | `3f4e7ad00b8c597936ed151824e5506643af3627` |
| #1146 | `cantuccini-mantelikorput` | `reseptit/leivonnaiset/cantuccini-mantelikorput.md` | `9c666f416325f459e9aec75335c36bb350b7050a` | `3cfdf66ccffbf0836c5e2e1deac7eba4e508e60d` |
| #1146 | `gougeres-juustotuulihatut` | `reseptit/leivonnaiset/gougeres-juustotuulihatut.md` | `9c666f416325f459e9aec75335c36bb350b7050a` | `d64f39e4356c8d8e3b2591211b34bad856a1de97` |
| #1146 | `uuniturska-pinaatti-juustokastikkeessa` | `reseptit/paaruoat/uuniturska-pinaatti-juustokastikkeessa.md` | `9c666f416325f459e9aec75335c36bb350b7050a` | `a8e5831c3a968cc4520fc50b700f91ab6a971d2e` |
| #1146 | `sardiinileipa` | `reseptit/valipalat/sardiinileipa.md` | `9c666f416325f459e9aec75335c36bb350b7050a` | `c3848c197e996210a65f4d3ec552fdde7530d07d` |

### Auditoinnin havainnot

- Luettuja reseptitiedostoja: 12/12; kaikki 12 täsmäävät kyseisten PR:ien `list_pr_changed_filenames`-tulokseen.
- Jokaisen tiedoston `recipe_id` ja `servings` luettiin alkuperäisestä blobista. Alkuperäiset neljä ravintokenttää olivat `null` niissä tiedostoissa, joissa ne oli määritelty; kahdessa vanhemmassa raakileessa (#1143 muikunmäti-rieskarullat ja #1144 graavisiika) neljää kenttää ei ollut lainkaan. Tätä puuttumista ei tulkita nollaksi tai hyväksytyksi makroksi.
- Kaikki lähteissä olevat ainesosat ja määrät on sisällytetty yllä olevaan inventaarioon, mukaan lukien #1144 karjalanpiirakoiden 20 g kaulintajauho ja 30 g pintavoiteluvoi, #1143 lohikrokettien tuntematon öljysuihkemäärä, #1144 paprikoiden tuntematon vuoan voiteluöljy ja #1146 sardiinileivän neljä tuntematonta ripaus-/viimeistelymäärää.
- Tilavuus- ja kappalemääriä ei muunnettu massaksi tässä lähdeauditoinnissa. Reseptin annosmäärä on reseptitiedoston ilmoittama tavoite-/annosluku, ei varmennettu toteutunut saanto.
- Tämä on **C3:n itse tekemä lähdeblob-vertailu**, ei riippumaton C2-PASS. C2 voi toistaa rajatun tarkistuksen yllä olevista HEAD/blob-sidoksista. Reseptilähteiden myöhempi muuttuminen mitätöi tämän rivin vain muuttuneelta tiedostolta.


## Täsmä-HEADien ja lähdeblobien auditointi (C3, 8.12.2026)

Chat 3 haki jokaisen alla olevan reseptitiedoston GitHubista kyseisen PR:n tarkistetulla HEADilla, luki ainesosaluettelon kokonaan ja vertasi nimiä, määriä, yksiköitä, annosmäärää ja avoimia null-kohtia tämän dokumentin vastaavaan inventaarioriviin.

| PR | recipe_id | Lähdetiedosto | PR HEAD | Tiedoston blob-SHA |
| --- | --- | --- | --- | --- |
| #1143 | muikunmati-rieskarullat | reseptit/alkuruoat/muikunmati-rieskarullat.md | de272f5c577fcf4961be71a511e95c5540a28712 | b3f9e4df41560d258677947dbdbbaafe681c199f |
| #1143 | simit-seesamirinkelit | reseptit/leivonnaiset/simit-seesamirinkelit.md | de272f5c577fcf4961be71a511e95c5540a28712 | 0bb41d705622e33a249647aaed4472da67505ae4 |
| #1143 | rapeat-lohikroketit-airfryerissa | reseptit/paaruoat/rapeat-lohikroketit-airfryerissa.md | de272f5c577fcf4961be71a511e95c5540a28712 | 18fbf5ff2120ec15fc823dbd11308d883a8cf390 |
| #1143 | rapeat-tofutikut-seesamidipilla | reseptit/valipalat/rapeat-tofutikut-seesamidipilla.md | de272f5c577fcf4961be71a511e95c5540a28712 | 09a54f20968e06dcf2a58a440aa2f002652cdd67 |
| #1144 | graavisiika-tillilla | reseptit/alkuruoat/graavisiika-tillilla.md | 3d64f88d7b8baeed94c72859ba70bce78fc4c50d | 3d26ab88755d4baac9d0d886cfe18f7f8d73f8c0 |
| #1144 | ohut-raejuustoleipa | reseptit/leivonnaiset/ohut-raejuustoleipa.md | 3d64f88d7b8baeed94c72859ba70bce78fc4c50d | 641246ec974662a780f1f994f6031eb0f59d4e69 |
| #1144 | lohi-katkaraputaytteiset-paprikat | reseptit/paaruoat/lohi-katkaraputaytteiset-paprikat.md | 3d64f88d7b8baeed94c72859ba70bce78fc4c50d | e7c4905eb3f6e3b17b867d687096b518d130bd43 |
| #1144 | karjalanpiirakat-riisipuurolla | reseptit/raakileet/karjalanpiirakat-riisipuurolla.md | 3d64f88d7b8baeed94c72859ba70bce78fc4c50d | 3f4e7ad00b8c597936ed151824e5506643af3627 |
| #1146 | cantuccini-mantelikorput | reseptit/leivonnaiset/cantuccini-mantelikorput.md | 9c666f416325f459e9aec75335c36bb350b7050a | 3cfdf66ccffbf0836c5e2e1deac7eba4e508e60d |
| #1146 | gougeres-juustotuulihatut | reseptit/leivonnaiset/gougeres-juustotuulihatut.md | 9c666f416325f459e9aec75335c36bb350b7050a | d64f39e4356c8d8e3b2591211b34bad856a1de97 |
| #1146 | uuniturska-pinaatti-juustokastikkeessa | reseptit/paaruoat/uuniturska-pinaatti-juustokastikkeessa.md | 9c666f416325f459e9aec75335c36bb350b7050a | a8e5831c3a968cc4520fc50b700f91ab6a971d2e |
| #1146 | sardiinileipa | reseptit/valipalat/sardiinileipa.md | 9c666f416325f459e9aec75335c36bb350b7050a | c3848c197e996210a65f4d3ec552fdde7530d07d |

### Auditoinnin yhteenveto

- 12/12 lähdetiedostoa vastaa kolmen PR:n muuttuneiden tiedostojen listaa; kaikkien 12 recipe_id ja servings luettiin alkuperäisestä blobista.
- Ainesosalista täsmää inventaarioriviin. Erityisesti avoimet null-/ripaus-/maun mukaan -määrät, optional-ainesosat, marinadi/dippi, pintakuorrute, voitelu ja tarjottu seesami pysyivät erillisinä. Yksiköitä ei muunnettu massaksi ilman yksilöityä annospainoa tai reseptin ilmoittamaa massaa.
- Neljä ravintokenttää olivat null niissä kymmenessä tiedostossa, joissa ne oli määritelty. Muikunmäti-rieskarullien ja graavisiian frontmatterissa neljää kenttää ei ollut; puuttuva kenttä ei ole nolla eikä hyväksyntä.
- Kaikkien 12 reseptin servings-arvot luettiin alkuperäisestä blobista: muikunmäti-rieskarullat 8, simit 8, lohikroketit 4, tofutikut 4, graavisiika 8, raejuustoleipä 1, paprikat 3, karjalanpiirakat 24, cantuccini 30, gougères 24, uuniturska 5 ja sardiinileipä 4. Ne ovat lähdetiedoston ilmoittamia annos-/kappaletavoitteita eivätkä todista toteutunutta saantoa.
- Tämä on Chat-3:n oma lähdeblob-auditointi, ei riippumaton C2-PASS. C2 voi varmistaa samat tietueet taulukon HEAD/blob-SHA-sidoksista. Myöhempi muutos PR-lähdetiedostoon edellyttää vain muuttuneen rivin uudelleentarkistusta.
