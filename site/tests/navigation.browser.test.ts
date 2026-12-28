import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import path from "node:path";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { launchBrowser } from "./launch-browser";
import { bookCopy } from "../src/features/recipe-book/recipe-book-copy";
import { localImageServer } from "./helpers/local-image-server";
import type { Locator, Page } from "playwright";

const base = "http://127.0.0.1:4182";

async function assertMenuInViewport(page: Page, selector: string, expectedLinks: number, label: string) {
  const panel = page.locator(selector);
  await panel.waitFor({ state: "visible" });
  assert.equal(await panel.locator("a").count(), expectedLinks, `${label}: link count`);
  const geometry = await panel.evaluate(node => ({
    viewport: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    boxes: [node, ...node.querySelectorAll("a")].map(element => {
      const { left, right, width, height } = element.getBoundingClientRect();
      return { left, right, width, height };
    }),
  }));
  assert.ok(geometry.scrollWidth <= geometry.viewport + 1, `${label}: horizontal overflow`);
  for (const box of geometry.boxes) {
    assert.ok(box.width > 0 && box.height > 0, `${label}: visible panel and links`);
    assert.ok(box.left >= -0.5 && box.right <= geometry.viewport + 0.5,
      `${label}: panel/link outside viewport: ${JSON.stringify(box)} / ${geometry.viewport}`);
  }
}
test("navigation keeps separate menus and restores scroll correctly across all links", async t => {
  const server = spawn(process.execPath, [path.join(import.meta.dirname, "..", "node_modules", "vite", "bin", "vite.js"), "preview", "--host", "127.0.0.1", "--port", "4182", "--strictPort"], { stdio: "pipe" });
  t.after(() => server.kill());
  let started = false;
  for (let i = 0; i < 45; i++) {
    if (server.exitCode !== null) throw new Error("Vite preview exited early");
    try { if ((await fetch(base + "/ruokaopas/")).ok) { started = true; break; } } catch { /* starting */ }
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  assert.ok(started, "Vite preview must start");
  const browser = await launchBrowser();
  t.after(() => browser.close());

  const desktop = await browser.newPage({ viewport: { width: 1366, height: 800 } });
  await desktop.goto(base + "/ruokaopas/");
  await desktop.locator(".blog-card").first().waitFor();
  assert.equal(await desktop.locator(".site-primary-nav a").count(), 3);
  assert.equal(await desktop.locator(".site-language-nav a").count(), 4);
  assert.ok(await desktop.locator(".site-primary-nav").isVisible());
  assert.ok(await desktop.locator(".site-language-nav").isVisible());
  const nav = await desktop.locator(".site-primary-nav").boundingBox();
  const langs = await desktop.locator(".site-language-nav").boundingBox();
  assert.ok(nav && langs && nav.x + nav.width <= langs.x + 3, "Desktop language choices must be separate");

  await desktop.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await desktop.waitForFunction(() => window.scrollY > 400);
  await desktop.locator(".blog-card").last().locator("a").click();
  await desktop.waitForURL(/\/ruokaopas\/[^/]+\/$/);
  await desktop.waitForFunction(() => window.scrollY < 8);
  await desktop.goBack();
  await desktop.waitForFunction(() => window.scrollY > 400);

  await desktop.goto(base + "/kermainen-lohipata/");
  const anchor = desktop.locator('a[href$="#recipe-instructions"]').first();
  await anchor.click();
  await desktop.waitForFunction(() => location.hash === "#recipe-instructions" && window.scrollY > 100);

  // A valid fragment alone is insufficient if hydration moves its text above the viewport.
  for (const route of ["/lahi-ita-menemen-sumakilla/", "/sv/recept/lahi-ita-menemen-sumakilla/",
    "/th/recipes/munakasmuffinit/"]) {
    if (route.startsWith("/th/")) await desktop.emulateMedia({ reducedMotion: "reduce" });
    await desktop.goto(base + route + "#recipe-step-2", { waitUntil: "networkidle" });
    await desktop.locator(".serving-control button").first().waitFor();
    await desktop.evaluate(() => document.fonts.ready.then(() => undefined));
    const step = desktop.locator(".recipe-instructions li:target");
    await step.waitFor();
    const position = await step.evaluate(node => ({
      id: node.id, top: node.getBoundingClientRect().top, bottom: node.getBoundingClientRect().bottom,
      viewport: window.innerHeight, margin: parseFloat(getComputedStyle(node).scrollMarginBlockStart),
    }));
    assert.equal(position.id, "recipe-step-2");
    assert.ok(position.margin > 0 && position.top >= -1 && position.bottom <= position.viewport,
      route + " linked step must stay in view: " + JSON.stringify(position));
  }
  await desktop.close();

  const tablet = await browser.newPage({ viewport: { width: 850, height: 850 } });
  await tablet.goto(base + "/ruokaopas/");
  const brand = await tablet.locator(".site-brand").boundingBox();
  const sections = await tablet.locator(".site-primary-nav").boundingBox();
  assert.ok(brand && sections && sections.y > brand.y, "Tablet sections should move to separate row");
  await tablet.close();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 800 } });
  await mobile.goto(base + "/ruokaopas/");
  await mobile.waitForFunction(() => !(document.querySelector(".site-primary-menu") as HTMLDetailsElement)?.open);
  assert.ok(await mobile.locator(".site-primary-menu > summary").isVisible());
  assert.ok(await mobile.locator(".site-language-menu > summary").isVisible());
  await mobile.locator(".site-primary-menu > summary").click();
  assert.ok(await mobile.locator(".site-primary-nav a").first().isVisible());
  await mobile.locator(".site-primary-nav a").first().click();
  await mobile.waitForURL(base + "/");
  await mobile.waitForFunction(() => window.scrollY < 8);
  await mobile.waitForFunction(() => !(document.querySelector(".site-primary-menu") as HTMLDetailsElement)?.open);
  assert.equal(await mobile.locator(".site-primary-menu").evaluate((node: HTMLDetailsElement) => node.open), false);
  await mobile.locator(".site-language-menu > summary").click();
  assert.ok(await mobile.locator(".site-language-nav a").first().isVisible());
  await mobile.close();

  const focusPage = await browser.newPage({ viewport: { width: 700, height: 844 } });
  try {
    await focusPage.goto(base + "/");
    const menu = focusPage.locator(".site-primary-menu > summary");
    const languages = focusPage.locator(".site-language-menu > summary");
    const primaryFirst = focusPage.locator(".site-primary-nav a").first();
    const currentLanguage = focusPage.locator('.site-language-nav a[aria-current="page"]');
    const assertFocused = async (target: typeof menu) => {
      await target.and(focusPage.locator(":focus")).waitFor({ state: "visible" });
      assert.equal(await target.evaluate(node => node === document.activeElement), true);
    };
    await focusPage.locator("#recipe-search").waitFor();
    await focusPage.waitForFunction(() => !document.querySelector<HTMLDetailsElement>(".site-primary-menu")?.open);

    await menu.focus();
    await focusPage.setViewportSize({ width: 701, height: 844 });
    await assertFocused(primaryFirst);
    await focusPage.setViewportSize({ width: 700, height: 844 });
    await assertFocused(menu);
    await languages.focus();
    await focusPage.setViewportSize({ width: 701, height: 844 });
    await assertFocused(currentLanguage);
    await focusPage.setViewportSize({ width: 700, height: 844 });
    await assertFocused(languages);

    await menu.press("Enter");
    await primaryFirst.press("Enter");
    await assertFocused(menu);
    await menu.press("Enter");
    await focusPage.locator('.site-primary-nav a[href="/ruokaopas/"]').press("Enter");
    await focusPage.waitForURL(base + "/ruokaopas/");
    await focusPage.waitForFunction(() => document.activeElement?.id === "main");
    await focusPage.goBack();
    await focusPage.waitForURL(base + "/");
    const skipLink = focusPage.locator(".skip-link");
    await skipLink.press("Enter");
    await focusPage.waitForFunction(() => document.activeElement?.id === "main");
  } finally {
    await focusPage.close();
  }

  const delayedPage = await browser.newPage({ viewport: { width: 390, height: 844 } });
  let finishLoad: () => void = () => {};
  try {
    await delayedPage.goto(base + "/");
    await delayedPage.locator("#recipe-search").waitFor();
    const requestStarted = delayedPage.waitForRequest("**/assets/BlogPages-*.js", { timeout: 10_000 });
    const load = new Promise<void>(resolve => { finishLoad = resolve; });
    await delayedPage.route("**/assets/BlogPages-*.js", async route => {
      await load;
      await route.continue();
    });
    const summary = delayedPage.locator(".site-primary-menu > summary");
    await summary.press("Enter");
    await delayedPage.locator('.site-primary-nav a[href="/ruokaopas/"]').press("Enter");
    await requestStarted;
    assert.equal(await summary.evaluate(node => node === document.activeElement), true);
    const brand = delayedPage.locator(".site-brand");
    await brand.focus();
    finishLoad();
    await delayedPage.waitForURL(base + "/ruokaopas/");
    assert.equal(await brand.evaluate(node => node === document.activeElement), true);
  } finally {
    finishLoad();
    await delayedPage.close();
  }

  // UX-001-001: a mobile panel may extend past the left edge even when
  // document.scrollWidth fits. Check the actual panel and every link.
  const indexes = { fi: "/", en: "/en/recipes/", sv: "/sv/recept/", th: "/th/recipes/" };
  const mobileWidths = [320, 360, 390, 430, 620, 700];
  const desktopWidths = [701, 768, 1024, 1099, 1100, 1440, 1920];
  for (const [locale, index] of Object.entries(indexes)) {
    const page = await browser.newPage({ viewport: { width: 320, height: 844 }, reducedMotion: "reduce" });
    try {
      await page.goto(base + index);
      await page.locator("#recipe-search").waitFor();
      const primary = page.locator(".site-primary-menu > summary");
      const languages = page.locator(".site-language-menu > summary");
      const primaryPanel = ".site-primary-nav";
      const languagePanel = ".site-language-nav";
      for (const width of mobileWidths) {
        await page.setViewportSize({ width, height: 844 });
        await page.waitForFunction(() =>
          !document.querySelector<HTMLDetailsElement>(".site-primary-menu")?.open &&
          !document.querySelector<HTMLDetailsElement>(".site-language-menu")?.open);
        const label = `${locale} ${width}px`;
        await primary.press("Enter");
        await assertMenuInViewport(page, primaryPanel, 3, `${label}: primary`);
        await page.keyboard.press("Tab");
        assert.equal(await page.locator(primaryPanel + " a").first().evaluate(node =>
          node === document.activeElement && node.matches(":focus-visible")), true, `${label}: first link focus`);
        await languages.press("Space");
        assert.equal(await page.locator(".site-primary-menu").evaluate((node: HTMLDetailsElement) => node.open), false,
          `${label}: opening language menu closes primary`);
        await assertMenuInViewport(page, languagePanel, 4, `${label}: language`);
        await primary.click();
        assert.equal(await page.locator(".site-language-menu").evaluate((node: HTMLDetailsElement) => node.open), false,
          `${label}: opening primary closes language menu`);
        await assertMenuInViewport(page, primaryPanel, 3, `${label}: primary after switching`);
        await primary.press("Enter");
        await page.waitForFunction(() => !document.querySelector<HTMLDetailsElement>(".site-primary-menu")?.open);
      }
      for (const width of desktopWidths) {
        await page.setViewportSize({ width, height: 844 });
        await page.waitForFunction(() =>
          document.querySelector<HTMLDetailsElement>(".site-primary-menu")?.open &&
          document.querySelector<HTMLDetailsElement>(".site-language-menu")?.open);
        await assertMenuInViewport(page, primaryPanel, 3, `${locale} ${width}px: desktop primary`);
        await assertMenuInViewport(page, languagePanel, 4, `${locale} ${width}px: desktop language`);
      }
      await page.setViewportSize({ width: 320, height: 844 });
      await page.waitForFunction(() =>
        !document.querySelector<HTMLDetailsElement>(".site-primary-menu")?.open &&
        !document.querySelector<HTMLDetailsElement>(".site-language-menu")?.open);
    } finally {
      await page.close();
    }
    const noJs = await browser.newPage({ javaScriptEnabled: false });
    try {
      await noJs.goto(base + index);
      for (const width of mobileWidths) {
        await noJs.setViewportSize({ width, height: 844 });
        await assertMenuInViewport(noJs, ".site-primary-nav", 3, `${locale} ${width}px: no-JS primary`);
        await assertMenuInViewport(noJs, ".site-language-nav", 4, `${locale} ${width}px: no-JS language`);
        const sections = await noJs.locator(".site-primary-nav").boundingBox();
        const languageChoices = await noJs.locator(".site-language-nav").boundingBox();
        assert.ok(sections && languageChoices &&
          (sections.x + sections.width <= languageChoices.x + 0.5 ||
            languageChoices.x + languageChoices.width <= sections.x + 0.5 ||
            sections.y + sections.height <= languageChoices.y + 0.5 ||
            languageChoices.y + languageChoices.height <= sections.y + 0.5),
          `${locale} ${width}px: no-JS panels do not overlap`);
      }
    } finally {
      await noJs.close();
    }
  }
});

