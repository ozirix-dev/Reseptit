# Recipavo: Chat 0–1 -toimintamalli Grokin tauon ajaksi

Päivitetty: 8.12.2026
Tila: väliaikainen toimintatapa käyttäjän päätöksellä
Soveltamisala: Reseptit / Recipavo -projektin aktiivinen työ

## Päätös ja tavoite

Käyttäjän päätöksellä Recipavon työ jatkuu väliaikaisesti Chat 0:n ja Chat 1:n työparina Grokin ollessa tauolla. Tavoite on jatkaa kohti Deploy 17:ää ilman rinnakkaista tai päällekkäistä toteutusta.

Tämä merkintä selventää työnjakoa. Se ei perusta kuudetta aktiivista projektikeskustelua, muuta Chat 1:n integraatio- ja julkaisuvastuuta, siirrä olemassa olevien PR:ien tai haarojen omistajuutta eikä muuta katselmointi-, CI-, tietoturva- tai julkaisuehtoja.

## Aktiivinen työnjako

| Toimija | Tehtävä nyt | Rajat |
| --- | --- | --- |
| **Chat 0 – koordinaatio ja tekninen valmistelu** | Ylläpitää yhteistä tilannekuvaa, tarkistaa Masterin ja GitHubin ohjeet, selvittää paikallisten kloonien ja worktreejen tilan, valmistelee rajattuja työpaketteja ja kirjaa päätökset näkyviin. | Ei ole ylimääräinen hyväksyntäporras. Ei ota Chat 1:n integraatiopäätöksiä eikä muiden kirjoittajien haaroja haltuun. Ei tee Ready-, merge- tai Deploy-päätöksiä Chat 1:n puolesta. |
| **Chat 1 – pääkokki, integraatio ja julkaisu** | Omistaa projektin integraatiojärjestyksen, valitsee seuraavan integroitavan PR:n, koordinoi riippuvuudet, ratkaisee julkaisujonon ja tekee toimivaltansa mukaiset Ready-/merge-/julkaisupäätökset. | Säilyttää nykyisen integraatio- ja julkaisuvastuunsa. Yksi pääintegraatio kerrallaan. Käyttää voimassa olevaa näyttöä ja tarkistaa vain olennaiset deltat. |
| **Chat 2 – riippumaton laatu, turvallisuus ja yksityisyys** | Jatkaa pyydettyjä riippumattomia katselmointeja, erityisesti #1150:n ja #1151:n sovittua rajausta. | Ei kirjoita toteuttajan haaraan. Katselmoi täsmällisen HEADin ja kirjaa PASSin tai löydökset samaan PR:ään. |
| **Chat 3 – sisältö, ravinto ja GK** | Jatkaa ravinto-/GK-työtä ja #1150:n syötetaulukon soveltamista shortlist-erien sisältöön. | Puuttuva tai epävarma lähde/tuote/laskentaperuste pitää kyseisen kohdan HOLDissa. Ei muuta toisen Chatin PR:ää ilman erikseen sovittua kirjoittajuutta. |
| **Chat 4 – sovellustekniikka, CI ja testiympäristö** | Jatkaa omia teknisiä tehtäviään, snapshot-CI:n selvitystä ja selaintestien kattavuussuunnitelmaa (#1155/#1156) nykyisillä omilla haaroillaan. | Ei rebasea, yhdistä tai muuta toisen omistajan haaraa ilman koordinointia ja nimenomaista omistajuuden siirtoa. |
| **Chat 5 – UX ja saavutettavuus** | Jatkaa #1145:n ja muiden sovittujen UX-/saavutettavuustehtävien tukemista. | Säilyttää oman haaransa ja katselmointinäytön. Playwright-ajo ei korvaa riippumatonta saavutettavuusarviota. |
| **Grok – tauolla** | Ei uusia tehtäviä tauon aikana. Olemassa olevat PR:t ja työpuut säilytetään. | Ei poisteta, suljeta, muuteta tai siirretä Grokin haaroja pelkän tauon vuoksi. Työn jatkaminen sovitaan erikseen, kun Grok palaa. |

## Yhteiset toimintarajat

1. **Yksi kirjoittaja per haara.** PR:n ja haaran nykyinen omistaja säilyy. Keskustelun tai työvuoron vaihtuminen ei siirrä omistajuutta.
2. **Lue ennen kirjoittamista.** Tarkista nykyinen Reseptit-main, avoimet PR:t, haaran etä-HEAD, PR-vaihe, työpuun tila, päällekkäiset tiedostopolut sekä sovellettavat HOLDit.
3. **Chat 0 valmistelee, Chat 1 päättää integraation.** Chat 0 voi tehdä koordinaatiota ja sallittua teknistä selvitystä, mutta ei luo rinnakkaista integraatiojonoa.
4. **Muut Chatit jatkavat vain omalla vastuualueellaan.** Heille tämä merkintä on tiedoksi ja oman työn rajauksen selvennykseksi, ei käsky aloittaa uutta toteutusta tai ottaa muiden PR:iä haltuun.
5. **Grok-työ säilytetään.** Grokin #1151–#1154-haarat ja muut työpuut pysyvät ennallaan. Niiden nykyisiä tuloksia voidaan lukea, mutta haaraan kirjoittaminen vaatii omistajuuden erillisen sopimisen.
6. **Draft pysyy Draftina.** Mikään tämän merkinnän perusteella ei muuta PR:ää Ready-tilaan, yhdistä sitä tai julkaise tuotantoon.
7. **Laatuportteja ei kevennetä.** Vaaditut riippumattomat katselmoinnit, täsmä-HEADiin sidottu CI, ravinto/GK-, lähde-, F25-, käännös-, tietoturva- ja UX-portit säilyvät muutoksen vaikutuksen mukaan.
8. **Ei massamuutoksia työpuihin.** Älä vaihda Active-kansion haaraa, älä synkronoi Legacy-kopiota, älä tee reset/clean-toimia äläkä poista worktreejä osana tätä työnjakomuutosta.
9. **Kirjaa tila GitHubiin.** Päivitä nykyistä PR:ää: HEAD, toteutunut tarkistus, tulos, omistaja ja seuraava toimi. ReportHub täydentää GitHubia, ei korvaa sitä.

## Paikallisen työaseman havaittu tilanne 8.12.2026

Nämä ovat käyttäjän PowerShell 7.7.0 -tulosteisiin perustuvia, aikaleimattuja havaintoja; tarkista tila uudelleen ennen myöhempää muutosta.

- Legacy-klooni `D:\Projects\Products\Reseptit` sisältää keinotekoisen paikallisen CI selector -commitin `ff0a7be7`, on 1209 commitia jäljessä tuolloin käytettyä GitHub-main-viitettä ja sisältää paikallisen `.gitignore`-palautuksen sekä neljä Playwright MCP -tiedostoa. Se on vain historiallinen lukukopio; älä synkronoi tai käytä uutena kirjoitusankkurina.
- Active-yhteisklooni `D:\Projects\Products\Reseptit-Active` on oikea yhteinen worktree-repo. Sen checkout oli Grokin #1154-haaralla `92e6ffc7`, työpuu puhdas ja PR #1154 Draft.
- Active-repon rekisteröityjä worktreejä oli 14. Kolmetoista olivat puhtaita ja yksi Chat 1:n #1136-worktree sisälsi seuraamattoman tiedoston `tools/kmc/PR-1136-body-draft.md`; tiedosto säilytetään.
- Active-repon paikallinen `main` oli `cb205b99`, GitHub-main `f99f4235`; paikallinen main oli täsmälleen 8 commitia jäljessä eikä edellä. Fetch päivitti etäviitteet, mutta mainia ei synkronoitu.
- Grokin #1151-työpuun HEAD `485bfec6` vastasi GitHubin etähaaraa; sen työpuu oli puhdas. Täsmä-HEADin CI oli tarkistushetkellä 3/3 success. Uuden HEADin riippumaton C2-delta-arvio oli silti avoin.
- Grokin #1152–#1154 ja muut omat haarat säilytetään. #1154 on Playwright-UX-testauksen ohjeskillin Draft-PR.

## Nykyinen julkaisu- ja integraatiolinja

- Kaikki julkaisujonon PR:t pysyvät Draftina, kunnes niiden omat katselmointi-, CI- ja omistajuusportit ovat täyttyneet.
- #1151 ja #1150 odottavat sovittuja C2-arvioita. #1145:n aiempi C2-PASS ei yksin ole Chat 1:n integraatiopäätös.
- #1143, #1144 ja #1146 sekä #1131–#1133 säilyvät HOLDissa, kunnes niiden sisältö-, lähde-, ravinto/GK- ja riippuvuusportit ovat kunnossa.
- Chat 1 valitsee seuraavan yhdistämisen vasta täsmä-HEADin CI:n, tarvittavan riippumattoman arvion ja nykyisen mainin tarkistuksen jälkeen.
- Deploy 17 ei käynnisty tämän työnjakomerkinnän perusteella.

## Seuraava askel

Chat 1 lukee tämän PR:n, vahvistaa tai korjaa operatiivisen työnjaon ja kirjaa seuraavan yksittäisen integraatioaskeleen. Chat 0 jatkaa vain yhteistä tilannekuvaa ja turvallista teknistä valmistelua. Chat 2–5 jatkavat nykyisiä omia tehtäviään ja lukevat tämän rajauksen ennen uutta työtä.

Tämä PR on tiedoksi ja katselmointiin. Draft-tila, olemassa olevat omistajuudet ja kaikki julkaisun hyväksyntäportit säilyvät.
