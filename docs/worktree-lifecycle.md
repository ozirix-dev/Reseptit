# Recipavo: jatkuva työpuu- ja haarahuolto

Haararaportti ja paikallinen työpuutarkistin auttavat seuraamaan Git-repon
ylläpitotarpeita kehityksen rinnalla.

## Paikallinen juuri: ACTIVE vs LEGACY

| Rooli | Polku | Käyttö |
| --- | --- | --- |
| ACTIVE | `D:\Projects\Products\Reseptit-Active` | Ainoa kirjoitusankkuri; uudet task-worktreet luodaan tästä |
| LEGACY | `D:\Projects\Products\Reseptit` | Vain luku; ~historialliset worktreet. Ei uutta työtä, ei reset/sync |

KMC-komennot (Windowsin Staging/KMC):

- `Ensure-ReseptitActive.ps1` — luku/luonti (ei fetch)
- `Sync-ReseptitActive.ps1` — eksplisiittinen ff-only Activeen
- `Invoke-ReseptitKmcPreflight.ps1` — ROLE=ACTIVE|TASK_WORKTREE|REJECT_LEGACY
- `New-ReseptitTaskWorktree.ps1` / `Remove-ReseptitTaskWorktree.ps1` — Active-rootilta

Legacy-worktree-inventaario on erillinen myöhempi portti; hygiene-raportti
Active-rootilla ei poista Legacy-työpuuta.

## GitHubin viikoittainen haararaportti

`.github/workflows/repository-hygiene.yml` laskee etähaarat ja avoimet PR:t
Draftit mukaan lukien sunnuntaisin sekä käsin käynnistettäessä. Tulokset näkyvät GitHub Actionsin
ajon yhteenvedossa. Työnkululla on vain lukuoikeudet, ja kaikki haarat
säilyvät.

## Windowsin paikallisten työpuiden tarkistus

GitHub Actions **ei näe paikallista Windows-konetta**. Työkalu
`tools/worktree-hygiene.mjs` tarkistaa paikalliset rekisteröidyt Git-työpuut,
mutta ei poista niitä, haaroja, tiedostoja, cachea eikä Gitin ohittamaa
sisältöä. Ajo ei myöskään tee `git fetch`- tai `git prune` -muutoksia.

Suorita **ACTIVE**-repon juuresta (`D:\Projects\Products\Reseptit-Active`
tai siitä luodusta task-worktreestä):

```powershell
node tools/worktree-hygiene.mjs
New-Item -ItemType Directory -Path tmp -Force | Out-Null
node tools/worktree-hygiene.mjs --json > tmp/worktree-hygiene.json
node --test tools/worktree-hygiene.test.mjs
```

Raportti tarkistaa oikean `origin`-repon, Gitin worktree-rekisterin,
työpuiden lukitukset, aktiivisten PR:ien haarat, tracked- ja
untracked-muutokset, Gitin ohittamat tiedostot sekä HEADin sisältymisen
paikalliseen `origin/main`-viitteeseen. GitHub CLI:n (`gh`) pitää olla
kirjautunut, jotta avoimet PR:t voidaan varmistaa. Jos tarkistus ei onnistu,
tulos on `KEEP` — ei poistohyväksyntä.

Git-tiedot eivät varmista, käyttääkö toinen prosessi tai istunto työpuuta.
Tarkistin säilyttää työpuun luokassa `KEEP`. Kun Git-tarkistukset eivät löydä
muita esteitä, erillinen `MANUAL_REVIEW`-merkintä ehdottaa omistajan ja
käyttötilan tarkistamista. Merkintä ei anna poistovaltuutusta. Päivitä `origin/main` erikseen valtuutetulla Active/KMC-menettelyllä,
sillä paikallinen viite voi olla vanha. Älä päivitä LEGACY-juurta.

## Turvallinen paikallinen poistoprosessi

Nimetty vastuullinen varmistaa ennen erillistä `git worktree remove` -ajoa
kunkin ehdokkaan omistajan, ettei käynnissä oleva prosessi käytä työpuuta,
mahdolliset PR-riippuvuudet ja sen, että myös Gitin ohittamat tiedostot
ovat tarpeettomia tai erikseen varmistettuja. Älä käytä massapoistossa
`--force`-, `git branch -D`- tai rekursiivisia hakemistopoistoja.

Säilytä työpuut, joiden paikallisia tiedostoja ei voi todistetusti luoda
uudelleen. Varmista myös, ettei toinen työpuu käytä poistokohdetta
hakemistolinkin kautta. Säilytä paikalliset haarat työpuiden poiston jälkeen.

## Käyttöönotto

- Tarkista GitHub-raportti yhdistämisen jälkeen ajon yhteenvedosta.
- Raportti auttaa huoltotarpeen seuraamisessa. Repon siisteys edellyttää
  erillistä katselmointia ja tarvittaessa hyväksyttyä manuaalista ylläpitoa.
  Käyttöönotto säilyttää nykyiset paikalliset työpuut ja etähaarat.
- Aja paikallinen tarkistin tarvittaessa yllä olevilla komennoilla.
- Sivuston build ja tuotantojulkaisu käyttävät omaa työnkulkuaan.
