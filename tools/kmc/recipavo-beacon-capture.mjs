#!/usr/bin/env node
// Recipavo #1108 / PR #1170: Cloudflare Web Analytics -beaconin sieppaustesti.
//
// Vain historiallisille versioille, joissa on suostumus ja beacon (#1213).
//   node tools/kmc/recipavo-beacon-capture.mjs --sha 6ca05f46decafdc64b9aa1e43bac583cb4724d46
// Valinnat:
//   --workdir <polku>     Uusi, olematon työhakemisto olemassa olevan Git-työpuun ulkopuolella
//                         (oletus: uusi yksilöllinen hakemisto järjestelmän tempissä)
//   --sha <commit>        Testattava täysi Git-SHA (pakollinen ilman --dist-valintaa)
//   --image-root <polku>  Valmis kuvat-kansio, jos build ei saa kuvia muualta (vain luku)
//   --self-test-workspace Testaa eristys ja SHA-pinnit synteettisellä paikallisella Git-fixturella
//   --dist <polku>        Vain diagnostiikka: valmiin distin alkuperä NOT VERIFIED; ei --sha-valintaa
//   --headed              Näytä selainikkuna
//   --brave <polku>       Braven suoritustiedosto, jos se ei ole Windowsin vakiopolussa
//   --only a,b,...        Aja vain nämä skenaariot
//   --stub-beacon <tied>  Vain skriptin omaan testaukseen: korvaa oikea beacon.min.js
//
// Turvallisuus: sivusto palvellaan paikallisesta dist-hakemistosta osoitteessa
// https://www.recipavo.com Playwrightin reitityksellä. Selain ohjaa lisäksi
// hostit www.recipavo.com, recipavo.com, cloudflareinsights.com ja plausible.io
// osoitteeseen 127.0.0.1, joten mikään pyyntö ei pääse tuotantoon, Cloudflaren
// raportointiin tai Plausibleen, vaikka reititys jostain syystä ohittuisi. Vain
// https://static.cloudflareinsights.com/beacon.min.js haetaan oikeasti verkosta.
// Kaikki muut ulkoiset pyynnöt estetään ja kirjataan. Repoon ei tehdä muutoksia:
// klooni on oma, väliaikainen kopionsa.

import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdtempSync, mkdirSync, realpathSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

const REPO_URL = "https://github.com/ozirix-dev/Reseptit.git";
const FAKE_TOKEN = "0123456789abcdef0123456789abcdef";
const ORIGIN = "https://www.recipavo.com";
const BEACON_SRC = "https://static.cloudflareinsights.com/beacon.min.js";
const SEARCH_MARKER = "testihaku";
const PRIVACY_PATHS = ["/tietosuoja/", "/en/privacy/", "/sv/integritet/", "/th/privacy/"];
const NON_RECIPE = new Set(["/", "/reseptit/", "/ruokaopas/", "/glykeeminen-kuorma/", ...PRIVACY_PATHS]);
const isWin = process.platform === "win32";

