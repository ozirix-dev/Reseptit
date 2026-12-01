# Oma reseptikirja – löydettävyys ja seuraavat UX-havainnot

Päiväys: 1.12.2026
Tila: Chat 5:n UX-suunnitelma, ei vielä toteutuspäätös
Lähtö-main: c471c763f7ec5e589a8e459b94f667af5b4e8ef0

## Havainto

Käyttäjän toimittamassa paikallisen Recipavon kuvakaappauksessa (127.0.0.1:4173) **Oma reseptikirja** on etusivun footerissa tietosuoja- ja palautelinkkien vieressä. Kuvassa näkyy myös linkki "Selaa kaikkia reseptejä (559)". Tämä on kuvakaappaukseen perustuva havainto, ei toiminnallinen Playwright-testi tai väite tuotantosivun nykyisestä tilasta.

Keskeisen henkilökohtaisen toiminnon löytäminen edellyttää nyt sivun alaosaan päätymistä. Käyttäjä pyysi kirjaamaan parannuksen ja avaamaan PR:n sekä pohtimaan muitakin UI-asioita.

## Ensisijainen ehdotus: reseptikirjan näkyvä navigointi

1. Lisää tekstillinen **Oma reseptikirja** -linkki pääasialliseen ylänavigaatioon, mieluiten kirjanmerkki- tai kirjakuvakkeen kanssa. Kuvake ei korvaa näkyvää nimeä.
2. Näytä sama toiminto mobiilinavigaatiossa. Varmista 320 px leveys, 200 % zoom, näppäimistö, fokusjärjestys ja ruudunlukijan nimi.
3. Säilytä footer-linkki toissijaisena reittinä. Vältä turhia saman toiminnon kopioita aivan vierekkäin.
4. Näytä kirjautumattomalle käyttäjälle selkeä kirjautumis- tai käyttöönotto-ohje. Älä esitä suljettua pilottia yleisesti käytössä olevana.
5. Jos käyttäjä on kirjautunut, vie linkki suoraan omaan kokoelmaan; säilytä paluureitti selaamiseen.
6. Varmista navigoinnin semantiikka, aktiivisen sijainnin ilmaisu ja että tallentamattomat muutokset eivät katoa huomaamatta siirryttäessä.
7. Käytä olemassa olevaa reittiä ja käyttöoikeusmallia. Älä muuta tietokantaoikeuksia, Supabase-asetuksia tai julkaisulippuja tämän UX-työn perusteella.

## Avoimet UI-aiheet yhteistä pohdintaa varten

Nämä eivät ole vielä hyväksyttyjä muutoksia eikä niiden toteutus kuulu tähän dokumentti-PR:ään.

| Aihe | Kysymys käyttäjän kannalta | Ehdotettu tarkistus |
| --- | --- | --- |
| Etusivun ensimmäinen näkymä | Näkyvätkö haku, reseptit ja oma kokoelma ymmärrettävässä järjestyksessä? | Desktop/mobiili, 200 % zoom |
| Haku ja suodattimet | Onko aktiivinen suodatus ja tulosten määrä selvä? | Nollatulokset, suodattimien nollaus, näppäimistö |
| Reseptikortit | Erottuvatko ruokavaliomerkinnät, aika ja reseptin nimi? | Korttien semantiikka, tekstit ja pitkä nimi |
| Reseptikirjan tyhjä tila | Ymmärtääkö ensikäyttäjä, miten ensimmäinen oma resepti lisätään? | Ensimmäinen käyttö, toimintakehote |
| Tallennus ja virheet | Näkeekö käyttäjä, tallentuiko resepti varmasti? | Epävarma tallennus, uusi yritys, fokus ja palaute |
| Omat vs. julkiset reseptit | Erottuvatko henkilökohtaiset reseptit julkaistuista? | Otsikointi ja tietosuojan ymmärrettävyys |
| Kielivalinta | Pysyykö sijainti ja toiminto ymmärrettävänä FI/EN/SV/TH? | Linkin nimi, reitti ja kielenvaihto |
| Mobiilinavigaatio | Löytyvätkö tärkeimmät toiminnot ilman footerin etsimistä? | Kapea näyttö, valikon avaus/sulku ja fokus |

## Ensimmäisen toteutus-PR:n hyväksymisraja

- Pää- ja mobiilinavigaation reseptikirjalinkit ovat näkyvissä ja toimivat olemassa olevalla reitillä.
- Footer-linkki säilyy, mutta käyttäjälle ei synny epäselviä päällekkäisiä navigaatiokohtia.
- Kirjautumaton, oikeutettu ja pilotin ulkopuolinen käyttäjä saavat oikean, ymmärrettävän näkymän.
- Näppäimistö, ruudunlukijan nimi, fokus ja 200 % zoom tarkistetaan muuttuneissa poluissa.
- Virhepolussa käyttäjä pystyy palaamaan tai yrittämään uudelleen turvallisesti.
- Muuttuneen polun toiminta tarkistetaan oikealla paikallisella käyttöliittymällä; kuvakaappaus yksin ei riitä PASSiksi.
- Ei uusia laajoja testikierroksia ilman muuttunutta riskiä; olemassa oleva kelvollinen näyttö käytetään uudelleen.

