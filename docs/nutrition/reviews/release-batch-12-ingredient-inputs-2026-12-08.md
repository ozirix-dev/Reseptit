# Julkaisuerän ravinto- ja GK-laskennan lähtötietojen lukitus

Tämä on Chat-3:n **laskennan toteutusaineisto**, ei reseptin julkaisu- tai makrohyväksyntä. Lähteenä ovat 8.12.2026 luetut PR-haarojen reseptiblobit. Kaikki 12 reseptiä ovat Draft/HOLD. Kirjoittaja Chat 3; Chat 1 vastaa reseptihaarojen kirjoituksista ja integraatiosta.

## Laskennan syötteet, jotka voidaan lukita nyt

| PR | recipe_id | Varmennettu reseptiin kirjattu määrä | Ratkaistava muuttuja ennen koko annoksen makroja |
| --- | --- | --- | --- |
| #1143 | muikunmati-rieskarullat | 4 rieskaa, 140 g mätiä, 180 g tuorejuustoa, 90 g smetanaa | Rieskan täsmätuote/paino, mädin ja maitotuotteiden pakkausarvot |
| #1143 | simit-seesamirinkelit | 500 g vehnäjauhoja, 1,25 dl pekmeziä | Pekmezin tiheys/tuotearvo, kuorrutteeseen tarttuva osuus ja seesamin määrä |
| #1143 | rapeat-lohikroketit-airfryerissa | 420 g lohisäilykettä, 1 muna, 1,2 dl korppujauhoja | Lohen valutettu massa, korppujauhon grammapaino ja öljysuihkeen imeytymä |
| #1143 | rapeat-tofutikut-seesamidipilla | 450 g tofua, 1,8 dl täysjyväkorppujauhoja, 0,6 dl pellavansiementä | Tofun ja soijakastikkeen tuotteet, kuorrutteen todellinen käyttö ja dipin osuus |
| #1144 | graavisiika-tillilla | 500 g siikaa, 14 g graavaussokeria | Syötyyn kalaan jäävä sokeri ja suola, tarjoilusaanto |
| #1144 | ohut-raejuustoleipa | 200 g raejuustoa, 2 munaa, parmesaania ripaus | Raejuustotuote, munien syötävä massa, parmesaanin punnittu massa |
| #1144 | lohi-katkaraputaytteiset-paprikat | 3 paprikaa, 225 g lohta, 225 g katkarapuja, 2,4 dl kermaa | Paprikoiden syötävä massa, kerma/juustotuotteet ja täytteen todellinen annosjako |
| #1144 | karjalanpiirakat-riisipuurolla | 200 g puuroriisiä, 800 g täysmaitoa, 210+20 g ruisjauhoja, 70 g vehnäjauhoja | Riisin täsmätuote, kaulintajauhon käyttö, voitelun imeytymä, todellinen saanto |
| #1146 | cantuccini-mantelikorput | 180 g sokeria, 265 g vehnäjauhoja, 110 g manteleita | Valmiiden korppujen kappalemäärä ja syötävä saanto |
| #1146 | gougeres-juustotuulihatut | 70 g vehnäjauhoja, 40 g voita, 90 g Gruyèreä, 2 munaa | Munien syötävä massa, juuston tuote ja annos-/kappalesaanto |
| #1146 | uuniturska-pinaatti-juustokastikkeessa | 800 g turskaa, 4 dl kaurapohjaista sekoitetta, 250 g sulatejuustoa | Kaurasekoitteen ja sulatejuuston täsmäpakkausarvot |
| #1146 | sardiinileipa | 4 leipäviipaletta, 2 sardiinipurkkia, 50 g rasvaseosta | Leipäviipaleiden grammapaino, sardiinien valutettu massa ja tuotearvot |

## Toteutusportti

1. Käytä ainesosien alkuperäisiä grammoja tai täsmällisesti dokumentoitua muunnosta. Älä keksi puuttuvaa punnitusta, tuotetta tai imeytymää.
2. Laske ensin koko syötävän valmistuserän käytettävissä oleva hiilihydraatti; jaa vasta reseptin hyväksytyllä annosmäärällä. Erota kuitu, polyolit ja eurooppalainen hiilihydraattimääritelmä.
3. Älä tulkitse graavaus-/marinointisokeria, dippikastiketta, kuorrutetta tai voitelua kokonaan syödyksi ilman näyttöä.
4. GK:ta ei päätellä hiilihydraattimäärästä yksin. GI-lähteen on vastattava nimenomaista tuotetta ja valmistustapaa. Ei yleistä GI=50-oletusta.
5. Jos syötyä annosta ei voida vahvistaa, pidä reseptin makrot `null` tai poissa skeeman hyväksymällä tavalla; osasummat jäävät laskentatodisteisiin.
6. C1/Grok kirjoittaa omistamiinsa reseptihaaroihin, C2 tekee riippumattoman riskikatselmoinnin ja C1 vastaa integraatiosta. Draft, kuva-/käännös- ja julkaisu-HOLD säilyvät.

## Rakenteen havainto

8.12.2026 tehdyssä 12 reseptin lukutarkistuksessa `muikunmati-rieskarullat` ja `graavisiika-tillilla` eivät sisältäneet neljää eksplisiittistä `null`-makrokenttää; `karjalanpiirakat-riisipuurolla` on raakile ilman tavanomaista `## Lähteet` -otsikkoa. Näitä ei saa automaattisesti luokitella virheiksi ilman skeeman ja raakileiden rakennesopimuksen tarkistusta.

**Ei uusia numeerisia ravintoarvoja tai julkaisuvaltuuksia tässä dokumentissa.**
