import { resolveSiteTarget, siteTarget } from "../src/content/site-target";
import { privacyCopy } from "../src/features/privacy/privacy-copy";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import assert from "node:assert/strict";
import test from "node:test";
import { spawn } from "node:child_process";
import path from "node:path";
import { launchBrowser } from "./launch-browser";
import { siteContent } from "../src/generated/content.generated";
import { glycemicLoadAdditionalResults, glycemicLoadPendingRecipeIds, glycemicLoadPilotResults, glycemicLoadPortions } from "../src/generated/glycemic-load-pilot.generated";
import { nutritionEvidenceUi } from "../src/features/recipes/recipe-tools";
import { originalPortionCarbs } from "../src/features/recipes/gk-portion";
import { glycemicLoadPath } from "../src/features/recipes/recipe-i18n";
import { withholdF25Nutrition } from "../src/features/recipes/f25-nutrition-withhold";
const localeIndexes = { fi: "/", en: "/en/recipes/", sv: "/sv/recept/", th: "/th/recipes/" };

test("multilingual content, image loading, responsive layout and JavaScript-free HTML", async (t) => {
  const base = "http://127.0.0.1:4175";
  const server = spawn(process.execPath, [path.resolve("node_modules/vite/bin/vite.js"), "preview", "--host", "127.0.0.1", "--port", "4175", "--strictPort"], { stdio: "pipe" });
  let output = "";
  server.stdout.on("data", (data) => { output += data; });
  server.stderr.on("data", (data) => { output += data; });
  const browser = await launchBrowser();
  try {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      if (server.exitCode !== null) throw Error(`Preview exited: ${output}`);
      try { ready = (await fetch(`${base}/`)).ok; } catch { /* startup */ }
      if (ready) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    assert.ok(ready, output);
    const context = await browser.newContext();
    await context.route(`${siteTarget.baseUrl}/kuvat/**`, async (route) => {
      await route.fulfill({ path: path.resolve("public/kuvat", new URL(route.request().url()).pathname.split("/kuvat/")[1]) });
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    for (const [locale, index] of Object.entries(localeIndexes)) {
      const recipe = siteContent.recipes.find((r) => r.locale === locale)!;
      for (const route of [index, recipe.routePath]) {
        await page.goto(`${base}${route}`);
        await page.locator(route === index ? ".recipe-filters" : ".serving-control button").first().waitFor();
        for (const width of [320, 375, 390, 768, 1024, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${route} ${width}`);
          if (route !== index) {
            const buttons = await page.locator(".serving-control button").evaluateAll(nodes => nodes.map(node => {
              const { width, height, y } = node.getBoundingClientRect();
              return { width, height, y };
            }));
            assert.equal(buttons.length, 2, `${route} ${width}: serving controls`);
            assert.ok(buttons.every(box => box.width >= 44 && box.height >= 44), `${route} ${width}: 44px buttons`);
            assert.ok(Math.abs(buttons[0]!.y - buttons[1]!.y) <= 1, `${route} ${width}: buttons on one row`);
            const panels = await page.locator(".recipe-ingredients, .recipe-instructions, .recipe-nutrition").evaluateAll(nodes =>
              nodes.map(node => { const { x, y, width, height } = node.getBoundingClientRect(); return { x, y, width, height }; }));
            assert.equal(panels.length, 3);
            const [ingredients, method, nutrition] = panels;
            const layout = await page.locator(".recipe-layout").boundingBox();
            assert.ok(layout && ingredients && method && nutrition);
            assert.ok(Math.abs(nutrition.width - layout.width) <= 1, `${route} ${width}: nutrition uses the full content width`);
            if (width >= 740) {
              assert.ok(method.width > ingredients.width, `${route} ${width}: method has the wider reading column`);
              assert.ok(Math.abs(method.y - ingredients.y) <= 1, `${route} ${width}: cooking panels start together`);
            } else {
              assert.ok(method.y >= ingredients.y + ingredients.height, `${route} ${width}: cooking panels stack without overlap`);
            }
          }
          if (route === index && width === 390) {
            await page.waitForFunction(() =>
              document.querySelector<HTMLDetailsElement>(".site-primary-menu")?.open === false &&
              document.querySelector<HTMLDetailsElement>(".site-language-menu")?.open === false);
            const primary = page.locator(".site-primary-menu > summary");
            const languages = page.locator(".site-language-menu > summary");
            await primary.click();
            assert.ok(await page.locator(".site-primary-nav").isVisible());
            await languages.press("Enter");
            assert.equal(await page.locator(".site-primary-menu").evaluate((node: HTMLDetailsElement) => node.open), false);
            assert.ok(await page.locator(".site-language-nav").isVisible());
            await primary.click();
            assert.equal(await page.locator(".site-language-menu").evaluate((node: HTMLDetailsElement) => node.open), false);
            assert.ok(await page.locator(".site-primary-nav").isVisible());
            await primary.press("Enter");
            assert.equal(await page.locator(".site-primary-menu").evaluate((node: HTMLDetailsElement) => node.open), false);
          }
        }
        if (route !== index) {
          await page.setViewportSize({ width: 720, height: 900 });
          await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${route}: 200% text size`);
          assert.ok(await page.locator(".recipe-nutrition__serving").isVisible());
          await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
        }
        assert.equal(await page.locator("img").first().evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0), true);
      }
      // UX-002-001: clearing or resetting a focused, disappearing button
      // must return focus to the persistent search input in every language.
      for (const width of [320, 390, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        await page.goto(base + index);
        const search = page.locator("#recipe-search");
        await search.fill(recipe.title);
        const clear = page.locator(".recipe-search-field__clear");
        await clear.focus();
        await page.keyboard.press(width === 390 ? "Space" : "Enter");
        await clear.waitFor({ state: "detached" });
        await page.waitForFunction(() => {
          const input = document.querySelector<HTMLInputElement>("#recipe-search");
          return input === document.activeElement && input?.value === "" &&
            !new URL(location.href).searchParams.has("q");
        });
        await page.keyboard.press("Tab");
        assert.equal(await page.locator("#recipe-category").evaluate(node => node === document.activeElement), true,
          `${locale} ${width}: Tab after clear`);
        await page.keyboard.press("Shift+Tab");
        assert.equal(await search.evaluate(node => node === document.activeElement), true,
          `${locale} ${width}: Shift+Tab after clear`);
      }
      await page.locator("#recipe-search").fill("recipavo-ux-no-match-79b42");
      const emptyReset = page.locator(".recipe-empty-state .recipe-filter-reset");
      await emptyReset.focus();
      await page.keyboard.press("Enter");
      await emptyReset.waitFor({ state: "detached" });
      await page.waitForFunction(() => {
        const input = document.querySelector<HTMLInputElement>("#recipe-search");
        return input === document.activeElement && input?.value === "" && !location.search;
      });

      // Reset a filter-only result set by pointer, and retain the category
      // when only the query is cleared.
      const category = page.locator("#recipe-category");
      await category.selectOption("paaruoka");
      const visibleReset = page.locator(".recipe-filters .recipe-filter-reset");
      await visibleReset.waitFor();
      await page.locator("#recipe-search").fill(recipe.title);
      await page.locator(".recipe-search-field__clear").click();
      await page.waitForFunction(() => {
        const input = document.querySelector<HTMLInputElement>("#recipe-search");
        const params = new URL(location.href).searchParams;
        return input === document.activeElement && input?.value === "" &&
          !params.has("q") && params.get("category") === "paaruoka";
      });
      await visibleReset.click();
      await visibleReset.waitFor({ state: "detached" });
      await page.waitForFunction(() => document.activeElement?.id === "recipe-search" && !location.search);
      assert.equal(await category.inputValue(), "all", `${locale}: category reset`);
      assert.equal(await page.locator("#main").getAttribute("tabindex"), "-1", `${locale}: stable focus destination`);

      const noJs = await browser.newPage({ javaScriptEnabled: false });
      await noJs.route(`${siteTarget.baseUrl}/kuvat/**`, async (route) => {
        await route.fulfill({ path: path.resolve("public/kuvat", new URL(route.request().url()).pathname.split("/kuvat/")[1]) });
      });
      await noJs.goto(`${base}${index}`);
      for (const width of [320, 390, 700]) {
        await noJs.setViewportSize({ width, height: 900 });
        assert.ok(await noJs.locator(".site-primary-nav").isVisible());
        assert.ok(await noJs.locator(".site-language-nav").isVisible());
        const primary = await noJs.locator(".site-primary-nav").boundingBox();
        const languages = await noJs.locator(".site-language-nav").boundingBox();
        assert.ok(primary && languages, `${index} ${width}: both SSR menus`);
        assert.ok(primary.x + primary.width <= languages.x + 1 ||
          languages.x + languages.width <= primary.x + 1 ||
          primary.y + primary.height <= languages.y + 1 ||
          languages.y + languages.height <= primary.y + 1, `${index} ${width}: no menu overlap`);
        assert.ok([primary, languages].every(box => box.x >= -1 && box.x + box.width <= width + 1),
          `${index} ${width}: menus in viewport`);
      }
      const guideLink = noJs.locator('.site-primary-nav a[href="/ruokaopas/"]');
      assert.equal(await guideLink.getAttribute("lang"), null);
      assert.equal(await guideLink.getAttribute("hreflang"), "fi");
      assert.equal(await noJs.locator("form").count(), 0);
      assert.ok(await noJs.locator(".recipe-card__link").count() > 0);
      await noJs.locator(".recipe-card__link").first().click();
      assert.ok(await noJs.locator(".ingredient-list li").count() > 0);
      assert.ok(await noJs.locator(".rich-text").count() > 0);
      assert.ok(await noJs.locator(".recipe-nutrition__serving [data-nutrition-evidence]").isVisible());
      await noJs.close();

      // C-01: use a real built page for each state present in this language.
      // Conflicts are rejected by the build and covered by the unit fixtures.
      for (const status of ["current_estimate", "partial_estimate", "unverified_estimate", "unavailable"] as const) {
        const sample = siteContent.recipes.find(entry => entry.locale === locale && entry.nutritionEvidenceStatus === status);
        if (!sample) continue;
        const expected = nutritionEvidenceUi[sample.locale][status];
        await page.goto(`${base}${sample.routePath}`);
        const servingStatus = page.locator(".recipe-nutrition__serving [data-nutrition-evidence]");
        assert.equal(await servingStatus.textContent().then(text => text?.trim()), expected, sample.routePath);
        const carbs = originalPortionCarbs(sample.nutrition, glycemicLoadPortions[sample.recipeId]);
        const portionStatus = page.locator(".recipe-nutrition__portion [data-nutrition-evidence]");
        if (carbs?.source === "recipe_nutrition") {
          await page.locator("#eaten-recipe-portion").selectOption("2");
          await page.locator("#eaten-recipe-portion").focus();
          assert.equal(await page.locator("#eaten-recipe-portion").evaluate(node => node === document.activeElement), true);
          assert.equal(await portionStatus.textContent().then(text => text?.trim()), expected, sample.routePath);
        } else {
          assert.equal(await portionStatus.count(), 0, sample.routePath + ": separate portion basis");
        }
        await page.setViewportSize({ width: 320, height: 900 });
        await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
        const measureReflow = () => {
          const viewportWidth = innerWidth;
          const overflowing = [...document.querySelectorAll<HTMLElement>("body *")].flatMap(node => {
            const box = node.getBoundingClientRect();
            const style = getComputedStyle(node);
            if (!box.width || !box.height || style.visibility === "hidden") return [];
            const outside = box.right > viewportWidth + 1 || box.left < -1;
            const spills = style.overflowX === "visible" && node.scrollWidth > node.clientWidth + 1;
            if (!outside && !spills) return [];
            return [{
              element: node.tagName.toLowerCase(), id: node.id, class: node.className,
              left: Math.round(box.left * 10) / 10, right: Math.round(box.right * 10) / 10,
              width: Math.round(box.width * 10) / 10,
              clientWidth: node.clientWidth, scrollWidth: node.scrollWidth,
              display: style.display, minWidth: style.minWidth, fontSize: style.fontSize,
              whiteSpace: style.whiteSpace, gridColumns: style.gridTemplateColumns,
              flexWrap: style.flexWrap, overflowX: style.overflowX,
            }];
          }).sort((a, b) => b.right - a.right || b.scrollWidth - b.clientWidth - (a.scrollWidth - a.clientWidth));
          return {
            viewportWidth, documentWidth: document.documentElement.scrollWidth,
            fontSize: getComputedStyle(document.documentElement).fontSize,
            menus: [...document.querySelectorAll<HTMLDetailsElement>(".site-header__navigation details")]
              .map(menu => ({ class: menu.className, open: menu.open })),
            overflowing: overflowing.slice(0, 12),
          };
        };
        const initialReflow = await page.evaluate(measureReflow);
        if (initialReflow.documentWidth > initialReflow.viewportWidth) {
          t.diagnostic(sample.routePath + ": immediate 320px/200% overflow\n" + JSON.stringify(initialReflow, null, 2));
        }
        // The previous search case ends at desktop width. Wait for the real
        // matchMedia handler to finish its mobile transition before asserting.
        await page.waitForFunction(() =>
          document.querySelector<HTMLDetailsElement>(".site-primary-menu")?.open === false &&
          document.querySelector<HTMLDetailsElement>(".site-language-menu")?.open === false);
        const reflow = await page.evaluate(measureReflow);
        if (initialReflow.documentWidth > initialReflow.viewportWidth) {
          t.diagnostic(sample.routePath + ": after mobile transition\n" + JSON.stringify(reflow, null, 2));
        }
        assert.equal(reflow.documentWidth <= reflow.viewportWidth, true,
          sample.routePath + ": evidence reflow\n" + JSON.stringify(reflow, null, 2));
        const selectionDescription = page.locator(".recipe-nutrition__portion [data-print-eaten-portion]");
        assert.equal(await selectionDescription.count(), 1, sample.routePath + ": one full portion description");
        assert.ok(await selectionDescription.isVisible(), sample.routePath + ": visible full portion description");
        const portionSelect = page.locator("#eaten-recipe-portion");
        if (await portionSelect.count()) {
          const chosen = await portionSelect.locator("option:checked").textContent();
          const title = await page.locator("#recipe-eaten-portion-title").textContent();
          assert.equal(await selectionDescription.textContent(), title + " · " + chosen,
            sample.routePath + ": complete current selection");
          const descriptionId = await selectionDescription.getAttribute("id");
          assert.ok(descriptionId, sample.routePath + ": selection description has an id");
          assert.equal(await portionSelect.getAttribute("aria-describedby"), descriptionId,
            sample.routePath + ": selection describes its control");
        }
        const descriptionLayout = await selectionDescription.evaluate(node => {
          const box = node.getBoundingClientRect();
          const style = getComputedStyle(node);
          const range = document.createRange();
          range.selectNodeContents(node);
          const textBoxes = [...range.getClientRects()];
          return {
            inViewport: box.left >= -1 && box.right <= innerWidth + 1,
            completeText: textBoxes.length > 0 && textBoxes.every(text =>
              text.left >= box.left - 1 && text.right <= box.right + 1 &&
              text.top >= box.top - 1 && text.bottom <= box.bottom + 1),
            overflowX: style.overflowX, overflowY: style.overflowY,
            fontSize: style.fontSize, rootFontSize: getComputedStyle(document.documentElement).fontSize,
          };
        });
        assert.ok(descriptionLayout.inViewport && descriptionLayout.completeText,
          sample.routePath + ": full selection wraps inside its box at 320px/200%\n" + JSON.stringify(descriptionLayout));
        assert.equal(descriptionLayout.overflowX, "visible");
        assert.equal(descriptionLayout.overflowY, "visible");
        assert.equal(descriptionLayout.fontSize, descriptionLayout.rootFontSize,
          sample.routePath + ": selection keeps the enlarged reading size");
        await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
        await page.emulateMedia({ media: "print" });
        assert.ok(await servingStatus.isVisible(), sample.routePath + ": printed evidence");
        if (carbs?.source === "recipe_nutrition") assert.ok(await portionStatus.isVisible(), sample.routePath + ": printed portion evidence");
        assert.equal(await selectionDescription.count(), 1, sample.routePath + ": one printed portion description");
        assert.ok(await selectionDescription.isVisible(), sample.routePath + ": printed full portion description");
        await page.emulateMedia({ media: "screen" });
      }

      // Method results and pending rows can differ from the first recipe of a
      // state. Select an actually reachable macro value using the same FI
      // source and F25/portion selector as the generated overview.
      const originals = new Map(siteContent.recipes.filter(entry => entry.locale === "fi").map(entry => [entry.recipeId, entry]));
      const methodIds = new Set([
        ...glycemicLoadPilotResults.map(result => result.recipeId),
        ...glycemicLoadAdditionalResults.map(result => result.recipeId),
        ...glycemicLoadPendingRecipeIds.filter(id => originals.has(id)),
      ]);
      const methodCandidates = siteContent.recipes.filter(entry => {
        const source = originals.get(entry.recipeId);
        return entry.locale === locale && methodIds.has(entry.recipeId) && source
          && !withholdF25Nutrition(source.recipeId, source.locale)
          && originalPortionCarbs(source.nutrition, glycemicLoadPortions[source.recipeId], source.nutritionEvidenceStatus)?.source === "recipe_nutrition";
      });
      const methodSample = methodCandidates.find(entry => entry.nutritionEvidenceStatus === "unverified_estimate") ?? methodCandidates[0];
      if (methodSample) {
        const status = methodSample.nutritionEvidenceStatus;
        assert.ok(status, methodSample.routePath + ": built nutrition evidence state");
        await page.goto(`${base}${glycemicLoadPath(methodSample.locale)}#${methodSample.recipeId}`);
        const methodRow = page.locator(`.glycemic-pilot__recipe[id="${methodSample.recipeId}"]`);
        assert.equal(await methodRow.count(), 1, methodSample.routePath + ": reachable method result");
        const methodStatus = methodRow.locator("[data-nutrition-evidence]");
        await methodStatus.waitFor({ state: "visible" });
        assert.equal(await methodStatus.getAttribute("data-nutrition-evidence"), status);
        assert.equal(await methodStatus.textContent().then(text => text?.trim()), nutritionEvidenceUi[methodSample.locale][status],
          methodSample.routePath + ": method page evidence");
      } else {
        t.diagnostic(`${locale}: method-page macro evidence case is not applicable: no published result or pending row selects recipe_nutrition in this corpus.`);
      }
    }
    assert.deepEqual(errors, []);
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
});


// UX-002-002: the production-only consent prompt must be exercised even
// when the ordinary CI site build is a preview target. Bundle the real
// component and stylesheet, using an isolated synthetic page and intercept
// every request. No production network traffic or consent data is sent.
test("production consent prompt does not cover keyboard focus and restores it on choice", async () => {
  const production = resolveSiteTarget(undefined, "production");
  const entry = "virtual:recipavo-consent-regression";
  const resolved = "\0" + entry;
  const fixture = `
import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, useLocation } from "react-router-dom";
import { AnalyticsPrompt, PrivacyPage } from "@/features/privacy/Privacy";
import { track } from "@/features/privacy/analytics";
import "@/styles.css";
const locale = new URLSearchParams(location.search).get("locale") || "fi";
const buttons = Array.from({ length: 36 }, (_, index) =>
  h("button", { key: index, type: "button", style: { minHeight: "44px" } }, String(index + 1)));
function Content() {
  const { pathname } = useLocation();
  const privacy = pathname === "/tietosuoja/";
  const testEvent = h("button", { key: "event", onClick: () => track("Recipe Search") }, "Try analytics event");
  return h("main", { id: "main", className: "container site-main", tabIndex: -1 },
    privacy
      ? [h(PrivacyPage, { key: "privacy", locale }), h(Link, { key: "home", to: "/" }, "Recipe home"), testEvent]
      : [
        h("h1", { key: "title" }, "Recipe"),
        h("div", { key: "buttons", style: { display: "grid", gap: "1rem" } }, buttons),
        h(Link, { key: "privacy", to: "/tietosuoja/" }, "Privacy controls"),
        testEvent
      ]);
}
createRoot(document.getElementById("fixture")).render(
  h(BrowserRouter, null, h("div", { className: "site-shell" },
    h(AnalyticsPrompt, { locale }),
    h("header", { className: "site-header" },
      h("div", { className: "container site-header__inner" }, h("a", { href: "#main" }, "Header"))),
    h(Content)
  )));
`;
  const result = await build({
    configFile: false,
    root: process.cwd(),
    logLevel: "error",
    plugins: [react(), {
      name: "recipavo-consent-regression",
      resolveId(id) { if (id === entry) return resolved; },
      load(id) { if (id === resolved) return fixture; },
    }],
    define: { __RECIPE_SITE_TARGET__: JSON.stringify(production) },
    resolve: { alias: { "@": path.resolve("src") } },
    build: {
      write: false,
      cssCodeSplit: false,
      rollupOptions: { input: entry },
    },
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
  assert.ok(script && styles.length > 0, "fixture includes real JS and CSS");
  const browser = await launchBrowser();
  try {
    for (const locale of Object.keys(localeIndexes) as Array<keyof typeof localeIndexes>) {
      for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
        const context = await browser.newContext({
          viewport: { width, height: 844 },
          reducedMotion: "reduce",
          serviceWorkers: "block",
        });
        const sends: string[] = [];
        try {
          await context.route("**/*", async route => {
            const request = route.request();
            const url = new URL(request.url());
            if (url.origin === "https://plausible.io" && url.pathname === "/api/event" && request.method() === "POST") {
              sends.push(request.postData() ?? "");
              await route.fulfill({ status: 204, headers: { "access-control-allow-origin": production.baseUrl } });
              return;
            }
            if (url.origin !== production.baseUrl || request.method() !== "GET") {
              await route.abort();
              return;
            }
            if (url.pathname === "/consent-test-check") {
              await route.fulfill({ status: 204 });
              return;
            }
            if (url.pathname === "/" || url.pathname === "/tietosuoja/") {
              await route.fulfill({ contentType: "text/html", body:
                '<!doctype html><html lang="' + locale + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="canonical" href="' + production.baseUrl + '/">' +
                styles.map(href => '<link rel="stylesheet" href="' + href + '">').join("") +
                '</head><body><div id="fixture"></div><script type="module" src="' + script + '"></script></body></html>' });
              return;
            }
            const file = files.get(url.pathname);
            if (file) await route.fulfill(file);
            else await route.fulfill({ status: 404 });
          });
          await context.addInitScript(() => {
            if (localStorage.getItem("recipavo-analytics-choice-v2") === null) {
              localStorage.setItem("recipavo-analytics-choice-v2", "granted:" + (Date.now() + 60_000));
            }
            localStorage.setItem("recipavo-analytics-choice", `granted:${Date.now() + 60_000}`);
          });
          const messageFailure = locale === "fi" && width === 360 ? "missing" :
            locale === "fi" && width === 430 ? "throws" : null;
          if (messageFailure === "missing") {
            await context.addInitScript({ content: 'Object.defineProperty(window, "BroadcastChannel", { value: undefined });' });
          } else if (messageFailure === "throws") {
            await context.addInitScript({ content: 'BroadcastChannel.prototype.postMessage = () => { throw new DOMException("Channel unavailable"); };' });
          }
          const page = await context.newPage();
          await page.goto(production.baseUrl + "/?locale=" + locale);
          const prompt = page.locator(".analytics-prompt .privacy-choice");
          await prompt.waitFor();
          assert.equal(await page.evaluate(() => {
            const banner = document.querySelector(".analytics-prompt .privacy-choice")!;
            const rect = banner.getBoundingClientRect();
            const header = document.querySelector(".site-header")!.getBoundingClientRect();
            return rect.top === 0 && rect.bottom <= Math.min(innerHeight, header.top + 0.5) &&
              document.documentElement.scrollWidth <= innerWidth;
          }), true, `${locale} ${width}: prompt starts at the top before navigation without overflow`);
          for (const key of ["Tab", "Shift+Tab"]) {
            for (let step = 0; step < 30; step++) {
              await page.keyboard.press(key);
              const covered = await page.evaluate(() => {
                const banner = document.querySelector(".analytics-prompt .privacy-choice");
                const focused = document.activeElement;
                if (!banner || !focused || focused === document.body || banner.contains(focused)) return false;
                const b = banner.getBoundingClientRect(), f = focused.getBoundingClientRect();
                return f.width > 0 && f.height > 0 && f.left >= b.left && f.right <= b.right &&
                  f.top >= b.top && f.bottom <= b.bottom;
              });
              assert.equal(covered, false, `${locale} ${width} ${key} step ${step + 1}`);
            }
          }
          assert.equal(sends.length, 0, "no analytics before explicit consent");
          const grant = width === 390 || messageFailure !== null;
          const button = prompt.getByRole("button", { name: grant ? privacyCopy[locale].allow : privacyCopy[locale].deny, exact: true });
          await button.focus();
          // Use one existing grant scenario per locale to exercise the real
          // UI against an isolated, rejected Web Locks query. All network
          // requests remain intercepted by the fixture.
          if (width === 390) {
            const status = prompt.getByRole("status");
            assert.equal(await status.count(), 1, "live status exists before the failure");
            await page.evaluate(`(() => {
              if (Object.hasOwn(navigator.locks, "query")) throw Error("Unexpected own lock query");
              Object.defineProperty(navigator.locks, "query", {
                configurable: true,
                value: async () => { throw new DOMException("Synthetic lock failure", "AbortError"); },
              });
            })()`);
            await page.keyboard.press("Space");
            await status.filter({ hasText: privacyCopy[locale].grantFailed }).waitFor();
            assert.equal(await button.getAttribute("aria-pressed"), "false", "failed grant is not consent");
            assert.equal(await button.evaluate(node => node === document.activeElement), true, "failed grant keeps focus");
            assert.equal(await prompt.getByRole("button", { name: privacyCopy[locale].deny, exact: true }).count(), 1);
            await page.evaluate(() => fetch("/consent-test-check").then(response => response.status));
            assert.equal(sends.length, 0, "failed grant sends no analytics");
            await page.evaluate(() => {
              if (!Reflect.deleteProperty(navigator.locks, "query")) throw Error("Cannot restore lock query");
            });
          }
          // Keep the existing banner and its live region mounted while a
          // failed first denial updates the external consent store.
          if (locale === "fi" && (width === 320 || width === 768)) {
            const probe = await page.evaluateHandle<{ finish(): boolean }>(`((mode) => {
              const banner = document.querySelector(".analytics-prompt .privacy-choice");
              const status = banner?.querySelector('[role="status"]');
              if (!banner || !status) throw Error("Consent probe targets missing");
              let detached = false;
              const inspect = (records) => {
                for (const record of records) {
                  for (const node of record.removedNodes) {
                    if (node === banner || node === status || node.contains(banner) || node.contains(status)) detached = true;
                  }
                }
              };
              const observer = new MutationObserver(inspect);
              let restore;
              const failure = () => { throw new DOMException("Synthetic denial failure", "SecurityError"); };
              if (mode === "storage") {
                const storage = Object.getOwnPropertyDescriptor(Storage.prototype, "setItem");
                const cookie = Object.getOwnPropertyDescriptor(Document.prototype, "cookie");
                if (!storage || !cookie?.set) throw Error("Storage probe descriptors missing");
                Object.defineProperty(Storage.prototype, "setItem", { ...storage, value: failure });
                Object.defineProperty(Document.prototype, "cookie", { ...cookie, set: failure });
                restore = () => {
                  Object.defineProperty(Storage.prototype, "setItem", storage);
                  Object.defineProperty(Document.prototype, "cookie", cookie);
                };
              } else {
                const locks = navigator.locks;
                const original = locks.request;
                if (Object.hasOwn(locks, "request")) throw Error("Unexpected own lock request");
                Object.defineProperty(locks, "request", {
                  configurable: true,
                  value: (name, ...args) => name === "recipavo-analytics-decisions"
                    ? Promise.reject(new DOMException("Synthetic decision failure", "AbortError"))
                    : Reflect.apply(original, locks, [name, ...args]),
                });
                restore = () => {
                  if (!Reflect.deleteProperty(locks, "request")) throw Error("Cannot restore lock request");
                };
              }
              observer.observe(document.body, { childList: true, subtree: true });
              return {
                finish() {
                  inspect(observer.takeRecords());
                  observer.disconnect();
                  restore();
                  return detached || !banner.isConnected || !status.isConnected;
                },
              };
            })(${JSON.stringify(width === 320 ? "storage" : "decision")})`);
            let detached = true;
            try {
              await page.keyboard.press("Enter");
              await prompt.getByRole("status").filter({ hasText: privacyCopy.fi.saveFailed }).waitFor();
              assert.equal(await button.getAttribute("aria-pressed"), "true");
              assert.equal(await button.evaluate(node => node === document.activeElement), true, "failed denial keeps focus");
              assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "failure text reflows");
              await page.evaluate(() => fetch("/consent-test-check").then(response => response.status));
              assert.equal(sends.length, 0, "failed denial sends no analytics");
            } finally {
              try { detached = await probe.evaluate(handle => handle.finish()); }
              finally { await probe.dispose(); }
            }
            assert.equal(detached, false, "failed denial never detaches the banner or live status");
            // The unchanged success path below exercises the keyboard retry.
          }
          const sent = grant ? page.waitForRequest(request => request.url() === "https://plausible.io/api/event" && request.method() === "POST") : null;
          await page.keyboard.press(grant ? "Space" : "Enter");
          await prompt.waitFor({ state: "detached" });
          assert.equal(await page.evaluate(() => document.activeElement?.id), "main", `${locale} ${width}: choice focus`);
          const stored = await page.evaluate(() => localStorage.getItem("recipavo-analytics-choice-v2") ?? "");
          assert.match(stored, grant ? /^v3-plausible:\d+$/ : /^denied:\d+$/);
          if (grant) {
            const remaining = Number(stored.split(":")[1]) - Date.now();
            assert.ok(remaining > 179 * 86400000 && remaining <= 180 * 86400000);
          }
          if (sent) {
            const request = await sent;
            assert.deepEqual(request.postDataJSON(), { domain: "recipavo.com", name: "pageview", url: production.baseUrl + "/" });
          } else assert.equal(sends.length, 0, "denied consent sends nothing");
          await page.keyboard.press("Tab");
          assert.equal(await page.locator("#main button").first().evaluate(node => node === document.activeElement), true,
            `${locale} ${width}: Tab continues into content`);
          const sendsBeforeReload = sends.length;
          await page.reload({ waitUntil: "networkidle" });
          await page.locator("#main button").first().waitFor();
          assert.equal(await prompt.count(), 0, "a saved choice suppresses the prompt");
          assert.equal(sends.length, sendsBeforeReload + Number(grant), "only a valid grant restores a single pageview");
          assert.equal(await page.evaluate(() => localStorage.getItem("recipavo-analytics-choice-v2")), stored,
            "return visits never extend consent");

          if (locale === "sv" && grant) {
            // A different measurement scope or a local record without its
            // original confirmation must not enable analytics.
            for (const invalid of [stored.replace("plausible:", "plausible-rum:"), "v3-plausible:" + (Date.now() + 60000)]) {
              await page.evaluate(value => localStorage.setItem("recipavo-analytics-choice-v2", value), invalid);
              await page.reload({ waitUntil: "networkidle" });
              await prompt.waitFor();
              assert.equal(sends.length, sendsBeforeReload + 1);
            }
          }
          if (locale === "en" && grant) {
            await page.evaluate(() => {
              const now = Date.now();
              Date.now = () => now + 181 * 86400000;
            });
            await page.getByRole("button", { name: "Try analytics event" }).click();
            await page.evaluate(() => navigator.locks.request("recipavo-analytics-decisions", () => {}));
            await prompt.waitFor();
            assert.equal(sends.length, sendsBeforeReload + 1, "an expired open tab stops sending");
            await page.evaluate(() => localStorage.setItem("recipavo-analytics-choice-v2", "v3-plausible:1"));
            await page.reload({ waitUntil: "networkidle" });
            await prompt.waitFor();
            assert.equal(sends.length, sendsBeforeReload + 1, "an expired choice requires a new decision");
          }

          if (locale === "fi" && grant) {
            // Both tabs hold their own live locks for the same remembered decision.
            const otherTab = await context.newPage();
            await otherTab.goto(production.baseUrl + "/", { waitUntil: "networkidle" });
            assert.equal(await otherTab.locator(".analytics-prompt .privacy-choice").count(), 0);
            assert.equal(sends.length, sendsBeforeReload + 2, "one pageview in the new tab");
            for (const tab of [page, otherTab]) {
              await tab.getByRole("link", { name: "Privacy controls" }).click();
              const tabChoice = tab.getByRole("button", { name: privacyCopy.fi.allow, exact: true });
              await tabChoice.and(tab.locator('[aria-pressed="true"]')).waitFor();
            }
            await page.evaluate('(() => {' +
              'const readonly = () => { throw new DOMException("Storage is read-only", "SecurityError"); };' +
              'Storage.prototype.setItem = readonly;' +
              'Storage.prototype.removeItem = readonly;' +
              'const cookie = Object.getOwnPropertyDescriptor(Document.prototype, "cookie");' +
              'Object.defineProperty(Document.prototype, "cookie", { ...cookie, set: readonly });' +
              '})()');
            const sendsBeforeWithdrawal = sends.length;
            const deny = page.getByRole("button", { name: privacyCopy.fi.deny, exact: true });
            // Keep the initiating tab active for Playwright's animation-frame stability checks.
            await page.bringToFront();
            await deny.click();
            await page.getByRole("status").filter({ hasText: privacyCopy.fi.saveFailed }).waitFor();
            assert.equal(await deny.getAttribute("aria-pressed"), "true");
            assert.match(await page.evaluate(() => localStorage.getItem("recipavo-analytics-choice-v2") ?? ""), /^v3-plausible:\d+$/);
            assert.equal((await context.cookies()).some(cookie => cookie.name === "__Host-recipavo-analytics-withdrawn"), false);

            const siblingAllow = otherTab.getByRole("button", { name: privacyCopy.fi.allow, exact: true });
            await siblingAllow.and(otherTab.locator('[aria-pressed="false"]')).waitFor();
            for (const tab of [page, otherTab]) {
              await tab.getByRole("link", { name: "Recipe home" }).click();
              await tab.getByRole("button", { name: "Try analytics event" }).click();
              await tab.evaluate(() => fetch("/consent-test-check").then(response => response.status));
            }
            assert.equal(sends.length, sendsBeforeWithdrawal, "withdrawal stops page views and events in both open tabs");
            await otherTab.close();

            // The patched prototype belongs to the previous document. Writes
            // now work again, but neither a reload nor a new tab may use the
            // still-readable local record without its independent confirmation.
            await page.reload({ waitUntil: "networkidle" });
            const newTab = await context.newPage();
            await newTab.goto(production.baseUrl + "/", { waitUntil: "networkidle" });
            for (const tab of [page, newTab]) {
              await tab.locator(".analytics-prompt .privacy-choice").waitFor();
              await tab.getByRole("button", { name: "Try analytics event" }).click();
              await tab.evaluate(() => fetch("/consent-test-check").then(response => response.status));
              assert.match(await tab.evaluate(() => localStorage.getItem("recipavo-analytics-choice-v2") ?? ""), /^v3-plausible:\d+$/);
            }
            assert.equal(sends.length, sendsBeforeWithdrawal, "failed withdrawal never resumes analytics on reload or in a new tab");

            // A saved rejection can still fail to revoke grants held by
            // other documents. Do not silently report successful withdrawal.
            // Exercise both lock-failure branches in existing FI fixtures.
            if (width === 390 || width === 360) {
              // With a fixed writer clock the second genuine rejection can produce the
              // identical record. Chromium does not emit a storage event for that write.
              const clock = width === 390 ? await page.evaluateHandle(() => {
                const original = Date.now;
                const instant = original();
                Date.now = () => instant;
                return () => { Date.now = original; };
              }) : null;
              let priorDenial: string | null = null;
              if (clock) {
                await page.bringToFront();
                await page.getByRole("button", { name: privacyCopy.fi.deny, exact: true }).click();
                await page.locator(".analytics-prompt .privacy-choice").waitFor({ state: "detached" });
                priorDenial = await page.evaluate(() => localStorage.getItem("recipavo-analytics-choice-v2"));
                assert.match(priorDenial ?? "", /^denied:\d+$/);
              }
              for (const tab of [page, newTab]) {
                await tab.bringToFront();
                await tab.getByRole("link", { name: "Privacy controls" }).click();
                await tab.getByRole("button", { name: privacyCopy.fi.allow, exact: true }).click();
                await tab.getByRole("button", { name: privacyCopy.fi.allow, exact: true })
                  .and(tab.locator('[aria-pressed="true"]')).waitFor();
                const firstView = tab.waitForRequest(request => request.url() === "https://plausible.io/api/event");
                await tab.getByRole("link", { name: "Recipe home" }).click();
                assert.equal((await firstView).postDataJSON().name, "pageview");
                const firstEvent = tab.waitForRequest(request => request.url() === "https://plausible.io/api/event");
                await tab.getByRole("button", { name: "Try analytics event" }).click();
                const event = await firstEvent;
                assert.equal(event.frame().page(), tab);
                assert.deepEqual(event.postDataJSON(), { domain: "recipavo.com", name: "Recipe Search", url: production.baseUrl + "/" });
                await tab.getByRole("link", { name: "Privacy controls" }).click();
              }
              await page.bringToFront();
              await page.evaluate(`((mode) => {
                const locks = navigator.locks;
                const original = locks.request;
                if (Object.hasOwn(locks, "request")) throw Error("Unexpected own lock request");
                Object.defineProperty(locks, "request", {
                  configurable: true,
                  value: (name, ...args) => {
                    const options = args[0];
                    const failed = mode === "decision" ? name === "recipavo-analytics-decisions" :
                      name === "recipavo-analytics-current-grants" && typeof options === "object" &&
                      options !== null && "steal" in options && options.steal === true;
                    if (failed) return Promise.reject(new DOMException("Synthetic withdrawal failure", "AbortError"));
                    return Reflect.apply(original, locks, [name, ...args]);
                  },
                });
              })(${JSON.stringify(width === 390 ? "decision" : "steal")})`);
              const failedDeny = page.getByRole("button", { name: privacyCopy.fi.deny, exact: true });
              // Count starts inside each document too: a cross-origin request may reach the
              // Playwright route later than a same-origin network checkpoint.
              const attempts = await Promise.all([page, newTab].map(tab => tab.evaluateHandle(() => {
                const original = window.fetch.bind(window);
                let count = 0;
                window.fetch = (...args) => {
                  if (args[0] === "https://plausible.io/api/event") count++;
                  return original(...args);
                };
                return () => count;
              })));
              const beforeFailedWithdrawal = sends.length;
              await failedDeny.click();
              await page.getByRole("status").filter({ hasText: privacyCopy.fi.saveFailed }).waitFor();
              assert.equal(await failedDeny.getAttribute("aria-pressed"), "true");
              assert.match(await page.evaluate(() => localStorage.getItem("recipavo-analytics-choice-v2") ?? ""), /^denied:\d+$/);
              if (clock) {
                assert.equal(await page.evaluate(() => localStorage.getItem("recipavo-analytics-choice-v2")), priorDenial);
                await clock.evaluate(restore => restore());
                await clock.dispose();
              }
              await page.evaluate(() => {
                if (!Reflect.deleteProperty(navigator.locks, "request")) throw Error("Cannot restore lock request");
              });
              // No retry yet. A real storage event (360) or anonymous message (390) must update the sibling controls
              // even though the initiating document still correctly reports the lock failure.
              await newTab.getByRole("button", { name: privacyCopy.fi.deny, exact: true })
                .and(newTab.locator('[aria-pressed="true"]')).waitFor();
              for (const [index, tab] of [page, newTab].entries()) {
                await tab.bringToFront();
                if (tab === newTab) await tab.getByRole("link", { name: "Recipe home" }).click();
                await tab.getByRole("button", { name: "Try analytics event" }).click();
                // An exclusive request settles after the earlier shared send decisions.
                await tab.evaluate(() => navigator.locks.request("recipavo-analytics-decisions", () => {}));
                await tab.evaluate(() => fetch("/consent-test-check").then(response => response.status));
                assert.equal(await attempts[index].evaluate(read => read()), 0, "no pageview or event started in this document");
                if (tab === newTab) await tab.getByRole("link", { name: "Privacy controls" }).click();
              }
              assert.equal(sends.length, beforeFailedWithdrawal, "no intercepted send after the failed withdrawal");
              await page.bringToFront();
              // The first attempt must remain a visible failure until a successful retry.
              await page.getByRole("status").filter({ hasText: privacyCopy.fi.saveFailed }).waitFor();
              await failedDeny.click();
              await page.getByRole("status").filter({ hasText: privacyCopy.fi.saveFailed }).waitFor({ state: "hidden" });
              await newTab.getByRole("button", { name: privacyCopy.fi.allow, exact: true })
                .and(newTab.locator('[aria-pressed="false"]')).waitFor();
              const beforeRetryCheck = sends.length;
              for (const tab of [page, newTab]) {
                await tab.bringToFront();
                await tab.getByRole("link", { name: "Recipe home" }).click();
                await tab.getByRole("button", { name: "Try analytics event" }).click();
                await tab.evaluate(() => fetch("/consent-test-check").then(response => response.status));
              }
              assert.equal(sends.length, beforeRetryCheck, "successful retry revokes both document grants");

              // Only an explicit choice in this document can supersede the old denial.
              const storedDenial = await newTab.evaluate(() => localStorage.getItem("recipavo-analytics-choice-v2"));
              await newTab.getByRole("link", { name: "Privacy controls" }).click();
              await newTab.getByRole("button", { name: privacyCopy.fi.allow, exact: true }).click();
              await newTab.getByRole("button", { name: privacyCopy.fi.allow, exact: true })
                .and(newTab.locator('[aria-pressed="true"]')).waitFor();
              const nextView = newTab.waitForRequest(request => request.url() === "https://plausible.io/api/event");
              await newTab.getByRole("link", { name: "Recipe home" }).click();
              assert.equal((await nextView).postDataJSON().name, "pageview");
              const nextEvent = newTab.waitForRequest(request => request.url() === "https://plausible.io/api/event");
              await newTab.getByRole("button", { name: "Try analytics event" }).click();
              assert.equal((await nextEvent).postDataJSON().name, "Recipe Search");
              await page.getByRole("button", { name: "Try analytics event" }).click();
              await page.evaluate(() => navigator.locks.request("recipavo-analytics-decisions", () => {}));
              assert.equal(await attempts[0].evaluate(read => read()), 0, "the other document stays denied");
              assert.equal(await attempts[1].evaluate(read => read()), 2);
              const renewed = await newTab.evaluate(() => localStorage.getItem("recipavo-analytics-choice-v2"));
              assert.notEqual(renewed, storedDenial);
              assert.match(renewed ?? "", /^v3-plausible:\d+$/);
              await Promise.all(attempts.map(handle => handle.dispose()));
            }
          }
        } finally {
          await context.close();
        }
      }
    }
  } finally {
    await browser.close();
  }
});
