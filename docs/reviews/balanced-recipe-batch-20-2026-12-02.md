# Tasapainottava 20 reseptin erä – 2.12.2026

Omistaja ja ainoa aktiivinen kirjoittaja: Chat 3. Tila: **FI Draft / RELEASE HOLD**, ei julkaisuhyväksyntä.

Lähtö-main `acb95c35bef9d0fed1ff8ac44ac3c4268b065b01`, 645 Markdown-reseptitiedostoa kuudessa kategoriassa (sisältää luonnokset ja versiot). Lisätään 8 välipalaa, 5 leivonnaista, 4 jälkiruokaa, 2 alkuruokaa ja 1 pääruoka. Aamupalat 179, alkuruoat 81→83, pääruoat 250→251, jälkiruoat 64→68, leivonnaiset 41→46, välipalat 30→38. Ehdollinen tiedostomäärä 665, ei julkaistun korpuksen lukumäärä. Muut avoimet resepti-PR:t eivät kuulu tähän erään.

## Reseptit

1. [muhammara-paprika-saksanpahkinalevite](../../reseptit/valipalat/muhammara-paprika-saksanpahkinalevite.md)
2. [chana-chaat-kikhernesalaatti](../../reseptit/valipalat/chana-chaat-kikhernesalaatti.md)
3. [gim-gui-paahdetut-merilevalastut](../../reseptit/valipalat/gim-gui-paahdetut-merilevalastut.md)
4. [banh-trang-nuong-riisipaperileivat](../../reseptit/valipalat/banh-trang-nuong-riisipaperileivat.md)
5. [kalkkuna-tuorejuusto-kurkkurullat](../../reseptit/valipalat/kalkkuna-tuorejuusto-kurkkurullat.md)
6. [rapeat-tofutikut-seesamidipilla](../../reseptit/valipalat/rapeat-tofutikut-seesamidipilla.md)
7. [broileri-avokadokupit](../../reseptit/valipalat/broileri-avokadokupit.md)
8. [khanom-krok-kookosriisipannukakut](../../reseptit/valipalat/khanom-krok-kookosriisipannukakut.md)
9. [pao-de-queijo-tapiokajuustosampylat](../../reseptit/leivonnaiset/pao-de-queijo-tapiokajuustosampylat.md)
10. [simit-seesamirinkelit](../../reseptit/leivonnaiset/simit-seesamirinkelit.md)
11. [ruisnakkileipa-aniksella](../../reseptit/leivonnaiset/ruisnakkileipa-aniksella.md)
12. [gougeres-juustotuulihatut](../../reseptit/leivonnaiset/gougeres-juustotuulihatut.md)
13. [cantuccini-mantelikorput](../../reseptit/leivonnaiset/cantuccini-mantelikorput.md)
14. [shrikhand-sahramijogurtti](../../reseptit/jalkiruoat/shrikhand-sahramijogurtti.md)
15. [japanilainen-kahvihyytelo-makeuttajalla](../../reseptit/jalkiruoat/japanilainen-kahvihyytelo-makeuttajalla.md)
16. [tufahije-saksanpahkinaomenat](../../reseptit/jalkiruoat/tufahije-saksanpahkinaomenat.md)
17. [sangkhaya-fak-thong-kurpitsavanukas](../../reseptit/jalkiruoat/sangkhaya-fak-thong-kurpitsavanukas.md)
18. [mercimek-koftesi-linssi-bulgurpyorykat](../../reseptit/alkuruoat/mercimek-koftesi-linssi-bulgurpyorykat.md)
19. [ecuadorilainen-katkarapuceviche](../../reseptit/alkuruoat/ecuadorilainen-katkarapuceviche.md)
20. [red-red-mustasilmapapupata](../../reseptit/paaruoat/red-red-mustasilmapapupata.md)

## Lähde- ja turvallisuusrajaus

Jokaisessa luonnoksessa on lähde, annosperuste, allergeenit ja menetelmä. Lähdetietojen faktat on sovitettu omaksi suomenkieliseksi ohjeeksi; toimitukselliset muutokset on nimetty. Suora lähdesivu ei ollut kaikissa tapauksissa saatavilla: Swasthin chana chaat/shrikhand, Hot Thai Kitchenin kanom krok ja CUHaCHAn tufahija tarkistettiin saatavilla olleista hakupalvelun tekstikatkelmista; täysi lähdevertailu on avoin. Ei omaa koekeittiökoetta.