test("footer privacy navigation moves keyboard focus to the new content", async t => {
  const server = await localImageServer("dist");
  t.after(() => server.close());
  const browser = await launchBrowser();
  t.after(() => browser.close());

  const cases = [
    { locale: "fi", profile: "fi-FI", home: "/", privacy: "/tietosuoja/", title: "Tietosuoja ja yhteystiedot" },
    { locale: "en", profile: "en-GB", home: "/en/recipes/", privacy: "/en/privacy/", title: "Privacy and contact" },
    { locale: "sv", profile: "sv-SE", home: "/sv/recept/", privacy: "/sv/integritet/", title: "Integritet och kontakt" },
    { locale: "th", profile: "th-TH", home: "/th/recipes/", privacy: "/th/privacy/", title: "ความเป็นส่วนตัวและการติดต่อ" },
  ] as const;
  // CI-03 / Q6: the default 390px profile, narrow 360/320px phones and
  // 320px with 200% text size (WCAG 1.4.4) for every locale.
  const layouts = [
    { width: 390, textSize: "100%" },
    { width: 360, textSize: "100%" },
    { width: 320, textSize: "100%" },
    { width: 320, textSize: "200%" },
  ] as const;
  for (const { locale, profile, home, privacy, title } of cases) for (const { width, textSize } of layouts) {
    const page = await browser.newPage({ locale: profile, viewport: { width, height: 844 }, serviceWorkers: "block" });
    try {
      // The parser replaces the pre-parse root, so add a rule once the DOM exists.
      if (textSize !== "100%") await page.addInitScript(size => document.addEventListener("DOMContentLoaded", () => {
        document.head.append(Object.assign(document.createElement("style"), { textContent: `html { font-size: ${size}; }` }));
      }), textSize);
      await page.route("**/*", route => new URL(route.request().url()).origin === server.base ? route.continue() : route.abort());
      await page.goto(server.base + home);
      await page.getByRole("searchbox").waitFor();
      const link = page.locator("footer").getByRole("link", { name: title, exact: true });
      await link.press("Enter");
      await page.waitForURL(server.base + privacy);
      const main = page.locator("main#main");
      await main.getByRole("heading", { name: title, exact: true, level: 1 }).waitFor();
      assert.equal(await page.locator("html").getAttribute("lang"), locale);
      await main.and(page.locator(":focus")).waitFor();
      await page.waitForFunction(() => window.scrollY < 8);
      assert.ok(await main.evaluate(node => { const rect = node.getBoundingClientRect(); return rect.top < innerHeight && rect.bottom > 0; }));
      await page.keyboard.press("Tab");
      await main.locator('a[href^="mailto:"]:focus').waitFor();
      const html = await page.locator("html").evaluate(node => ({
        fontSize: getComputedStyle(node).fontSize, overflow: node.scrollWidth > innerWidth,
      }));
      assert.equal(html.fontSize, textSize === "200%" ? "32px" : "16px", `${locale} ${width}px ${textSize}: text size applied`);
      assert.equal(html.overflow, false, `${locale} ${width}px ${textSize}: privacy page has no horizontal overflow`);
    } finally {
      await page.close();
    }
  }
});