function assertOutsideGit(directory) {
  for (let current = directory; ; current = path.dirname(current)) {
    if (lstatSync(path.join(current, ".git"), { throwIfNoEntry: false })) {
      throw new Error("HOLD: työhakemisto on Git-työpuussa");
    }
    if (path.dirname(current) === current) return;
  }
}
// Windows can expose 8.3 short names (C:\Users\RUNNER~1\...) and differing
// letter case for the same directory. The native realpath expands short names,
// and Windows paths compare case-insensitively, so Git's long-form toplevel
// matches the workspace we created.
const canonicalPath = target => realpathSync.native(target);
const samePath = (a, b) => {
  const [left, right] = [canonicalPath(a), canonicalPath(b)];
  return isWin ? left.toLowerCase() === right.toLowerCase() : left === right;
};
function createCaptureWorkspace(requested, tempRoot = os.tmpdir()) {
  if (!requested) {
    const parent = canonicalPath(tempRoot);
    assertOutsideGit(parent);
    return mkdtempSync(path.join(parent, "recipavo-beacon-capture-"));
  }
  const target = path.resolve(requested);
  const parent = canonicalPath(path.dirname(target));
  assertOutsideGit(parent);
  const fresh = path.join(parent, path.basename(target));
  mkdirSync(fresh, { mode: 0o700 }); // Atomic: refuses existing files, directories and links.
  return fresh;
}
function captureGit(args, cwd, allowFail = false) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
  const r = spawnSync("git", args, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  if (r.error) throw r.error;
  if (r.status !== 0 && !allowFail) throw new Error(`git ${args[0]} epäonnistui: ${r.stderr.trim()}`);
  return r;
}
function validateCaptureMode({ sha, explicitSha, dist, skipBuild }) {
  if (skipBuild) throw new Error("HOLD: --skip-build ei ole sallittu; uusi ajo vaatii uuden buildin");
  if (dist && explicitSha) throw new Error("HOLD: --dist ei ole SHA-varmennettu build; älä yhdistä --sha-valintaan");
  if (!dist && !/^[0-9a-f]{40}$/.test(sha)) throw new Error("HOLD: odotetaan täyttä commit-SHA:ta");
}
function checkoutCaptureRevision(repoDir, repoUrl, sha) {
  validateCaptureMode({ sha });
  const parent = canonicalPath(path.dirname(repoDir));
  assertOutsideGit(parent);
  if (lstatSync(repoDir, { throwIfNoEntry: false })) throw new Error("HOLD: kloonin kohde on jo olemassa");
  captureGit(["clone", "--filter=blob:none", "--no-checkout", "--", repoUrl, repoDir], parent);
  const root = canonicalPath(repoDir);
  if (!samePath(captureGit(["rev-parse", "--show-toplevel"], root).stdout.trim(), root) ||
      captureGit(["remote", "get-url", "origin"], root).stdout.trim() !== repoUrl) {
    throw new Error("HOLD: kloonin Git-juuri tai origin ei täsmää");
  }
  if (captureGit(["cat-file", "-e", `${sha}^{commit}`], root, true).status !== 0) {
    captureGit(["fetch", "--no-tags", "origin", sha], root);
  }
  captureGit(["checkout", "--detach", sha], root);
  const actual = captureGit(["rev-parse", "--verify", "HEAD"], root).stdout.trim();
  if (actual !== sha || captureGit(["status", "--porcelain"], root).stdout.trim()) {
    throw new Error("HOLD: checkoutin SHA tai työpuun tila ei täsmää");
  }
  return actual;
}
function selfTestWorkspace(eol) {
  const fixture = createCaptureWorkspace();
  const first = createCaptureWorkspace(undefined, fixture);
  const second = createCaptureWorkspace(undefined, fixture);
  assert.notEqual(first, second);
  assert.ok(samePath(first, isWin ? first.toUpperCase() : first));
  const source = createCaptureWorkspace(path.join(fixture, "source"));
  captureGit(["init", "-q"], source);
  const marker = path.join(source, "fixture.txt");
  writeFileSync(marker, "committed\n");
  writeFileSync(path.join(source, ".gitattributes"), "fixture.txt text eol=" + eol + "\n");
  captureGit(["add", ".gitattributes", "fixture.txt"], source);
  captureGit(["-c", "user.name=Capture fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture"], source);
  const sha = captureGit(["rev-parse", "HEAD"], source).stdout.trim();
  writeFileSync(marker, "uncommitted\n");
  assert.throws(() => createCaptureWorkspace(source), /EEXIST/);
  assert.throws(() => createCaptureWorkspace(path.join(source, "new-run")), /Git-työpuussa/);
  assert.throws(() => checkoutCaptureRevision(source, source, sha), /jo olemassa/);
  assert.equal(readFileSync(marker, "utf8"), "uncommitted\n");
  const clone = path.join(first, "Reseptit");
  assert.equal(checkoutCaptureRevision(clone, source, sha), sha);
  const [, worktreeEol] = captureGit(["ls-files", "--eol", "fixture.txt"], clone).stdout.trim().split(/\s+/);
  assert.equal(worktreeEol, "w/" + eol);
  // Git for Windows can convert the checkout to CRLF. Check the content without
  // weakening the byte-exact assertions on the source's uncommitted changes.
  assert.equal(readFileSync(path.join(clone, "fixture.txt"), "utf8").replaceAll("\r\n", "\n"), "committed\n");
  assert.equal(readFileSync(marker, "utf8"), "uncommitted\n");
  assert.throws(() => checkoutCaptureRevision(path.join(second, "Reseptit"), source, "main"), /commit-SHA/);
  assert.throws(() => validateCaptureMode({ sha, skipBuild: true }), /skip-build/);
  assert.throws(() => validateCaptureMode({ sha, explicitSha: true, dist: "old-dist" }), /SHA-varmennettu/);
  validateCaptureMode({ sha, dist: "old-dist" });
  mkdirSync(path.join(second, "assets"));
  const entry = path.join(second, "assets", "app.js");
  writeFileSync(entry, "void 0");
  assert.throws(() => requireHistoricalBeacon(second), /historiallinen testikoonti/);
  writeFileSync(entry, JSON.stringify(FAKE_TOKEN));
  requireHistoricalBeacon(second);
  console.log("PASS:", eol, "workspace isolation, existing/dirty repo protection, pinned checkout and build provenance. Synthetic fixtures:", fixture);
}

// ---------------------------------------------------------------- argumentit
const argv = process.argv.slice(2);
const flag = name => argv.includes(name);
const opt = name => {
  const i = argv.indexOf(name);
  if (i < 0) return undefined;
  const value = argv[i + 1];
  if (!value || value.startsWith("--")) throw new Error(`HOLD: ${name} vaatii arvon`);
  return value;
};
if (flag("--self-test-workspace")) {
  for (const eol of ["lf", "crlf"]) selfTestWorkspace(eol);
  process.exit(0);
}
function resolveBravePath(requested) {
  const relativePath = ["BraveSoftware", "Brave-Browser", "Application", "brave.exe"];
  const candidates = requested ? [requested] : isWin
    ? [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA]
        .filter(Boolean).map(root => path.join(root, ...relativePath))
    : [];
  for (const candidate of candidates) {
    if (!isFile(candidate)) continue;
    const executable = realpathSync(candidate);
    if (/^(?:brave(?:-browser)?(?:\.exe)?|Brave Browser)$/i.test(path.basename(executable))) return executable;
  }
  throw new Error("HOLD: anna asennetun Braven suoritustiedosto valinnalla --brave <polku>");
}
const sha = opt("--sha");
const distInput = opt("--dist");
validateCaptureMode({ sha, explicitSha: sha, dist: distInput, skipBuild: flag("--skip-build") });
if (flag("--chrome") || process.env.BEACON_CAPTURE_CHROME) {
  throw new Error("HOLD: Chrome-valinta ei ole käytössä. Käytä --brave <polku>.");
}
if (distInput) requireHistoricalBeacon(path.resolve(distInput));
const bravePath = resolveBravePath(opt("--brave"));
const workdir = createCaptureWorkspace(opt("--workdir"));
const imageRoot = opt("--image-root");
const stubBeacon = opt("--stub-beacon");
const only = opt("--only")?.split(",").map(s => s.trim());
const repoDir = path.join(workdir, "Reseptit");
const siteDir = path.join(repoDir, "site");
let distDir = distInput ? path.resolve(distInput) : path.join(siteDir, "dist");
const reportPath = path.join(workdir, "report.md");
const capturePath = path.join(workdir, "capture.json");

