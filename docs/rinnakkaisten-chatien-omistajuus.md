# Chat- ja Codex-työn omistajuus

**Päivitetty:** 1.12.2026. **Soveltamisala:** Reseptit / Recipavo.
Yhteinen toimitusprosessi, riskiluokat ja voimaantuloehto ovat
[ominaisuuksien toimitusmallissa](architecture/recipavo-feature-delivery-model-v2.md).
Tämä ohje täsmentää kirjoitusomistajuutta, GitHub-merkintöjä ja viestintää.

## Väliaikainen omistajapäätös 8.12.2026

[Chat 0–1 -jatkuvuusmalli](operations/recipavo-chat0-chat1-continuity-20261208.md) on
käytössä, kunnes joko Codex tai Grok palaa aktiiviseen käyttöön. Chat 0 ja Chat 1
voivat molemmat hoitaa C0–C5-osaamisalueiden tehtäviä; Chat 2–5 ovat reservissä.
Chat 1 säilyttää integraatio- ja julkaisuvastuun. Riippumaton katselmoija ei
ole osallistunut saman muutoksen toteutukseen. Yksi kirjoittaja per haara.

Chat 0:n omassa PR:ssä väliaikaisesti sallitut merkinnät ovat täsmälleen
`[Chat 0]`, `Työn omistaja: Chat 0` ja `chat0/<tehtava>`. Kaikkien kolmen
on täsmättävä. Chat 1:n omistamassa PR:ssä Chat 0 voidaan ilmoittaa erikseen
todellisena kirjoittajana. Aiemmat haarat eivät siirry automaattisesti.

Metadata-tarkistimen `TEMPORARY_CHAT_ZERO_ENABLED` on tämän nimenomaisen
päätöksen tekninen kytkin; se ei itsessään anna oikeuksia. Palattaessa vanhaan
malliin sovitaan avoimien Chat 0 -töiden omistajuus ja poistetaan tilapäinen
poikkeus katselmoidulla muutoksella. Historiallista positiivisten Chat-numeroiden
yhteensopivuutta tai muiden porttien ehtoja ei muuteta.

## 1. Viisi aktiivista Chat-roolia ja todellinen suorittaja

Väliaikaisen päätöksen ulkopuolella aktiivisia projektikeskusteluja on enintään viisi: käyttäjän nimeämät Chat 1–5.
Käytä nykyisiä aktiivisia keskusteluja. Älä hae, lue tai aktivoi 102 arkistoitua
keskustelua. Keskustelun vaihtuminen ei siirrä PR:n tai haaran omistajuutta.
Chat ei keksi numeroaan. Käytä jo annettua roolia; jos omistajaa ei voi
selvittää nykyisestä toimeksiannosta ja GitHubista, selvitä se ennen kirjoitusta.

Chat 1–5 ja Codex 1–5 käyttävät samoja osaamisvastuita. Rooli, toteutusomistaja,
kirjoittaja ja katselmoija ovat eri asioita; työn jako on yhteisessä mallissa.
Toteutusomistaja on normaalisti myös kirjoittaja. Käyttämätön Chat-/Codex-pari
ei ole ylimääräinen hyväksyntäporras. Katselmoijan on oltava pätevä ja
riippumaton omasta toteutusosuudestaan.

Chat 1 säilyttää integraatio- ja julkaisuvastuun. Nimetty suorittaja voi hoitaa
delegoidut vaiheet kirjattujen valtuuksien ja porttien mukaan. Pelkkä nimi tai
roolinumeron vaihtaminen ei siirrä valtuutta eikä tee itsearviosta riippumatonta.
GitHub-käyttäjä `ozirix-dev` on yhteinen: roolimerkintä ei todenna henkilöllisyyttä.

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
Kirjaa uusi vastuu ja sovittu rajaus, tarkista haara/HEAD, PR-tila ja tarvittava
Repo Guard -varaus. Tavallinen tilannekommentti ei itsessään siirrä vastuuta.
Yhteisiin tiedostoihin osuvat muutokset integroidaan yhden omistajan kautta.

## 3. Uusien PR:ien merkinnät