## Omistajuus ja rajaus

Tämä on Chat 5:n omistama, yhden tiedoston suunnitelma-Draft. Se ei sisällä sovelluskoodia, UI-komponentteja, käännöksiä, Supabase-migraatioita eikä julkaisua. Muiden avoimien PR:ien kirjoitusomistajuutta ei siirretä. Chat 1 säilyttää integraatiovastuun; varsinainen toteutus voidaan osoittaa sovitulle yhdelle kirjoittajalle erillisellä päätöksellä.

Toteutusta ei aloiteta ennen kuin reseptikirjan pilotin tämänhetkinen saatavuus, olemassa oleva navigaatio ja reitti on tarkistettu. Muut yllä luetellut UI-aiheet priorisoidaan käyttäjän kanssa ennen toteutusta.

## Chat 5:n oma rajattu UI-katselmus 1.12.2026

Aineisto: käyttäjän lähettämä paikallisen etusivun alareunan kuvakaappaus sekä Browser-liitännällä luetut avoimet välilehdet:

- Paikallinen etusivu: http://127.0.0.1:4173/
- Tuotannon hakutulos: https://www.recipavo.com/?q=munat
- Tuotannon reseptisivu: https://www.recipavo.com/cajun-taytetyt-kananmunat/

Menetelmä: sivujen tekstin ja semanttisen sisällön luku, ei napsautus-, mobiili-, ruudunlukija- tai Playwright-vuorovaikutustesti. Havaintojen varmuus erotetaan seuraavassa. Tuotannon sivu ja paikallinen sivu eivät välttämättä vastaa samaa commitia.

| Tärkeys | Havainto | Näyttö / rajaus | Ehdotettu toimi |
| --- | --- | --- | --- |
| P1 | Oma reseptikirja löytyy paikallisen etusivun footerista | Käyttäjän kuvakaappaus ja paikallisen sivun sisältö; ei tuotannon aktivointinäyttöä | Pää- ja mobiilinavigaation tekstilinkki, nykyinen footer-linkki säilyy; varmista pilottitilat |
| P1 – tarkistettava | Cajun-reseptin luettavassa sisältöpuussa esiintyy kahteen kertaan pitkä raaka-ainekohtainen GK-puutelista ja toistuvia ravintoarvo-otsikoita | Tuotantosivun Browser-tekstiluku; piilotettuja tai eri käyttötilojen DOM-solmuja ei voi erottaa tästä | Tarkista visuaalinen näyttö ja saavutettavuuspuu. Jos käyttäjälle toistuu, näytä yksi tiivis yhteenveto ja avattavat perustelut, säilytä todellinen puuttuvan arvon merkitys |
| P2 | Hakunäkymän suodatinjoukko on laaja: kategoria, ruokavalio, gluteeniton, aika, ruokakulttuuri, pääraaka-aine ja GK | Paikallisen ja tuotannon tekstisisältö; todellista pienen näytön tilankäyttöä ei testattu | Pidä perussuodattimet helposti saatavilla, lisärajaukset hallitusti avattavina; älä poista nykyisiä valintoja |
| P2 | Reseptikortin 515 min / Helppo -yhdistelmä (bindaetteok) voi tuntua ristiriitaiselta ilman aktiivisen ja passiivisen ajan eroa | Paikallisen etusivun korttiteksti; ei vahvistettua aikalaskennan virhettä | Selvitä ajan merkitys ja esitä tarvittaessa aktiivinen valmistus sekä odotus/liotus erikseen |
| P2 | Reseptisivulla on paljon aines-, ravinto- ja GK-tietoa | Tuotannon Cajun-sivun sisältöpuu | Säilytä Ainekset ja Valmistus ensisijaisina; tee pitkästä taustaselityksestä toissijainen, mutta saavutettava |
| P3 | Paikallisen ja tuotannon etusivun bränditeksti eroaa: paikallinen Reseptit / Selkeitä reseptejä arkeen, tuotanto Recipavo / Reseptejä joka päivään | Kahden avoimen välilehden tekstisisältö; versiot voivat poiketa | Tarkista onko ero tarkoituksellinen ennen yhdenmukaistamista |

### Säilytettävät hyvät ratkaisut

Tuotannon hakunäkymässä hakusanalla `munat` näkyi 19 tulosta, erillinen haun tyhjennys, kaikkien suodattimien tyhjennys ja poistettava aktiivisen hakurajauksen merkintä. Nämä ovat hyviä löydettävyyden ja palautumisen rakennusosia, eikä niitä pidä poistaa ulkoasua tiivistettäessä. Cajun-reseptillä on näkyvään sisältöön kirjattu valmistusohjeeseen siirtyminen, tulostus, virheilmoitus sekä annosmäärän säätö. Niiden toimintaa ei tällä lukutarkistuksella vahvistettu.

