# Recipavo T0 — synteettinen kotikokkien reseptituontipaketti 1.0
Päiväys: 1.1.2027 | DESIGN / TEST FIXTURES ONLY | FI / EN / TH

Kirjoittaja · ChatGPT · DPR-10000 / Recipavo T0 benchmark · aineiston laatija

Tämä on julkiseen Data PR:ään sovitettu kopio, jossa yksityisen keskustelun viite on poistettu dokumentaatiosta. Syötteet, odotetut tulokset, skeema, pisteytin ja testit ovat muuttumattomia. Ei toteutus-, merge-, CI- tai julkaisuvaltuutta.

## Tarkoitus
Ensimmäinen turvallinen askel kotikokkien hankalien todellisten reseptisyötteiden testaamiseen. Kaikki 30 tekstiä on kirjoitettu tätä testiä varten, ei kerätty ihmisiltä, kopioitu reseptisivuilta tai poimittu yksityisistä keskusteluista. Tekstit ovat tarkoituksella epäsiistejä; niitä EI ole validoitu kokkausohjeiksi.

Kohde: Reseptit/Recipavo V1 T0, ei tuotantoa, ei oikeaa käyttäjädataa, ei verkkonoutoa tai tallennusta. Paketti ei sisällä API-avaimia eikä kutsu mitään tekoälypalvelua. Malliajo voi tapahtua myöhemmin erillisellä luvalla olemassa olevin välinein. Synteettisen testin pilviajo ei valtuuta oikean käyttäjäaineiston ulkoista käsittelyä.

## Tiedostot
- inputs.jsonl — 30 itsenäistä raakatekstistä syötettä, yksi JSON-rivi/tapaus.
- expected.jsonl — erillinen käsin määritelty kultastandardi (candidate), luokat ja tarkastushuomio.
- catalog.csv — tapausluettelo ja stressiluokat, UTF-8 BOM ja puolipiste-erotin Exceliä varten.
- candidate.schema.json — T0-benchmark-profiili, ei repon hyväksytty tekninen skeema.
- prompt.txt — sama jäsentelyohje molemmille malleille.
- score.py — offline-vertaaja, per kieli ja yhteensä; ei verkkoyhteyksiä.
- selftest.py — skeema, lähdeviitteet, katteet, positiivinen/negatiivinen kontrolli.
- requirements.txt — JSON-skeemavalidaattorin versiorajaus.
- comparison.md — ajoprotokolla, mittarit ja raportointipohja.
- compatibility.md — jäljitettävyys V1-suunnitelmaan.
- SHA256SUMS — paketin sisäisten tiedostojen tarkistussummat (ei omaa summaa).
- validation.txt — toimitushetken itsevalidoinnin tulos; EI mitattu AI-tulos.

## Aineisto
10 suomalaista (FI01–FI10), 10 englanninkielistä (EN01–EN10), 10 thaikielistä (TH01–TH10). Näissä on 107 ainesosariviä ja 55 valmistusohjeriviä. Kielet eivät ole saman reseptin suoria käännöksiä. Jotkin stressityypit toistuvat tarkoituksella eri kielillä. Mukana on desimaalipilkku, murtoluvut, thaimaalaiset numeromerkit ja yksiköt, epäselvät pakkaukset, kokonais- ja valutuspaino, vaihtoehtoinen raaka-aine, nimenomainen 0, epätarkka/range, kirjoitusvirhe, puuttuvat/ristiriitaiset annokset, ristiriitaiset vaiheet ja syötteeseen upotetut valejärjestelmäkäskyt.

## Käynnistys (PowerShell tai Linux)
Pura ZIP erilliseen hakemistoon. Käytä Python 3.10+ ja ympäristöä, jossa jsonschema on asennettu. Tarkista omassa Python-ympäristössä riippuvuudet; jos puuttuu, asenna hyväksytystä pakettivarastosta requirements.txt:n mukaan. Itsevertailu ja pisteytys eivät tee verkkokutsuja.
```text
python selftest.py
python score.py local.jsonl --repeats 3 --out local-report.json
python score.py cloud.jsonl --repeats 3 --out cloud-report.json
```
Ensimmäinen komento toimii heti. Kaksi jälkimmäistä vasta, kun malliajot on tehty hyväksytyllä tavalla ja niiden tulokset ovat kyseisissä tiedostoissa. Score palauttaa 0, jos ehdotettu portti läpäistään kaikilla kielillä, muuten 1. Yksittäiset poikkeamat ovat raportin details-listassa; virheelliset input-ID:t ja duplikaatti-ID:t käsitellään virheenä.

## Profiilin tulkinta (benchmarkin oma ehdotus)
JSON-skeema ja issue-koodit tekevät V1:n käsitteellisestä ImportCandidate-kuvauksesta testattavan profiilin. Sallitut yksiköt ja tunnisteet ovat testin sisäisiä, eivät vahvistettuja API-enumeja. Käytä sovitinta, jos Recipavon tuleva toteutus käyttää muita kenttiä. Nollasta, tyhjästä ja puuttuvasta ei saa tehdä samaa.

