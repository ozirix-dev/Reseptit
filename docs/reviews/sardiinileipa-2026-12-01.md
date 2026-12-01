# Sardiinileivän lähde- ja luonnostarkistus

Päivä: 1.12.2026. Sääntöpohja: main
`0372cac9fed25e07bfbc043ab72db06eaf646741`.

Resepti: [sardiinileipa](../../reseptit/valipalat/sardiinileipa.md).
Tila: suomenkielinen `draft`; ei ravintolukuja, numeerista GK:ta tai
ruokavalioluokitusta. Kuva ja käännökset ovat valmistelematta.

## Toimeksianto ja tarkistuksen rajaus

Käyttäjä pyysi tarkistamaan Maitokolmion sardiinileipäreseptin Chat 1–3:n
rooleissa Reseptit-repon sääntöjen mukaan ja avaamaan valmiista paketista
Draft-PR:n. Käyttäjä nimesi tämän istunnon Reseptit Preflightiksi.
Tehtävän yksi kirjoittaja ja PR:n omistaja on **Reseptit Preflight**;
Chat 1–3 ovat tässä tarkastelunäkökulmia, eivät istunnon tunnuksia.
Erilliset avustajat tarkistavat Chat 2 -roolin
lähde-/laatuasiat ja Chat 3 -roolin ravinto-, GK- ja turvallisuusasiat.
Kyse on tämän istunnon roolitarkistuksista, ei muiden aktiivisten
Chat-keskustelujen kuittauksista tai julkaisuhyväksynnästä.

Sovellettu ohjeistus: [AGENTS.md](../../AGENTS.md),
[README](../../README.md), [tietomalli](../../site/src/content/schema.ts),
[kirjoitusohje](../kirjoitusohje.md),
[ravintoevidenssi](../nutrition-evidence.md),
[ravintolaskennan säännöt](../nutrition/README.md),
[annoksen GK](../nutrition/glycemic-portion-policy.md) ja
[kuvien työnkulku](../image-lifecycle-workflow.md).

## Lähteet ja vastaavuus

Tarkistettu 1.12.2026:

