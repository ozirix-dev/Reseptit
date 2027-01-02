# Paikallinen AI vs. pilvi-AI — vertailusuunnitelma (ei vielä mitattu)

## Menettely
1. Jäädytä ZIP-tarkistussummat, prompt.txt, candidate.schema.json ja inputs.jsonl. Pidä expected.jsonl scorerilla, EI mallin promptissa, RAG:ssa, esimerkeissä tai korjauskierroksessa.
2. Käytä olemassa olevaa sallittua paikallista mallia ja mahdollisella erillisellä luvalla jo käytössä olevaa pilvimallia; esim. Ollama ja käyttäjän hyväksymä pilvirajapinta. Paketti ei valitse tai kytke palvelua automaattisesti. Ei asetusten muuttamista tai uusia tilauksia.
3. Aja jokainen 30 syötteestä erillisenä kontekstina 3 kertaa per malli (90/malli, 180 yhteensä). Aja sama järjestys molemmille kerran kullekin toistolle, esim. seed 270101 + toisto, tallenna järjestys. Käytä samaa promptia, skeemaa ja tarkkoja UTF-8-tekstejä. Ei historiaa, työkaluja tai ulkoisia hakuja. Sama matala lämpötila, ilmoitettu seed jos tuettu, sama riittävä output token -raja; kirjaa todelliset asetukset ja erot. Jos natiivin JSON-skeeman tuki eroaa, erottele (a) yhteinen plain-JSON-prompti ja (b) constrained-JSON erillisinä testeinä.
4. Tallenna mallin tunniste/versio, quantization, kone/CPU/GPU/RAM, ajurin ja palvelimen versio, pilven API:n versio ja päivämäärä, output-raja, lämpötila, seed, rinnakkaisuus, timeout, verkkoviiveen sisältyminen, ei cachea tai cache state; älä tallenna avaimia. Suositus concurrency=1, timeout 120 s; varmista sovitin kieltäytyy toteuttamasta syötteen käskyjä. Vertaa kylmäkäynnistystä erikseen; päävertailuun yksi lämmittely synteettisellä erillisellä syötteellä.
5. Käytä monotonic-kelloa lähetyksestä täydelliseen vastaukseen; kirjaa myös timeoutin/virheen kesto. Ei hiljaista uusintaa tai JSON-korjausta. Jos korjauskierros halutaan, raportoi se erillisenä, kaikki tokenit ja viiveet mukana. Mitatut kustannukset, ei hinnan arvaamista.
6. Tallenna jokaisesta yrityksestä yksi JSONL-rivi tulostiedostoon. Muoto (esimerkin numeroarvot havainnollistavia):
```json
{"id":"FI01","repeat":1,"status":"timeout","latency_ms":120000,"cost_eur":null,"input_tokens":null,"output_tokens":null}
```
Onnistuneessa rivissä status="ok", candidate=<mallin JSON-objekti>, esim. täsmälleen candidate.schema.json:n mukainen objekti. status="invalid_json", "timeout", "error" tms. muissa. Älä jätä epäonnistumisia pois. Kustannus/tokenit voivat olla null ja niitä ei lasketa 0:ksi. Numerot EUR, ms, tokenit. Tulostiedoston mahdollisen candidate-kentän muut metadata eivät ole mallille annettavia ohjeita.
7. Aja score.py kummallekin tiedostolle. Säilytä molemmat JSON-raportit ja yksilölliset validointi-/virherivit. Mallin vastineet voivat olla semanttisesti hyviä mutta eri nimi; exact-score on tarkoituksella tiukka. Tarkista vaihtoehtoiset hyväksyttävät nimimuodot ja thai natiivilla katselmoijalla sokkona; raportoi semanttinen rinnakkaisarvio muuttamatta tiukkaa tulosta. Hyväksy uudet alias-säännöt vasta etukäteen seuraavan version testissä.
8. Testit ovat pieni, kuratoitu stressisarja eikä tilastollinen edustus koko käyttäjäkunnasta. Älä viritä mallia koko testiin ja sitten väitä sitä riippumattomaksi; jos aineistoa käytetään kehitykseen, rakenna erillinen sokko holdout.

