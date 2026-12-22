# Thaimaalainen limemunakas – ravintotiedon ennakkotarkistus

Tila: **ravintolukujen pidätys riippumattomasti katselmoitu**. Lähde:
`reseptit/aamupalat/thai-kai-jiao-limella.md`, SHA-256
`bb05f2e2502e5636d011dff9724d43b2104d84159cdbe708b9e1a3ce3095b6c8`.
Julkaisuehdokkaassa on yksi annos. Aineisto ei ole hyväksytty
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

## Ravinto- ja GK-pidätyksen perustelu

- Numeerisia makroravintoarvoja ei julkaista: syödyn öljyn ja kastikkeen
  määrää ei ole määritelty ja tuotekohtainen koostumusnäyttö puuttuu.
  Puuttuva tieto ei merkitse nollaa.
- GK jätetään määrittämättä, koska hyväksytty reseptikohtainen laskenta ja
  käytettävissä olevan hiilihydraatin määrä puuttuvat. Ei ruokavalioväitteitä.
- Laskentaa varten on ensin määritettävä syötävän kastikkeen määrä,
  öljyn käsittely, painomuunnokset ja valittujen tuotteiden vastaavuus.
  Kaiken pannulle mitatun öljyn käyttö olisi vain nimetty skenaario.
- GK:n julkinen tieto jää määrittämättömäksi. Erillinen GK-pending-rekisteri
  edellyttää hyväksyttyä laskenta-aineistoa, jota tässä ei ole.

Riippumaton Codex-katselmointi 22.12.2026 hyväksyi yllä olevan pidätyksen
ja GK:n määrittämättömän tilan tämän lähteen SHA-256:lle.
