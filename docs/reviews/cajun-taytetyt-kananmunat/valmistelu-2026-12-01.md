# Cajun-täytetyt kananmunat — Chat 1:n julkaisuvalmistelu

Päiväys: 1.12.2026. Omistaja: Chat 1. [Draft-PR #1088](https://github.com/ozirix-dev/Reseptit/pull/1088).

**Tila: valmistelu valmis riippumattomalle katselmoinnille; ei julkaisuhyväksyntää.** Chat 2:n ja Chat 3:n todellisia päätöksiä ei ollut PR:ssä tämän muistion laadintahetkellä. Sisäiset apuagentit tekivät lähdevarmennusta Chat 1:n tueksi; ne eivät ole käyttäjän nimeämät Chat 2 tai Chat 3.

## Tarkistettava versio

- FI: `reseptit/alkuruoat/cajun-taytetyt-kananmunat.md`, edelleen `status: draft`.
- FI SHA-256: `312c5ac8fed95a8082d32f0de14144af77cd29f0e4eade6e1da6e4ea111206b3`.
- FI Git-blob: `d0cc2c55fabd3127d116541dfb9f7c4e7546d443`.
- Jos ainoa myöhempi reseptimuutos on `status: draft` → `status: published`, julkaistavan tiedoston SHA-256 on `92150dc5612407bd8e0472bcdb6082996c64eb3d13ac9dd2dc76487b4cfa41cc`. Tämä on ehdokkaan tunniste, ei hyväksyntä.
- Pohja tarkistushetkellä: `5257db5bd9a0e11137065a7dca64f5f6c09b35f5`. Lopullinen PR-HEAD ja CI kirjataan PR-kuvaukseen.

## Chat 1:n lähde- ja annostarkistus

Lähtöaineisto on käyttäjän toimittama alkuperäisteksti sekä korjattu FI-Draft v3 (SHA-256 `f14f2602cec9b0fd0e4be9b3ac9dca572d889b21b6146f1ea6b10ea98dd1aa1e`). [Recipes by Kellyn alkuperäinen ohje](https://www.recipesbykelly.com/seafood-boil-deviled-eggs-garnished-with-shrimp-cajun-seasoning-on-an-oval-serving-plate/) löytyi saman URL:n verkkohakutuloksesta tekijänimellä Kelly; suora sivunavaus ei onnistunut.

Kaikki 20 ainesriviä ja määrät vastaavat lähdettä. Kuusi munaa tuottaa 12 puolikasta; jokaiselle tulee yksi 12 katkaravusta ja yksi 12 makkarakiekosta. Yksi annos tarkoittaa yhtä täytettyä puolikasta. Muunnokset ovat ¼ US cup majoneesia ≈ 60 ml, 4 oz makkaraa ≈ 113 g ja 4 rkl voita ≈ 57 g. Voin jako ¼ + ¼ + ½ säilyy.

Lähteen 40 minuuttia on aika-arvio sulatetuilla raaka-aineilla. Recipavon omaa ruoanvalmistus-, punnitus- tai makukoetta ei ole tehty eikä väitetä tehdyksi. Nykyinen `taytetyt-kananmunat-yrteilla` on eri resepti ilman katkarapu-, makkara- ja valkosipulivoipäällystä.

## Toimitukselliset täsmennykset ja niiden lähteet

Nämä muutokset eivät olleet kaikki alkuperäisen reseptin ohjeita. Ne on erotettava lähteen valmistusnäytöstä, ja Chat 2 arvioi niiden riittävyyden itsenäisesti.

| Täsmennys | Lähdenäyttö ja rajaus |
| --- | --- |
| Kuoritut, pyrstöttömät ravut; jääkaappisulatus ennen valmistusta | Kuorinta on suupalan käytettävyyttä täsmentävä toimituksellinen valinta. [FDA](https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-fresh-and-frozen-seafood-safely) tukee jääkaappisulatusta ja raa'an tuotteen erottamista syöntivalmiista ruoasta. |
| Kypsennys vähintään 63 °C:seen; kiinteä, läpikuultamaton liha | FDA:n ohjeen 145 °F vastaa noin 63 °C:ta. Pannuaika on arvio, ei kypsyyden todiste. |
| Selleri varmana allergeenina | [McCormickin Old Bayn ainesosaluettelossa](https://www.mccormick.com/products/old-bay-seasoning-24-oz) on sellerisuolaa ja sellerinsiemeniä. Kananmuna, äyriäiset, maito ja sinappi ovat muut reseptin nimetyt allergeenit; muiden aineiden ja mahdollisten sulfiittien osalta tarkistetaan käytetty pakkaus. |
| Välitön tarjoilu erotettu ennakkovalmistelusta | [Ruokavirasto: jäähdyttäminen](https://www.ruokavirasto.fi/elintarvikkeet/elintarvikeala/hygieeninen-toiminta/tuotanto--ja-kasittelyhygienia/jaahdyttaminen/) ohjeistaa aloittamaan jäähdytyksen heti, jos ruokaa ei tarjoilla heti, ja käyttämään matalaa astiaa tai kylmää vesihaudetta. |
| Säilytys 0–+3 °C | [Ruokaviraston lämpötilataulukossa](https://www.ruokavirasto.fi/elintarvikkeet/elintarvikeala/hygieeninen-toiminta/tuotanto--ja-kasittelyhygienia/elintarvikkeet/esimerkkeja-elintarvikkeiden-sailytyslampotiloille/) sulatetuille katkaravuille ja keitetyille jäähdytetyille ravuille annetaan 0–3 °C. Tästä johdettu yhteinen reseptiohje on toimituksellinen varovainen valinta. Ravintolataulukkoa ei väitetä kotitalouden lakivaatimukseksi. |
| Enintään 2 h kylmästä; yli +32 °C:ssa 1 h | FDA:n tarjoiluohje; resepti suosittelee välitöntä tarjoilua. |
| Tarjoilussa lämmenneet tähteet hävitetään | [Ruokaviraston kotikeittiöohje](https://www.ruokavirasto.fi/elintarvikkeet/ohjeita-kuluttajille/kasittely-ja-sailyttaminen/lampotila/tietoa-elintarvikkeiden-sailytysajoista/) erottaa nämä koko ajan kylmänä säilyneestä ruoasta. |

Viranomais- ja valmistajasivut luettiin 1.12.2026. Lähdevarmennus ei yksin ole Chat 2:n riippumaton päätös.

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

## Jäljellä olevat todelliset päätökset

1. **Chat 2:** riippumaton FI-lähde-, ruokaturvallisuus-, allergeeni- ja laatupäätös yllä yksilöidylle versiolle; löydökset ja mahdolliset korjaukset samaan PR:ään.
2. **Chat 3:** [ravinto-/GK-pidätyksen valmistelu](../../nutrition/reviews/cajun-taytetyt-kananmunat.md), annos- ja merkitysvastaavuus. Erityisesti neljän valinnaisen `null`-makrokentän poistaminen tarkoittaa edelleen puuttuvaa tietoa, ei nollaa.
3. **Chat 1:** käsittelee päätökset, sitoo lopullisen julkaistavan tiedoston hyväksyntätietueeseen ja tarkistaa uuden HEADin sekä nykyisen mainin portit. Käyttäjä pyysi tämän reseptin erillistä vaiheittaista julkaisua; muita keskeneräisiä reseptejä ei liitetä erään.
4. Hyväksytty merge, saman main-commitin CI ja suojatun `recipavo-production`-ympäristön täsmällisen revision tuotantopäätös sekä julkisen sivun varmennus ovat erillisiä vaiheita.

Käyttäjän 1.12.2026 antaman määräyksen mukaan rikkinäinen Repo Guard on pois tästä työnkulusta korjaukseen asti. GitHubin haarasuojauksia tai tuotannon Environment-porttia ei muuteta. Keskustelujen selaimella lukeminen estyi hostin käyttöoikeusrajassa; Chat 2:n ja Chat 3:n päätöksiä ei korvata oletuksilla.
