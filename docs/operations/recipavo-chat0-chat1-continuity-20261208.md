# Recipavo: väliaikainen Chat 0–1 -jatkuvuusmalli

Päivitetty: 8.12.2026
Tila: HISTORIALLINEN — 2.1.2027 omistajan uusi päätös korvaa tämän tilapäisen mallin uusissa töissä. Katso [ChatGPT/Codex-omistajuus](../rinnakkaisten-chatien-omistajuus.md). Alla säilytetään alkuperäinen päätös ja sen näyttö; ei aktiivinen työnkulku eikä uusi valtuus.
Soveltamisala: Reseptit / Recipavo

## Päätös

Käyttäjän 8.12.2026 päätös: Chat 0 ja Chat 1 ovat väliaikaisesti kaksi aktiivista
toimijaa. Molemmilla on C0–C5-osaamisalueiden valtuudet. Tavoitteena on poistaa
käyttäjän tarve välittää raportteja ja tehtäviä keskustelujen välillä. Tämä
korvaa aiemman pelkkää Chat 0 -koordinaatiota koskevan tilapäisen rajauksen.

Järjestely on voimassa toistaiseksi, kunnes **joko Codex tai Grok saadaan takaisin
aktiiviseen käyttöön**. Silloin palataan aikaisempaan malliin hallitusti;
kirjataan palautuspäätös, keskeneräisten töiden omistajuudet ja täsmärevisiot
ennen tilapäisen metadata-poikkeuksen poistamista.

| Toimija | Valtuudet ja vastuu |
| --- | --- |
| Chat 0 | C0–C5; toteutus, suunnittelu, tutkimus, testaus, koordinointi ja katselmointi silloin kun riippumaton |
| Chat 1 | C0–C5; samat tehtävävaltuudet sekä integraatio- ja julkaisuvastuu |
| Chat 2–5 | Reservi; aktivoidaan todelliseen erikoisosaamis-, kapasiteetti- tai riippumattoman katselmoinnin tarpeeseen |
| Codex ja Grok | Tauolla; nykyiset työt säilyvät eikä uusia tehtäviä anneta tauon aikana |

## Työn suoritus

- Nimeä tehtäväkohtaisesti todellinen omistaja ja yksi kirjoittaja. Valtuuksien
  laajennus ei itsessään siirrä olemassa olevien PR:ien tai haarojen omistajuutta.
- Chat 0 ja Chat 1 voivat vaihtaa toteuttajan ja katselmoijan tehtäviä.
  Jos molemmat ovat osallistuneet saman muutoksen toteutukseen, käytä reservistä
  pätevää riippumatonta katselmoijaa. Oma työ ei ole riippumaton katselmus.
- GitHubin olemassa oleva PR/issue on yhteinen työjono ja näyttö. Kirjaa
  tarkka HEAD, tulos ja seuraava toimi. Älä teetä Kenkurulla copy/paste-välitystä.
  PR-kommentti ei itsestään käynnistä toista keskustelua; vastaanottoa tai
  suoritusta ei väitetä ilman näyttöä.
- Chat 1 tekee normaalit integraatio-, Ready-, merge- ja julkaisupäätökset.
  Yksi integraatio kerrallaan. Vaaditut CI-, riippumattomuus-, ravinto/GK-,
  lähde-, F25-, käännös-, turvallisuus- ja julkaisuportit pysyvät.
- Repo Guardin tilapäistä keskeytystä sovelletaan vain nykyisen mainin
  nimenomaisen omistajapäätöksen puitteissa. Ei väitettä Repo Guard PASSista
  ilman todellista PASS-tulosta.
- Chat 0:n omassa PR:ssä käytä yhtäpitäviä merkintöjä `[Chat 0]`,
  `Työn omistaja: Chat 0`, `chat0/`. Chat 1:n omistamassa PR:ssä Chat 0
  voidaan merkitä erilliseksi delegoiduksi kirjoittajaksi. Metadata-CI
  tarkistaa vain merkinnät; se ei myönnä valtuuksia.
- Älä kirjoita muiden omistajien tai tauolla olevien toimijoiden haaroihin
  ilman sovittua siirtoa. Legacy on read-only. Ei reset/clean-toimia,
  worktreejen poistamista tai haaran vaihtoa pelkän roolimuutoksen vuoksi.

## Tilannekuva 8.12.2026 – ei pysyvä ohje

Tässä vaiheessa #1157 kirjaa mallin ja #1158:n Chat 0:n npm EPERM -työ on
Draft/HOLD. #1158:n metadata-CI ei nykyisessä mainissa tunnista Chat 0:aa;
tämän PR:n katselmoitu metadata-muutos ratkaisee ristiriidan vasta integroinnin
jälkeen. #1158:n turvallisuus- ja Windows-testien portit ovat erillisiä.

#1150–#1156, #1143–#1146 ja #1131–#1133 säilyttävät omat nykyiset omistajansa.
Niiden aiemmat PASS/HOLD-tiedot eivät ole automaattisesti uuden HEADin näyttöä.
Tarkista aina nykyinen GitHub HEAD, CI, PR-kommentit ja riippuvuudet ennen
toteutus-, integraatio- tai julkaisupäätöstä. Deploy 17 ei käynnisty tästä
merkinnästä.

Paikalliset työasemahavainnot ovat käyttäjän 8.12. PowerShell-tulosteita:
Legacy-klooni on historiallinen lukukopio ja Active on erillinen worktree-repo.
Active-kloonin paikallinen main synkronoitiin erillisellä fast-forward-ref-
päivityksellä revisioon `f99f4235a6b0d2e9e19fa096d5d7bcb641f33619`; työpuuta
tai Grokin haaroja ei muutettu. Tarkista työaseman nykytila erikseen ennen
paikallisia toimia. Alkuperäinen tarkempi aikaleimattu inventaario on tämän
PR:n aiemmassa commitissa `c0ee538150d6215e06c7977f401ec76a4dd382e2`.

## Käyttöönotto ja paluu

1. Katselmoi tämä normatiivinen muutos riippumattomasti ja tarkista täsmä-HEADin CI.
2. Chat 1 integroi hyväksytyn version. Älä pidä Draftin sisältöä main-ohjeena.
3. Tarkista #1158:n metadata ja muut portit uuden mainin perusteella.
4. Kun Codex tai Grok palaa käyttöön, kirjaa palautus ja sovita avoimet Chat 0
   -työt; kytke tilapäinen Chat 0 -metadata pois katselmoidulla muutoksella.
   Säilytä työn historia ja nykyisten haarojen omistajuudet.
