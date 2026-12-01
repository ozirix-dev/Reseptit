# Lohi-katkarapujuustokakku — Preflight 1.12.2026

## Omistajuus, tavoite ja rajaus

Työn omistaja: **Reseptit Preflight**.

Käyttäjän toimeksianto on valmistella ja tarkistaa annetun Facebook-reelin
resepti Chat 1–3 -näkökulmista sekä avata oma Draft-PR. Nämä ovat tehtävän
tarkastelunäkökulmia; tämän istunnon sisäiset avustajat eivät ole käyttäjän
aktiivisia numeroituja Chat-keskusteluja.

- Repo: `ozirix-dev/Reseptit`; origin varmennettu ennen kirjoittamista.
- Valmistelun main: `de7aa431e5acb31eefa433aaf158d919a9042e84`.
- Kirjoituksen base: `0d14f57cd13fe081b112de7c816b1afda1da7905`.
- Yksi kirjoittaja, haara `preflight/lohi-katkarapujuustokakku-draft-20261201`.
- Muutospolut: `reseptit/alkuruoat/lohi-katkarapujuustokakku.md` ja tämä muistio.
- Vaikutusluokka C: lähdemerkitys, allergeenit, ruokaturvallisuus ja
  ravinto/GK-pidätys. Laatuarvio ja näiden sisältöriskien erillinen arvio.
- Toimituksen tavoite on FI-Draft. Reseptin `status` on `draft`.

Hyväksymisehdot: lähdemäärät ja menetelmä vastaavat alkuperäistä, saanto ja
skaalaus ovat yksiselitteisiä, turvallisuustäsmennykset ovat lähteistettyjä,
puuttuvia ravintolukuja ei arvata, sisältöarviot sidotaan reseptiblobiin ja
muutoksen tekniset tarkistukset läpäistään. PR säilyy Draftina.

Soveltuvat ohjeet: [AGENTS](../../AGENTS.md),
[README](../../README.md),
[reseptipohja](../../reseptit/_mallipohjat/resepti/resepti_pohja.md),
[tietomalli](../../site/src/content/schema.ts) ja
[toimitusmalli](../architecture/recipavo-feature-delivery-model-v2.md).
Repo Guard on AGENTS-ohjeeseen kirjatun käyttäjäpäätöksen perusteella
tilapäisesti pois käytöstä. Sille ei väitetä PASSia; muut tarkistus- ja
julkaisuvaatimukset säilyvät.

## Alkuperäislähde ja sen rajat

Tekijä: **Рецепти Валерія Велігура**.

