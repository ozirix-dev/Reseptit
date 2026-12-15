# Juhlapöydän 14 suomenkielistä alkuruokaluonnosta

15.12.2026 • Recipavo • Kaikki 14 tiedostoa ovat luonnoksia. Ei julkaisupäätöstä.
Reseptit on sovitettu ozirix-dev/Reseptit-repon lähdemuotoon (main be94ed2e6398c1c0583fd9f12c24b4ed2b41e4d1).
Reseptien lähdecommit on [a5611b3291](https://github.com/ozirix-dev/Reseptit/commit/a5611b32910fc59afce64e8d9d40bce23b2ea5b0). Laskelmat on sidottu tiedostoihin SHA-256-tarkisteilla.

## Rajaus

- Asetelmien esikuvat ovat Savory Daily Recipesin kuvissa. Ohjeet, ainesmäärät ja muunnelmat ovat toimituksellisia sovituksia. Ei koekeittiötestiä.
- Korttien kieli on suomi. Kuvat, käännökset, GK, tuotekohtainen ravintonäyttö ja riippumaton julkaisutarkastus puuttuvat. Luokkia keto ja vhh_tiukka käytetään valmistelun tavoitteina. Ravintokentät odottavat hyväksyttyä näyttöä.
- Jokaisen kortin määrät ovat syötäviä grammoja. Munien grammamäärä tarkoittaa kuoretonta raakapainoa, kappalemäärät ovat apumittoja. Kypsät palkokasvit ja oliivit punnitaan valutettuina. Koristeet luetaan mukaan. Keitettäessä ei lisätä rasvaa. Pienestä siistimishävikistä ei tehdä vähennyksiä. Tarjotin jaetaan tasan niin, että kukin saa saman osuuden jokaista ainesta.
- Näytetyt arviot edellyttävät vastaavia aineksia. Tarkista erityisesti kinkku, salami, tuorejuusto, juustoraasteet, sinappi, suolakurkku ja hummus. Käytä sianlihasta tehtyä salamia. Tuotemerkit eivät ole tiedossa.
- Mustat oliivit on mallinnettu kypsinä säilykeoliiveina, kirsikkatomaatit punaisina tomaatteina, savupaprika paprikajauheena ja valkoiset pavut kypsinä valutettuina papuina. Suomalaisissa tuotteissa ja lajikkeissa voi olla eroja.

## Laskenta

USDA FoodData Central, SR Legacy, huhtikuu 2018. [Aineisto](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip).
ZIP SHA-256 b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0.
Jokaisella ainesrivillä on FDC-tunnus. Laske raaka-aineen grammamäärä kertaa arvo per 100 g ja jaa sadalla. Laske osuudet yhteen ja jaa annosmäärällä. Pyöristä vasta lopuksi.
Nettohiilihydraattien arvio = USDA:n hiilihydraatit erotuksena (1005) miinus ravintokuitu (1079). EU-pakkauksen hiilihydraatista kuitua ei vähennetä uudelleen.
Lähderivien per100 ja part ovat järjestyksessä kokonaishiilihydraatti, kuitu, proteiini (1003), rasva (1004). Kaikki arvot grammoina. per_serving_g sisältää lisäksi ensimmäisenä nettohiilihydraatit.
Kyseessä on alustava laskelma. Riippumaton ravinto- ja sisältötarkastus on vielä tekemättä.

## Alustavat arviot annosta kohti

[Aineskohtaiset laskelmat](aineskohtaiset-laskelmat.json) sisältävät kunkin version lähdetunnukset, määrät ja tarkisteen.
Arvot on pyöristetty kahteen desimaaliin vasta annosjaon jälkeen. Taulukon yksikkö on gramma.

| Reseptitunnus | Annoksia | Netto-HH | Kokonais-HH | Kuitu | Proteiini | Rasva |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [perhoset-veneet-ja-munasienet-keto](../../../reseptit/alkuruoat/perhoset-veneet-ja-munasienet-keto.md) | 6 | 3,64 | 5,27 | 1,63 | 12,13 | 16,95 |
| [perhoset-veneet-ja-munasienet-vhh](../../../reseptit/alkuruoat/perhoset-veneet-ja-munasienet-vhh.md) | 6 | 6,99 | 9,55 | 2,56 | 13,96 | 19,25 |
| [uudenvuoden-juustokello-keto](../../../reseptit/alkuruoat/uudenvuoden-juustokello-keto.md) | 8 | 3,58 | 5,44 | 1,86 | 16,79 | 27,43 |
| [uudenvuoden-juustokello-vhh](../../../reseptit/alkuruoat/uudenvuoden-juustokello-vhh.md) | 8 | 7,02 | 8,59 | 1,57 | 15,25 | 19,57 |
| [kinkku-ja-salamiruusutarjotin-keto](../../../reseptit/alkuruoat/kinkku-ja-salamiruusutarjotin-keto.md) | 8 | 3,50 | 4,40 | 0,90 | 16,82 | 16,09 |
| [kinkku-ja-salamiruusutarjotin-vhh](../../../reseptit/alkuruoat/kinkku-ja-salamiruusutarjotin-vhh.md) | 8 | 7,17 | 8,89 | 1,72 | 16,43 | 13,56 |
| [taytettyjen-munien-joulukuusi-keto](../../../reseptit/alkuruoat/taytettyjen-munien-joulukuusi-keto.md) | 8 | 0,98 | 1,25 | 0,27 | 7,31 | 10,08 |
| [taytettyjen-munien-joulukuusi-vhh](../../../reseptit/alkuruoat/taytettyjen-munien-joulukuusi-vhh.md) | 8 | 5,37 | 7,82 | 2,45 | 9,64 | 6,32 |
| [juustolumiukot-keto](../../../reseptit/alkuruoat/juustolumiukot-keto.md) | 6 | 3,83 | 4,15 | 0,31 | 9,47 | 20,93 |
| [juustolumiukot-vhh](../../../reseptit/alkuruoat/juustolumiukot-vhh.md) | 6 | 8,14 | 9,64 | 1,50 | 7,90 | 19,76 |
| [joulukaarot-juustotahdella-keto](../../../reseptit/alkuruoat/joulukaarot-juustotahdella-keto.md) | 4 | 3,98 | 6,12 | 2,14 | 11,41 | 19,66 |
| [joulukaarot-juustotahdella-vhh](../../../reseptit/alkuruoat/joulukaarot-juustotahdella-vhh.md) | 4 | 8,71 | 11,45 | 2,74 | 13,39 | 13,44 |
| [joulupukin-juustolautanen-keto](../../../reseptit/alkuruoat/joulupukin-juustolautanen-keto.md) | 8 | 2,51 | 2,75 | 0,24 | 13,84 | 19,70 |
| [joulupukin-juustolautanen-vhh](../../../reseptit/alkuruoat/joulupukin-juustolautanen-vhh.md) | 8 | 7,44 | 8,98 | 1,54 | 11,83 | 17,38 |

## Menetelmien taustaa

- [Valio – täytetyt kananmunat](https://www.valio.fi/reseptit/taytetyt-kananmunat/) tukee kovaksi keittämisen, jäähdyttämisen ja täyttämisen menetelmää. Täytteet ja sommittelu on suunniteltu erikseen.
- [FDA – kananmunien käsittely ja tarjoilu](https://www.fda.gov/food/buy-store-serve-safe-food/what-you-need-know-about-egg-safety).
