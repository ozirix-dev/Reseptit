// Repeatable Windows/Brave *native browser zoom* acceptance test.
// Run: node supabase/tests/recipe-book-native-brave-200.cjs
// Requires BRAVE_PATH and RECIPAVO_PLAYWRIGHT_CORE (or installed playwright-core).
// Uses Windows SendKeys to the real browser window, never CSS zoom or CDP page scale.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { chromium } = require(process.env.RECIPAVO_PLAYWRIGHT_CORE || "playwright-core");

if (process.platform !== "win32") throw Error("BLOCKED: native Brave zoom runner requires Windows");
const brave = process.env.BRAVE_PATH ||
  "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe";
assert.ok(fs.existsSync(brave), "BLOCKED: Brave executable not found");
const base = "http://127.0.0.1:4173/";
const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "recipavo-native-zoom-"));
const startedAt = new Date().toISOString();
let context;
const result = { test: "native-brave-200", head, startedAt, status: "BLOCKED",
  browserVersion: null, baselineDpr: null, zoomDpr: null, viewportScale: null,
  browserFlow: null, error: null };

function sendNativeZoom(keys) {
  // AppActivate targets the foreground Brave window. This must succeed:
  // Playwright's page.keyboard sends DOM events, not browser-level shortcuts.
  const ps = [
    "$ErrorActionPreference='Stop'",
    "$w=New-Object -ComObject WScript.Shell",
    "if (-not $w.AppActivate('Reseptit | Recipavo')) { throw 'Brave window not foregroundable' }",
    "Start-Sleep -Milliseconds 120",
    "$w.SendKeys('" + keys + "')",
  ].join("; ");
  execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", ps],
    { stdio: "pipe", timeout: 10000 });
}
async function metrics(page) {
  return page.evaluate(() => ({
    dpr: window.devicePixelRatio,
    innerWidth: window.innerWidth,
    scale: window.visualViewport?.scale ?? 1,
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1
  }));
}
(async () => {
  try {
    context = await chromium.launchPersistentContext(profile, {
      executablePath: brave, headless: false, viewport: { width: 1280, height: 800 },
      args: ["--no-first-run", "--no-default-browser-check"]
    });
    const page = context.pages()[0] || await context.newPage();
    await page.goto(base, { waitUntil: "domcontentloaded", timeout: 15000 });
    result.browserVersion = await page.evaluate(() => navigator.userAgent);
    await page.bringToFront();
    sendNativeZoom("^{0}");
    await page.waitForTimeout(300);
    const baseline = await metrics(page);
    result.baselineDpr = baseline.dpr;
    assert.ok(baseline.dpr > 0, "Invalid baseline DPR");
    // Chromium zoom levels: 100,110,125,150,175,200. Stop on measured 200%.
    let measured = baseline;
    for (let step = 0; step < 10; step++) {
      if (Math.abs(measured.dpr / baseline.dpr - 2) < 0.06) break;
      sendNativeZoom("^{ADD}");
      await page.waitForTimeout(250);
      measured = await metrics(page);
      if (measured.dpr / baseline.dpr > 2.06) break;
    }
    result.zoomDpr = measured.dpr;
    result.viewportScale = measured.scale;
    result.zoomRatio = measured.dpr / baseline.dpr;
    result.innerWidth = measured.innerWidth;
    if (Math.abs(result.zoomRatio - 2) >= 0.06 ||
        Math.abs(measured.scale - 1) >= 0.05 ||
        measured.innerWidth >= baseline.innerWidth) {
      throw Error("BLOCKED: native 200% zoom not verified; zoomRatio=" +
        result.zoomRatio.toFixed(3) + ", viewportScale=" + measured.scale);
    }
    // Reuse the existing browser acceptance flow at *real* 200% browser zoom.
    // It tests OTP, create/open/edit/delete, private notes, isolation,
    // keyboard focus/return, modal scrolling and mobile-width layout.
    const source = fs.readFileSync(path.join(__dirname, "recipe-book-browser.playwright.js"), "utf8");
    const flow = (0, eval)("(" + source.trim() + ")");
    assert.equal(typeof flow, "function", "Browser acceptance source must export a page function");
    result.browserFlow = await flow(page);
    const after = await metrics(page);
    if (Math.abs(after.dpr / baseline.dpr - 2) >= 0.06 ||
        Math.abs(after.scale - 1) >= 0.05) {
      throw Error("FAIL: browser zoom changed during acceptance flow");
    }
    result.status = "PASS";
  } catch (error) {
    result.error = String(error.message || error);
    result.status = result.error.startsWith("BLOCKED:") ? "BLOCKED" : "FAIL";
    process.exitCode = 1;
  } finally {
    if (context) await context.close().catch(() => {});
    // Delete only the fresh isolated temporary Brave profile created by this runner.
    fs.rmSync(profile, { recursive: true, force: true });
    result.finishedAt = new Date().toISOString();
    const outDir = path.resolve("qa-results");
    fs.mkdirSync(outDir, { recursive: true });
    const out = path.join(outDir, "native-brave-200-" +
      result.finishedAt.replace(/[:.]/g, "-") + ".json");
    fs.writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
    console.log(JSON.stringify({ ...result, report: out }, null, 2));
  }
})();