const buildNotes = [];
function log(...a) { console.log("[beacon-capture]", ...a); }
function run(cmd, args, { cwd, env, allowFail = false } = {}) {
  log(">", cmd, args.join(" "), cwd ? `(${cwd})` : "");
  // Windowsissa npm/npx ovat .cmd-tiedostoja ja vaativat shellin; lainataan välilyönnilliset polut.
  const useShell = isWin && (cmd === "npm" || cmd === "npx");
  const finalArgs = useShell ? args.map(a => /[\s&()^|<>"]/.test(a) ? `"${a.replace(/"/g, '""')}"` : a) : args;
  const r = spawnSync(cmd, finalArgs, { cwd, env: env ?? process.env, stdio: "inherit", shell: useShell });
  if (r.error) throw r.error;
  if (r.status !== 0 && !allowFail) throw new Error(`${cmd} ${args.join(" ")} päättyi koodilla ${r.status}`);
  return r.status;
}

// ---------------------------------------------------------------- 1-2: klooni ja build
function prepare() {
  log("Uusi eristetty työhakemisto:", workdir);
  if (distInput) {
    buildNotes.push(`DIAGNOSTIC ONLY — build revision NOT VERIFIED: ${distDir}`);
    return;
  }
  const actual = checkoutCaptureRevision(repoDir, REPO_URL, sha);
  if (!isFile(path.join(siteDir, "src/features/privacy/cloudflare-beacon.ts"))) {
    throw new Error("HOLD: historiallinen beacon-toteutus puuttuu tästä revisiosta.");
  }
  buildNotes.push(`Commit: ${actual}`);
  if (!existsSync(path.join(siteDir, "node_modules"))) run("npm", ["ci", "--no-audit", "--no-fund"], { cwd: siteDir });
  const env = { ...process.env, RECIPAVO_BUILD_TARGET: "production", VITE_RECIPAVO_CF_BEACON_TOKEN: FAKE_TOKEN };
  for (const k of ["CI", "GITHUB_ACTIONS", "RECIPAVO_PREVIEW_ORIGIN", "IMAGE_CI_ACCESS_KEY_ID", "IMAGE_CI_SECRET_ACCESS_KEY", "IMAGE_CI_SESSION_TOKEN"]) delete env[k];
  if (imageRoot) env.PROJECT_IMAGE_ROOT = path.resolve(imageRoot);
  const prod = run("npm", ["run", "build:production"], { cwd: siteDir, env, allowFail: true });
  if (prod === 0) { buildNotes.push("npm run build:production: OK"); return; }
  buildNotes.push(`npm run build:production epäonnistui (koodi ${prod}); yritettiin npm run build samoilla muuttujilla.`);
  const plain = run("npm", ["run", "build"], { cwd: siteDir, env, allowFail: true });
  if (plain !== 0) throw new Error(`Build epäonnistui (build:production ${prod}, build ${plain}). Katso virhe yltä. ` +
    "Jos virhe koskee kuvia, aja uudelleen valinnalla --image-root <olemassa olevan kloonin kuvat-kansio>.");
  buildNotes.push("npm run build: OK (DIAGNOSTIC ONLY — production build NOT VERIFIED)");
}

// ---------------------------------------------------------------- dist-palvelin
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".avif": "image/avif", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml", ".woff2": "font/woff2", ".woff": "font/woff", ".webmanifest": "application/manifest+json" };
function isFile(p) { try { return statSync(p).isFile(); } catch { return false; } }
function resolveDist(pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { rel = pathname; }
  const target = path.normalize(path.join(distDir, rel));
  if (!target.startsWith(path.normalize(distDir))) return { file: path.join(distDir, "index.html"), fallback: true };
  if (isFile(target)) return { file: target, fallback: false };
  if (isFile(path.join(target, "index.html"))) return { file: path.join(target, "index.html"), fallback: false };
  return { file: path.join(distDir, "index.html"), fallback: true }; // SPA-fallback
}

// ---------------------------------------------------------------- sivun sisäinen kirjaus (ennen sovellusta ja guardia)
// Kerros "attempt" = kutsu, jonka beacon (tai sovellus) teki ja joka meni guardiin.
// Kerros "transport" = kutsu, joka pääsi guardin läpi oikeaan selaimen rajapintaan.
// Guard lukee navigator.sendBeacon / window.fetch / XHR.open+send asennushetkellä
// (saa "transport"-kerroksen) ja korvaa ne omillaan (tallennetaan, ja niiden eteen
// pannaan "attempt"-kerros).
const initScript = () => {
  if (window.__bcInstalled) return; window.__bcInstalled = true;
  const emit = rec => {
    rec.at = Date.now(); rec.page = location.pathname + location.search + location.hash;
    try { window.__bcCapture(rec); } catch { /* sivu sulkeutumassa */ }
  };
  const asText = async b => {
    if (b == null) return null;
    if (typeof b === "string") return b;
    try {
      if (b instanceof Blob) return await b.text();
      if (b instanceof URLSearchParams) return b.toString();
      if (b instanceof FormData) return [...b].map(([k, v]) => k + "=" + (typeof v === "string" ? v : "[file]")).join("&");
      if (b instanceof ArrayBuffer) return new TextDecoder().decode(b);
      if (ArrayBuffer.isView(b)) return new TextDecoder().decode(b);
    } catch (e) { return "[lukuvirhe " + e + "]"; }
    return "[" + Object.prototype.toString.call(b) + "] " + String(b);
  };
  const record = (layer, api, url, method, body, extra = {}) => {
    const bodyType = body == null ? null : (body.constructor && body.constructor.name) || typeof body;
    asText(body).then(text => emit({ kind: "call", layer, api, url: String(url), method, bodyType, body: text, ...extra }));
  };

  // sendBeacon
  const realSB = Navigator.prototype.sendBeacon;
  if (realSB) {
    let guardSB = null;
    const transportSB = function (url, data) { record("transport", "sendBeacon", url, "POST", data); return realSB.call(navigator, url, data); };
    const attemptSB = function (url, data) { record("attempt", "sendBeacon", url, "POST", data); return guardSB.call(this, url, data); };
    Object.defineProperty(navigator, "sendBeacon", { configurable: true, enumerable: true,
      get() { return guardSB ? attemptSB : transportSB; },
      set(fn) { guardSB = fn; emit({ kind: "meta", what: "guard asensi sendBeacon-käärön" }); } });
  }

  // fetch
  const realFetch = window.fetch;
  let guardFetch = null;
  const describeFetch = (input, init) => {
    const isReq = typeof Request !== "undefined" && input instanceof Request;
    return { url: isReq ? input.url : String(input), method: (init && init.method) || (isReq ? input.method : "GET"),
      body: init && "body" in init ? init.body : null, isReq, keepalive: !!(init && init.keepalive) };
  };
  const transportFetch = function (input, init) {
    const d = describeFetch(input, init);
    if (d.isReq && !init) input.clone().text().then(t => emit({ kind: "call", layer: "transport", api: "fetch", url: d.url, method: d.method, body: t }), () => {});
    else record("transport", "fetch", d.url, d.method, d.body, { keepalive: d.keepalive });
    return realFetch.call(window, input, init);
  };
  const attemptFetch = function (input, init) {
    const d = describeFetch(input, init);
    if (d.isReq && !init) input.clone().text().then(t => emit({ kind: "call", layer: "attempt", api: "fetch", url: d.url, method: d.method, body: t }), () => {});
    else record("attempt", "fetch", d.url, d.method, d.body, { keepalive: d.keepalive });
    return guardFetch.call(this, input, init);
  };
  Object.defineProperty(window, "fetch", { configurable: true, enumerable: true,
    get() { return guardFetch ? attemptFetch : transportFetch; },
    set(fn) { guardFetch = fn; emit({ kind: "meta", what: "guard asensi fetch-käärön" }); } });

  // XMLHttpRequest
  const proto = XMLHttpRequest.prototype;
  const realOpen = proto.open, realSend = proto.send;
  const meta = new WeakMap();
  let guardOpen = null, guardSend = null;
  const transportOpen = function (method, url, ...rest) { meta.set(this, { method, url: String(url) }); return realOpen.call(this, method, url, ...rest); };
  const transportSend = function (data) { const m = meta.get(this) || {}; record("transport", "xhr", m.url, m.method, data); return realSend.call(this, data); };
  const attemptSend = function (data) { const m = meta.get(this) || {}; record("attempt", "xhr", m.url, m.method, data); return guardSend.call(this, data); };
  Object.defineProperty(proto, "open", { configurable: true, enumerable: true,
    get() { return guardOpen || transportOpen; },
    set(fn) { guardOpen = fn; emit({ kind: "meta", what: "guard asensi XHR.open-käärön" }); } });
  Object.defineProperty(proto, "send", { configurable: true, enumerable: true,
    get() { return guardSend ? attemptSend : transportSend; },
    set(fn) { guardSend = fn; emit({ kind: "meta", what: "guard asensi XHR.send-käärön" }); } });

  // Beacon-skriptin lisäys DOMiin
  new MutationObserver(list => {
    for (const m of list) for (const n of m.addedNodes) {
      if (n.tagName === "SCRIPT" && /cloudflareinsights/.test(n.src || "")) {
        emit({ kind: "meta", what: "beacon-skripti lisättiin DOMiin", src: n.src, type: n.type, referrerPolicy: n.referrerPolicy,
          dataCfBeacon: n.getAttribute("data-cf-beacon") });
      }
    }
  }).observe(document, { childList: true, subtree: true });
  addEventListener("pagehide", () => emit({ kind: "meta", what: "pagehide" }), true);
};

// ---------------------------------------------------------------- guard-logiikan jäljitelmä pudotussyyn arvioon
function guessDropReason(body, pageAtCall) {
  const norm = p => p.split(/[?#]/)[0].replace(/\/+$/, "") + "/";
  const isPrivacy = p => PRIVACY_PATHS.includes(norm(p));
  if (pageAtCall && isPrivacy(pageAtCall)) return "lähetetty tietosuojasivulla";
  if (typeof body !== "string") return "runko ei ole tekstiä";
  let json;
  try { json = JSON.parse(body); } catch { return "runko ei ole JSONia"; }
  const decode = v => { let c = v; for (let i = 0; i < 4; i++) { let n; try { n = decodeURIComponent(c); } catch { throw "%-dekoodaus epäonnistui arvossa " + JSON.stringify(v.slice(0, 80)); } if (n === c) return c; c = n; } throw "liian monikertainen enkoodaus"; };
  const walk = (v, keyPath) => {
    if (typeof v === "string") {
      const d = decode(v.trim());
      const urlLike = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(d) || d.startsWith("/");
      if (!urlLike) { if (d.includes("?")) throw `kysymysmerkki ei-URL-arvossa ${keyPath}`; return; }
      let u; try { u = new URL(d, ORIGIN + "/"); } catch { throw `jäsentymätön URL ${keyPath}`; }
      if (u.protocol !== "https:" && u.protocol !== "http:") throw `protokolla ${u.protocol} kentässä ${keyPath}`;
      if (u.origin === ORIGIN && isPrivacy(decode(u.pathname))) throw `tietosuojareitti kentässä ${keyPath}`;
      return;
    }
    if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${keyPath}[${i}]`));
    if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) {
      if (/search|query|term|keyword|^q$/i.test(k)) throw `kielletty avaimen nimi "${k}" (${keyPath}.${k})`;
      walk(x, `${keyPath}.${k}`);
    }
  };
  try { walk(json, "$"); } catch (e) { return String(e); }
  return "runko kelpaisi minimoijalle: pudotus johtui luvasta/lukosta (grant puuttui, vaihtui tai peruttiin)";
}