1. [Maitokolmion oma sardiinileipäresepti](https://www.maitokolmio.fi/reseptit/sardiinileipa/)
   on ensisijainen määrä- ja menetelmälähde. Käyttäjän
   [Facebook-reelistä](https://www.facebook.com/reel/1794849674999471)
   toimittama reseptiteksti vastaa valmistajan reseptisivua.
2. [Maitokolmion Sipaisu-tuotesivu](https://www.maitokolmio.fi/tuotteet/sipaisu/)
   vahvistaa, että tuote sisältää pastöroitua kermaa ja kasviöljyä.
   Se säilytetään samana tuotteena; tavallinen voi ei ole varmennettu korvaus.
3. [John Westin sardiinit oliiviöljyssä](https://johnwest.fi/tuotteet/sardiineja-oliivioljyssa-120g/)
   tukee käyttövalmiin säilykkeen lämmittämistä valmistustapana. Tätä
   vertailutuotetta ei ole valittu reseptin kalaksi: sen pakkauskokoa,
   valutettua painoa tai ravintoarvoja ei siirretä laskentaan.

Lähteen saanto on neljä leipää ja kokonaisaika 20 minuuttia. Leipä muunnettiin
ainesriville neljäksi viipaleeksi lähteen oman ensimmäisen työvaiheen
perusteella; lähteen ⅓ leipää säilyy huomautuksessa. Annoslaskurin yksi
käyttöannos tarkoittaa yhtä leipää. Tämä ei ole päätös neljästä täysikokoisesta
ateria-annoksesta.

Kalalle säilyvät kaksi purkkia oliiviöljyssä ja valutus. Maustelevitteen
määrät säilyvät: Sipaisu 50 g, kumpaakin yrttiä 2 rkl ja sitruunankuorta
1 tl. Ripauksille ja viimeistelyaineksille ei keksitty grammoja. Lähteen
aineslista sallii viimeistelyyn tillin tai ruohosipulin, vaikka viimeinen
vaihe mainitsee molemmat; luonnoksessa säilytetään aineslistan vaihtoehto.
Levitteeseen tulevat edelleen molemmat yrtit. Paistorasvaa, lämpötilaa tai
tarkkaa pannuaikaa ei lisätty lähteettä.

Ohjeen sanamuoto on toimituksellinen. Julkaistu valmistusohje ja video eivät
ole näyttö Recipavon omasta valmistamisesta, maistamisesta tai punnituksesta.
Oman koekeittiön puute ei yksin ole julkaisueste.

## Chat 3: allergeenit, ravinto ja GK

Kala ja maito ovat tunnistettavissa olevat allergeenit. Maalaisleivän
viljalajit ja mahdolliset muut allergeenit on tarkistettava valitusta
tuotteesta. Gluteenittomuus-, keto- tai VHH-väitettä ei tehdä. Sipaisun
laktoosittomuusmerkintä ei poista maitoallergeenia.

Valmistustapa koskee käyttövalmiita kaupallisia säilykesardiineja.
Lyhyt pannulla lämmitys ei ole raakakalan kypsennysohje. Tällä rajauksella
lähteen menetelmästä ei tunnistettu olennaista ruokaturvallisuusvirhettä.
Avatun kalapakkauksen säilytyksessä ohjataan pakkauksen omaan ohjeeseen.

Numeerinen ravinto- ja GK-arvio odottaa seuraavien syötteiden täsmennystä:

- Leivän täsmällinen tuote, syötävä yhteispaino ja ravintotiedot.
- Sardiinituote, purkkien koko, valutettu syötävä määrä sekä laskennassa
  käytettävän ravintotiedon vastaavuus valutettuun tuotteeseen. Kaikkea
  purkin öljyä ei oleteta syödyksi eikä kalalle lisätä mielivaltaista
  paistoöljyä.
- Koristeiden ja ripausmausteiden määrät tai ravintolaskennan sallimissa
  rajoissa dokumentoitu yhteinen epävarmuusraja.
- Koko annoksen hiilihydraattiperusta ja leipää vastaava GI-evidenssi,
  jos myöhemmin ehdotetaan numeerista GK:ta.

Neljä makrokenttää jätetään `null`-arvoiksi. Puuttuvaa tietoa ei korvata
nollalla; yhden ainesosan ravintotietoja ei esitetä koko leivän arvoina.
Myös Sipaisun tuotesivun alle-raja-arvot säilyvät rajoina eivätkä muutu
nolliksi. Strict-tietomalliin ei lisätä kcal-, GK- tai allergeenikenttiä.
`GK: ei määritetty` on tässä luonnoksessa rehellinen esitystapa.

Puuttuvat grammamäärät ovat laskennan este ja toistettavuuden avoin asia,
eivät automaattinen yleinen kielto julkaista resepti ilman ravintolukuja.
Erilliset kategoriakohtaiset julkaisuvaatimukset säilyvät alla.

## Chat 2: rakenne ja myöhempi julkaisu

Luonnos käyttää yhtä resepti-identiteettiä ja välipalakategoriaa. Ainesosat
ovat rakenteisissa metatiedoissa. Julkaisemattomille kielille merkitään
`missing`; kielitiedostoja tai hyväksyntätodisteita ei sepitetä.

Luonnokselle kuva on tietomallissa valinnainen. Lähteen valokuvaa tai
käyttäjän ruutukaappausta ei ole kopioitu reseptikuvaksi, eikä
olemattomalle kuvalle ole polkua tai mittatietoja.

Välipalan muuttaminen julkaistuksi edellyttää erikseen
[julkaisuvalidointia](../../site/src/content/recipe-validation.ts) ja
[välipalojen katselmointinäyttöä](../../site/scripts/snack-publication-review.ts):

- Jokaisella ainesrivillä on numeerinen määrä ja yksikkö. Nykyiset
  ripaus- ja viimeistelyrivien `null`-määrät sopivat Draftiin, mutta
  tarvitsevat perustellun toimituksellisen ratkaisun ennen välipalan julkaisua.
- Valmis, hyväksytty WebP-kuva vastaa ruokaa ja kuvatyönkulun vaatimuksia.
- Neljälle makrolle on hyväksytty laskenta tai hyväksytty tietojen
  pidätyspaketti. Pelkkä neljä `null`-arvoa ei ole julkaisuhyväksyntä.
- Vaadittu reseptikohtainen lähde-, sisältö- ja julkaisuevidenssi on sidottu
  täsmälliseen versioon. Mahdollisilla käännöksillä on oma tarkistuksensa.

Pienten aineiden ravintoepävarmuuden salliva sääntö ei poista välipalojen
metatietojen numeerista määräsääntöä. Kumpaakaan ei kierretä keksimällä
uutta mittaustulosta tai kutsumalla keskeneräistä laskentaa hyväksytyksi.

## Tarkistuskuitti

Tarkistetun reseptin SHA-256:
`e13c49f9a87511be4419a07948760fc2eeb67c35ef4ae5c004d142719136f7cd`.
Git-blob: `f837ffc7613b9a1da93f43012d6f95446c8ff50e`.

- Reseptit Preflight / Chat 1 -näkökulma: repon identiteetti, nykyinen main, avoimien PR:ien polut,
  lähteet ja rajatun kahden tiedoston paketin integrointi tarkistettu.
  Mainista ei löytynyt samaa resepti-identiteettiä tai lähdelinkkiä.
- Chat 2 -rooli: **DRAFT-PASS**. Käyttäjän lähdetekstiin verrattiin kaikki
  kymmenen ainesriviä, kolme työvaihetta, saanto sekä repon rakenne- ja
  julkaisuvaatimukset. Havaittu staattinen neljän viipaleen valmistusohje
  korjattiin viittaukseksi ainesluettelon määrään. Saanto nimettiin
  perusohjeen määräksi. Rajattu korjaus ja yllä oleva uusi tiiviste
  tarkistettiin erikseen.
- Chat 3 -rooli: **DRAFT-PASS** samalle reseptiblobille. Tarkistettu
  primäärilähteet, tuotevastaavuus, annosmäärittely, ravinto- ja GK-pidätys,
  allergeenit sekä käyttövalmiin säilykkeen käsittely. Muistion
  lähdevastaavuus rajattiin luettuun reseptitekstiin; koko videon
  läpikatselua ei väitetä.
- Repon `site/scripts/validate-changed-content.ts`: **PASS**, Node.js
  22.23.5; yksi reseptitiedosto, nolla laskentaevidenssitiedostoa ja yksi
  liittyvä reseptitietue. Sama kanoninen skripti suoritettiin
  `node --import tsx` -loaderilla, koska `tsx`-CLI:n IPC-soketti ei ollut
  tässä ympäristössä käytettävissä. Tarkistuksia ei muutettu tai ohitettu.

Ei avoimia sisällöllisiä esteitä tämän Draft-paketin avaamiselle.
GitHub CI kirjataan PR:ään sen todellisen HEADin ja ajotuloksen perusteella.
Tämä muistio ei anna Ready-, merge- tai tuotantojulkaisuhyväksyntää.
