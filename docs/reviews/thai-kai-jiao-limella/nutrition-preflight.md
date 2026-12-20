# Thaimaalainen limemunakas – ravintotiedon ennakkotarkistus

Tila: **alustava, riippumaton arvio puuttuu**. Lähde:
`reseptit/aamupalat/thai-kai-jiao-limella.md`, SHA-256
`0cb2d6965a8b72ceb440d878b51c03a7a0f641cf59e79f935de1fefda7ead54b`.
Resepti on luonnos; annoksia on yksi. Aineisto ei ole hyväksytty
ravintolaskelma, ruokaa ei ole punnittu eikä laboratoriomittauksia ole tehty.

## Lähtötietojen rajaus

| Raaka-aine | Esiselvitys ja epävarmuus |
| --- | --- |
| 3 kananmunaa | Repon vertailulaskennassa M-muna on 55 g kuorettomana; kolme olisi 165 g. Resepti ei määritä munakokoa, joten tämä on skenaario, ei mitattu massa. |
| 2 rkl rypsiöljyä | Repon vertailutietueessa 1 rkl on 13,5 g eli pannulle yhteensä 27 g. Ruoan mukana syödyn öljyn määrä on tuntematon. |
| Kalakastike, yhteensä 1 tl ja 1 rkl | 20 ml koko valmistuksessa. Valmisteen koostumus ja tiheys sekä pöytäkastikkeen syöty osuus vaihtelevat; määrää ei oleteta kokonaan syödyksi. |
| Limen mehu, yhteensä 1 tl ja 1 rkl | 20 ml valmistuksessa, josta osa pöytäkastikkeessa. Syöty osuus ja massa puuttuvat. |
| Chili ja salottisipuli | Yksi chili ja puolikas sipuli: syötävät grammamäärät sekä kastikkeen syöty osuus puuttuvat. |
| Korianteri ja thaibasilika | Koristelumäärät ovat määrittämättömiä, joten niitä ei voida sisällyttää täsmälliseen laskentaan. |

Vertailutietue on repon
[thai-kai-jiao-yrteilla.json](../../nutrition/calculations/thai-kai-jiao-yrteilla.json):
se käyttää Finelin kananmunan (858) ja rypsiöljyn (535) tietueita sekä
kaupallisen kalakastikkeen AFCD-sijaisarvoa. Se koskee **eri reseptiä**:
sen annoskohtaisia tuloksia ei siirretä tähän. Tuotekohtaista vastaavuutta
ei ole tässä varmennettu.

## Alustava ehdotus katselmointiin

- Reseptissä ei ole numeerisia ravintoarvokenttiä. Älä esitä puuttuvia
  arvoja nollina. Ehdotus on pitää luvut julkaisematta, kunnes laskenta
  on lähteistetty ja riippumattomasti arvioitu.
- Numeerinen GK ei ole määritetty. Sen mahdollinen `unavailable`-päätös
  vaatii erillisen perustellun arvioinnin, eikä sitä kuitata tässä.
- Laskentaa varten on ensin päätettävä ja dokumentoitava syötävän kastikkeen
  määrä, öljyn käsittely, painomuunnokset ja valittujen tuotteiden vastaavuus.
  Kaiken pannulle mitatun öljyn käyttäminen skenaariona on mahdollista vain
  selvästi nimettynä oletuksena, ei mitattuna imeytymisenä.
- Tämä valmistelu ei ole riippumaton ravintoarvio eikä julkaisuhyväksyntä.
  Reseptin `status: draft` ja katselmoinnin `decision: hold` säilyvät.