### Ehdotettu järjestys ja hyväksyntäraja

1. Toteuta reseptikirjan löydettävyys omana pienenä muutoksenaan vasta kun pilottireitti ja näkyvyys ovat selvillä.
2. Varmista GK/ravintotekstin mahdollinen toisto yhdellä rajatulla visuaalisella ja saavutettavuustarkistuksella; korjaa vain vahvistettu käyttäjälle näkyvä ongelma.
3. Arvioi hakusuodattimien pienen näytön tilankäyttö ja aikatietojen selkeys seuraavassa sopivassa UI-toimituksessa.

Näitä havaintoja ei nimetä tuotannon regressioiksi ilman tarvittavaa toiminnallista näyttöä. Ei uusia PR:iä eikä muiden haarojen kirjoituksia näiden kirjaamiseksi.

## Suodattimien visuaalinen UX-arvio – käyttäjän kuvakaappaus 1.12.2026 klo 17.26

Lähde: paikallisen etusivun `http://127.0.0.1:4173/` käyttäjän toimittama noin 1535 × 959 px kuvakaappaus. Ei vuorovaikutustesti eikä vahvistus mobiilin toiminnasta.

**Hyvää:** hakukenttä on ensimmäinen ja leveä, kategoria ja ruokavalio näkyvät heti, gluteeniton on ymmärrettävä, lisäsuodattimet muodostavat oman ryhmän ja tulosmäärä (559) on selkeä.

**P1 – tilankäyttö:** kuvassa lisäsuodattimet ovat auki ja suodatinpaneeli vie suurimman osan ensimmäisestä näkymästä; reseptikorteista näkyy vasta kuvien yläosa. Kokeile oletuksena suljettua lisäsuodatinryhmää ja tiiviimpiä välejä. Älä sulje käyttäjän juuri avaamaa ryhmää automaattisesti haun päivittyessä. Jos lisäsuodattimia on valittu, näytä aktiivinen määrä tai nimet myös suljettuna.

**P2 – ryhmittely:** gluteeniton-valinnan oma väljä rivi lisää paneelin korkeutta. Kokeile kompaktia perussuodatinryhmää niin, että valintaruudun nimi, osuma-alue ja saavutettavuus säilyvät.

**P2 – sanasto:** `Alkuperäisen reseptin GK / annos` on täsmällinen mutta pitkä. Lyhyempi näkyvä nimi (esim. `GK / annos`) voi helpottaa silmäilyä vain, jos alkuperäiseen reseptiin viittaava merkitys selitetään samassa yhteydessä. Älä anna ymmärtää, että GK päivittyy automaattisesti annosmuuntimen mukana.

**P2 – suodattimien tila:** näytä aktiiviset lisärajaukset myös suljetun ryhmän ulkopuolella, esimerkiksi poistettavina rajausmerkkeinä. Säilytä tuotannossa jo havaittu haun ja suodattimien nollaus, mutta älä näytä tarpeettomia nollauksia ilman aktiivisia valintoja.

**Toteutuksen hyväksyntä:** vertaa alkuperäistä ja tiivistettyä näkymää työpöydällä sekä 320 px ja 200 % zoomilla; tarkista näppäimistö, avaa/sulje, fokus, aktiiviset rajaukset, nollaus ja tulosmäärän päivittyminen. Ei muutoksia hakulogiikkaan ilman erillistä havaittua virhettä. Näitä pidetään ehdotuksina, kunnes käyttäjä hyväksyy toteutusrajauksen.

## Vertailuhavainto: lisäsuodattimet suljettuina (kuvakaappaus 1.12.2026 klo 17.27)

Käyttäjän seuraavassa paikallisen sivun kuvakaappauksessa `127.0.0.1:4173` lisäsuodattimet ovat suljettuina. Ensimmäisen näkymän alareunassa näkyy nyt selvästi kolmen reseptikortin kuvia, kun edellisessä avoimessa tilassa näkyi lähinnä niiden yläreuna. Hakukenttä, kategoria, ruokavalio, gluteeniton ja tulosten määrä (559) säilyvät löydettävinä.

**Arvio:** suljettu tila on työpöydällä parempi ensivaikutelma ja riittävän selkeä. Ei tarvetta suurelle asetteluremontille. Aiemman P1-tilankäyttöhavainnon suositeltu asettelu on siis kuvassa jo olemassa; älä tee uutta koodimuutosta vain saman ulkoasun aikaansaamiseksi. Kuvista ei selviä, mikä tila avautuu ensimmäisellä latauksella tai muistetaanko käyttäjän valinta.

**Pieni jatkotarkistus, ei uusi laaja projekti:** varmista oletustila ja valinnan säilyminen, aktiivisen piilotetun rajauksen näkyvyys suljettuna sekä näppäimistö- ja mobiilikäyttö. Pidä reseptikirjan näkyvä navigointi erillisenä tärkeämpänä parannuksena. Tämä on visuaalinen arvio, ei Playwright-PASS.
