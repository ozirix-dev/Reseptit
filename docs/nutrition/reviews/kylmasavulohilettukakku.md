# Kylmäsavulohilettukakku kurkulla ja mädillä – ravintotietojen rajaus

Päiväys 21.11.2026. Tarkastaja: ChatGPT Chat 4 (tekoälyn lähde- ja videohavaintojen vertailu; ei kokkikokeilua).

## Reseptiversio ja alkuperä

- Suomenkielinen lähde: `reseptit/alkuruoat/kylmasavulohilettukakku.md`.
- Lähdetiedoston SHA-256: `c1e1715ec8c4c59f0b767c4d67bffd0ff9c3ff210a05644bca8995c200916a10`.
- Käyttäjän lähettämä 44,9 sekunnin Snack Porch -Facebook Reels -tallenne näyttää ohuet letut, raastetun tuorekurkun, hienonnetun tillin, paksun vaalean täytteen, viipaloitua savulohta kerroksissa ja oranssinpunaista mätiä päällä. Tallenne ei osoita täytteen tarkkaa maitotuotetta, grammoja eikä mädin kalalajia.
- Lettutaikinan määrien vertailulähde on Patient.info 29.1.2026. Savulohen ja mädin 8 annoksen käyttötapaa tukee Yhteishyvä; kurkun, tillin, savulohen ja kermamaisen täytteen yhdistelmää tukee Freespiritfood. Näiden ohjeet eivät ole Facebook-videon todistettu transkriptio.
- Uuden sovituksen 13 ainesrivin määrät eivät ole kaikki suoraan videosta vahvistettuja. Kokki-3 hyväksyi 21.11.2026 suhteet toimituksellisena vaihtoehtoisena reseptinä (PR #784, kommentti 7061979729): 150 g 28 % ranskankermaa ja 250 g viipaloitua kylmäsavulohta perustuvat Yhteishyvän kahdeksan annoksen 150 g ranskankerma- ja 250 g savustetun kirjolohen määriin, mutta kalatuote ja muu täyte ovat itsenäinen sovitus. Toimitukselliset määrät ja lähdevertailu on hyväksytty, kuva sisältyy omaan SHA-256-varmennettuun Git-overlayhin ja FI-reseptin tila on `published`. Tuotantoon vieminen edellyttää vielä uuden täsmä-HEADin CI-hyväksyntää. Videon alkuperäisten ainesmäärien ei väitetä olevan tiedossa.

## Ravintolaskennan tila

**Päivitys 1.1.2027:** alla oleva pidätys on korvattu. Tuorejuuston rasvapitoisuus on
täsmennetty noin 25 prosenttiin, ja arvot on laskettu uudesta ainesosaluettelosta.
Laskelma: `docs/nutrition/calculations/kylmasavulohilettukakku.json`. GK on yhä
määrittämättä. Alla on aiempi kirjaus historiana.

**WITHHELD_SOURCE_INCOMPLETE.** Kaikki neljä numeerista makrokenttää jätetään tyhjiksi. Ei laskettua hiilihydraattien netto-/kokonaismäärää, proteiinia eikä rasvaa.

Aikaisempi 14 ainesrivin malli ei vastaa käyttäjän videota. Uudessa 13 rivin sovituksessa on mm. 100 g mätikoriste, 150 g ranskankermaa, 150 g kurkkua ja 250 g lohiviipaleita. Tarkkaa koostumusta tai raaka-aineiden vastaavuuksia (Fineli/AFCD) ei ole vielä todennettu. Aikaisemmasta reseptistä ei saa kierrättää ravintoarviota. Määrät, tuotekohtaiset rasva- ja hiilihydraattiarvot, kuitu ja mahdolliset yksikkömuunnokset on sidottava uuteen reseptiversioon ennen numeerista laskentaa.

## GK / GI

**GK: ei määritetty.** Vehnälettukakulle ei ole tähän reseptiversioon sidottua hyväksyttyä GI- tai GK-evidenssiä. Keto- tai gluteeniton-luokitusta ei tehdä.

## Kylmän kalan turvallisuus

Kylmäsavulohi ja pastöroimaton mäti ovat Ruokaviraston listeriariskielintarvikkeita. Raskaana oleville, ikääntyneille ja vastustuskyvyltään heikentyneille tätä kylmänä tarjottavaa versiota ei tule suositella sellaisenaan. Kylmäsäilytys mieluiten 0–3 °C:ssa, pakkausten viimeiset käyttöpäivät, lyhyt tarjoiluaika ja avaamisen jälkeen nopea käyttö. Pakastaminen ei tuhoa listeriaa.

## Lähteet

- Video: https://www.facebook.com/reel/4556714911264526
- Taikina: https://patient.info/recipes/high-protein-recipes/smoked-salmon-crpe-torte
- Mädillä koristeltu lettukakku: https://yhteishyva.fi/reseptit/savulohi-lettukakku/2rs9jtHfzNUnexz7u9F2wk
- Kurkun, lohen, tillin ja mädin yhdistelmä: https://freespiritfood.net/2020/12/27/smoked-salmon-with-crepes-cucumber-and-herbed-creme-fraiche-and-caviar/
- Ruokavirasto, listeria: https://www.ruokavirasto.fi/elintarvikkeet/ohjeita-kuluttajille/ruokamyrkytykset/ruokamyrkytyksia-aiheuttavia-bakteereja/listeria/
- Ruokavirasto, kalatuotteiden säilytys: https://www.ruokavirasto.fi/elintarvikkeet/ohjeita-kuluttajille/kasittely-ja-sailyttaminen/hygienia-kotikeittiossa/kala/mikrobiologiset-vaarat-ja-muut-riskit/

## Kuvan lähde- ja julkaisutarkiste

Videon kerrosrakenteen ja mätipinnan mukainen tekoälyhavainnekuva on `kuvat/alkuruoat/kylmasavulohilettukakku.webp`, 720 × 720 px, 64232 tavua, SHA-256 `1976bc5f009f794704456d9bc23478de9409d71b16351f7f858237ce69bd0fc6`. Lisäkuva hyväksytään vain `assets/images.tracked-overlays.json`-tiedostossa kiinnitetyillä tavuilla; vanhaa 396 kuvan R2-pakettia ei korvata eikä R2-arkiston tarkistuksia ohiteta.