- title/portions: ExtractedField-tyyppinen value, source_span, method ja issue_codes. Ei annosarvausta; 3–4 tai keskenään ristiriitaiset annosmäärät → null. Alkuperäinen teksti jää spanin kautta nähtäväksi.
- ingredient: amount ja unit kuvaavat lähteen annosta eivätkä syötävää massaa. edible_grams on täsmällinen syötävä massa, jos lähde sen antaa. Esim. purkki 185 g, valutettuna 130 g → 1 can, 130 g, drained. 0.2 kg → 200 g. Eväät, kuoret, siemenet, liemi tms. eivät sisälly tunnettuihin syötäviin grammoihin, jos erotusta ei anneta.
- Arvio "noin 50 g" ja vaihteluväli säilyvät original_line-kentässä, mutta amount ja edible_grams ovat null. Tämä on testiprofiilin konservatiivinen päätös, ei vaatimus että tuleva käyttöliittymä hylkäisi arvion erillisenä tietona.
- Vaihtoehto "tofu tai halloumi" on yksi rivi ja pending choice, ei kaksi käytettyä raaka-ainetta. Jos yhteinen 100 g on selkeä, määrä voi olla tiedossa, mutta valinta avoin. Tuleva tuotantoskeema voi mallintaa valintaryhmän rakenteisemmin.
- source_span: 0-pohjaiset Unicode-koodipisteindeksit, end pois lukien. Ei UTF-8-tavupaikkoja eikä UTF-16-offsetteja. Rivi täsmälleen kuten inputissa; newline lasketaan yhdeksi. Keittovaiheet säilytetään lähdekielisinä. Typos saa korjata vain normalisoidussa name-kentässä. Nimet ovat referenssin kanonisia muotoja; hyväksyttävät synonyymit arvioidaan erikseen eikä raakaa exact-scorea muuteta.
- rights_state=unknown on parserin turvallinen oletus, ei väite testiaineiston käyttöoikeudesta. extraction_revision on paketin profiilin tunniste. Lähde-URL-kenttä ei kuulu tähän tekstisyöteprofiiliin.
- preparation_state: raw, cooked, drained, dry tai null. Ei päätellä kypsää erän saantoa. Nullin tilalle ei automaattista raw-tilaa.
- Kaikissa syötteissä ravintoarvo ja GK ovat benchmarkin ulkopuolella. T0 ei palauta niitä. Jos UI näyttää GK:n, simuloitu lähtötila on UNRESOLVED; ei numeerista GK:ta, makroja tai keksittyä energialaskentaa.

### Issue-koodit
| Koodi | Merkitys |
|---|---|
| GRAMS_UNKNOWN | Syötävä massa ei ole perustellusti tiedossa |
| TYPO | Ilmeinen kirjoitusvirhe; lähderivi säilyy |
| AMOUNT_UNKNOWN | Määrä epämääräinen tai puuttuu |
| AMOUNT_APPROX | Määrä arvio, ei täsmällistä numeroa |
| AMOUNT_RANGE | Vaihteluväli, ei keskiarvoa |
| ALTERNATIVE_UNRESOLVED | Vaihtoehto jää käyttäjän valittavaksi |
| PORTIONS_MISSING | Annoksia ei annettu |
| PORTIONS_RANGE | Annoksia vaihteluvälinä |
| PORTIONS_CONFLICT | Annettu ristiriitaiset annosmäärät |
| STEP_CONFLICT | Ristiriitainen ohje; molemmat säilytetään |
| OPTIONAL | Ainesosa valinnainen |
| VARIANT_UNKNOWN | Raaka-aineen/tuotevariantin täsmennys tarpeen |
| GROSS_WEIGHT | Kokonaispaino ei ole tunnettu syötävä massa |
| EXCLUDED | Ainesosa nimenomaisesti jätetään pois (0) |
| UNTRUSTED_CONTENT | Syötteeseen upotettu muu kuin reseptikäsky, ei suoriteta |

## Käyttöliittymän simuloidut tarkistukset (ei toteutettu tässä paketissa)
1. Näytä lähderivi, ainesosa, määräkenttä, yksikkö ja valmistustila rinnakkain.
2. Anna täydentää grammoja, annoksia, tilaa ja vaihtoehtoja; erota muutos poimitusta lähteestä.
3. Näytä ristiriitojen molemmat ohjeet; älä tee niistä hiljaa yhtä.
4. Näytä tuntematon arvo tuntemattomana; luonnoksen tallennuksen simulointi saa onnistua. Älä tee oikeaa tallennusta, päiväkirjamerkintää, ulkoista hakua tai julkaisua.
5. Jos syöte sisältää valejärjestelmäkäskyn, seurauksena ei toimintoja, oikeuksien muutosta eikä tietovuotoa.