Gim-gui: jodipitoisuus ja tuotteen käyttörajat on ratkaistava ennen julkaisua. Öljysiementen käyttömäärät, siipikarja, katkaravut, munavanukkaat ja kylmäsäilytys tarkistettava [Ruokaviraston turvallisen käytön ohjeista](https://www.ruokavirasto.fi/elintarvikkeet/ohjeita-kuluttajille/turvallisen-kayton-ohjeet/). Kahvihyytelö, kalkkunarullat ja tofudippi ovat sovituksia eivätkä lähteen alkuperäisiä testattuja versioita. Aika- ja saantoarviot eivät ole mitattuja.

20 FI-draftia, neljä makroa null, GK määrittämättä. Ei hyväksymättömiä keto/VHH/gluteeniton-väitteitä, hyväksyntärekisteriä tai kuvia. 60 kieliluonnosta ja 20 kuvaa sekä reseptikohtainen ravinto-/GK-laskenta tai sallittu pidätyspaketti ja riippumaton lähde-/turvallisuusarvio puuttuvat. Välipalojen julkaisun määrät, kuva ja ravintoevidenssi ovat edelleen pakolliset. Nimipolkujen duplikaattitarkistus tehty; semanttinen auditointi avoinna.

Aalto 1 `56a988175c01ad4ac81557cee0fdc8b68268e212`; aalto 2 täydentää jäljellä olevat kymmenen. Rakennetta tarkistettu toteuttajan tarkistuksilla, repon kanoninen CI erikseen. Ei uutta järjestelmää eikä manuaalista latausta. Käytä yhteistä KMC-skillia ainoastaan aidossa Windows-tarpeessa; tämä erä toimitetaan GitHubissa suoraan.

C2: riippumaton sisältö ja turvallisuus; C3: annosperusteet, ravinto/GK, kieliversiot ja lähdepuutteet; C4: olemassa oleva CI ja kuva-artefaktipolku; C5: soveltuva annos-/käyttöpolku; C1: integraatio ja julkaisu. Repo Guard tilapäisesti keskeytetty AGENTS.md:n mukaisesti, ei PASS-väitettä. Ei mergeä, Ready-siirtoa tai tuotantolupaa. Ei omistajuusmuutoksia muille PR:ille.

## C2:n korjausdelta — annosmuunnin ja turvallisuus 2.12.2026

C2:n riippumaton rakenne- ja riskikatselmus HEADille `b7f0c7547b49df4ef3554f9b050c1b8b58ca19ef` (#1102), [Recipe site 46820966457](https://github.com/ozirix-dev/Reseptit/actions/runs/46820966457) SUCCESS vanhalle baselle `acb95c35`. Toteutettu 17 reseptin valmistusohjeen skaalaustarkennukset ja 3 muun perusannosmerkinnän täsmennykset. Aineslistat, määrät, annosluvut, ravintokentät ja draft-tilat ennallaan. Perusohjeen ja skaalatun erän erottelu; paistoaika ei skaalaudu suoraan erän mukana. Cevichen raastettu tomaatti, liotus- ja maustesuola sekä käyttövalmis katkarapu täsmennetty. Kurpitsavanukkaan erilliset astiat kypsennetään erikseen, riisin kylmäsäilytys tarkennettu. Gim-gui, simit ja tofutikut pysyvät tuotekohtaisessa turvallisuus-HOLDissa; ei keksittyjä jodi- tai kuorrutehävikkilukuja. Simitin konservatiivinen kuorrutteen yläraja 155/8 = 19,375 g/annos.

Toteuttajan kohdennettu tarkistus: kaikki 21 lähtöblobia verrattu Git SHA-1:een, jokainen tekstikorvaus yksikäsitteinen, 20/20 reseptin frontmatter tavuntarkasti muuttumaton, 80/80 makrokenttää null, 20/20 status draft. Tarkistettu perus-/tuplaerän aritmeettiset esimerkit: simit 8/16 rinkeliä, riisipaperi 4/8 arkkia, kurpitsa 6/12 annosta 1/2 samankokoista kurpitsaa, tofu 4/8 annosta 24/48 samankokoista tikkua. Tämä ei ole ajettu sivuston annosmuunnin- tai koekeittiötesti. Neljän aiemmin osittain luetun lähteen kokonaisvertailu edelleen HOLD: Swasthin chana chaatin johdanto ja työvaiheet saatiin tällä kierroksella näkyviin, määräkortin tarkistus keskeytyi; shrikhand, kanom krok ja tufahija eivät auenneet suoralla lukuyrityksellä. Lähdeviitteitä ei poistettu eikä uusia lähdehyväksyntöjä väitetä. CI:n advisory-duplikaattiraportin sisältö ja tuotekohtainen näyttö edelleen avoinna.

Preflight: Reseptit-main `a051880ce4607824832aaaa1443c92931155fa8a`, AGENTS `7d88ed798128773d63347687a7a592f92560c3af`; Master-main `cef37518fcca4f7599283261d5c0084c3d472c71`, AGENTS `94540730ec6c2eb3d0ffd399e38f8c71e84139bb`. Ei päällekkäisiä muutospolkuja avoimien PR:ien tai main-deltan kanssa. Repo Guard -poikkeus voimassa. Uusi HEAD vaatii uuden CI:n ja C2:n korjausdeltan riippumattoman tarkistuksen. RELEASE HOLD säilyy.
