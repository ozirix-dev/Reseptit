import { resolveSiteTarget, siteTarget } from "../src/content/site-target";
import { privacyCopy } from "../src/features/privacy/privacy-copy";
import { build, createServer } from "vite";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { RouterProvider } from "react-router-dom";
import react from "@vitejs/plugin-react";
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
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
            const buttons = await page.locator(".serving-control button:not(.serving-control__reset)").evaluateAll(nodes => nodes.map(node => {
              const { width, height, y } = node.getBoundingClientRect();
              return { width, height, y };
            }));
            assert.equal(buttons.length, 2, `${route} ${width}: serving step controls`);
            assert.ok(buttons.every(box => box.width >= 44 && box.height >= 44), `${route} ${width}: 44px step buttons`);
            assert.ok(Math.abs(buttons[0]!.y - buttons[1]!.y) <= 1, `${route} ${width}: step buttons on one row`);
            const reset = await page.locator(".serving-control__reset").evaluate(node => {
              const { width, height } = node.getBoundingClientRect();
              return { width, height };
            });
            assert.ok(reset.width >= 44 && reset.height >= 44, `${route} ${width}: 44px reset button`);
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

// Bundle the real production entry even when CI prerenders a preview.
// Only the local, prerendered pages and their static resources can be read.
test("production pages send no browser analytics for any previous choice", async t => {
  const production = resolveSiteTarget(undefined, "production");
  const config = {
    configFile: false, logLevel: "error",
    define: {
      __RECIPE_SITE_TARGET__: JSON.stringify(production),
      "import.meta.env.VITE_RECIPAVO_CF_BEACON_TOKEN": JSON.stringify("a".repeat(32)),
    },
    resolve: { alias: { "@": path.resolve("src") } },
  } as const;
  const result = await build({
    ...config, plugins: [react()],
    build: { write: false, rollupOptions: { input: { index: path.resolve("src/main.tsx") } } },
  });
  const scripts = new Map<string, string>();
  let entry = "";
  for (const part of Array.isArray(result) ? result : [result]) {
    assert.ok("output" in part);
    for (const asset of part.output) {
      if (asset.type !== "chunk") continue;
      assert.doesNotMatch(asset.code, /plausible\.io\/api\/event|cloudflareinsights\.com|recipavo-analytics-|\/cdn-cgi\/rum/);
      scripts.set("/" + asset.fileName, asset.code);
      if (asset.isEntry) entry = "/" + asset.fileName;
    }
  }
  assert.match(entry, /^\/assets\/index-[\w-]+\.js$/);
  const dist = path.resolve("dist");
  const recipe = siteContent.recipes.find(item => item.locale === "en")!;
  const documents = new Map<string, string>();
  // Preview and production render different headers and footers. Use the same
  // production target for the initial React tree and the hydrating client.
  const vite = await createServer({
    ...config, plugins: [react()], appType: "custom",
    server: { middlewareMode: true, hmr: false, watch: null, ws: false },
  });
  try {
    const { createStaticRouter } = await vite.ssrLoadModule("/src/router.tsx");
    for (const pathname of ["/", recipe.routePath]) {
      const html = (await readFile(path.join(dist, pathname, "index.html"), "utf8"))
        .replaceAll(siteTarget.baseUrl + "/kuvat/", production.baseUrl + "/kuvat/")
        .replace(/(data-entry|src)="\/assets\/index-[\w-]+\.js"/, '$1="' + entry + '"');
      assert.ok(html.includes('"' + entry + '"'));
      const data = html.match(/<script id="page-content" type="application\/json">(.+?)<\/script>/s);
      assert.ok(data);
      const router = await createStaticRouter(pathname, JSON.parse(data[1]));
      const markup = renderToString(createElement(RouterProvider, { router }));
      assert.ok(html.includes('<div id="root">'));
      documents.set(pathname, siteTarget.production ? html :
        html.replace(/<div id="root">.*<\/div>/s, () => '<div id="root">' + markup + '</div>'));
    }
  } finally { await vite.close(); }
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const key = "recipavo-analytics-choice-v2";
  for (const mode of ["fresh", "granted", "denied", "blocked"]) {
    const record = mode === "granted" || mode === "denied" ? mode + ":" + (Date.now() + 86400000) : null;
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [{ origin: production.baseUrl, localStorage: record ? [{ name: key, value: record }] : [] }] },
      viewport: { width: mode === "fresh" ? 1366 : 360, height: 800 }, serviceWorkers: "block",
    });
    try {
      const unexpected: string[] = [];
      const errors: string[] = [];
      context.on("page", page => {
        page.on("pageerror", err => errors.push(err.message));
        page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
      });
      // Pass plain JS so tsx cannot inject a Node-only helper into the browser.
      if (mode === "blocked") await context.addInitScript({ content: `(() => {
        const denied = () => { throw new DOMException("Blocked", "SecurityError"); };
        Object.defineProperty(window, "localStorage", { get: denied });
        Object.defineProperty(window, "indexedDB", { get: denied });
        Object.defineProperty(document, "cookie", { get: denied, set: denied });
      })();` });
      if (mode === "denied") await context.addCookies([{
        name: "__Host-recipavo-analytics-withdrawn", value: "1", url: production.baseUrl + "/", secure: true,
      }]);
      const cookiesBefore = await context.cookies();
      await context.route("**/*", async route => {
        const request = route.request();
        const url = new URL(request.url());
        const file = path.resolve(dist, "." + decodeURIComponent(url.pathname));
        if (url.origin !== production.baseUrl || request.method() !== "GET" || url.pathname.startsWith("/cdn-cgi/") ||
            (file !== dist && !file.startsWith(dist + path.sep))) {
          unexpected.push(request.method() + " " + url.hostname);
          return route.abort();
        }
        if (request.resourceType() === "document") {
          const body = documents.get(url.pathname);
          if (!body) { unexpected.push("unexpected document"); return route.abort(); }
          return route.fulfill({ contentType: "text/html", body });
        }
        if (url.pathname.startsWith("/data/") && url.pathname.endsWith(".json")) {
          const json = await readFile(file, "utf8");
          return route.fulfill({ contentType: "application/json", body: json.replaceAll(siteTarget.baseUrl + "/kuvat/", production.baseUrl + "/kuvat/") });
        }
        const js = scripts.get(url.pathname);
        if (js) return route.fulfill({ contentType: "text/javascript", body: js });
        if (!/^\/(?:assets|data|kuvat)\//.test(url.pathname) && url.pathname !== "/favicon.svg") {
          unexpected.push("unexpected " + request.resourceType());
          return route.abort();
        }
        return route.fulfill({ path: file });
      });
      const page = await context.newPage();
      await page.goto(production.baseUrl + "/");
      const search = page.getByRole("searchbox");
      await search.waitFor();
      await search.fill("synthetic-query");
      await page.locator("#recipe-category").selectOption({ index: 1 });
      await page.reload({ waitUntil: "networkidle" });
      await search.waitFor();
      assert.equal(await page.locator(".analytics-prompt, .privacy-choice").count(), 0);
      await page.locator("footer").getByRole("link", { name: privacyCopy.fi.title }).press("Enter");
      await page.getByRole("heading", { name: privacyCopy.fi.title }).waitFor();
      await page.goBack();
      await search.waitFor();
      await page.goForward();
      await page.getByText(privacyCopy.fi.traffic).waitFor();
      const tab = await context.newPage();
      await tab.goto(production.baseUrl + recipe.routePath);
      await tab.locator(".serving-control button:not(.serving-control__reset)").last().click();
      await tab.waitForLoadState("networkidle");
      for (const current of [page, tab]) {
        assert.equal(await current.locator(".analytics-prompt, .privacy-choice").count(), 0);
        if (mode === "blocked") {
          for (const expression of ["localStorage", "indexedDB", "document.cookie"]) {
            await assert.rejects(current.evaluate(expression), /SecurityError: Blocked/);
          }
        } else {
          assert.equal(await current.evaluate(key => localStorage.getItem(key), key), record);
          assert.deepEqual(await current.evaluate(async () => (await indexedDB.databases()).map(db => db.name)), []);
        }
      }
      assert.deepEqual(await context.cookies(), cookiesBefore);
      assert.deepEqual(unexpected, [], mode);
      assert.deepEqual(errors, [], mode);
    } finally { await context.close(); }
  }
});
