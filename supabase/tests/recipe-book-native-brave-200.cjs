// Repeatable Windows/Brave *native browser zoom* acceptance test.
// Run: node supabase/tests/recipe-book-native-brave-200.cjs
// Requires BRAVE_PATH and RECIPAVO_PLAYWRIGHT_CORE (or installed playwright-core).
// Changes native Brave zoom only in the isolated test profile.
const { locale, entryPath } = require("./recipe-book-qa-locale.cjs");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { writeRuntimeReport } = require("./recipe-book-runtime-report.cjs");
const { observeUncachedPreviewBuild } = require("./recipe-book-qa-preview.cjs");
const flow = require("./recipe-book-browser.playwright.js");
const { createFixtureAdmin } = require("./recipe-book-qa-fixtures.cjs");
const { chromium } = require(process.env.RECIPAVO_PLAYWRIGHT_CORE || "playwright-core");

if (process.platform !== "win32") throw Error("BLOCKED: native Brave zoom runner requires Windows");
const brave = path.resolve(process.env.ProgramFiles, "BraveSoftware/Brave-Browser/Application/brave.exe");
assert.ok(fs.existsSync(brave), "BLOCKED: Brave executable not found");
const base = "http://127.0.0.1:4173/";
const head = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
let profile, profileIdentity, fixtures;
const startedAt = new Date().toISOString();
let context;
const result = { test: "native-brave-200", head, locale, startedAt, status: "BLOCKED",
  browserVersion: null, baselineDpr: null, zoomDpr: null, viewportScale: null,
  browserFlow: null, cleanup: "NOT_RUN", error: null };

function digest(bytes) { return createHash("sha256").update(bytes).digest("hex"); }

async function assertPreview() {
  const local = fs.readFileSync(path.resolve("site/dist/data/recipe-book-corpus.json"));
  const sha256 = digest(local);
  assert.ok(JSON.parse(local).revision === head, "BLOCKED: build revision differs from checkout");
  const response = await fetch(new URL("data/recipe-book-corpus.json", base), {
    redirect: "error", cache: "no-store", signal: AbortSignal.timeout(5000),
  });
  assert.equal(response.status, 200, "BLOCKED: preview corpus response");
  const remote = Buffer.from(await response.arrayBuffer());
  assert.ok(digest(remote) === sha256, "BLOCKED: preview corpus bytes differ from build");
  return { revision: head, sha256 };
}
async function assertBrowserCorpus(page, expected) {
  const response = await page.request.get(new URL("data/recipe-book-corpus.json", base).href,
    { maxRedirects: 0, timeout: 5000 });
  assert.equal(response.status(), 200, "BLOCKED: Brave preview corpus response");
  assert.ok(digest(await response.body()) === expected.sha256, "BLOCKED: Brave used a different corpus");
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
    assert.ok(head === process.env.RECIPAVO_QA_HEAD, "BLOCKED: expected Git HEAD required");
    result.previewBefore = await assertPreview();
    profile = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "recipavo-native-zoom-"));
    profileIdentity = fs.lstatSync(profile);
    context = await chromium.launchPersistentContext(profile, {
      executablePath: brave, headless: false, viewport: null,
      args: ["--no-first-run", "--no-default-browser-check"]
    });
    const page = context.pages()[0] || await context.newPage();
    const assertPreviewBuild = await observeUncachedPreviewBuild(page, new URL(base).origin, head);
    await page.goto(new URL(entryPath, base).href, { waitUntil: "domcontentloaded", timeout: 15000 });
    await assertBrowserCorpus(page, result.previewBefore);
    await assertPreviewBuild();
    result.browserVersion = await page.evaluate(() => navigator.userAgent);
    const baseline = await metrics(page);
    result.baselineDpr = baseline.dpr;
    assert.ok(baseline.dpr > 0, "Invalid baseline DPR");
    const settings = await context.newPage();
    await settings.goto("brave://settings/appearance", { timeout: 12000 });
    const zoom = settings.locator("select#zoomLevel");
    assert.equal(await zoom.inputValue({ timeout: 5000 }), "1", "BLOCKED: unexpected fresh profile zoom");
    await zoom.selectOption("2", { force: true, timeout: 5000 });
    assert.equal(await zoom.inputValue(), "2", "BLOCKED: browser did not accept native zoom");
    await settings.close();
    const assertZoomedBuild = assertPreviewBuild.checkpoint();
    await page.goto(new URL(entryPath, base).href, { waitUntil: "domcontentloaded", timeout: 15000 });
    await page.waitForFunction(dpr => Math.abs(devicePixelRatio / dpr - 2) < 0.06, baseline.dpr, { timeout: 6000 });
    await assertZoomedBuild();
    const measured = await metrics(page);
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
    fixtures = createFixtureAdmin();
    result.browserFlow = await flow(page, fixtures, async () => {
      const after = await metrics(page);
      assert.ok(Math.abs(after.dpr / baseline.dpr - 2) < 0.06 && Math.abs(after.scale - 1) < 0.05,
        "Browser zoom changed before mobile emulation");
      result.nativeFlowAfter = after;
    });
    result.previewAfter = await assertPreview();
    assert.equal(result.previewAfter.sha256, result.previewBefore.sha256, "Preview changed during test");
    await assertBrowserCorpus(page, result.previewAfter);
    await assertPreviewBuild();
    result.appBuild = "PASS";
    result.status = "PASS";
  } catch (error) {
    result.error = String(error.message || error).replace(/sb_(?:secret|publishable)_[\w-]+|Bearer\s+[\w.-]+/gi, "[REDACTED]");
    result.status = result.error.startsWith("BLOCKED:") ? "BLOCKED" : "FAIL";
    process.exitCode = 1;
  } finally {
    result.authCleanup = fixtures ? await fixtures.cleanup() : "NOT_CREATED";
    if (result.authCleanup === "FAIL" || (result.status === "PASS" && result.authCleanup !== "PASS")) {
      result.status = "FAIL";
      process.exitCode = 1;
    }
    try {
      if (context) await context.close();
      if (profile) {
        const current = fs.lstatSync(profile);
        assert.ok(current.isDirectory() && !current.isSymbolicLink() &&
          current.dev === profileIdentity.dev && current.ino === profileIdentity.ino &&
          path.dirname(fs.realpathSync(profile)) === fs.realpathSync(os.tmpdir()),
          "Owned Brave profile changed; retained");
        fs.rmSync(profile, { recursive: true, force: false });
        assert.ok(!fs.existsSync(profile), "Owned Brave profile still present");
        result.cleanup = "PASS";
      }
    } catch {
      result.cleanup = "FAIL";
      result.status = "FAIL";
      process.exitCode = 1;
    }
    result.finishedAt = new Date().toISOString();
    const out = writeRuntimeReport(result, "native-brave-200");
    console.log(JSON.stringify({ status: result.status, report: out }));
  }
})();