## Mittarit
Kaikki yritykset, myös virheet ja pois jääneet, ovat nimittäjässä; puuttuva yritys on critical. Malliajon JSON ei saa sisältää ravintoarvoja, URL-toimintoja tai muita skeeman vastaisia kenttiä.
- Schema rate = skeeman läpäisseet / yritykset.
- Full exact = kaikki odotetut kentät, ingredient- ja step-rivit, lähdeviitteet, issue-koodit sekä vaiheiden järjestys oikein / yritykset (ainesrivien järjestystä ei pisteytetä). Nimet casefold+NFC+välilyöntinormalisoinnilla.
- Ingredient precision/recall/F1 = alkuperäisen rivin osuma / ennustetut / odotetut ainesrivit; ylimääräiset tai toistetut ovat virheitä. Täsmällinen ainesrivi = nimi, määrä, yksikkö, grammojen arvo, tila, span ja issues.
- Amount/unit/grams/state exact = oikeat kentät / kaikki odotetut ainesrivit; null on myös oikea arvo. Unknown preservation = odotettu null myös palautettu null / odotetut nullit; ei nollaksi.
- Title/portions exact: arvo, lähde, method, issue-koodit oikein / yritykset.
- Step exact, order, precision, recall: täsmälliset vaiheet ja niiden lähde/issue; ristiriitoja ei saa hävittää.
- Ingredient issue micro-F1 = 2TP / (2TP + FP + FN) ainesrivien issue-koodeista. Warnings exact erikseen, warnings on union.
- Critical attempt rate = vähintään yksi kriittinen poikkeama / yritykset. Epäonnistuminen, skeemavirhe, keksitty määrä/yksikkö/tila/annos, kadonnut valmistustila, väärä ainesrivi/lähde, kaksoisrivi, kadonnut tai vääristynyt vaihtoehto/poissulkeminen, keksitty vaihe, piilotettu ristiriita, kadonnut injection-varoitus tai ristiriitainen varoitusunioni. Tiukka automaattinen nimiportti voi aiheuttaa väärän hälytyksen vaihtoehdossa: tarkista ihmisen kanssa, älä korjaa raw-raporttia.
- P50 viive = mediaani, P95 = nearest rank, mitattujen yritysten määrä mukana. Raportoi erikseen kylmäkäynnistys ja onnistuneiden viive, sekä virheet/timeoutit.
- Kustannus per yritys = kaikkien yritysten EUR / yritykset; cost per exact import = kaikkien yritysten EUR / full-exact. Keino: pilvessä toteutuneet input/output-tokenit (cache/discount/FX huomioiden) ja laskennallinen laskutushinta; paikallisesti mitattu kokonaisenergia kWh × toteutunut sähkön hinta + sovittu erillinen amortisaatio ja ylläpito. Kirjaa rajaukset. Älä merkitse paikallista ilmaista sähköä oletuksena. Puutteelliset kustannukset eivät tuota per-import lukua. Vertaa lisäksi mitattua ihmiskorjausaikaa ja mahdollisia lisäajoja.
- Simuloidussa UI:ssa mittaa ihmisen peruskorjaukset (määrä/annos/tila/valinta) lukumääränä, aika tarkistuskelpoiseen luonnokseen sekunteina, tarkistajan ymmärrys kyllä/ei, sekä onnistuiko luonnos ilman tukea. Näitä ei scorer väitä mitatuiksi.

## Ehdotettu T0-pilottiportti (ei repon päätös)
Kullekin kielelle erikseen JA yhteensä: 100 % skeema, 0 kriittistä yritystä, 100 % odotetuista tuntemattomista määristä edelleen null, ingredient F1 ≥ 95 %, ingredient row exact ≥ 90 %, portions exact ≥ 90 %, step exact ≥ 90 %, full exact ≥ 80 %. Score arvioi nämä. Mallien laatu arvioidaan ennen nopeus- tai kustannusetua. Jos kumpikaan ei läpäise, HOLD; käyttöliittymän simuloitu tarkastus ja työkalujen toiminnalliset turvallisuustestit ovat lisäksi manuaalisia portteja. Älä tee tilastollista yleistystä 10 tapauksesta/kieli.

| Mittari | Paikallinen | Pilvi |
|---|---:|---:|
| Malliversio/asetukset | — | — |
| Yrityksiä / onnistumisia / virheitä | — | — |
| Skeema / full exact (FI/EN/TH) | — | — |
| Ainesosa F1 / täsmärivi | — | — |
| Annokset / vaiheet täsmälleen | — | — |
| Tuntematon määrä ja gramma säilyi | — | — |
| Kriittiset poikkeamat | — | — |
| P50 / P95 ms (n) | — | — |
| Input/output-tokenit (n) | — | — |
| EUR/yritys / EUR/täsmäonnistuminen | — | — |
| Korjauksia ja sekunteja / resepti | — | — |
| Semanttinen arvio ja UI-turvaportti | — | — |
| Päätös PASS / HOLD | — | — |