// ---------------------------------------------------------------- testiajo
async function capture() {
  if (!distInput) requireHistoricalBeacon(distDir);
  const require = createRequire(path.join(existsSync(siteDir) ? siteDir : process.cwd(), "package.json"));
  let playwright;
  try { playwright = require("playwright"); } catch {
    throw new Error("Playwright puuttuu. Aja ensin ilman --dist-valintaa (npm ci asentaa sen) tai asenna: npm i playwright");
  }
  const { chromium } = playwright;
  if (!isFile(path.join(distDir, "index.html"))) throw new Error("dist/index.html puuttuu: " + distDir);
  const distIndex = readFileSync(path.join(distDir, "index.html"), "utf8");
  buildNotes.push("Keksitty beacon-token löytyy buildista.");
  if (!/recipavo\.com/.test(distIndex)) buildNotes.push("Varoitus: dist/index.html ei mainitse recipavo.com-osoitetta; onko build tuotantokohteelle?");

  const launchArgs = ["--host-resolver-rules=MAP www.recipavo.com 127.0.0.1, MAP recipavo.com 127.0.0.1, MAP cloudflareinsights.com 127.0.0.1, MAP plausible.io 127.0.0.1"];
  const browser = await chromium.launch({ executablePath: bravePath, headless: !flag("--headed"), args: launchArgs });
  buildNotes.push(`Selain: Brave (${browser.version()})${stubBeacon ? " — HUOM: korvikebeacon (--stub-beacon), ei oikea Cloudflare-skripti" : ""}`);

  const scenarios = [];
  const all = {
    a: ["Etusivu → hyväksy → 5 s → SPA-navigointi reseptiin → (lisä: sama resepti hakuparametrilla) → kieli EN → sivun sulku (pagehide)", scenarioA],
    b: ["Ensin /tietosuoja/ → hyväksy siellä → navigoi julkiselle sivulle", scenarioB],
    c: ["Etusivu → hyväksy → /tietosuoja/ → takaisin", scenarioC],
    d: ["Hyväksy → hylkää → navigoi → hyväksy uudelleen → navigoi", scenarioD],
    e: ["Kaksi välilehteä: hyväksy molemmissa → hylkää toisessa → navigoi ensimmäisessä", scenarioE],
    f: ["Ei suostumusta → navigoi (beaconia ei saa ladata)", scenarioF],
  };
  for (const [id, [title, fn]] of Object.entries(all)) {
    if (only && !only.includes(id)) continue;
    log(`Skenaario ${id}: ${title}`);
    const s = { id, title, events: [], steps: [], errors: [] };
    scenarios.push(s);
    const ctx = await newContext(browser, s);
    try { await fn(ctx, s); } catch (e) { s.errors.push(String(e && e.stack || e)); log("VIRHE", e); }
    await sleep(3000);
    await ctx.close().catch(() => {});
  }
  await browser.close();
  return scenarios;
}

