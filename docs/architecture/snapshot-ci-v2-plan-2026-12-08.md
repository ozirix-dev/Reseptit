# Snapshot CI v2 — suunnitelma

GOAL: DEPLOY-17-C4-SNAPSHOT-V2

Työn omistaja: Chat 4

Tila: DRAFT / IMPLEMENTATION HOLD. Omistajan 8.12.2026 päätös: tänään vain suunnitelma ja Draft-PR. Toteutus vasta erillisellä jatkopäätöksellä. Ei Readyä, mergeä tai Deployta.

## 1. Lähtötilanne ja näyttö

Main: `f99f4235a6b0d2e9e19fa096d5d7bcb641f33619`. Mainin CI 48062687690 SUCCESS. Nykyinen kerääjä: .github/scripts/recipavo-pr-pilot-snapshot.py. Ajo 48064596238 hylkäsi muuttuneen mainin tai jonon; #1150:n kommentit 7518140459 ja 7519468101 dokumentoivat muita kilpailutilanteita. Kerääjä vertaa HEADia, updated_at-arvoa ja Draft-tilaa sekä tarkistaa koko avoimen jonon lopuksi. Sarjallinen API-keruu pidentää kilpailuikkunaa. updated_at on karkea muutosindikaattori, ei koodirevisio; yksittäisten virheiden tarkka muuttunut kenttä ei ole vielä todistettu.

## 2. Rajaus ja periaatteet

Snapshot on havainnointityökalu, ei merge-valtuus eikä todiste CI:n todellisesta checkoutista. Säilytä fail-closed, kaikki julkaisuportit ja nykyinen raporttisopimus. Älä lukitse etähaaroja, pysäytä agentteja pitkäksi aikaa, ohita epäonnistumisia tai muuta ravintoa, UX:ää, selaintestejä tai QA launcher -sopimusta. GitHub API ei tarjoa atomista koko repon transaktiota: kuvaa havaintoikkuna ja rajat rehellisesti.

## 3. Ehdotettu arkkitehtuuri

1. Capture: kerää main SHA, avoin PR-joukko, seuratut suljetut PR:t ja jokaisen PR:n identiteetti, head/base, state/draft, merge-tiedot, omistajuus, HOLD-labelit ja raportissa käytetyt olennaiset kentät. Tallenna alkuhetki ja skeemaversio.
2. Collect: käytä SHA-sidottuja check-run-kyselyitä, varmista merge-ehdokkaan vanhemmat ja rajaa review-tiedot oikeaan committiin. PR-numeroon sidottujen tiedosto- ja review-kyselyjen ympärillä tarkista revisio; käytä tarvittaessa SHA-sidottua comparea vain jos semantiikka vastaa nykyistä raporttia. Säilytä tuntematon tested_combination.
3. Validate: lue uudelleen main, jäsenyys sekä kaikkien kerättyjen (myös tracked) PR:ien olennaiset kentät. Älä hylkää pelkän updated_at-muutoksen perusteella, jos kaikki raportin semanttiset kentät on varmennettu. Huomioi myös review- ja check-tilan muutokset: dokumentoi niiden havaintohetket, älä väitä atomista yhteishetkeä. Puuttuva tai ristiriitainen näyttö on UNKNOWN/HOLD.
4. Emit: julkaise täydellinen snapshot vain onnistuneen validoinnin jälkeen. Muussa tapauksessa ei onnistunutta snapshotia; yksilöity virhekoodi, PR-numero, muuttunut kenttä, havaintoajat ja turvallinen vanha/uusi revisio. Älä tulosta salaisuuksia tai raakaa PR-bodya.
5. Optimointi: mittaa ensin API-kutsut, keruuikkuna ja epäonnistumiset. Tutki rajattua rinnakkaisuutta, sivutusta ja deduplikointia. Noudata rate limit -rajoja; ei rajattomia uusintoja. Mahdollinen yksi uusi kokonainen keruu vain todetun tilapäisen kilpailun jälkeen, ei vanhan osatuloksen yhdistelyä.