- [Käyttäjän toimittama reel](https://www.facebook.com/reel/2187260282176293/).
- [Tekijän kiinnitetty reseptikommentti](https://www.facebook.com/reel/2187260282176293/?comment_id=2127800894767947).
- Tekijän koko ukrainankielinen kommentti luettiin selaimesta 1.12.2026.
  Käyttäjä toimitti myös saman alkuperäistekstin keskusteluun.
- Suomenkielinen resepti on oma sanallinen toimitus. Tekijän valmistusnäyttö
  ja reseptikommentti ovat ulkoista lähdeaineistoa; Recipavon omaa
  valmistamista, maistamista tai punnitsemista ei väitetä.
- Koko reelin katsomista tai sen puheen litterointia ei väitetä. Kuvasta
  ei päätelty puuttuvia ainesmääriä. Muiden kommentoijien mielipiteet eivät
  ole valmistus- tai turvallisuusnäyttöä.

### Ainesosien vastaavuus

| Kohta | Alkuperäisen tieto ja FI-ratkaisu |
| --- | --- |
| Vuoka | Halkaisija 20 cm, irtopohjavuoka ja leivinpaperi. |
| Krakkerit | 250 g suolaisia krakkereita pohjaan. Viljalajia tai tuotetta ei nimetä. |
| Vihreä aines | 50 g tuoretta pinaattia **tai** rucolaa, ei molempia 50 g. |
| Öljy | 50 ml öljyä; öljylaji jää nimeämättä. |
| Tuorejuusto | 450 g cream cheese -tyyppistä tuorejuustoa. Maustamaton, pastöroitu tuote on toimituksellinen täsmennys. |
| Kerma | 100 ml 33-prosenttista kermaa. Rasvapitoisuutta ei vaihdettu paikalliseen tuotteeseen oletuksena. |
| Sitruuna | 1 rkl mehua ja yhden sitruunan raastettu kuori omina ainesriveinään. |
| Tilli | Nippu, jonka lähde täsmentää 20 grammaksi. Rakenteinen määrä on 20 g. |
| Kurkku | Yksi iso kurkku; kuoritaan ja pilkotaan. Grammapainoa ei anneta. |
| Katkaravut | 200 g keitettyjä katkarapuja. Käyttövalmius, kuorinta ja valutus täsmentävät käsittelyä; lähteen punnitusvaihetta ei väitetä varmennetuksi. |
| Lohi | 200 g miedosti suolattua lohta. Ukrainankielinen ilmaus ei tarkoita kylmäsavulohta. |
| Koristeet | Tekijä kehottaa koristelemaan mutta ei anna ainesluetteloa tai määriä. Kuvan mätiä tai muita koristeita ei lisätty arvauksena. |

Rakenteisia ainesrivejä on 11. Pohja hienonnetaan krakkereista, vihreästä
aineksesta ja öljystä sekä painellaan ensin reunoille ja sitten pohjalle.
Se jäähdytetään täytteen valmistuksen ajan. Tuorejuusto, kerma ja sitruuna
sekoitetaan vatkaimella; pilkotut täyteaineet lisätään. Täytetty kakku
peitetään ja siirretään jääkaappiin yön yli. Uunivaihetta, liivatetta tai
uutta kypsennysmenetelmää ei lisätty.

## Saanto, aika ja metatiedot

- `servings: 1` tarkoittaa yhtä kokonaista 20 cm:n kakkua. Se ei ole
  väite yhdestä henkilön ruoka-annoksesta. Palamäärä puuttuu lähteestä.
- Annoslaskurin määrän muuttaminen skaalaa kokonaisia kakkuja; jokaiselle
  kakulle ohjeistetaan oma 20 cm:n vuoka. Usean kakun massaa ei ohjata
  painamaan yhteen alkuperäisen kokoiseen vuokaan.
- `time_total_min: null`: työaikaa tai tarkkaa kokonaisaikaa ei keksitty.
  Yön yli jääkaapissa kuuluu näkyvään valmistusohjeeseen.
- `category: alkuruoka`: käyttötarkoitus on kylmä suolainen juhlakakku.
  Luokitus perustuu ruokaan, ei toisen kategorian julkaisuportin välttämiseen.
- Ei keto-, VHH-, gluteenittomuus- tai laktoosittomuusväitettä.
- FI-only; EN/SV/TH ovat `missing`. Ukrainan alkuperä kuvataan lähdetekstissä;
  `source_language: uk` ei kuulu nykyisen tietomallin sallittuihin arvoihin.
- Ei kuvaa tässä Draftissa. Lähteen kuvaa tai käyttäjän kuvakaappausta ei
  kopioitu reseptin kuvatiedostoksi.

## Ruokaturvallisuus ja allergeenit

Turvallisuusohjeet ovat toimituksellisia täsmennyksiä. Tarkistetut
viranomaislähteet:

1. [Ruokavirasto: Listeria](https://www.ruokavirasto.fi/elintarvikkeet/ohjeita-kuluttajille/ruokamyrkytykset/ruokamyrkytyksia-aiheuttavia-bakteereja/listeria/).
2. [Ruokavirasto: Kalan mikrobiologiset vaarat](https://www.ruokavirasto.fi/elintarvikkeet/ohjeita-kuluttajille/kasittely-ja-sailyttaminen/hygienia-kotikeittiossa/kala/mikrobiologiset-vaarat-ja-muut-riskit/).
3. [Ruokavirasto: Pakastaminen ja sulattaminen](https://www.ruokavirasto.fi/elintarvikkeet/elintarvikeala/hygieeninen-toiminta/tuotanto--ja-kasittelyhygienia/pakastaminen-ja-jaadyttaminen/).
4. [Ruokavirasto: Säilytyslämpötilojen esimerkit](https://www.ruokavirasto.fi/elintarvikkeet/elintarvikeala/hygieeninen-toiminta/tuotanto--ja-kasittelyhygienia/elintarvikkeet/esimerkkeja-elintarvikkeiden-sailytyslampotiloille/).
5. [Ruokavirasto: Allergeenit](https://www.ruokavirasto.fi/elintarvikkeet/elintarvikeala/ainesosat-ja-sisalto/allergeenit/).

Reseptiin täsmennettiin valmiiksi suolattu sellaisenaan syötävä lohi,
keitetyt käyttövalmiit katkaravut, pastöroidut maitotuotteet sekä tuoreiden
kasvisten pesu. Pakastekatkaravut sulatetaan jääkaapissa pakkauksen ohjeen
mukaan ja valutetaan. Teksti ei opasta kalan kotisuolausta.

Kalatuotteen 0–3 °C:n kylmäohje sovellettiin toimituksellisesti koko tähän
kuumentamattomaan kakkuun. Se ei ole väite kaikkien juustokakkujen yleisestä
lakirajasta. Yön yli tekeytymisen ja tarjoilun tulee mahtua kaikkien
ainesten pakkauskohtaiseen käyttöaikaan. Päiväkohtaista säilyvyyslupausta
ei anneta. Suolaa tai sitruunaa ei esitetä turvallisuuden takaavana käsittelynä.

Kuumentamattoman suolatun kalan listeriariski huomioidaan näkyvällä
raskaana olevia, iäkkäitä ja heikentyneen vastustuskyvyn henkilöitä
koskevalla huomautuksella. Ruokaa ei muutettu kuumennettavaksi versioksi.

Varmasti tunnistetut allergeenit ovat **kala, äyriäiset ja maito**.
Krakkereiden viljat/gluteeni ja muiden tuotteiden allergeenit tarkistetaan
pakkauksista. Vehnää tai nilviäisiä ei merkitty ilman niitä osoittavaa
ainestietoa. Leivinpaperi on elintarvikekäyttöön tarkoitettua; kuvan
painokuviosta ei päätelty käytettyä materiaalilajia.

## Ravinto ja GK

Kaikki neljä makrokenttää säilyvät `null`-arvoina. GK: ei määritetty.
Tarkat krakkeri-, tuorejuusto-, kerma- ja kalatuotteet, kurkun sekä
sitruunankuoren massat ja raaka-aineiden mittausperusteet eivät ole sidottuja
tarkistettuun laskentaan. Tuotemerkkejä, painoja tai ravintolukuja ei arvata.
Palakohtaista arviota varten tarvitaan lisäksi palajako; kokonaisen kakun
saanto on jo määritelty. Määrittämätön arvo ei tarkoita nollaa.

## Riippumattomat sisäiset arviot

Tarkistettava reseptiblobi: `2560190a93c6b6b8f09ec777d493e205b9e13040`.

SHA-256: `00c66d197ae6205304f74da6f9f670e7d70960f02528beb8d7a20bced255c519`.

- Chat 2 -näkökulma (`chat2_cheesecake_review`): **DRAFT-PASS**, 0
  Draft-toimitusta estävää tai korjausta edellyttävää löydöstä. Kaikki
  11 ainesriviä, 6 työvaihetta, saanto, skaalaus, luokitus ja Draft-rajaus
  tarkistettu. Koko tiedosto ja molemmat tiivisteet varmennettu erikseen.
  Lähdevastaavuus perustuu annettuun ukrainankieliseen tekstiin;
  Facebookin ja Ruokaviraston sivujen itsenäistä avaamista ei väitetä.
- Chat 3 -näkökulma (`chat3_cheesecake_safety`): **DRAFT-PASS**, 0
  Draft-toimitusta estävää löydöstä. Koko tiedosto ja molemmat tiivisteet
  tarkistettu erikseen. Ruokaviraston primäärilähteet varmennettu
  itsenäisesti; alkuperäisreseptin vastaavuus arvioitu käyttäjän ja
  toteuttajan välittämän ukrainankielisen tekstin perusteella.

Arviot ovat tämän työn riippumattomien avustajien sisältötarkistuksia.
Ne eivät ole muiden aktiivisten Chat-keskustelujen kuittauksia tai
muodollisia julkaisuapprovaaleja.

## Tekninen varmennus ja jäljellä oleva julkaisutyö

Paikalliset tarkistukset:

- Node.js 22.23.5. Repon riippuvuudet; `package.json` ja lukitustiedosto ovat
  samat kuin aiemmin tässä istunnossa asennetussa tarkistusympäristössä.
- Kanoninen `site/scripts/validate-changed-content.ts`: **PASS**, 1 resepti,
  0 laskentaevidenssiä, 1 liittyvä tietue. Sama skripti suoritettiin
  `node --import tsx` -loaderilla, koska tsx-CLI:n IPC-soketti ei ollut
  tässä ympäristössä käytettävissä. Tarkistuksia ei muutettu.
- Repon Markdown-lint, molemmat uudet tiedostot: **PASS**, 0 löydöstä.
- `git diff --cached --check`: **PASS**.

GitHub CI:n HEAD/base- ja ajotiedot sekä lopullisen takaisinluvun näyttö
ylläpidetään saman PR:n kuvauksessa.

Main eteni valmistelun aikana omistajuuskorjaukseen `0d14f57c` (PR #1095).
Sen kolme muutospolkua tarkistettiin: metatietotarkistin, sen testit ja
omistajuusohje. Reseptimalli, sisältövalidointi tai tarkistettava reseptiblobi
eivät muuttuneet. Paikallinen haara siirrettiin ennen ensimmäistä
resepticommitia tähän baseen. Sisältöarvioiden ja validoinnin näyttö säilyy
voimassa muuttumattomalle sisällölle; CI varmentaa lopullisen yhdistelmän.

Nykyisestä mainista ei löytynyt samaa resepti-identiteettiä, lähdereeliä
tai tekijäkommenttia. Alkuvalmistelun avoimien PR:ien #1080, #1089, #1093,
#1094 ja #1095 muutospolut tarkistettiin. Ennen kirjoittamista edelleen
avoimet #1080, #1089, #1093 ja #1094 luettiin uudelleen; kahteen polkuun ei löytynyt
päällekkäisyyttä. Tämän tehtävän poluissa ei havaittu siivoustarvetta;
muiden tehtävien haarat ja aineistot säilyvät.

Mahdollisessa julkaisuvaiheessa tarvitaan reseptiin sopiva hyväksytty
WebP-kuva ja kulloinkin vaadittava versioon sidottu julkaisu-/lähdenäyttö.
Mahdollisten ravintolukujen laskenta ja hyväksyntä sekä käännösten
tarkistus ovat erillisiä jatkovaiheita. Koristelun toimituksellinen
ratkaisu tulee kuvata, jos koristeet tuodaan mukaan reseptiin tai kuvaan.
Oman koekeittiön puute ei yksin ole HOLD.
