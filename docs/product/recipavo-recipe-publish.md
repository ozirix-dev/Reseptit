# Reseptijulkaisun tilanluku ja erävalmistelu

Aja komennot `site/`-hakemistosta. PR-tilanluku käyttää GitHub CLI:n kirjautunutta lukuyhteyttä ja julkista Recipavon HTTP-vastausta. Rajapintakutsut ovat GET-pyyntöjä.

~~~sh
npm run recipe:publish -- --pr 971
npm run recipe:publish -- --pr 971 --json
~~~

`--head` lukitsee odotetun PR-HEADin ja `--base` GitHubin nykyisen mainin. Komento näyttää vaaditun tarkistuksen, aktiiviset review-päätökset, merge-SHAn ja täsmäävän main-CI:n. Julkaisuajosta se lukee Environment-odotuksen ja saman ajokerran upload- ja varmennusaskeleet. Uusi kutsu lukee pysyvät tiedot uudelleen. `DRAFT_CHECKS_PASSED` ja `READY_CHECKS_PASSED` ohjaavat integraatiovastaavan nykyiseen GitHub-esitarkistukseen.

`VERIFYING` tarkoittaa, että jälkivarmennus on käynnissä. Jos ajo pysähtyi ennen uploadia, `HOLD_BEFORE_UPLOAD` ohjaa tutkimaan työnkulkua. Ohitettu upload kelpaa jälkivarmennuspolkuun vain, kun live-tarkistus onnistui ja varsinainen varmennus käynnistyi.

Jos upload onnistui mutta jälkivarmennus epäonnistui, käytä nykyistä `verify:production`-komentoa täsmälleen julkaistulla artefaktilla ja varmista julkaisun muu näyttö. Etusivun SHA auttaa tunnistamaan revision. Täysi varmennus edellyttää myös oikeaa sisältöä, kuvia, reittejä ja SEO-metadataa. Vanhan julkaisun onnistunut varmennus näkyy tilassa `VERIFIED_PREVIOUSLY`, jos sen revisiota ei vahvisteta nykyiseksi. Suojattu tuotantopäätös säilyy nykyisessä työnkulussa.

## Rajattu odotus

`recipe:publish --pr 975 --wait 600` seuraa GitHubin tilaa yhdessä prosessissa.
Ensimmäinen lukukerta lukitsee PR-HEADin ja mainin, ellei niitä ole annettu
valmiiksi. Aikaraja on 1–1800 sekuntia ja tilapäivitys näkyy vain tilan
muuttuessa. `--json` säilyttää yhden lopputuloksen stdoutissa. Prosessi
pysähtyy, kun seuraava vaihe edellyttää erillistä valtuutettua operaatiota,
tarkistus epäonnistuu tai aikaraja täyttyy. Aikarajalla JSON sisältää
`waitTimedOut: true`. Uusi ajo lukee tilanteen GitHubista.

Ready-tapahtuma voi käynnistää omistajametadata-ajon samalle HEADille.
Odotus huomioi myös GitHubin näyttämät lisätarkistukset ja varmistaa, että
Readyn jälkeen on syntynyt tuore metadata-ajo samalle HEADille. Puuttuva
Ready-tapahtuma tai pelkkä saman sekunnin aikaleima jää odotukseen. Aikaraja on
pollausbudjetti, ja käynnissä oleva GitHub-lukupyyntö voi vielä valmistua.
Voimassa oleva GitHub-esitarkastus, exact-HEAD/base, CI, katselmointi,
omistajuus ja tarvittava omistajan valtuutus ratkaisevat, milloin Ready ja
merge voidaan tehdä. Lukutilan odotus ei siirrä kirjoitusomistajuutta.

## Kanoninen tarkiste ennen pushia

