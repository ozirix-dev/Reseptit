# Rinnakkaisten Codex-ajojen toimintatapa

Työpuu- ja haarakäytäntö, kirjattu 2.11.2026 ja yhteensovitettu 1.12.2026.
Yhteiset roolit, riskiperusteinen katselmointi, toimitusvaiheet ja
voimaantuloehto ovat [ominaisuuksien toimitusmallissa](architecture/recipavo-feature-delivery-model-v2.md).
Tämä ohje täydentää sitä paikallisen Codex-työn erityisehdoilla.
Lyhyt toimintaohje on [AGENTS.md](../AGENTS.md)-tiedostossa.

## Yksi kirjoittaja kutakin PR-haaraa kohti

> Jokainen rinnakkainen Codex-ajokerta käyttää omaa Git-worktreetä ja haaraa.
> Vain yksi nimetty vastuurooli saa kirjoittaa tiettyyn PR-haaraan ja sen
> työpuuhun. Muut ajot luovuttavat työnsä erillisinä committeina tai
> versionlukittuina aineistoina. Ready-tilassa oleva PR ei vastaanota uusia
> tutkimuseriä ilman erillistä sisältörajausta ja sovittua integraatiota.

Rinnakkaiset kirjoittajat käyttävät erillisiä istuntoja, työhakemistoja,
haaroja ja tiedostoalueita. Codex toteuttaa yhteisen mallin rajattua tehtävää. Uusissa töissä käytetään
vain nimiä ChatGPT ja Codex; vanhojen töiden tunnisteet ja omistajuus säilyvät.
Suorittajan nimi ei yksin anna integraatio- tai julkaisutoimivaltaa.

Kaksi erillistä worktreetä ei yksin riitä, jos molemmat ajot lopulta
kirjoittavat samaan PR-haaraan. Pelkkä oikean repositoryn varmennus ei
varaa haaraa yhdelle kirjoittajalle.

## Roolit ja vastuut

Käytä yhteisen toimitusmallin osaamisalueita ja
[omistajuusohjeen GitHub-merkintöjä](rinnakkaisten-chatien-omistajuus.md).
ChatGPT koordinoi integraation ja julkaisun; Codex voi suorittaa
sille valtuutetun ketjun. Käyttämätöntä toimijaa ei tarvita kuittaamaan
jokaista vaihetta. Sama tekijä ei katselmoi omaa osuuttaan riippumattomana.

Ensimmäisen kokeilun Codex1/julkaisu- ja Codex2/tutkimusjako sekä PR #183
ovat historiallinen esimerkki. Ne eivät nimeä nykyisten töiden omistajia.

Yhteinen tulosaineisto sisältää reseptitunnisteet, lähdeviitteet,
syötehashit, menetelmärajaukset ja päätökset. Tuotteen varsinainen lähde- ja
päätösaineisto säilyy Reseptit-repossa. ReportHub toimii raportointi- ja
luovutustasona, josta viitataan täsmälliseen aineistoversioon. Se ei korvaa
repon lähdekatalogia tai hyväksyntäkirjausta.

## Paikallinen ACTIVE-juuri

Uudet Codex-ajot kiinnitetään itsenäiseen Active-kloniin
`D:\Projects\Products\Reseptit-Active` (origin `ozirix-dev/Reseptit`).
Task-worktreet luodaan Active-rootilta (`git worktree add` / KMC
`New-ReseptitTaskWorktree.ps1`). Uusissa paikallisissa Codex-töissä käytetään
`codex/`-haaraa. ChatGPT:n GitHub-työssä suositus on `chatgpt/`;
KMC:n vanhoja nimiavaruuksia ja poistoehtoja ei laajenneta tässä muutoksessa. Legacy-polku
`D:\Projects\Products\Reseptit` ei ole uusi työankkuri.

## Istunto, worktree, haara ja PR:n vastuullinen

| Käsite | Merkitys |
| --- | --- |
| Codex | Tekninen suorittaja; tehtävä ja työvuoro yksilöidään PR:llä, haaralla ja rajauksella, ei numerolla |
| Codex-istunto | Oma keskustelu, tehtävä ja työskentelykonteksti |
| Git-worktree | Oma fyysinen työhakemisto; Gitin objektit voivat silti olla yhteisiä |
| Git-haara | Muutosten ja committien oma kehityslinja |
| PR:n kirjoittava vastuullinen | Ainoa nimetty ajo, joka päivittää kyseistä PR-haaraa ja sen työpuuta |

Toisen ajon työhakemistoa ei käytetä omien muutosten tekemiseen. Toisen
haaraa ei oteta väkisin käyttöön, siirretä, palauteta tai ylikirjoiteta.
Likainen tai toisen ajon omistama työpuu ei ole vapaata työtilaa.

## Ajon alussa kirjattava työrajaus