// Exercise the real gated controls, dialog and CSS without a live Auth service.
// The dialog must outlive a menu closing at a breakpoint, then restore visible focus.
test("recipe-book navigation shares one gated dialog and restores visible focus", async t => {
  const origin = "http://127.0.0.1:4173";
  const api = "http://127.0.0.1:58521";
  const root = path.resolve(import.meta.dirname, "..");
  const entry = "virtual:recipe-book-navigation-fixture.tsx";
  const resolved = "\0" + entry;
  const fixture = `
import React from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router-dom";
import { SiteNavigation } from "@/SiteNavigation";
import { RecipeBookProvider, RecipeBookButton } from "@/features/recipe-book/RecipeBookButton";
import { PrivacyPage } from "@/features/privacy/Privacy";
import "@/styles.css";
const locale = new URLSearchParams(location.search).get("locale") || "fi";
function Fixture() {
  const { pathname } = useLocation();
  return <RecipeBookProvider locale={locale}><div className="site-shell">
    <header className="site-header"><div className="container site-header__inner">
      <a href="/" className="site-brand"><strong>Reseptit</strong></a>
      <SiteNavigation pathname={pathname} locale={locale}
        availableLocales={["fi", "en", "sv", "th"]} translations={[]} />
    </div></header>
    <main id="main" className="container site-main" tabIndex={-1}><PrivacyPage locale={locale} /></main>
    <footer className="site-footer"><div className="container"><RecipeBookButton /></div></footer>
  </div></RecipeBookProvider>;
}
const router = createMemoryRouter([{ path: "*", element: <Fixture /> }]);
createRoot(document.getElementById("fixture")).render(<RouterProvider router={router} />);
`;
  async function bundle(enabled: boolean) {
    const result = await build({
      root, configFile: false, logLevel: "error",
      plugins: [react(), {
        name: "recipe-book-navigation-fixture",
        resolveId(id) { if (id === entry) return resolved; },
        load(id) { if (id === resolved) return fixture; },
      }],
      resolve: { alias: { "@": path.resolve(root, "src") } },
      define: {
        __RECIPE_SITE_TARGET__: JSON.stringify({ basePath: "/", baseUrl: origin, noIndex: true, production: false }),
        "import.meta.env.VITE_RECIPAVO_BOOK_ENABLED": JSON.stringify(enabled ? "true" : "false"),
        "import.meta.env.VITE_RECIPAVO_BOOK_LOCAL_TEST": '"true"',
        "import.meta.env.VITE_RECIPAVO_BOOK_URL": JSON.stringify(api),
        "import.meta.env.VITE_RECIPAVO_BOOK_PUBLISHABLE_KEY": '"synthetic-navigation-test"',
      },
      build: { write: false, cssCodeSplit: false, rollupOptions: { input: entry } },
    });
    const files = new Map<string, { body: string | Buffer; contentType: string }>();
    const styles: string[] = [];
    let script = "";
    for (const part of Array.isArray(result) ? result : [result]) {
      assert.ok("output" in part, "expected an in-memory fixture build");
      for (const item of part.output) {
        const name = "/" + item.fileName;
        if (item.type === "chunk") {
          files.set(name, { body: item.code, contentType: "text/javascript" });
          if (item.isEntry) script = name;
        } else if (item.fileName.endsWith(".css")) {
          styles.push(name);
          files.set(name, { body: typeof item.source === "string" ? item.source : Buffer.from(item.source), contentType: "text/css" });
        }
      }
    }
    assert.ok(script && styles.length, "fixture includes real JS and CSS");
    const html = '<!doctype html><html lang="fi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="data:,">' +
      styles.map(href => '<link rel="stylesheet" href="' + href + '">').join("") +
      '</head><body><div id="fixture"></div><script type="module" src="' + script + '"></script></body></html>';
    return { files, html };
  }
  const disabled = await bundle(false);
  const enabled = await bundle(true);
  const browser = await launchBrowser();
  t.after(() => browser.close());

  async function createPage(built: Awaited<ReturnType<typeof bundle>>, locale = "fi", pagination = false) {
    const context = await browser.newContext({ viewport: { width: 1366, height: 850 }, reducedMotion: "reduce", serviceWorkers: "block" });
    const errors: string[] = [];
    const requests: string[] = [];
    type FixtureRecipe = { id: string; revision: number; content: { title: string; [key: string]: unknown } };
    type FixtureWrite = { action: string; target: string | null; expected_revision: number | null; request_id: string; value: FixtureRecipe["content"] | null };
    const saved = new Map<string, FixtureRecipe>();
    const receipts = new Map<string, { id: string; revision: number }>();
    const writes: FixtureWrite[] = [];
    const control = { lostWrite: false, failList: false, expireList: false, conflictWrite: false, failOpen: false, proposal: false, gate: null as Promise<void> | null,
      failPage: false, pageGate: null as Promise<void> | null, pageReads: 0,
      proposalCheckStatus: "review_pending", proposalLink: false, extraProposalPage: false, failCheck: false,
      checkGate: null as Promise<void> | null, checks: 0, checkIds: [] as string[], withdrawIds: [] as string[],
      editorialAccess: true, listGate: null as Promise<void> | null, secondProposalStatus: null as string | null };
    const responses: Record<string, unknown> = {
      "/auth/v1/otp": {},
      "/auth/v1/verify": { access_token: "synthetic-navigation-token" },
      "/auth/v1/logout": {},
      "/rest/v1/rpc/recipe_book_write": {},
      "/rest/v1/rpc/recipe_book_read": { recipes: [], proposals: [], isEditor: false, projectionVersion: 1 },
      "/rest/v1/rpc/recipe_book_cursor_page": { items: [], nextCursor: null, projectionVersion: 1 },
    };
    await context.route("**/*", async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === api && Object.hasOwn(responses, url.pathname) && ["POST", "OPTIONS"].includes(request.method())) {
        const headers = { "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "apikey, authorization, content-type" };
        if (request.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
        requests.push(url.pathname);
        const respond = (value: unknown, status = 200) =>
          route.fulfill({ status, headers, contentType: "application/json", body: JSON.stringify(value) });
        const body = request.postDataJSON() as { recipe_id?: string; kind?: string; email?: string; after_cursor?: { id: string } | null };
        if (url.pathname === "/auth/v1/verify" && body.email === "other@example.test") {
          return respond({ access_token: "synthetic-other-token" });
        }
        const otherAccount = request.headers().authorization === "Bearer synthetic-other-token";
        const recipes = (otherAccount ? [] : [...saved.values()]).map(item => ({ id: item.id, revision: item.revision, title: item.content.title }));
        if (!otherAccount && control.proposal) {
          recipes.push(
            { id: "proposal-recipe-1", revision: 1, title: "Perunasalaatti" },
            { id: "proposal-recipe-2", revision: 1, title: "Perunasalaatti" },
            { id: "newer-private-recipe", revision: 2, title: "Yksityinen uudempi versio" },
          );
        }
        const proposals = !otherAccount && control.proposal ? [{ id: "synthetic-proposal", recipeId: "proposal-recipe-1", revision: 1, status: control.proposalCheckStatus,
          publicMatches: control.proposalLink ? [{ title: "Existing proposal link", path: "/fixture-proposal/" }] : [] }] : [];
        if (!otherAccount && control.secondProposalStatus) {
          proposals.push({ id: "second-proposal", recipeId: "proposal-recipe-2", revision: 1,
            status: control.secondProposalStatus, publicMatches: [] });
          proposals.push({ id: "stale-proposal", recipeId: "newer-private-recipe", revision: 1,
            status: "rejected", publicMatches: [] });
        }
        if (url.pathname === "/rest/v1/rpc/recipe_book_read") {
          if (body.recipe_id) {
            if (control.failOpen) { control.failOpen = false; return respond({}, 503); }
            const recipe = otherAccount ? null : saved.get(body.recipe_id) ?? null;
            return respond(recipe ? { ...recipe, projectionVersion: 1 } : null);
          }
          if (control.listGate) { const gate = control.listGate; control.listGate = null; await gate; }
          if (control.expireList) { control.expireList = false; return respond({}, 401); }
          if (control.failList) { control.failList = false; return respond({}, 503); }
          return respond({ recipes, proposals, isEditor: pagination && control.editorialAccess && !otherAccount, projectionVersion: 1 });
        }
        if (url.pathname === "/rest/v1/rpc/recipe_book_cursor_page") {
          if (pagination && !otherAccount) {
            assert.ok(body.kind === "recipes" || body.kind === "proposals" || body.kind === "editorial");
            const kind = body.kind;
            if (body.after_cursor) {
              control.pageReads++;
              if (control.pageGate) { const gate = control.pageGate; control.pageGate = null; await gate; }
              if (control.failPage) { control.failPage = false; return respond({}, 503); }
            }
            const number = body.after_cursor ? Number(body.after_cursor.id) + 1 : 1;
            const id = `${kind}-${number}`;
            const item = kind === "recipes" ? { id, revision: 1, title: `Pagination recipe ${number}` }
              : kind === "proposals" ? { id, recipeId: "unlisted", revision: number, status: "rejected",
                publicMatches: [{ title: `Pagination proposal link ${number}`, path: "/fixture-proposal/" }] }
              : { id, revision: 1, snapshot: { title: `Pagination editorial ${number}`, ingredients: [], instructions: [], servings: null, sourceUrl: null },
                rightsVersion: "fixture", libraryRevision: "fixture" };
            const last = kind === "proposals" ? 2 : 3;
            return respond({ items: [item], nextCursor: number < last ? { kind, at: "2026-01-01", id: String(number) } : null, projectionVersion: 1 });
          }
          if (body.kind === "proposals" && control.extraProposalPage) {
            if (body.after_cursor) {
              return respond({ items: [{ id: "extra-proposal", recipeId: "other-recipe", revision: 1, status: "rejected",
                publicMatches: [{ title: "Next-page proposal link", path: "/fixture-proposal/" }] }], nextCursor: null, projectionVersion: 1 });
            }
            return respond({ items: proposals, nextCursor: { kind: "proposals", at: "2026-01-01", id: "synthetic-proposal" }, projectionVersion: 1 });
          }
          return respond({ items: body.kind === "recipes" ? recipes : body.kind === "proposals" ? proposals : [], nextCursor: null, projectionVersion: 1 });
        }
        if (url.pathname === "/rest/v1/rpc/recipe_book_write") {
          const write = request.postDataJSON() as FixtureWrite;
          writes.push(write);
          if (control.gate) { const gate = control.gate; control.gate = null; await gate; }
          const existing = receipts.get(write.request_id);
          if (existing) return respond(existing);
          assert.equal(otherAccount, false, "second account is read-only in this fixture");
          if (control.conflictWrite) {
            control.conflictWrite = false;
            assert.equal(write.action, "update");
            return respond({ code: "40001" }, 409);
          }
          if (write.action === "withdraw") {
            assert.ok(write.target && ["synthetic-proposal", "second-proposal"].includes(write.target),
              "withdraw must target one of the known fixture proposals");
            control.withdrawIds.push(write.target);
            // Update only the targeted proposal; recipe rows and the other proposal stay as they were.
            if (write.target === "second-proposal") control.secondProposalStatus = "withdrawn";
            else control.proposal = false;
            const result = { id: write.target, revision: 2, projectionVersion: 1 };
            receipts.set(write.request_id, result);
            return respond(result);
          }
          if (write.action === "delete") {
            assert.ok(write.target && saved.delete(write.target));
            const result = { id: write.target, revision: (write.expected_revision ?? 0) + 1, projectionVersion: 1 };
            receipts.set(write.request_id, result);
            return respond(result);
          }
          assert.equal(write.action, "create", "unexpected new mutation in create-recovery fixture");
          assert.ok(write.value);
          const id = "synthetic-recipe-" + (saved.size + 1);
          const result = { id, revision: 1, projectionVersion: 1 };
          saved.set(id, { ...result, content: write.value });
          receipts.set(write.request_id, result);
          if (control.lostWrite) { control.lostWrite = false; return respond({}, 503); }
          return respond(result);
        }
        return respond(responses[url.pathname]);
      }
      if (url.origin === origin && url.pathname === "/api/recipe-book-check" && request.method() === "POST") {
        const proposalId = request.postDataJSON().id as string;
        assert.ok(["synthetic-proposal", "second-proposal"].includes(proposalId));
        control.checkIds.push(proposalId);
        control.checks++;
        await control.checkGate;
        if (control.failCheck) return route.fulfill({ status: 503, json: {} });
        if (proposalId === "second-proposal") control.secondProposalStatus = "review_pending";
        else control.proposalCheckStatus = "review_pending";
        return route.fulfill({ json: { status: "review_pending", projectionVersion: 1 } });
      }
      if (url.origin === origin && request.method() === "GET") {
        if (url.pathname === "/") {
          return route.fulfill({ contentType: "text/html", body: built.html.replace('<html lang="fi">', `<html lang="${url.searchParams.get("locale") || "fi"}">`) });
        }
        const file = built.files.get(url.pathname);
        if (file) return route.fulfill(file);
      }
      errors.push("Unexpected fixture request: " + request.method() + " " + url.href);
      await route.abort();
    });
    const page = await context.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(origin + "/?locale=" + locale);
    await page.locator(".site-primary-nav").waitFor();
    return { context, page, errors, requests, writes, saved, control };
  }
  for (const [width, testCase] of [
    [360, "editorial-removed"], [1280, "editorial-focus-moved"],
    [1280, "refresh-expired-clean"], [360, "refresh-expired-dirty"],
    [360, "refresh-error-dirty"],
  ] as const) {
    await t.test("Manual refresh: " + testCase, async () => {
      const editorialCase = testCase.startsWith("editorial");
      const { context, page, errors, requests, writes, control } = await createPage(enabled, "fi", editorialCase);
      let releaseList: (() => void) | undefined;
      try {
        await page.setViewportSize({ width, height: 720 });
        await page.locator(".site-footer .recipe-book-trigger").press("Enter");
        const dialog = page.getByRole("dialog", { name: "Oma reseptikirja", exact: true });
        const email = dialog.getByLabel("Sähköposti");
        await email.fill("refresh@example.test");
        await dialog.getByRole("button", { name: "Lähetä kertakoodi" }).press("Enter");
        await dialog.getByLabel("Kertakoodi").fill("123456");
        await dialog.getByRole("button", { name: "Kirjaudu", exact: true }).press("Enter");

        const focused = page.locator(":focus");
        const refresh = dialog.getByRole("button", { name: "Päivitä lista", exact: true });
        const status = dialog.getByRole("status");
        const title = dialog.getByLabel("Nimi", { exact: true });
        const newRecipe = dialog.getByRole("button", { name: "Luo oma resepti", exact: true });
        await newRecipe.and(focused).waitFor();
        if (testCase.endsWith("dirty")) {
          // Regression for the CI flake: open the editor and move focus to
          // "Päivitä lista" before the next frame. The deferred editor focus
          // must not steal it back (Enter would then submit the editor form).
          await page.evaluate(`(() => {
            const buttons = [...document.querySelectorAll("dialog button")];
            buttons.find(node => node.textContent === "Luo oma resepti").click();
            buttons.find(node => node.textContent === "Päivitä lista").focus();
            return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          })()`);
          assert.equal(await refresh.evaluate(node => node === document.activeElement), true,
            testCase + ": deferred new-recipe focus must not steal a later focus move");
          await title.fill("Synthetic unsaved manual refresh draft");
        }
        const previousReads = requests.filter(url => url === "/rest/v1/rpc/recipe_book_read").length;
        control.listGate = new Promise<void>(resolve => { releaseList = resolve; });
        await refresh.press("Enter");
        await status.filter({ hasText: "Toimintoa käsitellään…" }).waitFor();
        await refresh.and(focused).waitFor();

        const editorialHeading = dialog.getByRole("heading", { name: "Toimituksen arvioitavat ehdotukset" });
        const editorialMore = dialog.getByRole("button", { name: "Näytä lisää toimituksen ehdotuksia" });
        const recipesMore = dialog.getByRole("button", { name: "Näytä lisää reseptejä", exact: true });
        async function tabTo(target: Locator, key: "Tab" | "Shift+Tab") {
          for (let step = 0; step < 12 && !(await target.and(focused).count()); step++) {
            await page.keyboard.press(key);
          }
          await target.and(focused).waitFor({ timeout: 2500 });
        }
        if (editorialCase) {
          await editorialHeading.waitFor();
          await tabTo(editorialMore, "Tab");
          if (testCase === "editorial-focus-moved") await tabTo(recipesMore, "Shift+Tab");
          control.editorialAccess = false;
        }
        if (testCase.startsWith("refresh-expired")) control.expireList = true;
        if (testCase === "refresh-error-dirty") control.failList = true;
        releaseList?.();

        if (editorialCase) {
          await status.filter({ hasText: "Lista päivitettiin." }).waitFor();
          await editorialHeading.waitFor({ state: "detached" });
          await editorialMore.waitFor({ state: "detached" });
          const target = testCase === "editorial-removed" ? refresh : recipesMore;
          const actual = await page.evaluate(() => ({
            tag: document.activeElement?.tagName,
            name: document.activeElement?.tagName === "BODY" ? "" : document.activeElement?.textContent?.trim(),
          }));
          assert.equal(await target.and(focused).count(), 1, JSON.stringify(actual));
          if (testCase === "editorial-removed") {
            await page.keyboard.press("Tab");
            await newRecipe.and(focused).waitFor();
          }
        } else if (testCase.startsWith("refresh-expired")) {
          const message = testCase.endsWith("dirty")
            ? "Istunto päättyi. Tallentamatonta sisältöä ei voitu säilyttää. Tarkista reseptikirjasi uudelleen kirjautumisen jälkeen."
            : "Kirjaudu uudelleen.";
          assert.equal((await status.filter({ hasText: message }).innerText()).trim(), message);
          await email.and(focused).waitFor();
          assert.equal(await title.count(), 0);
          assert.equal(await refresh.count(), 0);
          await email.fill("refresh@example.test");
          await dialog.getByRole("button", { name: "Lähetä kertakoodi" }).press("Enter");
          await dialog.getByLabel("Kertakoodi").fill("123456");
          await dialog.getByRole("button", { name: "Kirjaudu", exact: true }).press("Enter");
          await newRecipe.and(focused).waitFor();
          await newRecipe.press("Enter");
          assert.equal(await title.inputValue(), "");
        } else {
          assert.equal((await status.filter({ hasText: "Toiminto ei valmistunut." }).innerText()).trim(),
            "Toiminto ei valmistunut. Tarkista tiedot ja yritä uudelleen.");
          await refresh.and(focused).waitFor();
          assert.equal(await title.inputValue(), "Synthetic unsaved manual refresh draft");
        }
        const reauthenticated = testCase.startsWith("refresh-expired");
        assert.equal(requests.filter(url => url === "/rest/v1/rpc/recipe_book_read").length,
          previousReads + (reauthenticated ? 2 : 1));
        assert.deepEqual(writes, []);
        assert.deepEqual(errors, []);
      } finally { releaseList?.(); await context.close(); }
    });
  }

  const off = await createPage(disabled);
  try {
    assert.match(await off.page.locator("#recipe-book").innerText(), /ei vielä avoinna/);
    assert.equal(await off.page.locator(".recipe-book-trigger").count(), 0, "disabled feature hides both entry points");
    assert.equal(await off.page.locator("dialog.recipe-book-dialog").count(), 0);
    assert.deepEqual(off.requests, []);
    assert.deepEqual(off.errors, []);
  } finally { await off.context.close(); }

  const titles = { fi: "Oma reseptikirja", en: "My recipe book", sv: "Min receptbok", th: "สมุดสูตรอาหารของฉัน" };
  const prompts = {
    fi: ["Kertakoodi", /ilman yksityisiä muistiinpanoja/, "/tietosuoja/"],
    en: ["One-time code", /without my private notes/, "/en/privacy/"],
    sv: ["Engångskod", /utan mina privata anteckningar/, "/sv/integritet/"],
    th: ["รหัสใช้ครั้งเดียว", /โดยไม่มีบันทึกส่วนตัวของฉัน/, "/th/privacy/"],
  } as const;
  for (const locale of ["fi", "en", "sv", "th"] as const) {
    const copy = bookCopy[locale];
    const discard = (action: string) => copy.discard + (locale === "th" ? "" : " ") + action;
    const { context, page, errors, requests, writes, saved, control } = await createPage(enabled, locale);
    try {
      const nav = page.locator(".site-primary-nav .recipe-book-trigger");
      const footer = page.locator(".site-footer .recipe-book-trigger");
      const summary = page.locator(".site-primary-menu > summary");
      const dialog = page.getByRole("dialog", { name: titles[locale], exact: true });
      const close = dialog.getByRole("button", { name: copy.close, exact: true });
      assert.equal(await page.locator("html").getAttribute("lang"), locale);
      const assertFocused = async (target: Locator) => {
        await target.and(page.locator(":focus")).waitFor({ state: "visible" });
        assert.equal(await target.evaluate(node => node === document.activeElement), true, `${locale}: visible focus destination`);
      };
      assert.equal(await page.getByRole("button", { name: titles[locale], exact: true }).count(), 2);
      assert.equal(await nav.getAttribute("aria-haspopup"), "dialog");
      assert.equal(await nav.getAttribute("lang"), locale);
      assert.equal(await footer.getAttribute("lang"), locale);
      await nav.press("Enter");
      await dialog.waitFor();
      assert.equal(await dialog.getAttribute("lang"), locale);
      assert.equal(await dialog.getByRole("status").evaluate(node => node.closest("[lang]")?.getAttribute("lang")), locale);
      assert.equal(await page.locator("dialog.recipe-book-dialog").count(), 1, `${locale}: shared dialog`);
      await assertFocused(close);
      const authBox = await dialog.boundingBox();
      assert.ok(authBox && authBox.width >= 440 && authBox.width <= 480, `${locale}: comfortable desktop login width`);
      const emailBox = await dialog.getByLabel(copy.email).boundingBox();
      const closeBox = await close.boundingBox();
      assert.ok(emailBox && emailBox.height >= 44 && closeBox && closeBox.height >= 44, `${locale}: login field and close targets at least 44px`);

      await page.setViewportSize({ width: 320, height: 850 });
      await page.waitForFunction(() => !document.querySelector<HTMLDetailsElement>(".site-primary-menu")?.open);
      assert.equal(await nav.isVisible(), false, `${locale}: original opener is now hidden`);
      assert.equal(await dialog.isVisible(), true, `${locale}: dialog stays outside closed menu`);
      assert.equal(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth + 1), true, `${locale}: login dialog has no horizontal overflow`);
      const narrowAuthBox = await dialog.boundingBox();
      assert.ok(narrowAuthBox && narrowAuthBox.x >= 0 && narrowAuthBox.x + narrowAuthBox.width <= 320.5, `${locale}: login dialog fits 320px`);
      await assertFocused(close);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
      await assertFocused(summary);

      await summary.press("Enter");
      const box = await nav.boundingBox();
      assert.ok(box && box.x >= -0.5 && box.x + box.width <= 320.5 && box.height >= 44, `${locale}: mobile trigger fits and has a 44px target`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${locale}: no overflow at 320px`);
      await nav.press("Enter");
      await dialog.waitFor();
      await close.click();
      await dialog.waitFor({ state: "detached" });
      await assertFocused(nav);

      await nav.press("Enter");
      await dialog.waitFor();
      await page.setViewportSize({ width: 1366, height: 850 });
      await page.waitForFunction(() => document.querySelector<HTMLDetailsElement>(".site-primary-menu")?.open);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
      await assertFocused(nav);

      await footer.press("Enter");
      await dialog.waitFor();
      assert.equal(await page.locator("dialog.recipe-book-dialog").count(), 1);
      await assertFocused(close);
      await page.setViewportSize({ width: 320, height: 850 });
      await page.waitForFunction(() => !document.querySelector<HTMLDetailsElement>(".site-primary-menu")?.open);
      await close.click();
      await dialog.waitFor({ state: "detached" });
      await assertFocused(footer);
      assert.deepEqual(requests, [], "opening the book does not contact Auth");

      {
        await footer.press("Enter");
        await dialog.waitFor();
        const emailField = dialog.getByLabel(copy.email);
        const [otp, consent, privacyPath] = prompts[locale];
        assert.equal(await page.locator("#recipe-book").innerText(), titles[locale]);
        assert.match(await dialog.locator("#recipe-book-account").innerText(), /Supabase/);
        assert.equal(await dialog.locator("#recipe-book-account a").getAttribute("href"), privacyPath + "#recipe-book");
        const codeField = dialog.getByLabel(otp, { exact: true });
        const sendCode = dialog.getByRole("button", { name: copy.send, exact: true });
        await emailField.fill("synthetic@example.test");
        await sendCode.press("Enter");
        await assertFocused(codeField);
        await dialog.getByRole("button", { name: copy.changeEmail, exact: true }).press("Enter");
        await assertFocused(emailField);
        await sendCode.press("Enter");
        await assertFocused(codeField);
        await codeField.fill("123456");
        await dialog.getByRole("button", { name: copy.signIn, exact: true }).press("Enter");
        await dialog.getByText(copy.empty, { exact: true }).waitFor();
        await assertFocused(dialog.getByRole("button", { name: copy.create, exact: true }));
        assert.equal(await dialog.locator("#recipe-book-privacy").innerText(), copy.privacy);
        await dialog.getByRole("button", { name: copy.create, exact: true }).click();
        await assertFocused(dialog.getByLabel(copy.name, { exact: true }));
        assert.equal(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth + 1), true, "editor has no horizontal overflow at 320px");
        const titleBox = await dialog.getByLabel(copy.name, { exact: true }).boundingBox();
        const saveBox = await dialog.getByRole("button", { name: copy.save, exact: true }).boundingBox();
        assert.ok(titleBox && titleBox.height >= 44 && saveBox && saveBox.height >= 44, "editor fields and save target at least 44px");
        await page.setViewportSize({ width: 1366, height: 850 });
        const editorBox = await dialog.boundingBox();
        assert.ok(editorBox && editorBox.width >= 640 && editorBox.width <= 760, "comfortable desktop editor width");
        await page.setViewportSize({ width: 320, height: 850 });
        await assertFocused(dialog.getByLabel(copy.name, { exact: true }));
        // The shared dialog is outside the footer's print-hidden subtree.
        // Keep private form contents out of browser print without clearing them.
        const bookElement = page.locator("dialog.recipe-book-dialog");
        const privateTitle = bookElement.getByRole("textbox", { name: copy.name, exact: true, includeHidden: true });
        const privateNotes = bookElement.getByRole("textbox", { name: copy.notes, exact: true, includeHidden: true });
        await privateTitle.fill("Synthetic private recipe title");
        await privateNotes.fill("Synthetic private notes stay in the book.");
        assert.equal(await privateNotes.count(), 1, "controlled textarea keeps its accessible name after typing");
        assert.equal(await privateTitle.isVisible(), true);
        assert.equal(await privateNotes.isVisible(), true);
        await page.emulateMedia({ media: "print" });
        assert.equal(await bookElement.evaluate(node => (node as HTMLDialogElement).open), true, "printing does not close the book or clear its state");
        assert.equal(await bookElement.evaluate(node => getComputedStyle(node).display), "none", "private dialog is excluded from print");
        for (const privateField of [privateTitle, privateNotes]) {
          assert.equal(await privateField.isVisible(), false, "private contents are not visible in print");
          assert.equal(await privateField.evaluate(node => node.getClientRects().length), 0, "private contents have no printed layout boxes");
        }
        assert.equal(await page.locator("#main h1").isVisible(), true, "public page remains printable");
        await page.emulateMedia({ media: "screen" });
        assert.equal(await bookElement.isVisible(), true);
        assert.equal(await privateTitle.isVisible(), true);
        assert.equal(await privateNotes.isVisible(), true);
        assert.equal(await privateTitle.inputValue(), "Synthetic private recipe title");
        assert.equal(await privateNotes.inputValue(), "Synthetic private notes stay in the book.");
        t.diagnostic(locale + " Recipe book print isolation: synthetic private title and notes have no print layout boxes; screen state restored.");
        const keep = dialog.getByRole("button", { name: copy.keepEditing, exact: true });
        const newRecipe = dialog.getByRole("button", { name: copy.create, exact: true });
        await privateNotes.focus();
        await page.keyboard.press("Escape");
        await assertFocused(keep);
        assert.equal(await close.isVisible(), false, "background controls are hidden during confirmation");
        await page.emulateMedia({ media: "print" });
        assert.equal(await bookElement.evaluate(node => getComputedStyle(node).display), "none");
        await page.emulateMedia({ media: "screen" });
        await keep.focus();
        await page.keyboard.press("Escape");
        await assertFocused(privateNotes);
        assert.equal(await privateNotes.inputValue(), "Synthetic private notes stay in the book.");
        await close.click();
        await assertFocused(keep);
        await keep.click();
        await assertFocused(close);
        assert.equal(await privateTitle.inputValue(), "Synthetic private recipe title");
        await newRecipe.click();
        await keep.click();
        assert.equal(await privateTitle.inputValue(), "Synthetic private recipe title");
        await newRecipe.click();
        await dialog.getByRole("button", { name: discard(copy.actionCreate), exact: true }).click();
        await assertFocused(privateTitle);
        assert.equal(await privateTitle.inputValue(), "");
        assert.equal(await privateNotes.inputValue(), "");
        const servings = dialog.getByRole("spinbutton", { name: copy.servings });
        await servings.focus();
        await page.keyboard.type("-");
        assert.equal(await servings.evaluate(node => (node as HTMLInputElement).validity.badInput), true);
        await page.keyboard.press("Escape");
        await assertFocused(keep);
        await keep.click();
        await assertFocused(servings);
        await page.keyboard.press("Backspace");
        assert.equal(await servings.evaluate(node => (node as HTMLInputElement).validity.badInput), false);
        await newRecipe.click();
        await assertFocused(privateTitle);
        assert.equal(await keep.count(), 0, "a genuinely empty field is clean");
        await privateTitle.fill("Synthetic recovery recipe");
        const recoveryNotes = "บันทึกส่วนตัว • Åäö";
        await privateNotes.fill(recoveryNotes);
        control.proposal = true;
        await dialog.getByRole("button", { name: copy.refresh, exact: true }).click();
        const withdraw = dialog.getByRole("button", { name: copy.withdraw + ":" });
        await withdraw.waitFor();
        const save = dialog.getByRole("button", { name: copy.save, exact: true });
        // Exercise the first possible frame after a response, before React
        // would normally have time to re-enable or mount the focus target.
        const runNextFrameEarly = () => page.evaluate(() => {
          const frame = window.requestAnimationFrame;
          window.requestAnimationFrame = callback => {
            window.requestAnimationFrame = frame;
            queueMicrotask(() => callback(performance.now()));
            return 0;
          };
        });
        let release!: () => void;
        control.gate = new Promise<void>(resolve => { release = resolve; });
        control.lostWrite = true;
        try {
          await save.click();
          await dialog.getByText(copy.busy, { exact: true }).waitFor();
          await page.keyboard.press("Escape");
          assert.equal(await dialog.isVisible(), true);
          assert.equal(await close.isDisabled(), true);
          assert.equal(await newRecipe.isDisabled(), true);
          assert.equal(await save.isDisabled(), true);
          await runNextFrameEarly();
        } finally { release(); }
        const retry = dialog.getByRole("button", { name: copy.retry, exact: true });
        await assertFocused(retry);
        assert.equal(writes.length, 1);
        assert.equal(saved.size, 1);
        assert.equal(await withdraw.isDisabled(), true, "another mutation cannot replace the uncertain request");
        assert.equal(await privateTitle.isDisabled(), true, "changed payload cannot create a duplicate");
        assert.equal(await privateNotes.inputValue(), recoveryNotes);
        await dialog.getByRole("button", { name: copy.refresh, exact: true }).click();
        await dialog.getByRole("button", { name: "Synthetic recovery recipe", exact: true }).waitFor();
        assert.equal(await retry.isVisible(), true, "a list read is not a write receipt");
        control.failList = true;
        await runNextFrameEarly();
        await retry.press("Enter");
        await dialog.getByText(copy.saved + " " + copy.refreshFailed, { exact: true }).waitFor();
        assert.equal(writes.length, 2);
        assert.deepEqual(writes[1], writes[0], "retry preserves request ID and entire payload");
        assert.equal(saved.size, 1);
        assert.equal(await retry.count(), 0);
        await assertFocused(privateTitle);
        const existing = dialog.getByRole("button", { name: "Synthetic recovery recipe", exact: true });
        await privateTitle.fill("Synthetic edited title");
        await existing.click();
        // Move focus after cancelling the confirmation but before its pending
        // frame. Returning to the opener must not override this new choice.
        await keep.evaluate((button, refreshLabel) => {
          const refresh = Array.from(button.closest("dialog")!.querySelectorAll("button"))
            .find(node => node.textContent === refreshLabel)!;
          const moved = new Promise<void>(resolve => requestAnimationFrame(() => {
            refresh.focus();
            requestAnimationFrame(() => resolve());
          }));
          (button as HTMLButtonElement).click();
          return moved;
        }, copy.refresh);
        await assertFocused(dialog.getByRole("button", { name: copy.refresh, exact: true }));
        assert.equal(await privateTitle.inputValue(), "Synthetic edited title");
        control.failOpen = true;
        await existing.click();
        await dialog.getByRole("button", { name: discard(copy.actionOpen), exact: true }).click();
        await dialog.getByText(copy.error, { exact: true }).waitFor();
        assert.equal(await privateTitle.inputValue(), "Synthetic edited title");
        await existing.click();
        await dialog.getByRole("button", { name: discard(copy.actionOpen), exact: true }).click();
        await assertFocused(privateTitle);
        assert.equal(await privateTitle.inputValue(), "Synthetic recovery recipe");
        assert.equal(await privateNotes.inputValue(), recoveryNotes);
        const rights = dialog.getByRole("checkbox", { name: consent });
        const submit = dialog.getByRole("button", { name: copy.submit, exact: true });
        assert.equal(await rights.isChecked(), false);
        assert.equal(await submit.isDisabled(), true);
        await rights.check();
        assert.equal(await submit.isEnabled(), true);
        await privateNotes.fill("Synthetic unsaved change");
        assert.equal(await rights.isChecked(), false, "editing clears consent");
        assert.equal(await submit.isDisabled(), true);
        const logout = dialog.getByRole("button", { name: copy.logout, exact: true });
        await logout.click();
        await keep.click();
        assert.equal(requests.filter(path => path === "/auth/v1/logout").length, 0);
        assert.equal(await privateNotes.inputValue(), "Synthetic unsaved change");
        await close.click();
        await dialog.getByRole("button", { name: discard(copy.actionClose), exact: true }).click();
        await dialog.waitFor({ state: "detached" });
        await assertFocused(footer);
        await footer.press("Enter");
        await dialog.waitFor();
        assert.equal(await dialog.getByLabel(copy.email).isVisible(), true, "discarded private draft does not survive reopening");
        const signIn = async (email = "synthetic@example.test") => {
          await dialog.getByLabel(copy.email).fill(email);
          await dialog.getByRole("button", { name: copy.send, exact: true }).click();
          await assertFocused(codeField);
          await codeField.fill("123456");
          await dialog.getByRole("button", { name: copy.signIn, exact: true }).click();
          await dialog.getByRole("heading", { name: copy.recipes, exact: true }).waitFor();
          await assertFocused(newRecipe);
          await dialog.getByRole("button", { name: copy.refresh, exact: true }).waitFor();
        };
        await signIn();
        await runNextFrameEarly();
        await existing.press("Enter");
        await assertFocused(privateTitle);
        await privateNotes.fill("Synthetic conflict draft");
        control.conflictWrite = true;
        await save.click();
        await dialog.getByText(copy.stale, { exact: true }).waitFor();
        assert.equal(await privateNotes.inputValue(), "Synthetic conflict draft", "conflict preserves unsaved fields");
        assert.equal(await retry.count(), 0, "confirmed conflict is not an uncertain write");

        control.expireList = true;
        await withdraw.click();
        await dialog.getByText(copy.withdrawnNotice + " " + copy.lost, { exact: true }).waitFor();
        assert.equal(await privateNotes.count(), 0, "expired session removes private fields");
        assert.equal(await existing.count(), 0, "expired session removes private list");
        await assertFocused(emailField);
        assert.equal(await emailField.inputValue(), "", "expiry clears the previous account address");

        await signIn();
        await newRecipe.click();
        await assertFocused(privateTitle);
        await privateTitle.fill("Synthetic confirmed before expiry");
        control.expireList = true;
        await save.click();
        await dialog.getByText(copy.saved + " " + copy.ended, { exact: true }).waitFor();
        assert.equal(await privateTitle.count(), 0);
        await assertFocused(emailField);
        assert.equal(await emailField.inputValue(), "", "expiry after a successful write clears the address");
        const confirmed = dialog.getByRole("button", { name: "Synthetic confirmed before expiry", exact: true });
        await signIn();
        await confirmed.click();
        await assertFocused(privateTitle);
        await privateNotes.fill("Synthetic delete draft");
        const deleteButton = dialog.getByRole("button", { name: copy.remove, exact: true });
        assert.equal(await deleteButton.isDisabled(), true);
        await dialog.getByRole("checkbox", { name: copy.confirmDelete, exact: true }).check();
        await deleteButton.click();
        await keep.click();
        assert.equal(await privateNotes.inputValue(), "Synthetic delete draft");
        await deleteButton.click();
        await dialog.getByRole("button", { name: discard(copy.actionDelete), exact: true }).click();
        await dialog.getByText(copy.deleted, { exact: true }).waitFor();
        await confirmed.waitFor({ state: "detached" });
        assert.equal(await privateTitle.inputValue(), "");

        await privateTitle.fill("Synthetic logout draft");
        await logout.click();
        await dialog.getByRole("button", { name: discard(copy.actionLogout), exact: true }).click();
        await assertFocused(emailField);
        assert.equal(await emailField.inputValue(), "", "sign-out clears the previous account address");
        assert.equal(requests.filter(path => path === "/auth/v1/logout").length, 1);
        assert.equal(await privateTitle.count(), 0);
        await signIn("other@example.test");
        await dialog.getByText(copy.empty, { exact: true }).waitFor();
        assert.equal(await existing.count(), 0, "second account cannot see the previous fixture list");
        assert.equal(await privateTitle.inputValue(), "", "second account starts with a clean form");
        t.diagnostic(locale + " Recipe book authentication focus: OTP, change email, successful sign-in, both refresh-401 paths and confirmed sign-out return visible focus to the next control.");
        t.diagnostic(locale + " Recipe book D06/D09/D10: conflict retains fields; refresh 401 distinguishes unsaved loss from confirmed save; delete and logout confirmations; isolated synthetic second account.");
        await close.click();
        await dialog.waitFor({ state: "detached" });
        await assertFocused(footer);
        t.diagnostic(locale + " Recipe book dirty and uncertain-write recovery: real component, synthetic API, same request and single saved recipe.");
        if (locale === "fi") {
          // A fresh document and a new sign-in must not change user content.
          await page.goto(origin + "/?locale=th");
          await footer.click();
          const thai = page.getByRole("dialog", { name: titles.th });
          await thai.getByLabel(bookCopy.th.email).fill("synthetic@example.test");
          await thai.getByRole("button", { name: bookCopy.th.send, exact: true }).click();
          await thai.getByLabel(prompts.th[0], { exact: true }).fill("123456");
          await thai.getByRole("button", { name: bookCopy.th.signIn, exact: true }).click();
          await thai.getByRole("button", { name: "Synthetic recovery recipe", exact: true }).click();
          assert.equal(await thai.getByRole("checkbox", { name: prompts.th[1] }).isChecked(), false);
          assert.equal(await thai.getByRole("textbox", { name: bookCopy.th.notes, exact: true }).inputValue(), recoveryNotes);
        }
      }
      assert.deepEqual(errors, [], `${locale}: fixture errors`);
    } finally { await context.close(); }
  }

  for (const [width, focusCase] of [
    [1280, "row"], [360, "row"], [360, "keep-link"], [360, "removed-link"],
    [360, "removed-more"], [360, "kept-more"], [360, "moved-from-more"],
  ] as const) {
    const { context, page, errors, control } = await createPage(enabled);
    let releaseCheck: (() => void) | undefined;
    try {
      control.proposal = true;
      control.proposalCheckStatus = "checking";
      const pagingFocus = focusCase === "removed-more" || focusCase === "kept-more" || focusCase === "moved-from-more";
      control.proposalLink = focusCase === "keep-link" || focusCase === "moved-from-more";
      control.extraProposalPage = focusCase === "removed-link" || pagingFocus;
      await page.setViewportSize({ width, height: 720 });
      await page.locator(".site-footer .recipe-book-trigger").press("Enter");
      const dialog = page.getByRole("dialog", { name: "Oma reseptikirja", exact: true });
      await dialog.getByLabel("Sähköposti").fill("retry@example.test");
      await dialog.getByRole("button", { name: "Lähetä kertakoodi" }).press("Enter");
      await dialog.getByLabel("Kertakoodi").fill("123456");
      await dialog.getByRole("button", { name: "Kirjaudu", exact: true }).press("Enter");
      const retry = dialog.getByRole("button", { name: "Yritä tarkistusta uudelleen" });
      const row = dialog.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Yritä tarkistusta uudelleen" }) });
      const status = dialog.getByRole("status");
      const focused = page.locator(":focus");
      const link = dialog.getByRole("link", { name: focusCase === "removed-link" ? "Next-page proposal link" : "Existing proposal link" });
      const more = dialog.getByRole("button", { name: "Näytä lisää ehdotuksia", exact: true });
      if (focusCase === "removed-link") {
        await more.press("Enter");
        await link.waitFor();
      }
      control.failCheck = true;
      await retry.press("Enter");
      await status.filter({ hasText: "Toiminto ei valmistunut" }).waitFor();
      await retry.and(focused).waitFor();
      assert.equal(await retry.getAttribute("aria-disabled"), "false");
      await row.filter({ hasText: "Päällekkäisyyttä tarkistetaan" }).waitFor();

      control.failCheck = false;
      control.checkGate = new Promise<void>(resolve => { releaseCheck = resolve; });
      await page.keyboard.press("Enter");
      await status.filter({ hasText: "Toimintoa käsitellään" }).waitFor();
      await retry.and(focused).waitFor();
      assert.equal(await retry.getAttribute("aria-disabled"), "true");
      await page.keyboard.press("Enter");
      if (pagingFocus) {
        await page.keyboard.press("Tab");
        await more.and(focused).waitFor();
        if (focusCase === "moved-from-more") {
          await page.keyboard.press("Shift+Tab");
          await retry.and(focused).waitFor();
          await page.keyboard.press("Shift+Tab");
          await link.and(focused).waitFor();
        }
        control.extraProposalPage = focusCase === "kept-more";
      } else if (focusCase !== "row") {
        await page.keyboard.press(focusCase === "removed-link" ? "Tab" : "Shift+Tab");
        await link.and(focused).waitFor();
      }
      releaseCheck?.();

      const result = dialog.getByRole("listitem").filter({ hasText: "Vastaanotettu käsiteltäväksi" });
      await status.filter({ hasText: "Ehdotuksen tila: Vastaanotettu käsiteltäväksi." }).waitFor();
      await retry.waitFor({ state: "detached" });
      if (focusCase === "removed-link") {
        await link.waitFor({ state: "detached" });
        await dialog.getByRole("heading", { name: "Omat ehdotukset" }).and(focused).waitFor();
      } else if (focusCase === "removed-more") {
        await more.waitFor({ state: "detached" });
        await dialog.getByRole("heading", { name: "Omat ehdotukset" }).and(focused).waitFor();
        await page.keyboard.press("Tab");
        await result.getByRole("button", { name: "Peru ehdotus" }).and(focused).waitFor();
      } else if (focusCase === "kept-more") {
        await more.and(focused).waitFor();
      } else if (focusCase === "keep-link" || focusCase === "moved-from-more") {
        if (focusCase === "moved-from-more") await more.waitFor({ state: "detached" });
        await link.and(focused).waitFor();
      } else {
        await result.and(focused).waitFor();
        assert.notEqual(await result.evaluate(node => getComputedStyle(node).outlineStyle), "none");
        await page.keyboard.press("Tab");
        await result.getByRole("button", { name: "Peru ehdotus" }).and(focused).waitFor();
      }
      assert.equal(control.checks, 2, "repeat Enter during pending must not reissue the check");
      assert.deepEqual(errors, []);
      t.diagnostic(`Recipe book proposal retry: ${width}px, error then success, focus case ${focusCase}.`);
    } finally { releaseCheck?.(); await context.close(); }
  }

  for (const [width, testCase, expectedNotice] of [
    [1280, "approval", "Ehdotuksen uusi tila: Hyväksytty jatkovalmisteluun"],
    [360, "rejection", "Ehdotuksen uusi tila: Reseptiehdotusta ei hyväksytty julkiseen reseptikirjastoon. Kiitos ehdotuksesta."],
    [360, "unchanged", "Lista päivitettiin."],
    [360, "empty", "Lista päivitettiin."],
    [360, "multiple", "Ehdotusten tilat päivitettiin."],
    [360, "failure", "Toiminto ei valmistunut. Tarkista tiedot ja yritä uudelleen."],
    [360, "keep-link", "Ehdotuksen uusi tila: Hyväksytty jatkovalmisteluun"],
    [360, "removed-link", "Ehdotuksen uusi tila: Hyväksytty jatkovalmisteluun"],
    [360, "removed-more", "Ehdotuksen uusi tila: Hyväksytty jatkovalmisteluun"],
    [360, "kept-more", "Ehdotuksen uusi tila: Hyväksytty jatkovalmisteluun"],
    [360, "moved-from-more", "Ehdotuksen uusi tila: Hyväksytty jatkovalmisteluun"],
  ] as const) {
    const { context, page, errors, requests, control } = await createPage(enabled);
    let releaseList: (() => void) | undefined;
    try {
      control.proposal = testCase !== "empty";
      control.failList = testCase === "empty";
      const pagingFocus = testCase === "removed-more" || testCase === "kept-more" || testCase === "moved-from-more";
      control.proposalLink = testCase === "keep-link" || testCase === "moved-from-more";
      control.extraProposalPage = testCase === "removed-link" || pagingFocus;
      if (testCase === "multiple") control.secondProposalStatus = "review_pending";
      await page.setViewportSize({ width, height: 720 });
      await page.locator(".site-footer .recipe-book-trigger").press("Enter");
      const dialog = page.getByRole("dialog", { name: "Oma reseptikirja", exact: true });
      await dialog.getByLabel("Sähköposti").fill("refresh@example.test");
      await dialog.getByRole("button", { name: "Lähetä kertakoodi" }).press("Enter");
      await dialog.getByLabel("Kertakoodi").fill("123456");
      await dialog.getByRole("button", { name: "Kirjaudu", exact: true }).press("Enter");

      const refresh = dialog.getByRole("button", { name: "Päivitä lista", exact: true });
      const status = dialog.getByRole("status");
      const focused = page.locator(":focus");
      const ready = refresh.and(page.locator('[aria-disabled="false"]'));
      const rows = dialog.locator('[data-book-page-row="proposals"]');
      const link = dialog.getByRole("link", { name: testCase === "removed-link" ? "Next-page proposal link" : "Existing proposal link" });
      await ready.waitFor();
      if (testCase === "empty") {
        await status.filter({ hasText: "Toiminto ei valmistunut. Tarkista tiedot ja yritä uudelleen." }).waitFor();
        assert.equal(await dialog.getByText("Sinulla ei vielä ole omia reseptejä.", { exact: false }).count(), 0);
      }
      const more = dialog.getByRole("button", { name: "Näytä lisää ehdotuksia", exact: true });
      if (testCase === "removed-link") {
        await more.press("Enter");
        await link.waitFor();
        await ready.waitFor();
      }
      const readsBeforeRefresh = requests.filter(path => path === "/rest/v1/rpc/recipe_book_read").length;
      if (testCase === "failure") control.failList = true;
      if (testCase === "rejection") control.proposalCheckStatus = "rejected";
      if (pagingFocus || ["approval", "multiple", "keep-link", "removed-link"].includes(testCase)) {
        control.proposalCheckStatus = "approved_for_preparation";
      }
      if (testCase === "multiple") control.secondProposalStatus = "changes_requested";
      control.listGate = new Promise<void>(resolve => { releaseList = resolve; });

      await refresh.press("Enter");
      await status.filter({ hasText: "Toimintoa käsitellään…" }).waitFor();
      await refresh.and(page.locator('[aria-disabled="true"]')).and(focused).waitFor();
      await page.keyboard.press("Enter");
      if (pagingFocus) {
        if (testCase === "moved-from-more") {
          await page.keyboard.press("Tab");
          await link.and(focused).waitFor();
        }
        await page.keyboard.press("Tab");
        await more.and(focused).waitFor();
        if (testCase === "moved-from-more") {
          await page.keyboard.press("Shift+Tab");
          await link.and(focused).waitFor();
        }
        control.extraProposalPage = testCase === "kept-more";
      } else if (testCase === "removed-link" || testCase === "keep-link") {
        await page.keyboard.press("Tab");
        await link.and(focused).waitFor();
      }
      releaseList?.();

      await status.filter({ hasText: expectedNotice }).waitFor();
      await ready.waitFor();
      if (testCase === "removed-link") {
        await link.waitFor({ state: "detached" });
        await dialog.getByRole("heading", { name: "Omat ehdotukset" }).and(focused).waitFor();
      } else if (testCase === "removed-more") {
        await more.waitFor({ state: "detached" });
        await dialog.getByRole("heading", { name: "Omat ehdotukset" }).and(focused).waitFor();
        await page.keyboard.press("Tab");
        await dialog.getByRole("button", { name: /^Peru ehdotus:/ }).and(focused).waitFor();
      } else if (testCase === "kept-more") {
        await more.and(focused).waitFor();
      } else if (testCase === "keep-link" || testCase === "moved-from-more") {
        if (testCase === "moved-from-more") await more.waitFor({ state: "detached" });
        await link.and(focused).waitFor();
      } else {
        await ready.and(focused).waitFor();
      }
      if (testCase === "empty") {
        assert.equal(await rows.count(), 0);
        await dialog.getByText("Sinulla ei vielä ole omia reseptejä.", { exact: false }).waitFor();
      } else if (testCase === "multiple") {
        await rows.filter({ hasText: "Hyväksytty jatkovalmisteluun" }).waitFor();
        await rows.filter({ hasText: "Toimitus pyysi muutoksia" }).waitFor();
      } else if (testCase === "unchanged" || testCase === "failure") {
        await rows.filter({ hasText: "Vastaanotettu käsiteltäväksi" }).waitFor();
      }
      assert.equal((await status.innerText()).trim(), expectedNotice);
      assert.equal(requests.filter(path => path === "/rest/v1/rpc/recipe_book_read").length, readsBeforeRefresh + 1,
        "repeat Enter during pending must not reissue the refresh");
      assert.deepEqual(errors, []);
      t.diagnostic(`Recipe book manual refresh: FI ${width}px, ${testCase}.`);
    } finally { releaseList?.(); await context.close(); }
  }

  // Exercise pagination focus in the real dialog with a separate synthetic account.
  const { context, page, errors, control } = await createPage(enabled, "fi", true);
  let releasePage: (() => void) | undefined;
  try {
    await page.setViewportSize({ width: 320, height: 500 });
    await page.locator(".site-footer .recipe-book-trigger").press("Enter");
    const dialog = page.getByRole("dialog", { name: "Oma reseptikirja", exact: true });
    await dialog.getByLabel("Sähköposti").fill("pagination@example.test");
    await dialog.getByRole("button", { name: "Lähetä kertakoodi" }).press("Enter");
    await dialog.getByLabel("Kertakoodi").fill("123456");
    await dialog.getByRole("button", { name: "Kirjaudu", exact: true }).press("Enter");
    const moreRecipes = dialog.getByRole("button", { name: "Näytä lisää reseptejä", exact: true });
    const moreProposals = dialog.getByRole("button", { name: "Näytä lisää ehdotuksia", exact: true });
    const moreEditorial = dialog.getByRole("button", { name: "Näytä lisää toimituksen ehdotuksia", exact: true });
    const assertVisibleFocus = async (target: Locator) => {
      await target.and(page.locator(":focus-visible")).waitFor({ state: "visible" });
      assert.equal(await target.evaluate(node => getComputedStyle(node).outlineStyle !== "none"), true);
    };
    await moreRecipes.and(page.locator('[aria-disabled="false"]')).waitFor();
    control.pageGate = new Promise<void>(resolve => { releasePage = resolve; });
    await moreRecipes.press("Enter");
    await moreRecipes.and(page.locator('[aria-disabled="true"]')).waitFor();
    await assertVisibleFocus(moreRecipes);
    await page.keyboard.press("Enter");
    releasePage?.();
    await assertVisibleFocus(dialog.getByRole("button", { name: "Pagination recipe 2", exact: true }));
    assert.equal(control.pageReads, 1, "pending Enter must not duplicate cursor request");
    await page.keyboard.press("Tab");
    await assertVisibleFocus(moreRecipes);
    await page.keyboard.press("Enter");
    await assertVisibleFocus(dialog.getByRole("button", { name: "Pagination recipe 3", exact: true }));
    await moreRecipes.waitFor({ state: "detached" });

    control.failPage = true;
    await moreProposals.press("Enter");
    await dialog.getByRole("status").filter({ hasText: "Toiminto ei valmistunut" }).waitFor();
    await assertVisibleFocus(moreProposals);
    await page.keyboard.press("Enter");
    const newProposal = dialog.locator('[data-book-page-row="proposals"]').filter({ hasText: "Pagination proposal link 2" });
    await assertVisibleFocus(newProposal);
    await moreProposals.waitFor({ state: "detached" });
    await page.keyboard.press("Tab");
    const proposalLink = dialog.getByRole("link", { name: "Pagination proposal link 2", exact: true });
    await proposalLink.and(page.locator(":focus")).waitFor();

    await moreEditorial.press("Enter");
    const newEditorial = dialog.locator('[data-book-page-row="editorial"]').filter({ hasText: "Pagination editorial 2" });
    await assertVisibleFocus(newEditorial);
    control.pageGate = new Promise<void>(resolve => { releasePage = resolve; });
    await moreEditorial.press("Enter");
    await moreEditorial.and(page.locator('[aria-disabled="true"]')).waitFor();
    await proposalLink.focus();
    releasePage?.();
    await moreEditorial.waitFor({ state: "detached" });
    await dialog.getByRole("heading", { name: "Pagination editorial 3", exact: true }).waitFor();
    await proposalLink.and(page.locator(":focus")).waitFor();

    // Sign out with all three lists still paginated. A failed initial read for
    // the next user must not leave the previous account's page controls behind.
    const copy = bookCopy.fi;
    const refresh = dialog.getByRole("button", { name: copy.refresh, exact: true });
    await refresh.press("Enter");
    await Promise.all([moreRecipes, moreProposals, moreEditorial].map(button => button.waitFor()));
    await dialog.getByRole("button", { name: copy.logout, exact: true }).press("Enter");
    const email = dialog.getByLabel(copy.email);
    await email.fill("other@example.test");
    await dialog.getByRole("button", { name: copy.send, exact: true }).press("Enter");
    await dialog.getByLabel(copy.code, { exact: true }).fill("123456");
    control.failList = true;
    await dialog.getByRole("button", { name: copy.signIn, exact: true }).press("Enter");
    await dialog.getByText(copy.error, { exact: true }).waitFor();
    assert.equal(await dialog.locator("[data-book-page-more], [data-book-page-row]").count(), 0);
    await refresh.press("Enter");
    await dialog.getByText(copy.empty, { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    t.diagnostic("Recipe book pagination focus: middle/final page, duplicate pending Enter, failed read and retry, proposal Tab order, editorial and intentional focus movement.");
  } finally { releasePage?.(); await context.close(); }
  await t.test("recipe-book proposal actions have unique accessible names for duplicate titles", async () => {
    const { context, page, errors, control } = await createPage(enabled);
    try {
      await page.setViewportSize({ width: 360, height: 720 });
      await page.locator(".site-footer .recipe-book-trigger").press("Enter");
      const dialog = page.getByRole("dialog", { name: "Oma reseptikirja", exact: true });
      await dialog.getByLabel("Sähköposti").fill("duplicate-proposals@example.test");
      await dialog.getByRole("button", { name: "Lähetä kertakoodi" }).press("Enter");
      await dialog.getByLabel("Kertakoodi").fill("123456");
      await dialog.getByRole("button", { name: "Kirjaudu", exact: true }).press("Enter");
      // Sign-in reads the book; a refresh pressed while that read is pending is
      // ignored by design, so wait until sign-in has settled focus first.
      await dialog.getByRole("button", { name: "Luo oma resepti", exact: true }).and(page.locator(":focus")).waitFor();
      control.proposal = true;
      control.proposalCheckStatus = "checking";
      control.secondProposalStatus = "checking";
      await dialog.getByRole("button", { name: "Päivitä lista", exact: true }).press("Enter");
      await dialog.getByRole("status").filter({ hasText: "Lista päivitettiin." }).waitFor();
      const retry = dialog.getByRole("button", { name: /^Yritä tarkistusta uudelleen:/ });
      const withdraw = dialog.getByRole("button", { name: /^Peru ehdotus:/ });
      assert.equal(await retry.count(), 2);
      assert.equal(await withdraw.count(), 2);
      const retryNames = await retry.evaluateAll(nodes => nodes.map(node => node.getAttribute("aria-label") ?? ""));
      const withdrawNames = await withdraw.evaluateAll(nodes => nodes.map(node => node.getAttribute("aria-label") ?? ""));
      assert.equal(new Set(retryNames).size, 2, "retry actions distinguish proposals by their stable IDs");
      assert.equal(new Set(withdrawNames).size, 2, "withdraw actions distinguish proposals by their stable IDs");
      assert.ok(retryNames.every(name => name.includes("Perunasalaatti") && name.includes("versio 1") && name.includes("tunniste")));
      assert.ok(withdrawNames.every(name => name.includes("Perunasalaatti") && name.includes("versio 1") && name.includes("tunniste")));
      const staleRow = dialog.getByRole("listitem").filter({ hasText: "Ehdotus · versio 1 ·" });
      await staleRow.filter({ hasText: "Reseptiehdotusta ei hyväksytty julkiseen reseptikirjastoon" }).waitFor();
      assert.equal(await staleRow.getByText("Yksityinen uudempi versio", { exact: true }).count(), 0,
        "an older proposal row must not inherit the newer private recipe title");
      await dialog.getByRole("button", { name: retryNames[1], exact: true }).press("Enter");
      await dialog.getByRole("status").filter({ hasText: "Ehdotuksen tila:" }).waitFor();
      assert.deepEqual(control.checkIds, ["second-proposal"], "activating the second accessible action checks only its own proposal");
      assert.equal(control.proposalCheckStatus, "checking", "checking the second proposal leaves the first unchanged");
      assert.equal(control.secondProposalStatus, "review_pending", "only the second proposal advances after its check");
      await dialog.getByRole("button", { name: withdrawNames[1], exact: true }).press("Enter");
      await dialog.getByRole("status").filter({ hasText: "Ehdotus peruttiin." }).waitFor();
      assert.deepEqual(control.withdrawIds, ["second-proposal"], "activating the second withdraw action targets only its own proposal ID");
      assert.equal(control.proposal, true, "withdrawing the second proposal keeps the first proposal and recipe rows");
      assert.equal(control.proposalCheckStatus, "checking", "the first proposal status is unchanged by the second withdraw");
      assert.equal(control.secondProposalStatus, "withdrawn", "only the targeted proposal becomes withdrawn");
      assert.deepEqual(await retry.evaluateAll(nodes => nodes.map(node => node.getAttribute("aria-label") ?? "")), [retryNames[0]],
        "the first proposal keeps its own retry action after the second is withdrawn");
      assert.deepEqual(await withdraw.evaluateAll(nodes => nodes.map(node => node.getAttribute("aria-label") ?? "")), [withdrawNames[0]],
        "only the first proposal remains withdrawable");
      assert.equal(await dialog.getByRole("listitem").filter({ hasText: "Peruttu" }).count(), 1,
        "the withdrawn second proposal is listed with its withdrawn status");
      assert.deepEqual(errors, []);
      t.diagnostic("Duplicate proposal titles: retry and withdraw controls have distinct accessible names and both keyboard actions target only the selected proposal ID.");
    } finally { await context.close(); }
  });

});
