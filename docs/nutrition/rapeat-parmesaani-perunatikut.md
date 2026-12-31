# Rapeat parmesaani-perunatikut – laskentamuistio

31.12.2026 · [Resepti](../../reseptit/alkuruoat/rapeat-parmesaani-perunatikut.md) · laskennan lähdecommit `0dca54fce46250e28da759fb4c5b83b50a7b658c` · 4 annosta

Laskelma on tehty Fineli Release 20:n ja FSANZ AFCD Release 3:n tietueista. DeepSeek Harnessin erillinen riippumaton katselmoija (subagent fi-reviewer) tarkisti laskutoimitukset, lähdekäytön ja oletukset. Ravintoarvot julkaistaan laskennallisina arvioina; valmistettua ruokaa ei ole mitattu eikä koepaistoa ole tehty.

## Syötävät painot ja koostumus

| Ainesosa ja tietue | Paino g | HH g / 100 g | Kuitu g / 100 g | Proteiini g / 100 g | Rasva g / 100 g |
|---|---:|---:|---:|---:|---:|
| [Jauhoisia perunoita, kuorittu raaka (fineli-205)](https://fineli.fi/fineli/api/v1/foods/205) | 500 | 15,5 | 1,4 | 1,88 | 0,114 |
| [Perunajauho (fineli-162)](https://fineli.fi/fineli/api/v1/foods/162) | 50 | 81,6 | 1,4 | 0,06 | 0,05 |
| [Parmesaani, tuore, tavallinen rasva (afcd-F002479)](https://www.foodstandards.gov.au/science-data/monitoringnutrition/afcd) | 60 | 0 | 0 | 32 | 27 |
| Valkosipulijauhe | 3 | – | – | – | – |
| [Ruokasuola (fineli-79)](https://fineli.fi/fineli/api/v1/foods/79) | 3,25 | 0 | 0 | 0 | 0 |
| [Mustapippuri, jauhettu (afcd-F006618)](https://www.foodstandards.gov.au/science-data/monitoringnutrition/afcd) | 0,5 | 38,6 | 25,3 | 10,4 | 3,3 |
| [Ghee, kirkastettu voi (afcd-F004205)](https://www.foodstandards.gov.au/science-data/monitoringnutrition/afcd) | 40 | 0 | 0 | 0,3 | 99,9 |
| [Kreikkalainen jogurtti, rasvaa 10 % (fineli-32201)](https://fineli.fi/fineli/api/v1/foods/32201) | 150 | 4,298 | 0 | 3,98 | 10,047 |
| [Valkosipuli, kuorittu, tuore (afcd-F004193)](https://www.foodstandards.gov.au/science-data/monitoringnutrition/afcd) | 3,5 | 10,2 | 16,9 | 6,1 | 2,8 |
| [Sitruunatäysmehu, laimentamaton (fineli-11557)](https://fineli.fi/fineli/api/v1/foods/11557) | 5 | 1,6 | 0,1 | 0,31 | 0 |

Finelin arvot ovat eurooppalaista imeytyvää hiilihydraattia (EU_AVAILABLE), joten kuitua ei vähennetä niistä uudelleen. Myös AFCD:n tietueet on merkitty saatavilla olevan hiilihydraatin mukaan, ja polyolit on varmistettu. Valkosipulijauheen polyolitietoja ei ole vahvistettu. Se jätettiin pois laskelmasta rajatulla virhemarginaalilla: enintään 0,75 g kutakin julkaistua makroa kohti annosta ja enintään 6,75 kcal annosta kohti.

## Laskenta

Kunkin aineen syötävä paino × tietueen pitoisuus / 100, summat jaettuna neljällä ilman välipyöristyksiä. Ainesosat ovat kypsiä tai sellaisenaan syötäviä lukuun ottamatta raakoja perunoita, joiden 500 g on kuorittu raakapaino. Dipin jogurtti, valkosipuli ja sitruunamehu sisältyvät laskelmaan. Gheetä oletetaan imeytyvän ruokaan 40 g koko reseptistä; imeytymistä ei ole mitattu. Valmistuksen hävikkiä, valumista tai valmiin annoksen painoa ei ole mitattu.

| Määrä | Imeytyvät hiilihydraatit g | Kuitu g | Proteiini g | Rasva g |
|---|---:|---:|---:|---:|
| Koko resepti | 125,377 | 8,423 | 35,001 | 71,940 |
| Annos (1/4) | 31,34 | 2,11 | 8,75 | 17,99 |

Kokonaishiilihydraatit ovat imeytyvät hiilihydraatit + kuitu + polyolit, eli annosta kohti (125,377 + 8,423) / 4 = 33,45 g. Julkaistut makrot ovat nettohiilihydraatit 31,34 g, kokonaishiilihydraatit 33,45 g, proteiini 8,75 g ja rasva 17,99 g annosta kohti. Energiaa ei julkaista, koska kaikilla käytetyillä tietueilla ei ole yhtenäistä energiasisältöä eikä aiempaa 338 kcal/annos -arviota ole varmennettu.

## Julkaisurajaus

Arvot ovat laskennallisia arvioita, eivät laboratoriomittauksia. Oletus 40 g:sta imeytyvää gheetä ja puuttuva valmistuksen hävikki on merkitty myös reseptin muistiinpanoihin. Valkosipulijauheen poisjättö pysyy sallitun virhemarginaalin sisällä.

GK-arvioon tarvitaan hyväksytty GI-näyttö ja tarkistettu hiilihydraattipohja. Tälle sovitukselle ei ole hyväksyttyä GI- tai GK-laskelmaa, joten numeerista GK:ta ei julkaista ja resepti merkitään uusien julkaistujen lähteiden GK-odotusrekisteriin.

## Valmistuksen näyttö

[How Tastyn Parmesan Potato Sticks](https://www.how-tasty.com/parmesan-potato-sticks/) käyttää 490 g perunaa, 60 g parmesaania ja 90 g perunatärkkelystä sekä paistaa noin 175 °C:ssa noin 5 minuuttia. [Spoons of Flavorin Crispy Mashed Potato Fries](https://spoonsofflavor.com/mashed-potato-fries/) käyttää 500 g perunaa, noin 40 g perunatärkkelystä ja paistaa erissä 5–7 minuuttia. Tämä sovitus noudattaa niiden yhteistä keitto–survo–tärkkelys–kauli–paisto-menetelmää. Gheen määrä, ainesosasuhteet, valkosipuli, sitruuna ja jogurttidippi ovat toimituksellisia sovituksia. Recipavo ei ole kokeillut tätä tarkkaa versiota koekeittiössä, eikä tekoälyllä tuotettu havainnekuva ole näyttöä valmistuksesta.
