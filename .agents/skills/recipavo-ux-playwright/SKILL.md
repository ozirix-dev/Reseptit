---
name: recipavo-ux-playwright
description: >-
  Ajaa Recipavon fokuksen ja navigoinnin Playwright-UX-testit (Enter→#main,
  recipe-book dirty-refresh, Tab-säilytys) CI:n tapaan. Käytä, kun käyttäjä
  pyytää UX-testiautomaatiota, flaky focus -näyttöä, #1151/#1145-varmennetta,
  Enter-navigointitestiä, NVDA-tukevaa fokusajoa tai focused Playwright
  browser suiteja Reseptit-työpuussa.
---

# Recipavo UX Playwright

Paikallinen, toistettava fokus-/navigointinäyttö Reseptit-repolle. Ei korvaa
C2-katselmointia, Readyä, mergeä tai Deployta.

## Käynnistys

1. Varmista `git remote get-url origin` → `ozirix-dev/Reseptit` (Active / task
   worktree, ei Legacy).
2. Käytä **omistettua** haaraa/worktreetä (esim. #1151
   `grok/fix-flaky-focus-timeout-20261208`). Älä kirjoita toisen chatin haaraan.
3. Kirjaa HEAD (40 hex) ennen ajoa. Aja testit juuri siitä revisiosta.

## Mitä ajetaan

CI-malli: `site/scripts/run-browser-suites.mjs` + `BROWSER_SUITES`.

Paikallisesti selain on aina asennettu **Brave** (Masterin AGENTS.md). Aseta
ja varmista se ennen jokaista alla olevaa komentoa (sama polku kuin
`recipavo-qa-local.ps1`:n Brave-tarkistuksessa):

```powershell
$env:PLAYWRIGHT_BROWSER_CHANNEL = $null
$brave = Join-Path $env:ProgramFiles 'BraveSoftware/Brave-Browser/Application/brave.exe'
if (-not (Test-Path -LiteralPath $brave -PathType Leaf)) { throw 'INSTALLED_BRAVE_MISSING' }
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH = $brave
```

Jos Brave puuttuu, tulos on **INFRA / NOT RUN**. Älä vaihda Chromeen tai
Playwrightin oletus-Chromiumiin.

| Tarve | Komento (`site/`, Brave asetettu yllä) |
| --- | --- |
| Fokus + Enter→`#main` + recipe-book | `node --import tsx --test --test-concurrency=1 tests/navigation.browser.test.ts` |
| Koko UI-suite (CI `ui`) | `$env:BROWSER_SUITES='ui'; node scripts/run-browser-suites.mjs` |
| Vain search-retry fokus | `node --import tsx --test --test-concurrency=1 tests/search-retry-focus.browser.test.ts` |

`navigation.browser.test.ts` sisältää:

- menu/linkki **Enter** → `document.activeElement.id === "main"`
- recipe-book `Päivitä lista` dirty/expired refresh -fokus
- Tab / tahallinen fokus siirto (ei varasteta)

Käynnistin: `tests/launch-browser.ts`. Paikallisesti se käyttää
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`-arvoa (Brave). `PLAYWRIGHT_BROWSER_CHANNEL=chrome`
kuuluu vain GitHub-runnerin CI:hin, ei paikalliseen ajoon.

## Esiehdot (fail-closed)

1. `site/node_modules/playwright` ja `tsx` olemassa (`npm ci` worktreen `site/`).
2. **Vite preview** tarvitsee rakennetun sivuston. Pelkkä
   `vite preview --port 4182` kaatuu → `Vite preview exited early`, jos `dist/`
   puuttuu.
3. Täysi `npm run build` vaatii `kuvat/` (tai CI:n verified image overlay).
   Jos `Recipe image file does not exist: kuvat\...`:
   - aja repon olemassa oleva varmennettu image-bootstrap / overlay-menettely
     samassa omistetussa testityöpuussa, **tai** merkitse tulos INFRA / NOT RUN,
   - **älä** siirry toisen checkoutin (esim. Active/main) buildiin äläkä raportoi
     sitä kohde-HEADin näyttönä,
   - **älä** keksi kuvia äläkä ohita julkaisuportteja.
4. Portti `4182` vapaa (navigation-testin preview).

Suositeltu järjestys:

```powershell
cd <worktree>\site
# kuvat/overlay OK samassa työpuussa, Brave asetettu (ks. yllä) →
npm run build
node --import tsx --test --test-concurrency=1 tests/navigation.browser.test.ts
```

## Tulosten luokittelu

| Luokka | Esimerkki | Toimi |
| --- | --- | --- |
| **PASS** | Enter→`#main`; refresh-expired-dirty fokus | Kirjaa HEAD + komento + kesto |
| **REAL FAILURE** | Fokus assertion fail samalla HEADilla toistuvasti | Korjaa omassa haarassa; älä merkitse C2 PASS |
| **FLAKY** | Satunnainen timeout, uusinta PASS | Merkitse FLAKY; älä väitä korjatuksi pelkällä uusinnalla |
| **INFRA / NOT RUN** | `Vite preview exited early`, puuttuva `kuvat/`, Brave puuttuu | Korjaa infra; älä raportoi tuotevirheenä |
| **UNKNOWN** | Epäselvä exit | Älä päättele; kerää loki |

Erota aina: tuotteen fokusvirhe ≠ build/image/portti-este.

## Raportoi PR:ään (lyhyt)

```markdown
## UX Playwright (local)
- HEAD: `<40hex>`
- Suite: `navigation.browser.test.ts` (tai `BROWSER_SUITES=ui`)
- Browser: Brave (`<brave.exe-polku ja versio>`)
- Result: PASS | FAIL | FLAKY | INFRA
- Key cases: Enter→#main; refresh-expired-dirty; …
- Notes: …
Draft / ei Ready / ei merge / ei Deploy.
```

## Rajat

- Älä korvaa Chat 2 / Chat 5 -arviota tällä ajolla.
- Älä mergeä #1151+#1145 pelkän vihreän local/CI:n perusteella; yhdistelmätestipuu
  Chat 1:lle erikseen.
- NVDA Speech Viewer on **lisänäyttö**, ei Playwright-korvike: jos käyttäjä pitää
  NVDA:ta auki, kirjaa vain havaittu fokuspuhe erikseen; älä vaadi NVDA:ta CI:hin.
- Pidä yksi kirjoittaja haaraa kohden.

## Liittyvät polut

- `site/tests/navigation.browser.test.ts`
- `site/tests/search-retry-focus.browser.test.ts`
- `site/tests/content-layout.browser.test.ts`
- `site/scripts/run-browser-suites.mjs`
- `.github/workflows/pages.yml` → “Run focused Playwright browser suites”