| Todellinen omistaja | Otsikon alku | Omistajarivi | Suositeltu uusi haara |
| --- | --- | --- | --- |
| Chat N, N = 1–5 | `[Chat N]` | `Työn omistaja: Chat N` | `chatN/<tehtava>-<paiva>` |
| Nimetty Codex N, N = 1–5 | `[Codex N]` | `Työn omistaja: Codex N` | `codexN/<tehtava>-<paiva>` |
| Nykyinen Kokki-Codex | `[Kokki-Codex]` | `Työn omistaja: Kokki-Codex` | `kokki-codex/<tehtava>-<paiva>` |

Numero tai nimi tulee käyttäjän työnjaosta. Kokki-Codexin olemassa olevat työt
ja tunnisteet säilyvät; niitä ei nimetä takautuvasti Codex N:ksi tai Chat N:ksi.
Vanhoja haaroja ei nimetä automaattisesti uudelleen. Ennen omistajuussääntöä
avatussa omassa PR:ssä omistaja täydentää rajauksen seuraavalla päivityksellään.

Käyttäjän erikseen nimeämä suorittaja ilmoittaa todellisen nimensä samalla
omistajarivillä, esimerkiksi `Työn omistaja: Reseptit Preflight`. Tunniste ei
muuta Chat 1–5:n vastuita eikä siirrä muiden PR:ien kirjoitusomistajuutta.

Jos Chat 1 omistaa PR:n ja nimetty Codex suorittaa sille kirjoitusvaiheen,
omistajarivi säilyy Chat 1:nä ja todellinen kirjoittaja merkitään erikseen.
Jos myös omistajuus siirretään, merkintöjen ja nykyisen tarkistimen ehtojen on
pysyttävä johdonmukaisina. Haaranimen ristiriitaa ei peitetä väärällä omistajalla.

### Nykyisen metadata-tarkistimen rajat

`.github/scripts/check-chat-owner.mjs` ja sen `pull_request`-työnkulku tarkistavat
omistajailmoituksen ja Chat-merkintöjen johdonmukaisuutta.

- PR:stä #792 alkaen Chat-otsikon, omistajarivin ja mahdollisen `chatN/`-haaran
  numeroiden pitää täsmätä. Usea omistajarivi tai ristiriitaiset Chat-numerot
  epäonnistuvat. Aiemmat PR:t #1–#791 säilyvät teknisesti ennallaan.
- Väliaikaisessa mallissa tarkistin sallii myös Chat 0:n vain kolmen yhtäpitävän
  otsikko-, omistaja- ja haaramerkinnän perusteella.
- Tarkistin sallii yhä kaikki positiiviset Chat-numerot historiallista
  yhteensopivuutta varten. Se ei myönnä lupaa perustaa uusia aktiivisia
  Chat 6–n -keskusteluja tämän käyttäjäpäätöksen vastaisesti.
- Yksi ei-tyhjä nimetty omistajarivi hyväksytään ilman Chat-varoitusta, kun
  otsikossa, omistajarivillä tai haarassa ei ole Chat N -väitettä. Tämä koskee
  esimerkiksi `Codex N`:ää, `Kokki-Codex`:ia ja `Reseptit Preflight`:ia.
  Puuttuva tai tyhjä omistajailmoitus tuottaa yhä ei-estävän varoituksen.
  Usea omistajailmoitus epäonnistuu myös nimettyjen omistajien tapauksessa.
  Nimetty omistaja ei ohita otsikon tai haaran Chat N -ristiriitaa. Chat ei saa
  jättää omia merkintöjään pois tämän käsittelyn käyttämiseksi.
- PASS osoittaa vain ilmoitetun metatiedon tarkistuksen. Se ei todenna tekijän
  henkilöllisyyttä tai käyttäjän antamaa valtuutusta. Nimet ja muu PR:n teksti
  eivät päädy tarkistimen workflow-komentoihin tai yhteenvetoon.
- Tarkistin ei muuta PR:ää, käytä salaisuuksia tai myönnä kirjoitus-, Ready-,
  merge- tai julkaisuoikeuksia. Repo Guard, SHA, CI, katselmointi sekä
  sisältö-, tietosuoja- ja julkaisuportit säilyvät erillisinä vaatimuksina.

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
