# Cajun-täytetyt kananmunat — ravinto- ja GK-pidätyksen katselmointi

Päiväys: 1.12.2026. Muistion laatija ja päätöksen kirjaaja: Chat 1. **Tila: varsinainen Chat 3 hyväksyi pidätyksen ja esitystavan omassa rajauksessaan.** Tämä muistio ei ole ravintolaskelma eikä koko reseptin julkaisuhyväksyntä. Päätöksen lähde on [Chat 3:n GitHub-katselmointi](https://github.com/ozirix-dev/Reseptit/pull/1088#pullrequestreview-6130911465).

## Versio ja annos

FI-lähde: `reseptit/alkuruoat/cajun-taytetyt-kananmunat.md`.
Chat 3:n tarkistaman Draftin SHA-256: `312c5ac8fed95a8082d32f0de14144af77cd29f0e4eade6e1da6e4ea111206b3`.
PR #1090:n lopullisen julkaisuvariantin SHA-256: `87dcc2d6c02906076517e317cfb817682ea11463a64ade493ded830ec9a8d146`; Git-blob `8877ef4a1d011fa13cdc7f713ce0c4c97f24400e`.

Chat 1 varmisti 1.12.2026 tavutasolla, että reseptimuutokset katselmoidusta Draftista ovat `status: draft` → `status: published` ja lähdeosion otsikon tekninen normalisointi `## Lähde` → `## Lähteet`, ja laski julkaisuvariantin tunnisteet uudelleen. Muu sisältö on tavuntarkasti sama. Siksi Chat 3:n alkuperäinen rajattu päätös kattaa edelleen saman ravinto/GK-esitystavan ja annosjaon. Alkuperäisen katselmoinnin HEAD ja Draft-tunnisteet säilytetään jäljempänä muuttumattomina.

Kuusi kananmunaa antaa 12 puolikasta. Yksi annos on yksi täytetty puolikas, yksi makkarakiekko ja yksi katkarapu. Ainemääriä tai annosjakoa ei muutettu v3-lähtöluonnoksesta. Rapujen kuorinta ja pyrstön poisto täsmentävät syötävää osuutta mutta eivät anna sille mitattua massaa.

## Miksi numeroarvoja ei ehdoteta

- Kahdelletoista suurelle katkaravulle ei ole varmennettua syötävää grammamassaa. Munien, valkosipulin, sitruunan ja mausteiden kappale-/tilavuusmäärien massavastineita ei ole sidottu toistettavaan laskelmaan.
- Majoneesin, Dijon-sinapin, kypsän savustetun naudanmakkaran sekä mausteseosten lopullisia tuotekohtaisia ravintoarvoja ei ole yksilöity.
- Pannulle tai tarjoiluastiaan jäävän voin/kastikkeen sekä tarjoiltujen sitruunaviipaleiden syötävää osuutta ei ole mitattu. Täyden lähtömäärän sisällyttäminen olisi erikseen ilmoitettava laskentaoletus, ei mitattu saanto.
- [Reseptilähteen](https://www.recipesbykelly.com/seafood-boil-deviled-eggs-garnished-with-shrimp-cajun-seasoning-on-an-oval-serving-plate/) 150 kcal -arviota ei siirretä Recipavon sovitukseen ilman toistettavaa lähdeaineistoa.

Energiaa, neljää makrolukua, numeerista GK:ta tai matalan GK:n luokkaa ei julkaista. Myöskään keto-, vähähiilihydraattisuus- tai gluteenittomuusluokitusta ei esitetä. Puuttuva tieto ei merkitse nollaa.

## Esitystapa ja nykyinen projektimalli

Neljä v3-luonnoksen `null`-makrokenttää jätetään pois valinnaisesta frontmatterista. Tämä säilyttää tiedon määrittämättömänä; se ei muunna arvoja nolliksi eikä hyväksy laskelmaa. Lukijalle puute kerrotaan reseptin Huomiot-kohdassa.

Nykyinen [ravinto-ohje](../../../README.md) ja [julkaistun alkuruokaerän pidätysmuistio](chat4-eight-starters-nutrition-withheld-2026-11-21.md) käyttävät nimenomaista numeroarvojen pidätystä. [Punajuuricarpaccion hyväksyntätietue](../../reviews/new-recipes/punajuuricarpaccio-vuohenjuustolla.json) on rakenteellinen esimerkki: `nutrition: pass` tarkoittaa siinä puuttuvien numeroarvojen esitystavan tarkistusta ja `glycemic: unavailable` määrittämätöntä GK:ta. Se ei anna tälle uudelle reseptille hyväksyntää.

Tälle reseptille ei luoda keksittyä calculation-JSONia, massoja, Fineli-vastineita tai GI-arvoja. Nykyisen GK-putken yleinen uuden FI-reseptin käsittely säilyttää ratkaisemattomat lähtötiedot tyhjinä. Erityisiä GK-poikkeusrekistereitä tai laskentaportteja ei muuteta.

## Chat 3:n todellinen päätös

Katselmoija: **Chat 3**, 1.12.2026. [Päätösviite](https://github.com/ozirix-dev/Reseptit/pull/1088#pullrequestreview-6130911465). Tarkistettu HEAD `906cd26feb84c9fb18474d5231613a0a9e8eca01`, FI Git-blob `d0cc2c55fabd3127d116541dfb9f7c4e7546d443` ja yllä yksilöity Draft SHA-256. Chat 3 luki FI-reseptin, tämän pidätysperustelun, julkaisutietueen ja PR-diffin.

- Annosjako ja 40 minuutin lähdearvion rajaus: **PASS**.
- Ravintolukujen pidätys sekä neljän valinnaisen `null`-makrokentän poisjättö: **PASS**. Puuttuva ei saa julkaisuketjussa muuttua nollaksi.
- Numeerinen GK: **unavailable**, hyväksytty pidätys; ei numeerista GK:ta tai ravitsemus-/ruokavalioluokitusta ilman näyttöä.
- FI-merkitys: kananmunapohja sekä katkarapu- ja savustettu naudanmakkarapäällys. Naudaton korvaus on erillinen muunnelma.
- Ei estäviä löydöksiä Chat 3:n rajauksessa. EN/SV/TH puuttuvat, eikä niille annettu semanttista PASSia.

Chat 3 ei hyväksynyt Chat 2:n puolesta turvallisuutta, kylmäsäilytystä, allergeeneja, lähteen täydellistä vastaavuutta tai kuvaa. Chat 2 ratkaisi aiemman HOLDinsa omalla [lopullisella riippumattomalla PASS-päätöksellään](https://github.com/ozirix-dev/Reseptit/pull/1090#issuecomment-7314132389). Chat 1:n kokoava sisältöpäätös on [valmistelumuistiossa](../../reviews/cajun-taytetyt-kananmunat/valmistelu-2026-12-01.md); tekniset julkaisuportit käsitellään PR #1090:ssa. Julkaisustatuksen ja lähdeotsikon muutokset säilyttävät annosjaon ja ravintoarvojen esitystavan; olennaiset myöhemmät FI-muutokset vaativat deltan tarkastuksen. Recipavon kokkikoetta, punnitusta tai laboratorioanalyysiä ei väitetä tehdyksi.