function requireHistoricalBeacon(directory) {
  const assets = path.join(directory, "assets");
  try {
    if (readdirSync(assets).some(f => f.endsWith(".js") && readFileSync(path.join(assets, f), "utf8").includes(FAKE_TOKEN))) return;
  } catch { /* Missing or unreadable assets cannot be verified. */ }
  throw new Error("HOLD: vain historiallinen testikoonti, jossa on keksitty beacon-token.");
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function newContext(browser, s) {
  const ctx = await browser.newContext({ locale: "fi-FI", serviceWorkers: "block", viewport: { width: 1280, height: 900 } });
  const t0 = Date.now();
  s.t0 = t0;
  const push = ev => { ev.t = (ev.at ?? Date.now()) - t0; ev.step = s.steps.at(-1)?.label ?? "(alku)"; s.events.push(ev); };
  await ctx.exposeBinding("__bcCapture", ({ page }, rec) => push({ ...rec, tab: tabName(page) }));
  await ctx.addInitScript(initScript);
  await ctx.route("**/*", async route => {
    const req = route.request();
    const url = new URL(req.url());
    const net = { kind: "network", method: req.method(), url: req.url(), headers: await req.allHeaders().catch(() => req.headers()),
      body: req.postData(), resourceType: req.resourceType(), tab: safeTab(req) };
    try {
      if (url.hostname === "www.recipavo.com" && url.pathname.startsWith("/cdn-cgi/rum")) {
        push({ ...net, action: "siepattu, vastattu 204" }); return route.fulfill({ status: 204 });
      }
      if (url.hostname === "www.recipavo.com") {
        const { file, fallback } = resolveDist(url.pathname);
        const ext = path.extname(file).toLowerCase();
        if (fallback && req.resourceType() !== "document") push({ ...net, action: "SPA-fallback (ei-dokumentti)" });
        return route.fulfill({ status: 200, body: readFileSync(file), headers: { "content-type": mime[ext] ?? "application/octet-stream", "cache-control": "no-store" } });
      }
      if (url.hostname === "static.cloudflareinsights.com" && url.pathname === "/beacon.min.js") {
        if (stubBeacon) { push({ ...net, action: "korvikebeacon palveltu" }); return route.fulfill({ status: 200, body: readFileSync(stubBeacon), headers: { "content-type": "text/javascript", "access-control-allow-origin": "*" } }); }
        push({ ...net, action: "ladattu oikeasta verkosta" }); return route.continue();
      }
      if (url.hostname === "cloudflareinsights.com" || url.hostname.endsWith(".cloudflareinsights.com")) {
        push({ ...net, action: "siepattu, vastattu 204 (ei lähetetty Cloudflarelle)" });
        return route.fulfill({ status: 204, headers: { "access-control-allow-origin": req.headers()["origin"] ?? "*", "access-control-allow-credentials": "true" } });
      }
      if (url.hostname === "plausible.io") {
        push({ ...net, action: "Plausible-tynkä, vastattu 202" });
        return route.fulfill({ status: 202, body: "ok", headers: { "access-control-allow-origin": "*" } });
      }
      push({ ...net, action: "estetty (ulkoinen)" });
      return route.abort("blockedbyclient");
    } catch (e) { push({ ...net, action: "reitityksen virhe: " + e }); return route.abort().catch(() => {}); }
  });
  ctx.on("response", res => {
    if (res.url() === BEACON_SRC) push({ kind: "meta", what: `beacon.min.js vastaus ${res.status()}`, tab: safeTab(res.request()) });
  });
  ctx.on("requestfailed", req => {
    if (/cloudflareinsights/.test(req.url())) push({ kind: "meta", what: `pyyntö epäonnistui: ${req.url()} (${req.failure()?.errorText})` });
  });
  ctx.on("page", page => {
    page.on("console", m => { if (m.type() === "error" || m.type() === "warning") push({ kind: "console", level: m.type(), text: m.text(), tab: tabName(page) }); });
    page.on("pageerror", e => push({ kind: "console", level: "pageerror", text: String(e), tab: tabName(page) }));
  });
  ctx.__step = label => { s.steps.push({ label, t: Date.now() - t0 }); log(`  [${s.id}] ${label}`); };
  return ctx;
}
const tabNames = new WeakMap();
function safeTab(req) { try { return tabName(req.frame().page()); } catch { return "?"; } }
function tabName(page) { return page ? tabNames.get(page) ?? "?" : "?"; }

async function openTab(ctx, name, p) {
  const page = await ctx.newPage();
  tabNames.set(page, name);
  ctx.__step(`${name}: avaa ${p}`);
  await page.goto(ORIGIN + p, { waitUntil: "load" });
  await page.waitForSelector(".privacy-choice button", { timeout: 20000 });
  await sleep(500);
  return page;
}
async function choose(ctx, page, which) {
  ctx.__step(`${tabName(page)}: ${which === "granted" ? "hyväksy" : "hylkää"} analytiikka (${new URL(page.url()).pathname})`);
  const btn = page.locator(".privacy-choice button").nth(which === "granted" ? 0 : 1);
  await btn.click();
  await sleep(1500);
  const state = await page.evaluate(() => [...document.querySelectorAll(".privacy-choice button")].map(b => b.getAttribute("aria-pressed")));
  ctx.__step(`${tabName(page)}: valinnan jälkeen painikkeiden aria-pressed = ${JSON.stringify(state)} (tyhjä = kehote piilossa)`);
}
async function spaNav(ctx, page, target, { viaPushState = false } = {}) {
  let how = "pushState+popstate";
  if (!viaPushState) {
    const link = page.locator(`a[href="${target}"]:visible`).first();
    if (await link.count()) { await link.click(); how = "linkin klikkaus"; }
    else viaPushState = true;
  }
  if (viaPushState) await page.evaluate(t => { history.pushState(null, "", t); dispatchEvent(new PopStateEvent("popstate", { state: null })); }, target);
  const want = target.split(/[?#]/)[0];
  await page.waitForFunction(w => location.pathname === w, want, { timeout: 10000 }).catch(() => {});
  ctx.__step(`${tabName(page)}: SPA-navigointi ${target} (${how}), nyt ${await page.evaluate(() => location.pathname + location.search + location.hash)}`);
  await sleep(2500);
}
async function pickRecipe(page) {
  const hrefs = await page.evaluate(() => [...document.querySelectorAll("main a[href^='/']")].map(a => a.getAttribute("href")));
  return hrefs.find(h => /^\/[a-z0-9-]+\/$/.test(h) && !NON_RECIPE_LIST.includes(h) && isFile(path.join(distDir, h, "index.html")))
    ?? "/halloumimunakas/";
}
const NON_RECIPE_LIST = [...NON_RECIPE];
async function closeTab(ctx, page) {
  ctx.__step(`${tabName(page)}: suljetaan sivu (pagehide)`);
  await page.close({ runBeforeUnload: true });
  await sleep(2500);
}

async function scenarioA(ctx) {
  const p = await openTab(ctx, "T1", "/");
  await choose(ctx, p, "granted");
  ctx.__step("odotetaan 5 s"); await sleep(5000);
  const recipe = await pickRecipe(p);
  await spaNav(ctx, p, recipe);
  await spaNav(ctx, p, `${recipe}?q=${SEARCH_MARKER}&ainesosa=kana#ohje`, { viaPushState: true });
  ctx.__step("T1: kielenvaihto EN");
  const en = p.locator('.site-language-nav a[hreflang="en"]').first();
  if (await en.count()) { await en.click({ force: true }); } else { await spaNav(ctx, p, "/en/recipes/", { viaPushState: true }); }
  await sleep(3000);
  ctx.__step(`T1: kielenvaihdon jälkeen ${await p.evaluate(() => location.pathname)}`);
  await closeTab(ctx, p);
}
async function scenarioB(ctx) {
  const p = await openTab(ctx, "T1", "/tietosuoja/");
  await choose(ctx, p, "granted");
  await sleep(3000);
  await spaNav(ctx, p, "/");
  await sleep(3000);
  const recipe = await pickRecipe(p);
  await spaNav(ctx, p, recipe);
  await closeTab(ctx, p);
}
async function scenarioC(ctx) {
  const p = await openTab(ctx, "T1", "/");
  await choose(ctx, p, "granted");
  await sleep(3000);
  await spaNav(ctx, p, "/tietosuoja/");
  await sleep(2000);
  ctx.__step("T1: selaimen takaisin-painike");
  await p.goBack({ waitUntil: "commit" }).catch(() => {});
  await sleep(3000);
  ctx.__step(`T1: takaisin-siirron jälkeen ${await p.evaluate(() => location.pathname)}`);
  await closeTab(ctx, p);
}
async function scenarioD(ctx) {
  const p = await openTab(ctx, "T1", "/");
  const recipe = await pickRecipe(p);
  await choose(ctx, p, "granted");
  await sleep(3000);
  // Kehote piiloutuu valinnan jälkeen, joten hylkäys tehdään tietosuojasivulla.
  await spaNav(ctx, p, "/tietosuoja/");
  await choose(ctx, p, "denied");
  await spaNav(ctx, p, recipe);
  await sleep(2000);
  await spaNav(ctx, p, "/tietosuoja/");
  await choose(ctx, p, "granted");
  await spaNav(ctx, p, "/");
  await sleep(3000);
  await closeTab(ctx, p);
}
async function scenarioE(ctx) {
  const p1 = await openTab(ctx, "T1", "/");
  const p2 = await openTab(ctx, "T2", "/");
  const recipe = await pickRecipe(p1);
  await choose(ctx, p1, "granted");
  await choose(ctx, p2, "granted");
  await sleep(3000);
  await spaNav(ctx, p2, "/tietosuoja/");
  await choose(ctx, p2, "denied");
  await sleep(1000);
  await p1.bringToFront();
  await spaNav(ctx, p1, recipe);
  await sleep(3000);
  await closeTab(ctx, p1);
  await closeTab(ctx, p2);
}
async function scenarioF(ctx) {
  const p = await openTab(ctx, "T1", "/");
  await sleep(3000);
  const recipe = await pickRecipe(p);
  await spaNav(ctx, p, recipe);
  await spaNav(ctx, p, "/en/recipes/", { viaPushState: true });
  await closeTab(ctx, p);
}

// ---------------------------------------------------------------- raportti
const isBeaconUrl = u => { try { const x = new URL(u, ORIGIN); return (x.hostname === "cloudflareinsights.com" || x.origin === ORIGIN) && x.pathname.startsWith("/cdn-cgi/rum"); } catch { return false; } };
function scan(body) {
  const found = [];
  if (typeof body !== "string") return found;
  let dec = body; for (let i = 0; i < 4; i++) { try { const n = decodeURIComponent(dec); if (n === dec) break; dec = n; } catch { break; } }
  for (const p of PRIVACY_PATHS) if (dec.includes(p) || dec.includes(p.replace(/\/$/, ""))) found.push(`tietosuojareitti ${p}`);
  if (dec.toLowerCase().includes(SEARCH_MARKER)) found.push(`hakusana "${SEARCH_MARKER}"`);
  if (/ainesosa=|[?&]q=/.test(dec)) found.push("kyselyparametri");
  let json; try { json = JSON.parse(body); } catch { return found; }
  const walk = (v, k) => {
    if (typeof v === "string") { if (/^(https?:)?\/\//.test(v) || v.startsWith("/")) { if (v.includes("?")) found.push(`kysely URL-kentässä ${k}`); if (v.includes("#")) found.push(`fragmentti URL-kentässä ${k}`); } }
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${k}[${i}]`));
    else if (v && typeof v === "object") Object.entries(v).forEach(([kk, x]) => walk(x, `${k}.${kk}`));
  };
  walk(json, "$");
  return [...new Set(found)];
}
function keysOf(body) { try { const j = JSON.parse(body); return j && typeof j === "object" ? Object.keys(j) : []; } catch { return []; } }
function urlFields(body) {
  const out = [];
  try {
    const walk = (v, k) => {
      if (typeof v === "string") { if (/^(https?:)?\/\//.test(v) || v.startsWith("/")) out.push(`${k} = ${v}`); }
      else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${k}[${i}]`));
      else if (v && typeof v === "object") Object.entries(v).forEach(([kk, x]) => walk(x, `${k}.${kk}`));
    };
    walk(JSON.parse(body), "$");
  } catch { /* ei JSON */ }
  return out;
}
const fence = s => "```json\n" + prettify(s) + "\n```";
function prettify(s) { try { return JSON.stringify(JSON.parse(s), null, 2); } catch { return String(s); } }

function analyse(s) {
  const calls = s.events.filter(e => e.kind === "call" && isBeaconUrl(e.url));
  const attempts = calls.filter(e => e.layer === "attempt");
  const transports = calls.filter(e => e.layer === "transport");
  const network = s.events.filter(e => e.kind === "network" && isBeaconUrl(e.url));
  // Heuristinen parinmuodostus: transport-kutsu kuuluu varhaisimpaan pariutumattomaan
  // yritykseen, jolla on sama API, samat avaimet ja joka tehtiin ennen sitä.
  const used = new Set();
  for (const tr of transports) {
    const k = keysOf(tr.body).join(",");
    const match = attempts.find((a, i) => !used.has(i) && a.api === tr.api && a.t <= tr.t + 5 && keysOf(a.body).join(",") === k && (used.add(i), true));
    if (match) { match.forwarded = tr; tr.from = match; }
  }
  for (const a of attempts) if (!a.forwarded) a.dropReason = guessDropReason(a.body, a.page);
  const scriptAdded = s.events.filter(e => e.kind === "meta" && /beacon-skripti lisättiin/.test(e.what));
  const scriptReq = s.events.filter(e => e.kind === "network" && e.url.startsWith(BEACON_SRC));
  return { attempts, transports, network, scriptAdded, scriptReq };
}

function report(scenarios) {
  const L = [];
  L.push(`# Cloudflare-beaconin sieppaus, PR #1170 (issue #1108)`, "");
  L.push(`Ajettu ${new Date().toISOString()} · ${os.platform()} ${os.release()} · Node ${process.version}`, "");
  L.push("## Build", "", ...buildNotes.map(n => `- ${n}`), "");
  L.push("## Yhteenveto", "", "| Skenaario | Beacon ladattiin | Yrityksiä | Guardin läpi | Verkkoon (siepattu) | Pudotettu | Löydöksiä välitetyissä | Virheet |", "|---|---|---|---|---|---|---|---|");
  const analysed = scenarios.map(s => [s, analyse(s)]);
  for (const [s, a] of analysed) {
    const loaded = a.scriptReq.length ? `kyllä (${a.scriptReq.map(r => r.tab).join(", ")})` : "ei";
    const findings = [...new Set([...a.transports, ...a.network].flatMap(e => scan(e.body)))];
    L.push(`| ${s.id} | ${loaded} | ${a.attempts.length} | ${a.transports.length} | ${a.network.length} | ${a.attempts.filter(x => !x.forwarded).length} | ${findings.join("; ") || "—"} | ${s.errors.length ? "KYLLÄ" : "—"} |`);
  }
  L.push("", "Odotukset: (f) ei latausta eikä raportteja; tietosuojasivulla ei raportteja; hylkäyksen jälkeen ei välitettyjä raportteja ennen uutta hyväksyntää; välitetyissä rungoissa ei kyselyä, fragmenttia, hakusanaa eikä tietosuojareittiä.", "");
  L.push("Sarakkeet: *Yrityksiä* = beaconin kutsut guardiin (sendBeacon/fetch/XHR kohteeseen /cdn-cgi/rum). *Guardin läpi* = kutsut, jotka guard välitti selaimen omaan rajapintaan. *Verkkoon* = Playwrightin sieppaamat pyynnöt (vastattu 204, ei lähetetty Cloudflarelle). Yrityksen ja välityksen pariutus on heuristinen (sama API ja avaimet, aikajärjestys).", "");

  for (const [s, a] of analysed) {
    L.push(`## Skenaario ${s.id}: ${s.title}`, "");
    if (s.errors.length) L.push("**Ajon virhe:**", "```", ...s.errors, "```", "");
    L.push("### Vaiheet", "", ...s.steps.map(st => `- ${(st.t / 1000).toFixed(1)} s · ${st.label}`), "");
    L.push("### Beaconin lataus", "");
    if (!a.scriptAdded.length && !a.scriptReq.length) L.push("- Beacon-skriptiä ei lisätty eikä ladattu.");
    for (const e of a.scriptAdded) L.push(`- ${(e.t / 1000).toFixed(1)} s · ${e.tab} · skripti lisättiin sivulla ${e.page}: type=${e.type}, referrerPolicy=${e.referrerPolicy}, data-cf-beacon=${e.dataCfBeacon}`);
    for (const e of a.scriptReq) L.push(`- ${(e.t / 1000).toFixed(1)} s · ${e.tab} · pyyntö ${e.url} → ${e.action}; Referer: ${e.headers?.referer ?? "(ei)"}`);
    for (const e of s.events.filter(e => e.kind === "meta" && /vastaus|epäonnistui|guard asensi/.test(e.what))) L.push(`- ${(e.t / 1000).toFixed(1)} s · ${e.tab ?? ""} · ${e.what}`);
    L.push("");
    L.push("### Yritetyt raportit", "");
    if (!a.attempts.length) L.push("Ei yrityksiä.", "");
    a.attempts.forEach((e, i) => {
      L.push(`#### Yritys ${i + 1}: ${(e.t / 1000).toFixed(1)} s · ${e.tab} · ${e.api} ${e.method ?? ""} ${e.url}`);
      L.push(`- Vaihe: ${e.step}; sivu kutsuhetkellä: ${e.page}; rungon tyyppi: ${e.bodyType}`);
      L.push(`- Kentät: ${keysOf(e.body).join(", ") || "(ei JSON)"}`);
      L.push(`- URL-kentät: ${urlFields(e.body).join(" · ") || "—"}`);
      L.push(`- Guard: ${e.forwarded ? `**välitettiin** (${(e.forwarded.t / 1000).toFixed(1)} s)` : `**pudotettiin** — arvioitu syy: ${e.dropReason}`}`);
      const f = scan(e.body); if (f.length) L.push(`- Alkuperäisessä rungossa: ${f.join("; ")}`);
      L.push("", "<details><summary>Alkuperäinen runko</summary>", "", fence(e.body), "", "</details>", "");
    });
    L.push("### Guardin läpi välitetyt raportit (täydet rungot)", "");
    if (!a.transports.length) L.push("Ei välitettyjä raportteja.", "");
    a.transports.forEach((e, i) => {
      const f = scan(e.body);
      L.push(`#### Välitys ${i + 1}: ${(e.t / 1000).toFixed(1)} s · ${e.tab} · ${e.api} ${e.method ?? ""} ${e.url}`);
      L.push(`- Sivu: ${e.page}; vastaava yritys: ${e.from ? `${(e.from.t / 1000).toFixed(1)} s` : "ei pariutunut"}`);
      L.push(`- URL-kentät: ${urlFields(e.body).join(" · ") || "—"}`);
      L.push(`- Tietosuoja-/kysely-/hakusanalöydökset: ${f.length ? "**" + f.join("; ") + "**" : "ei"}`);
      L.push("", fence(e.body), "");
    });
    L.push("### Verkkotasolla siepatut beacon-pyynnöt", "");
    if (!a.network.length) L.push("Ei pyyntöjä.", "");
    for (const e of a.network) {
      L.push(`- ${(e.t / 1000).toFixed(1)} s · ${e.tab} · ${e.method} ${e.url} · tyyppi ${e.resourceType} · ${e.action}`);
      L.push(`  - Otsakkeet: \`${JSON.stringify(e.headers)}\``);
      L.push(`  - Runko: \`${(e.body ?? "").replace(/`/g, "'")}\``);
    }
    L.push("");
    const routes = [...new Set([...a.attempts, ...a.transports].map(e => `${e.layer}: ${e.api} → ${e.url}`))];
    L.push("### Lähetysreitit", "", ...(routes.length ? routes.map(r => `- ${r}`) : ["- ei"]), "");
    const pl = s.events.filter(e => e.kind === "network" && /plausible\.io/.test(e.url));
    L.push("### Plausible (tynkä, 202)", "", ...(pl.length ? pl.map(e => `- ${(e.t / 1000).toFixed(1)} s · ${e.tab} · ${e.body}`) : ["- ei pyyntöjä"]), "");
    const other = s.events.filter(e => e.kind === "network" && /estetty|SPA-fallback/.test(e.action));
    if (other.length) L.push("### Estetyt / muut pyynnöt", "", ...[...new Set(other.map(e => `- ${e.action}: ${e.method} ${e.url}`))], "");
    const cons = s.events.filter(e => e.kind === "console");
    if (cons.length) L.push("### Konsolin virheet ja varoitukset", "", ...[...new Set(cons.map(e => `- ${e.tab} ${e.level}: ${String(e.text).slice(0, 300)}`))], "");
  }
  return L.join("\n");
}

// ---------------------------------------------------------------- pää
try {
  if (stubBeacon) log("HUOM: --stub-beacon käytössä, oikeaa Cloudflare-skriptiä ei ladata.");
  prepare();
  const scenarios = await capture();
  writeFileSync(capturePath, JSON.stringify({ buildNotes, scenarios }, null, 2));
  writeFileSync(reportPath, report(scenarios));
  log("Valmis. Raportti:", reportPath);
  log("Raakadata:", capturePath);
} catch (e) {
  writeFileSync(reportPath, `# Beacon-sieppaus keskeytyi\n\n## Build\n\n${buildNotes.map(n => `- ${n}`).join("\n")}\n\n## Virhe\n\n\`\`\`\n${e && e.stack || e}\n\`\`\`\n`);
  console.error("[beacon-capture] VIRHE:", e && e.message || e);
  console.error("[beacon-capture] Virhe kirjattu:", reportPath);
  process.exit(1);
}
