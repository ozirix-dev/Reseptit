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
