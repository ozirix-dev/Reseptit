# ChatGPT- ja Codex-työn omistajuus

**Päivitetty:** 2.1.2027. **Soveltamisala:** Reseptit / Recipavo.
Yhteinen toimitusprosessi ja riskiluokat ovat
[ominaisuuksien toimitusmallissa](architecture/recipavo-feature-delivery-model-v2.md).

## 1. Kaksi toimijaa – ei numerointia

Omistajan päätös 2.1.2027: uudet työt tunnistetaan nimillä **ChatGPT** ja
**Codex** ilman numeroita. Tämä korvaa numeroidut roolit ja
[väliaikaisen jatkuvuusmallin](operations/recipavo-chat0-chat1-continuity-20261208.md).
ChatGPT suunnittelee, tutkii, tuottaa sisältöä, koordinoi ja katselmoi
riippumattomasti. Codex toteuttaa ensisijaisesti tekniikan, testit ja korjaukset.
Tehtäviä voi jakaa toisin, jos rajaus ja valtuudet sen sallivat.

ChatGPT koordinoi yhtä main-integraatiota kerrallaan. Codex voi suorittaa
valtuutetut tekniset vaiheet. Omistaja päättää edelleen Masterin ja projektin
vaatimista hyväksynnöistä. Nimi, keskustelun vaihtuminen tai omistajuusrivi ei
itsessään anna oikeuksia, siirrä vastuuta eikä tee omaa työtä riippumattomaksi.
Todellinen työvuoro yksilöidään tehtävän, ympäristön, PR:n, haaran ja rajauksen
perusteella, ei numerolla. Arkistoituja keskusteluja ei aktivoida.

## 2. Yksi kirjoittaja ja ajantasainen PR-kuvaus

1. Varmista tarkoitettu repo, nykyinen main, avoimet PR:t ja muuttuvien polkujen
   omistajat ennen kirjoittamista. Tunnista päällekkäisyydet ja riippuvuudet.
2. Käytä omaa haaraa. Tarkista sen etä-HEAD ja PR-vaihe ennen kirjoitusta.
   Odottamaton muutos tai epäselvä omistajuus keskeyttää kyseisen haaran
   kirjoitukset. Säilytä oma työ ja sovi yksi kirjoittaja; älä force-pushaa.
3. Kirjaa todellinen omistaja, tarvittaessa erillinen kirjoittaja, haara,
   rajaus ja näyttö samaan PR-kuvaukseen. Käytä [PR-pohjaa](../.github/pull_request_template.md)
   tarpeen mukaan. API:n kautta luotaessa tekijä täyttää tiedot itse.
4. Muut toimittavat katselmointinsa tai täsmärevisioon sidotun muutosehdotuksen
   omistajalle. Oikeus lukea toisen työtä ei ole oikeus kirjoittaa siihen.
5. Päivitä todellinen toimitusvaihe ja seuraava toimi. Alkuperäisten arvioiden
   ja testien revisiot säilyvät niiden viitteissä; vanha PASS ei ole uuden
   HEADin CI-tulos.

Omistajan tai kirjoittajan siirrossa edellinen kirjoittaja lopettaa ensin.
Kirjaa uusi vastuu ja sovittu rajaus, tarkista haara/HEAD, PR-tila ja yhden kirjoittajan
omistajuus. Tavallinen tilannekommentti ei itsessään siirrä vastuuta.
Yhteisiin tiedostoihin osuvat muutokset integroidaan yhden omistajan kautta.

## 3. Uusien PR:ien merkinnät

| Omistaja | Otsikon alku | Omistajarivi | Suositeltu uusi haara |
| --- | --- | --- | --- |
| ChatGPT | `[ChatGPT]` | `Työn omistaja: ChatGPT` | `chatgpt/<tehtava>-<paiva>` |
| Codex | `[Codex]` | `Työn omistaja: Codex` | `codex/<tehtava>-<paiva>` |

Kirjaa tarvittaessa erillinen todellinen kirjoittaja ja tehtäväkohtainen
työvuoro. Aiemmat numeroidut ja Kokki-Codex-merkinnät, PR:t, avoimet
työt, haarat ja todistusaineistot säilyvät sellaisinaan. Ei automaattista
uudelleennimeämistä tai vastuunsiirtoa. Uutta numeroitua tunnistetta ei pyydetä.

### Nykyisen metadata-tarkistimen rajat

`.github/scripts/check-chat-owner.mjs` hyväksyy nimet ChatGPT ja Codex
yksittäisinä nimettyinä omistajina. Vanhojen numeroitujen ja väliaikaisen
Chat 0 -mallin tekniset tarkistukset säilyvät historiallista yhteensopivuutta
varten; ne eivät ole uuden työn valtuus tai käytössä oleva roolimalli.
PR:stä #792 alkaen numeroidun vanhan Chat-otsikon, omistajarivin ja mahdollisen
chatN-haaran täytyy edelleen täsmätä. #1–#791 ovat ennallaan.

Tarkistin torjuu useat omistajailmoitukset ja vanhojen Chat-väitteiden
ristiriidat; puuttuva tai tyhjä ilmoitus tuottaa entiseen tapaan varoituksen.
Uusien nimien, otsikoiden ja haarojen vastaavuus tarkistetaan PR:n
esitarkastuksessa ja riippumattomassa katselmoinnissa. Tarkistin ei todenna
tekijän henkilöllisyyttä eikä myönnä kirjoitus-, Ready-, merge- tai
julkaisuvaltuutta. Kaikki nykyiset portit säilyvät.

## 4. Viestintä ja työn jatkaminen

GitHubin PR-kuvaus tai olemassa oleva issue on ajantasainen työtilanne.
ReportHub voi säilyttää sitä täydentävän kontekstin ja lähdeviitteet.
Aktivoituva toimija lukee oman tehtävänsä, nykyisen revision ja päätökset
GitHubista. PR:n päivitys ei automaattisesti käynnistä toista keskustelua.

Saatavilla olevaa, käyttäjän valtuuttamaa viestikanavaa voidaan käyttää
ilmoittamiseen. Tarkista oikea projekti, rooli ja aktiivinen keskustelutunniste
ennen lähetystä sekä viestin näkyminen sen jälkeen. Epäselvän vastauksen
jälkeen etsi sama viesti ennen uutta lähetystä. Merkitse toimittamatta tai
todentamatta jäänyt lähetys sellaiseksi. Vastaanottokuittaus ei itsessään ole
sisältökatselmointi tai uusi pakollinen hyväksyntäporras.

Viesti kertoo tehtävän, alkuperäisen PR-/näyttölinkin ja odotetun toimen.
Älä kopioi samaa raporttia erillisiksi luovutus- ja paluukuittausketjuiksi.
Kun alkuperä tai vastaanotto todella tarvitsee todentamista, säilytä sen
viite; toisen raportoimaa näyttöä ei nimetä omaksi varmennukseksi.

`#CODEX`-alkuinen viesti on asiayhteydestään tulkittavaa työliikennettä.
Se ei ole automaattinen käsky käynnistää työtä tai laatia uutta toimeksiantoa.
Keskeneräiseksi ilmoitettua työtä käsitellään keskeneräisenä.
