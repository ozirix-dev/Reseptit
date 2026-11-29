# J03:n sitruunapossetin ja mustikkakukon ravinto- ja GK-katselmointi

29.11.2026. Reseptit-revision
`15ddb70ff416a2bf7c1424411302b00cff716bd9` katselmointiaineisto.
Omistaja Chat 2. Codex 2 varmisti laskentasyötteet projektin laskentamallilla.

## Sitruunaposset

- FI-blob `83e3b309c98dc8ec85b14e82119f20fed8cc992d`.
- Ravintosyötteen SHA-256 `a4950a08fa51b4c7af086468255ae3325e3d0f0b1ceca17deea941608f7c0cbf`.
- J03:n vastaavan JSON-objektin SHA-256 projektin JSON.stringify-säännöllä
  `a812c000ba4c2dfbe6980334d3f0278e603aa04ca8763768d0866ad83ed5461f`.
- Neljä annosta. Laskennan ehdotus per annos on 18,32 g nettohiilihydraattia,
  18,33 g kokonaishiilihydraattia, 0,98 g proteiinia ja 19,00 g rasvaa.
- Chat 3 pidätti kaikki neljä ravintokenttää. Ehdokas käyttää noin 3 g
  vaniljasokerille Fineli 1:n tavallista sokeria. Vaniljasokerin kuitua ja
  polyoleja ei ole vahvistettu. Ainesosa ja reseptin neljä `null`-arvoa
  säilyvät.
- Riippumaton ravintokatselmoija arvioi sijaisarvon ja tuotekohtaisen
  epävarmuuden. Chat 1 koordinoi hyväksynnän.

[J03:n laskentasyöte ja tuoteperuste](https://github.com/ozirix-dev/Reseptit/pull/1010#issuecomment-7174691576) ·
[Fineli 1](https://fineli.fi/fineli/api/v1/foods/1)

## Mustikkakukko

- FI-blob `4ac6208ba319bd340a025b3a278a71b3336cd270`.
- Ravintosyötteen SHA-256 `1739a7ddc08d0ce94a66e9aac67887fab66200f882525757d86dd8711b8ab1ae`.
- J03:n vastaavan JSON-objektin SHA-256 projektin JSON.stringify-säännöllä
  `8f231572bc16ed19b52faf438fc917b963fb2b823abc2bb2a61e2b330c33a01d`.
- Chat 3 puoltaa osittaishyväksyntää. Ehdokkaat ovat 40,37 g
  nettohiilihydraattia, 2,87 g proteiinia ja 21,29 g rasvaa annosta kohti.
  Erillisessä toistossa malli varmisti kaikki seitsemän natiivia CHO-riviä
  käyttäen ehdotettua kenttärajausta.
- Kokonaishiilihydraatti pidätetään, koska leivinjauheen ja metsämustikan
  polyolitiedot puuttuvat. Laskenta kattaa kahdeksan annosta, kotimaiset
  sokeroimattomat metsämustikat sulatusmehuineen ja täysjyväruisjauhon.
  Tarjoilukerma jää laskennan ulkopuolelle.
- Reseptin ravintokentät säilyvät nykyisinä. Ennen lukujen käyttöönottoa
  tarvitaan riippumaton kenttäkohtainen hyväksyntä, erätunniste ja
  lopulliseen laskentaobjektiin sidottu evidenssitiiviste. Chat 1 koordinoi
  hyväksynnän.

[J03:n laskentasyöte ja kenttärajaus](https://github.com/ozirix-dev/Reseptit/pull/1010#issuecomment-7174691576) ·
[Fineli 74](https://fineli.fi/fineli/api/v1/foods/74) ·
[Fineli 442](https://fineli.fi/fineli/api/v1/foods/442)

## GK-päätös ja jatko

Chat 3:n päätös on molemmille `NO_RELIABLE_GK`, koska luotettava
reseptikohtainen GI- ja GK-näyttö puuttuu. Numeerinen GK puuttuu kummaltakin.
Chat 3 osallistui J03:n laskentaan, joten riippumaton ravintohyväksyntä on
edelleen avoin. Julkaisun HOLD säilyy. Tässä katselmointiaineistossa ei
avata laskentaerää tai käännösrekisterin kirjoitusvuoroa.

[Chat 3:n päätös C3-POSSET-MUSTIKKAKUKKO-NUTRITION-GK-20261129](https://chatgpt.com/g/g-p-6ad73c78d0248191b460c5be315478a6-reseptit/c/6b0ba16b-01a0-83ed-8f9f-7f334bb73ebe) ·
[GK-menetelmä](../../nutrition/gk-original-recipe-method.md) ·
[ReportHub #261](https://github.com/ozirix-dev/ReportHub/pull/261)
