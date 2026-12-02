# Cajun-täytetyt kananmunat — Chat 1:n julkaisuvalmistelu

Päiväys: 1.12.2026. Omistaja: Chat 1. [Valmistelu-PR #1088](https://github.com/ozirix-dev/Reseptit/pull/1088) on yhdistetty luonnoksena; [julkaisu-PR #1090](https://github.com/ozirix-dev/Reseptit/pull/1090) viimeistelee julkaisun.

**Sisältöpäätös: hyväksytty julkaistavaksi.** Chat 2:n lopullinen riippumaton PASS ratkaisee aiemman lähde-, menetelmä- ja turvallisuus-HOLDin. Chat 3:n annos/ravinto/GK-PASS säilyy omassa rajauksessaan; numeroarvot pidätetään. Chat 1 hyväksyy jäljempänä yksilöidyn FI-julkaisuvariantin sisällön. CI, merge ja suojattu tuotantoajo varmennetaan erikseen PR:ssä. Sisäiset apuagentit tukevat Chat 1:tä, eivät korvaa käyttäjän nimeämiä katselmoijia.

## Tarkistettujen versioiden ketju

- FI: `reseptit/alkuruoat/cajun-taytetyt-kananmunat.md`.
- Alkuperäisten katselmointien Draft SHA-256: `312c5ac8fed95a8082d32f0de14144af77cd29f0e4eade6e1da6e4ea111206b3`; Git-blob `d0cc2c55fabd3127d116541dfb9f7c4e7546d443`.
- Chat 2:n tarkistaman pelkän statusmuutoksen SHA-256: `92150dc5612407bd8e0472bcdb6082996c64eb3d13ac9dd2dc76487b4cfa41cc`; Git-blob `2a4b4f27aa1596da6ed366beac8d2234f3113c55`.
- Lopullisen julkaisuvariantin SHA-256: `87dcc2d6c02906076517e317cfb817682ea11463a64ade493ded830ec9a8d146`; Git-blob `8877ef4a1d011fa13cdc7f713ce0c4c97f24400e`.
- Chat 1 varmisti tavutasolla kaksi muutosta Draftiin: `status: draft` → `status: published` ja `## Lähde` → `## Lähteet`. Lähdeotsikko sovitettiin sivuston olemassa olevaan luokitukseen, koska [CI-ajo 46667397882](https://github.com/ozirix-dev/Reseptit/actions/runs/46667397882) hylkäsi yksikkömuotoisen otsikon. Muu sisältö ja lähdelinkit ovat tavuntarkasti samat. Kuva, ainesosat, menetelmä, turvallisuus, annosjako ja ravinto/GK-esitystapa säilyvät.
- Chat 2:n lopullinen päätös kattaa PR #1090:n statusmuutoksen HEADissa `3f8e46c07665e02c92aaed905baf70e8a3750f6c`. Historiallista päätöstä ei nimetä jälkikäteen uuden blobin tarkistukseksi. Chat 1 käsittelee otsikkodeltan rajattuna teknisenä korjauksena ja käyttää sisältöhyväksynnät uudelleen muuttumattomalle ruokaohjeelle.
- Alkuperäisen valmistelun pohja oli `5257db5bd9a0e11137065a7dca64f5f6c09b35f5`; julkaisuvalmistelun main on `78a9a9490d1d7c0b7f50b8f84874bfda0d617d56`. Lopullinen PR-HEAD, uusi main-SHA ja teknisten porttien tulokset kirjataan PR:ään.

## Chat 1:n lähde- ja annostarkistus

Lähtöaineisto on käyttäjän toimittama alkuperäisteksti sekä korjattu FI-Draft v3 (SHA-256 `f14f2602cec9b0fd0e4be9b3ac9dca572d889b21b6146f1ea6b10ea98dd1aa1e`). [Recipes by Kellyn alkuperäinen ohje](https://www.recipesbykelly.com/seafood-boil-deviled-eggs-garnished-with-shrimp-cajun-seasoning-on-an-oval-serving-plate/) löytyi saman URL:n verkkohakutuloksesta tekijänimellä Kelly; suora sivunavaus ei onnistunut.

Kaikki 20 ainesriviä ja määrät vastaavat lähdettä. Kuusi munaa tuottaa 12 puolikasta; jokaiselle tulee yksi 12 katkaravusta ja yksi 12 makkarakiekosta. Yksi annos tarkoittaa yhtä täytettyä puolikasta. Muunnokset ovat ¼ US cup majoneesia ≈ 60 ml, 4 oz makkaraa ≈ 113 g ja 4 rkl voita ≈ 57 g. Voin jako ¼ + ¼ + ½ säilyy.

Lähteen 40 minuuttia on aika-arvio sulatetuilla raaka-aineilla. Recipavon omaa ruoanvalmistus-, punnitus- tai makukoetta ei ole tehty eikä väitetä tehdyksi. Nykyinen `taytetyt-kananmunat-yrteilla` on eri resepti ilman katkarapu-, makkara- ja valkosipulivoipäällystä.

### Rinnakkaisvertailu lähdekatselmointia varten

Chat 1 luki 1.12.2026 uudelleen alkuperäisen URL:n hakupalvelun palauttaman tekstin, mukaan lukien Ingredients- ja Method-osiot. Suora sivunavaus ei edelleenkään onnistunut. Alla on tarkistettu määrien ja menetelmän vastaavuus; verkkohakutulos ei ole todiste Recipavon kokeesta eikä lähteen erillisestä dokumentoidusta testausprosessista. Lähteen tekijänimi on Kelly. Varsinainen Chat 2 toisti lähdehaun itse ja teki riippumattoman vertailun; hänen lopullinen päätöksensä on linkitetty alla.

| Aines | Lähdemäärä | FI-määrä |
| --- | --- | --- |
| Iso kananmuna | 6 | 6 kpl |
| Majoneesi | ¼ cup | 60 ml |
| Dijon-sinappi | 1 tsp | 1 tl |
| Sitruunamehu, täyte | 1 tsp | 1 tl |
| Cajun, täyte | ½ tsp | 0,5 tl |
| Valkosipulijauhe | ¼ tsp | 0,25 tl |
| Savupaprika, täyte | ¼ tsp | 0,25 tl |
| Mustapippuri | ¼ tsp | 0,25 tl |
| Iso raaka katkarapu | 12 | 12 kpl |
| Kypsä savustettu naudanmakkara | 4 oz | 113 g |
| Suolaton voi | 4 tbsp | 57 g |
| Valkosipulinkynsi | 4 | 4 kpl |
| Cajun, päällys | 1 tsp | 1 tl |
| Old Bay | ½ tsp | 0,5 tl |
| Savupaprika, päällys | ½ tsp | 0,5 tl |
| Sipulijauhe | ¼ tsp | 0,25 tl |
| Chilihiutaleet | ¼ tsp | 0,25 tl |
| Sitruunamehu, päällys | 1 tbsp | 1 rkl |
| Persilja | 2 tbsp | 2 rkl |
| Sitruuna | 1 | 1 kpl |

Lähteen 12 cocktailtikkua ovat tarjoiluvälineitä; ne esiintyvät FI-menetelmässä. Muunnokset ovat toimituksellisia keittiöpyöristyksiä. Raakojen rapujen kuorinta ja pyrstöttömyys täsmentävät syötävää suupalaa, eivät ilmoita uutta punnittua saantoa.

Menetelmäkohdistus: FI 1–2 ↔ lähde 1–3; FI 3 ↔ 4–5; FI 4 ↔ 6 ja raaka-aineiden esivalmistelu; FI 5 ↔ 7; FI 6 ↔ 8; FI 7 ↔ 9–10; FI 8 ↔ 10–12. Keitto-, jäähdytys- ja pannuaika-arviot sekä voin jako säilyvät. Välitön tarjoilu kuuluu lähteeseen. Alempana erotellaan lisätyt turvallisuusohjeet. Lähteen yleistä kolmen päivän säilytyslupausta tai kalorilukua ei ole siirretty FI-ohjeeseen.

## Toimitukselliset täsmennykset ja niiden lähteet

Nämä muutokset eivät olleet kaikki alkuperäisen reseptin ohjeita. Ne on erotettu lähteen valmistusnäytöstä, ja Chat 2 hyväksyi niiden riittävyyden itsenäisessä turvallisuuskatselmoinnissaan.

| Täsmennys | Lähdenäyttö ja rajaus |
| --- | --- |
| Kuoritut, pyrstöttömät ravut; jääkaappisulatus ennen valmistusta | Kuorinta on suupalan käytettävyyttä täsmentävä toimituksellinen valinta. [FDA](https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-fresh-and-frozen-seafood-safely) tukee jääkaappisulatusta ja raa'an tuotteen erottamista syöntivalmiista ruoasta. |
| Kypsennys vähintään 63 °C:seen; kiinteä, läpikuultamaton liha | FDA:n ohjeen 145 °F vastaa noin 63 °C:ta. Pannuaika on arvio, ei kypsyyden todiste. |
| Selleri varmana allergeenina | [McCormickin Old Bayn ainesosaluettelossa](https://www.mccormick.com/products/old-bay-seasoning-24-oz) on sellerisuolaa ja sellerinsiemeniä. Kananmuna, äyriäiset, maito ja sinappi ovat muut reseptin nimetyt allergeenit; muiden aineiden ja mahdollisten sulfiittien osalta tarkistetaan käytetty pakkaus. |
| Välitön tarjoilu erotettu ennakkovalmistelusta | [Ruokavirasto: jäähdyttäminen](https://www.ruokavirasto.fi/elintarvikkeet/elintarvikeala/hygieeninen-toiminta/tuotanto--ja-kasittelyhygienia/jaahdyttaminen/) ohjeistaa aloittamaan jäähdytyksen heti, jos ruokaa ei tarjoilla heti, ja käyttämään matalaa astiaa tai kylmää vesihaudetta. |
| Säilytys 0–+3 °C | [Ruokaviraston lämpötilataulukossa](https://www.ruokavirasto.fi/elintarvikkeet/elintarvikeala/hygieeninen-toiminta/tuotanto--ja-kasittelyhygienia/elintarvikkeet/esimerkkeja-elintarvikkeiden-sailytyslampotiloille/) sulatetuille katkaravuille ja keitetyille jäähdytetyille ravuille annetaan 0–3 °C. Tästä johdettu yhteinen reseptiohje on toimituksellinen varovainen valinta. Ravintolataulukkoa ei väitetä kotitalouden lakivaatimukseksi. |
| Enintään 2 h kylmästä; yli +32 °C:ssa 1 h | FDA:n tarjoiluohje; resepti suosittelee välitöntä tarjoilua. |
| Tarjoilussa lämmenneet tähteet hävitetään | [Ruokaviraston kotikeittiöohje](https://www.ruokavirasto.fi/elintarvikkeet/ohjeita-kuluttajille/kasittely-ja-sailyttaminen/lampotila/tietoa-elintarvikkeiden-sailytysajoista/) erottaa nämä koko ajan kylmänä säilyneestä ruoasta. |

Viranomais- ja valmistajasivut avattiin ja yllä olevat väitteet tarkistettiin uudelleen 1.12.2026. Täsmälliset tarkistuskohdat:

- FDA: **Prepare Safely / Thawing**, **Cooking**, **Serving** sekä käsien ja välineiden puhdistusohje. 145 °F on noin 62,8 °C; FI:n vähintään 63 °C täyttää tämän rajan. Lähde nimeää katkarapujen kiinteän, helmiäismäisen ja läpikuultamattoman lihan kypsyyden merkiksi. Yli 90 °F:n tarjoiluraja on noin 32,2 °C; FI:n yli +32 °C on varovainen pyöristys.
- Ruokavirasto: jäähdyttämissivun aloitus ja matalia astioita / kylmää vesihaudetta käsittelevät kohdat; säilytyslämpötilasivun **ravintolaesimerkit**, rivi sulatetuista katkaravuista ja keitetyistä jäähdytetyistä ravuista; kotikeittiösivun **Tarjoile kuuma kuumana, kylmä kylmänä**, erityisesti tarjoilussa lämmenneiden tähteiden hävittäminen.
- McCormick: **Ingredients**, jossa sellerisuola sisältää sellerinsiementä. Tämä tukee sellerin nimeämistä, ei väitettä käytetyn tuotepakkauksen kaikkien muiden allergeenien puuttumisesta.

Chat 2 käsitteli mittausepävarmuutta: pieni rapu vaatii soveltuvan lämpömittarin ja oikean mittauskohdan. Nykyinen FI 6 ei perusta kypsyyttä pelkkään pannuaikaan; siinä edellytetään kauttaaltaan kypsää, kiinteää ja läpikuultamatonta lihaa sekä mittausta paksuimmasta kohdasta. Chat 2 ei todennut pakollista turvallisuusdeltaa. Chat 1 ei päättele kuvasta tai aikamäärästä turvallista kypsyyttä.

Chat 1 toimitti [täsmällisen uusintahaun ja lähdekuitin](https://github.com/ozirix-dev/Reseptit/pull/1090#issuecomment-7313947288). Chat 2:n lopullinen hyväksyntä perustuu hänen omaan tämän jälkeen tekemäänsä alkuperäislähdenoutoon ja vertailuun.

## Kuva: Chat 1:n tekninen ja visuaalinen hyväksyntä

Uusi kuva tuotettiin sisäänrakennetulla imagegen-työkalulla 1.12.2026. Ulkopuolista valokuvaa ei käytetty lähtökuvana. Alkuperäinen PNG säilytetään; siitä tehtiin Sharpilla WebP (`quality: 86`, `effort: 6`) muuttamatta pikselimittoja tai rajausta.

| Tieto | Arvo |
| --- | --- |
| Tuotanto-WebP | `kuvat/alkuruoat/cajun-taytetyt-kananmunat.webp` |
| Mitat | 1672 × 941 px, noin 16:9 yhden pikselin pyöristyksen sisällä |
| Koko | 413 900 tavua |
| WebP SHA-256 | `fa902f714b95467a1a6f475e55e3187dc494c78c33dcdcdcd6fbe37eac46496f` |
| Alkuperäisen PNG:n koko | 3 146 133 tavua |
| PNG SHA-256 | `6c17d0afafe7a37e214555e3055e6934b7e272a5168c2bd9fd80fcc123d86f6b` |

Katsoin sekä generoidun kuvan että muunnetun WebP:n. Kuvassa on 12 erillistä täytettyä munanpuolikasta, kussakin makkarakiekko ja kuorittu pyrstötön katkarapu; lisäksi persiljaa, mausteita ja paistettuja sitruunaviipaleita. Kaikki ruoka-annokset näkyvät. Ei havaittuja ylimääräisiä pääaineksia, tekstiä, logoja tai vesileimoja. Kuva merkitään reseptissä tekoälyllä tuotetuksi havainnekuvaksi. Kuvasta ei päätellä turvallista kypsennyslämpötilaa tai todellisen annoksen ravintosisältöä.

`assets/images.tracked-overlays.json`-merkinnän `approved: true` koskee vain tätä visuaalista ja tavutason kuvatarkistusta, nykyisen [Git-overlay-menettelyn](../2026-11-22-chat1-five-homefood-image-overlays.md) mukaisesti. Se ei ole koko reseptin julkaisuhyväksyntä. R2-perusarkistoa ei muuteta. ImageAssets `init`/`seal` -toimintoja tai Proton-palautuskuittia ei ole tässä ympäristössä käytettävissä; niitä ei väitetä tehdyiksi, eikä alkuperäistä poisteta.

Generointikehote: “Original photorealistic-natural food illustration, wide 16:9 landscape at least 1600 px. Exactly twelve separate deviled egg halves in three rows of four on an oval ceramic platter. Each has yellow yolk filling, one browned smoked beef sausage round, one fully cooked peeled tail-free shrimp and one wooden cocktail stick. Garlic butter, Cajun spice, sparse chopped parsley, small chili flakes and browned lemon slices. Natural window light, neutral linen and stone. All portions fully visible. No extra ingredients, bread, salad, cheese, corn, potatoes, shells, tails, raw shrimp, people, text, logos or watermark. AI illustration, not evidence of physical cooking.”

## Todelliset sisältöpäätökset ja tekninen julkaisu

Alkuperäiset katselmoinnit kohdistuivat HEADiin `906cd26feb84c9fb18474d5231613a0a9e8eca01` ja tämän muistion alussa olevaan Draft-tiivisteeseen / Git-blobiin. Chat 2 yksilöi lopullisessa päätöksessään myös PR #1090:n julkaisuvariantin. Historiallisten katselmointien tunnisteet säilytetään; julkaisuvariantin status-delta on varmennettu erikseen.

1. **Chat 2:** [lopullinen riippumaton FI-katselmointi 1.12.2026](https://github.com/ozirix-dev/Reseptit/pull/1090#issuecomment-7314132389) on **PASS**. Hän nouti alkuperäisen Ingredients/Method-sisällön itse ja vertasi kaikki 20 ruoka-ainesriviä ja 12 valmistusvaihetta FI-reseptiin. Ainesosat, menetelmä, turvallisuus, allergeenit ja annosjako hyväksyttiin; pakollista sisältödeltaa ei todettu. Tämä korvaa [alkuperäisen HOLDin](https://github.com/ozirix-dev/Reseptit/pull/1088#issuecomment-7310675952) ja [turvallisuuden osapäätöksen jälkeen jääneen lähde-HOLDin](https://github.com/ozirix-dev/Reseptit/pull/1090#issuecomment-7313875194).
2. **Chat 3:** [1.12.2026 kirjattu ravinto/GK- ja annoskatselmointi](https://github.com/ozirix-dev/Reseptit/pull/1088#pullrequestreview-6130911465) on **PASS omassa rajauksessaan**: annosjako, numeroarvojen pidätys, valinnaisten makrokenttien poisjättö sekä GK:n `unavailable` hyväksyttiin. [Ravintomuistio](../../nutrition/reviews/cajun-taytetyt-kananmunat.md) ja julkaisutietue on päivitetty tähän todelliseen päätökseen. Uutta samaa ravintokatselmointia ei pyydetä muuttumattomalle FI-sisällölle.
3. **Chat 1:** hyväksyy tässä yksilöidyn FI-julkaisuvariantin sisällön 1.12.2026 todellisten Chat 2:n ja Chat 3:n päätösten sekä oman lähde-, annos-, kuva- ja integraatiotarkistuksen perusteella. Julkaisutietueen `source_sha256` on laskettu julkaistavista tavuista, ja `decision: approved` sekä osapäätökset on sidottu yllä oleviin todellisiin päätösviitteisiin. Jäljellä ei ole tämän reseptisisällön HOLDia.
4. Hyväksytty merge, saman main-commitin CI ja suojatun `recipavo-production`-ympäristön täsmällisen revision tuotantopäätös sekä julkisen sivun varmennus ovat erillisiä vaiheita. Facebook-lohen erillinen valmistelu ei kuulu tämän PR:n reseptimuutoksiin.

Käyttäjän 1.12.2026 antaman määräyksen mukaan rikkinäinen Repo Guard on pois tästä työnkulusta korjaukseen asti. GitHubin haarasuojauksia tai tuotannon Environment-porttia ei muuteta. Todelliset Chat 2:n ja Chat 3:n päätökset on luettu GitHubista.