1. Valmistele lopullinen FI-markdown ja haluttu kielirekisteri. Valmistele indeksi nykyistä valtuutettua commit-työnkulkua varten.
2. Kun lopullinen FI-tiedosto on Git-indeksissä, luo katselmointipohja komennolla `npm run --silent recipe:publish -- --template reseptit/paaruoat/esimerkki.md`. SHA-256 tulee indeksin blobista. Pohjan päätös on `hold`.
3. Anna riippumattomalle katselmoijalle ehdokkaan tarkat HEAD- ja base-SHA:t sekä resepti-, kuva- ja laskentatodisteet. Jaa tarvittaessa ehdokashaara ennen PR:n avaamista, jotta puuttuvat hyväksynnät eivät käynnistä julkaisuehdokkaan buildia.
4. Kirjaa katselmointipäätös nykyiseen rekisteriin ja sido se lopulliseen sisältöön. Olennaisesti muuttuneen sisällön tarkistus uusitaan. Käännösten merkitystiivisteet luetaan nykyisen validoinnin muodostamasta ehdokkaasta.
5. Aja alla kuvattu erävalmistelu ennen julkaisu-PR:n avaamista. Avaa Draft-PR, kun julkaisuehdokas läpäisee paikalliset portit.

## Yksi ehdokas valmiille kielille ja resepteille

Uudet reseptit julkaistaan oletuksena erissä. Kokoa usean reseptin hyväksytyt FI-lähteet ja kaikki niiden julkaisuvalmiit EN/SV/TH-versiot yhteen PR:ään ja yhteen suunniteltuun tuotantoajoon. Mukaan otetaan vain olemassa olevat lähde-, kielipari-, ravinto-, GK- ja kuvatarkistukset läpäisseet tiedostot. Jätä keskeneräiset reseptit ja kieliversiot julkaisuehdokkaan ulkopuolelle.

Yhden reseptin julkaisu on perusteltu erikoistapaus. Kirjaa PR:ään, miksi resepti julkaistaan erikseen. Tarkista jokainen resepti erikseen myös eräjulkaisussa ja noudata samoja katselmointi-, CI- ja tuotantoportteja.

[Pilotti 4:n mittaus ja tuotantovarmennus](https://github.com/ozirix-dev/Reseptit/issues/969#issuecomment-7135503374).

~~~sh
npm run --silent recipe:publish -- --prepare --base APPROVED_BASE_SHA --head CANDIDATE_SHA
~~~

Valmistelu edellyttää puhdasta työhaaraa ja GitHubin nykyistä main-SHA:ta. Komento tarkistaa SHA:n GitHub CLI:n lukuyhteydellä ennen paikallisia tarkistuksia ja niiden jälkeen. Muuttunut pohja pysäyttää valmistelun. Komento listaa muuttuneet resepti-identiteetit, julkaisutilassa olevat kielet ja ehdokasta koskevat virheet. Se käyttää uutta FI-julkaisua koskevaa toimitusporttia, muuttuneen sisällön validaattoria ja Git-kuvien overlay-varmenninta. Muuttuneiden GK-pending-reseptien ravintotodisteilta vaaditaan sama kelpoisuus kuin CI:n GK-kattavuusauditoinnissa. `PROJECT_IMAGE_ROOT` voi osoittaa nykyisellä menettelyllä varmennettuun kuvalähteeseen.

Jos osa resepteistä ei läpäise, komento näyttää läpäisseet ja pidätetyt identiteetit. Pidätetyille tai luonnoksille ei muodostu hyväksyttyä tiedostolistaa. Kokoa korjattu ehdokas omalle varmennetulle ja valtuutetulle paikalliselle työhaaralle ja tarkista myös jaetut manifestit. Uusi ehdokas tarkistetaan alusta ja päätökset sidotaan täsmällisiin versioihin. Valmistelu ei ole PR:n katselmointi, vaadittu CI tai tuotantopäätös.

Ensimmäisen version erävalmistelu kattaa uudet ja muokatut reseptit, kieliparit sekä tuetut kuva- ja evidenssipolut. Siirrot, poistot ja ohjelmistomuutokset puhdistetaan erilliseen PR:ään tai käsitellään tavallisella työnkululla. [Nykyinen suojattu tuotantomenettely](recipavo-actions-manual-release-2026-11-21.md).