Täydennä olemassa olevaan PR-kuvaukseen tai työmuistioon tarkoitettu repo,
oma absoluuttinen worktree-polku, haara, kirjoittaja, rajatut tiedostot,
lähtö-HEAD sekä tehtävään soveltuva valtuutus. Käytä yhteisen mallin
kompaktia PR-kuvausta; paikalliset lisätiedot eivät vaadi toista
luovutuslomaketta. Pelkkä projektin sivupalkkinimi ei varmista repositorya.

Varmista työn tarvitsema runtime, riippuvuudet, asetukset ja aineistot sekä
tarvittavan testinäytön talteenotto. Olemassa oleva kelvollinen näyttö voidaan
käyttää uudelleen yhteisen mallin luvun 6 mukaan.

Repository, origin, haara, tarkka HEAD, indeksi ja työpuu varmistetaan ennen
muutoksia ja uudelleen työhakemiston, repon tai tehtävärajan vaihtuessa.
Käytä valtuutettua Git-/GitHub-reittiä ja Masterin varmennettua worktree-
menettelyä. Tämä toimintatapa ei anna poikkeusta hyväksyntä- tai CI-portteihin.

Ennen muutosta omaan PR-haaraan ja ennen pushia tarkistetaan etä-HEAD sekä
PR:n vaihe. Odottamaton muutos tai toinen kirjoittaja keskeyttää kyseiseen
haaraan kirjoittamisen. Oma työ säilytetään erillään ja ristiriita
ratkaistaan nimetyn omistajan ja ChatGPT:n kanssa. Käyttäjän päätös tarvitaan
vain, jos soveltuva työnjako tai valtuus ei kata ratkaisua. Toisen työn palautus tai ylimääräinen julkaisuajo ei
ole automaattinen korjauskeino.

Vertaa tulevan PR:n muuttuvia polkuja ajantasaiseen mainiin ja avoimiin
PR:iin ennen yhteisten workflow-, paketti- tai hyväksyntärekisterien
muuttamista. Sovi näiden tiedostojen integrointi yhden kirjoittajan
kautta. Tee paikallinen kohdennettu tarkistus ennen ensimmäistä pushia
ja mahdollisen CI-korjauksen jälkeen. Varmista uudelle HEADille oma
tarkistustulos sekä testatun yhdistelmän base ennen mergeä.

## Tutkimuksesta integraatioon

Tutkimusajo toimittaa yhden tarkistettavan luovutuspaketin:

- lähdehaara ja täsmällinen commit-tunniste;
- reseptitunnisteet ja valittujen versioiden syötehashit;
- yhteiset lähdeviitteet, kenttämääritelmät ja normalisointitapa;
- menetelmä- ja sisältöpäätökset sekä jo saadun hyväksynnän tarkka rajaus;
- uudet uniikit numeeriset ehdokkaat, avoimet tapaukset ja kattavuusvaikutus;
- tehdyt tarpeelliset tarkistukset ja jäljellä olevat rajoitukset.

Samoja lähdetietoja ei kopioida jokaiselle reseptiriville. Vaihtoehtoiset
versiot yhdestä reseptistä eivät moninkertaista kattavuutta. Laskennan
onnistuminen erotetaan lähdekelpoisuudesta, sisältöhyväksynnästä ja
julkaisemisesta.

Julkaisuhaaran vastuullinen lukee paketin ja ottaa sovitun erän käyttöön
sovitussa siirtokohdassa. Esimerkiksi kuusi uutta GK-versiota jäävät
tutkimushaaraan, kunnes nykyinen julkaisu on valmis tai seuraavan erän
integraatio on erikseen rajattu.

**Lupa integraatioon ei yksin siirrä PR-haaran kirjoitusvastuuta.**
Tutkimusagentti ei kirjoita julkaisijan työpuuhun hyväksyttyäkään erää.
Vastuunsiirto nimetään selvästi, ja edellinen kirjoittaja lopettaa ensin
haaraan kirjoittamisen. Jo annettua, tehtävään soveltuvaa lupaa ei kysytä
uudelleen; uusi päätös tarvitaan vain, jos sisältörajaus tai tarvittava
valtuus muuttuu.

## Ready on rajattu julkaisuehdokas

Ready-PR:ään tehdään enää sovittuja korjauksia sen nimetyn vastuullisen
kautta. Uusia tutkimuseriä ei lisätä siihen muun työn ohessa. Jos uusi erä
halutaan samaan PR:ään, muutoksen laajuus ja tarvittava katselmointi sovitaan
ennen integraatiota.

Hyväksyntä, katselmointi ja CI sidotaan tarkistettuun HEADiin ja sisältöön.
Aiemman HEADin PASS ei ole uuden HEADin CI-tulos. Sisältöhyväksyntä tai
Ready-siirtymä ei itsessään anna merge- tai deploy-valtuutta. Käyttäjän jo
antamat valtuudet ja projektin julkaisusäännöt määräävät seuraavat vaiheet.