## 4. Testimatriisi

- Vakaa jono: täydellinen raportti, nykyiset kentät ja SHA-sidonta säilyvät.
- Kommentti tai muu epäolennainen timestamp-muutos: PASS vain semanttisen vertailun jälkeen.
- HEAD, BASE, main, draft, state, omistaja, HOLD-label, jäsenyys tai merge-vanhemmat muuttuvat: yksilöity HOLD.
- Tracked suljettu PR muuttuu: HOLD tai dokumentoitu turvallinen käsittely, ei hiljaista ohitusta.
- Muutos tiedostojen/review-tietojen keruun aikana: ristiriitainen näyttö hylätään.
- Review/check muuttuu: oikea SHA ja havaintohetki, ei vanhentunutta hyväksyntäväitettä.
- Sivutus, duplikaatti, puuttuva kenttä, 403/429, timeout, virheellinen JSON: fail-closed; ei osittaista PASSia.
- Merge-ehdokas puuttuu tai vanhemmat eivät täsmää: unknown/different_parents kuten nykyisin.
- workflow_run-, pull_request-, review- ja dispatch-tapahtumat: nykyinen tapahtumavalinta säilyy.
- Samanaikaiset 5–6 kirjoittajaa: simuloitu kilpailu, ei oikeiden haarojen muuttamista testin vuoksi.
- Tulostesopimus, exit-koodi, artefaktit ja mahdolliset kuluttajat: regressiotesti.

## 5. Toteutusvaiheet myöhemmin

A. Lue ajantasaiset AGENTS, Master CI-reliability ja testing-policy; selvitä nykyinen workflow, testit, kuluttajat ja omistajuus. Mittaa vertailukelpoinen lähtötaso. B. Lisää deterministiset mock-API-testit ennen muutosta. C. Toteuta pienin semanttinen signature/validation-korjaus, säilytä skeema tai dokumentoi yhteensopiva versiointi. D. Aja yksikkö- ja integraatiotestit, vertaa vanhaa/uudistettua raporttia samoilla fixtureilla. E. Mittaa todellinen GitHub-keruu turvallisessa Draftissa; arvioi rajattu rinnakkaisuus vain tarpeen mukaan. F. C2 riippumaton katselmointi, C1 integraatiopäätös, täsmä-HEAD CI ja main-jälkivarmennus. G. Seuraa epäonnistumisia ja keruuaikaa; rollback normaalilla katselmoidulla revert-PR:llä, ei porttien ohitusta.

## 6. Hyväksymiskriteerit

Kaikki testimatriisin tapaukset läpäisty; ei osittaista onnistumista eikä väärän revision näyttöä; nykyiset kuluttajat toimivat; todellinen keruu onnistuu vakaalla jonolla; epäolennaiset metadatamuutokset eivät yksin aiheuta hylkäystä; olennaiset muutokset havaitaan. Raportoi mitatut API-kutsut, kesto ja epäonnistumiset ennen/jälkeen, älä lupaa mittaamatonta parannusta. C2 ja C1 hyväksyvät ennen integraatiota.

## 7. Omistajuus ja Deploy 17

Chat 4 omistaa tämän suunnitelman ja myöhemmin erikseen valtuutetun CI-korjauksen. Chat 1 koordinoi; Chat 2 katselmoi; Grok jatkaa selaintestejä; Chat 3 ravintotyötä; Chat 5 UX:ää. #1126/#1152 ja #1153 säilyvät erillisinä. 13 avoimen PR:n tiedostolistat tarkistettiin suunnitelmaa valmisteltaessa: ei päällekkäistä snapshot-skriptimuutosta. Tämä ei takaa tulevaa omistajuutta; tarkista uudelleen toteutuksen alussa.

Tänään vain tämä dokumentti. Ei runtime-, workflow-, testi- tai tuotantomuutoksia. Suunnitelma ei ole toteutus- eikä testikuitti.
