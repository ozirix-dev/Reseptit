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