Palautuksen tai haaran vaihdon jälkeen tarkistetaan tarvittaessa myös
paikalliset generoidut aineistot. Gitin puhdas työpuu ei takaa, että
ignored-tulokset tai paikallinen esikatselu vastaavat nykyistä HEADia.
Vanhat raportit merkitään tilannekuviksi, ja nykytilan yhteenveto erotetaan
niistä.

## Reseptijulkaisun eräkoko

Muodosta erä samassa vaiheessa olevista resepteistä, joiden hyväksynnät ovat
toisistaan riippumattomia ja joiden riskit edellyttävät samoja tarkistuksia.
Valmiita käännöksiä voi niputtaa, kun FI-lähteet ja merkityssidokset on
katselmoitu. Uudet reseptit voi niputtaa, kun kunkin lähde-, turvallisuus-,
ravinto- ja kuvaportit on läpäisty. Historiallisesti sidottuja korjauksia voi
niputtaa, kun niiden lähde- ja versiosidokset eivät kytkeydy toisiinsa.
Pidä vaikea GK- tai turvallisuustapaus omassa PR:ssä tai pienessä erässä ja
vie muut valmiit reseptit eteenpäin.

Aja site-hakemistossa `npm run queue:translations` ajantasaisesta mainista.
Valitse työ julkaisukelpoisten FI-lähteiden ja jonon kieliparien perusteella.
Tarkista epäselvä julkinen tila viimeisimmän buildin reiteistä ja seuraajat
`meta/recipe-successors.json`-tiedostosta. Historialliset D30/E20-HOLD-listat
ovat tausta-aineistoa. Jonon semanttinen lähdetiiviste sitoo kielikatselmoinnin
auditoinnin lähteeseen. Julkisen sivun toimituksellisesti muodostettu FI-sisältö
tarkistetaan buildista.

Kirjaa erälle FI-lähdepolut ja reseptitunnisteet. Vertaile niitä toisten
kirjoittajien sovittuun tiedostoalueeseen ja avoimiin PR:iin ennen valmistelua
ja uudelleen ennen pushia. Valmistele CI:n aikana seuraavaa riippumatonta erää
omassa työpuussa. Käytä paikallista buildia välitarkistuksiin. Päivitä
Cloudflare-esikatselu tarvittaessa yhdellä varmennetulla buildilla valmiin
erän täsmällisestä commitista. Erillinen väliesikatselu on perusteltu, kun
tarkistus tarvitsee Cloudflare-ympäristön tai erillisen katselmointikohteen.

Raportoi erän valmistuttua julkaistut reseptit, PR, merge-SHA, CI sekä
todennetut julkaisukohteet. Nosta kesken työn esiin esteet, jotka muuttavat
etenemistä tai edellyttävät päätöstä.

## Mahdollisten muiden rajattujen ajojen osallistuminen

Sama periaate säilyy: jokaisella kirjoittavalla ajolla on oma worktree ja
haara, ja jokaisella PR-haaralla yksi kirjoittava vastuullinen. Lisärooleja
voivat olla esimerkiksi lähdehaku, riippumaton auditointi tai rajattu
käyttöliittymätyö.

Lisäajo otetaan mukaan vain, jos sillä on itsenäinen, rajattavissa oleva
tehtävä. Muuten koordinointi, päällekkäinen tutkimus ja tokenikulutus voivat
kasvaa enemmän kuin hyöty. Tämä ohje ei käynnistä uusia istuntoja tai
aliagentteja automaattisesti.

## Ohjeen käyttöönotto

Projektitason sääntö tulee mainista aloitettaviin uusiin työpuihin, kun
AGENTS.md-muutos on yhdistetty. Jo käynnissä oleva ajo lukee päivitetyn ohjeen
ennen seuraavaa kirjoitusvaihetta; pelkkä ohjeen merge ei päivitä sen
keskustelukontekstia tai erillistä työpuuta automaattisesti. Ohjeen tuonti
olemassa olevaan haaraan tehdään sen nimetyn kirjoittavan vastuullisen kautta.

## Perusta ja mahdollinen automaatio

Käytäntö perustuu
[ensimmäisen rinnakkaisajon tapaustutkimukseen, luku14](https://github.com/ozirix-dev/Reseptit/blob/41972e2239ad8b1724053b5e7100c90120679e37/docs/reports/kahden_codex_agentin_rinnakkaisajo_raportti_2026-11-02.md).
Siinä yhteinen julkaisuhaara johti ylimääräiseen erottelucommittiin ja
CI-kierrokseen. Tutkimustyö säilytettiin omassa haarassaan.

Tämä on projektiohje, ei tekninen kirjoituslukko. Ajon tunnisteen,
worktreen, haaran ja PR-vastuullisen automaattinen tarkistus voidaan
toteuttaa myöhemmin erillisenä työnä. Repositoryn identiteettitarkistus ei ole tällainen lukko.
