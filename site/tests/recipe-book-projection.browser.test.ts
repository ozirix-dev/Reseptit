import assert from "node:assert/strict";
import { randomInt, randomUUID } from "node:crypto";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { build } from "vite";
import type { BrowserContext, Locator, Page } from "playwright";
import type { Proposal } from "../src/features/recipe-book/recipe-book-client";
import { launchBrowser } from "./launch-browser";

interface RetryFrameWindow extends Window {
  __bookRetryFrames?: { count(): number; release(): Promise<number> };
}

// Render the real dialog and client without enabling the site's private pilot.
// These controlled HTTP fixtures prove visible behavior and contract failures;
// the separate disposable Supabase test proves actual Auth/RLS/SQL behavior.
test("recipe book projection: real component with controlled Auth and RPC responses", async t => {
  const site = fileURLToPath(new URL("../", import.meta.url));
  const base = "http://127.0.0.1:4179";
  const entry = "virtual:recipe-book-projection-fixture.tsx";
  const resolved = "\0" + entry;
  const fixtureSource = `import React from "react";
import { createRoot } from "react-dom/client";
import RecipeBookDialog from "@/features/recipe-book/RecipeBookDialog";
import "@/styles.css";
const root = createRoot(document.getElementById("root"));
root.render(<RecipeBookDialog locale="fi" config={{url:location.origin+"/__book_test_api__",key:crypto.randomUUID()}} onClose={()=>root.unmount()} />);`;
  // Match the established navigation fixture: finish bundling the real dialog
  // and CSS before opening a page. No cold dev-optimizer reload can race login.
  const result = await build({
    root: site, configFile: false, envFile: false, logLevel: "error",
    plugins: [react(), {
      name: "recipe-book-projection-fixture",
      resolveId(id) { if (id === entry) return resolved; },
      load(id) { if (id === resolved) return fixtureSource; },
    }],
    resolve: { alias: { "@": path.resolve(site, "src") } },
    define: { __RECIPE_SITE_TARGET__: JSON.stringify({ basePath: "/", baseUrl: base, noIndex: true, production: false }) },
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
    '</head><body><div id="root"></div><script type="module" src="' + script + '"></script></body></html>';
  const browser = await launchBrowser();
  try {

    async function fixture(context: BrowserContext) {
      const proposals: Proposal[] = Array.from({ length: 3 }, (_, index) => ({
        id: randomUUID(), recipeId: randomUUID(), revision: 1,
        status: index === 2 ? "checking" : "review_pending", publicMatches: [],
      }));
      const recipes = proposals.map((proposal, index) => ({ id: proposal.recipeId, revision: 1, title: "Synteettinen ehdotus " + (index + 1) }));
      const state = { legacyList: false, legacyPage: false, legacyCheck: false, legacyWrite: false };
      const errors: string[] = [], writes: string[] = [];
      const proposalPages: boolean[] = [];
      const receipts = new Map<string, { id: string; revision: number; status: string }>();
      const cursor = { kind: "proposals", at: "2026-12-12T00:00:00Z", id: proposals[0].id };
      const legacy = { ...proposals[1], status: "clarification_needed",
        publicMatches: [{ title: "Legacy comparison must stay hidden", path: "/fi/leivat/legacy/" }] };
      const session = randomUUID();
      await context.route("**/*", async route => {
        const request = route.request(), target = new URL(request.url());
        if (target.origin !== base) { errors.push("External request blocked"); await route.abort(); return; }
        if (request.method() === "GET") {
          if (target.pathname === "/") { await route.fulfill({ contentType: "text/html", body: html }); return; }
          const file = files.get(target.pathname);
          if (file) { await route.fulfill(file); return; }
          errors.push("Unexpected fixture asset: " + target.pathname);
          await route.abort(); return;
        }
        const body = request.postDataJSON() as Record<string, unknown>;
        const json = (value: unknown) => route.fulfill({ status: 200, contentType: "application/json",
          headers: { "Cache-Control": "private, no-store" }, body: JSON.stringify(value) });
        if (target.pathname === "/__book_test_api__/auth/v1/otp") { await json({}); return; }
        if (target.pathname === "/__book_test_api__/auth/v1/verify") { await json({ access_token: session }); return; }
        if (target.pathname === "/__book_test_api__/rest/v1/rpc/recipe_book_read") {
          await json(state.legacyList ? { recipes, proposals: [legacy], isEditor: false }
            : { recipes, proposals: [proposals[0], proposals[2]], isEditor: false, projectionVersion: 1 });
          return;
        }
        if (target.pathname === "/__book_test_api__/rest/v1/rpc/recipe_book_cursor_page") {
          if (body.kind === "recipes") { await json({ items: recipes, nextCursor: null, projectionVersion: 1 }); return; }
          if (body.kind === "proposals") {
            proposalPages.push(Boolean(body.after_cursor));
            await json(body.after_cursor
              ? state.legacyPage ? { items: [legacy], nextCursor: null }
                : { items: [proposals[1]], nextCursor: null, projectionVersion: 1 }
              : { items: [proposals[0], proposals[2]], nextCursor: cursor, projectionVersion: 1 });
            return;
          }
        }
        if (target.pathname === "/api/recipe-book-check" && body.id === proposals[2].id) {
          if (state.legacyCheck) await json({ status: "owner_review_pending" });
          else { proposals[2].status = "review_pending"; await json({ status: "review_pending", projectionVersion: 1 }); }
          return;
        }
        if (target.pathname === "/__book_test_api__/rest/v1/rpc/recipe_book_write" &&
            body.action === "withdraw" && typeof body.request_id === "string") {
          const proposal = proposals.find(item => item.id === body.target);
          if (proposal) {
            writes.push(body.request_id);
            let receipt = receipts.get(body.request_id);
            if (!receipt) {
              proposal.status = "withdrawn";
              receipt = { id: proposal.id, revision: 1, status: "withdrawn" };
              receipts.set(body.request_id, receipt);
            }
            await json(state.legacyWrite ? receipt : { ...receipt, projectionVersion: 1 });
            return;
          }
        }
        errors.push("Unexpected fixture request: " + target.pathname);
        await route.fulfill({ status: 500, body: "" });
      });
      const page = await context.newPage();
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(base + "/");
      const dialog = page.getByRole("dialog", { name: "Oma reseptikirja" });
      await dialog.waitFor({ state: "visible" });
      async function login() {
        await dialog.getByLabel("Sähköposti").fill(randomUUID() + "@example.test");
        await dialog.getByRole("button", { name: "Lähetä kertakoodi" }).click();
        await dialog.getByLabel("Kertakoodi").fill(String(randomInt(100000, 1000000)));
        await dialog.getByRole("button", { name: "Kirjaudu", exact: true }).click();
        await dialog.getByRole("button", { name: "Päivitä lista" }).waitFor();
      }
      const row = (index: number) => dialog.locator('[data-book-page-row="proposals"]')
        .filter({ has: page.getByRole("button", { name: new RegExp(proposals[index].id) }) });
      return { page, dialog, login, row, state, proposals, errors, writes, proposalPages };
    }
    async function safeView(row: Locator) {
      await row.filter({ hasText: "Vastaanotettu käsiteltäväksi" }).waitFor();
      const text = await row.innerText();
      assert.doesNotMatch(text, /Hyväksytty|Toimituksen arvioitavana|tarvitsee tarkennusta|Samankaltainen resepti löytyi/);
      const view = { received: text.includes("Vastaanotettu käsiteltäväksi"),
        links: await row.getByRole("link").count(), retries: await row.getByRole("button", { name: /Yritä tarkistusta/ }).count(),
        withdraw: await row.getByRole("button", { name: /Peru ehdotus/ }).count() };
      assert.deepEqual(view, { received: true, links: 0, retries: 0, withdraw: 1 });
      return view;
    }
    async function loadMore(page: Page, dialog: Locator) {
      await dialog.getByRole("button", { name: "Näytä lisää ehdotuksia" }).focus();
      await page.keyboard.press("Enter");
    }
    async function focusedProposal(page: Page, id: string) {
      await page.waitForFunction(proposalId => document.activeElement?.matches('[data-book-page-row="proposals"]') &&
        !!document.activeElement.querySelector('button[aria-label*="' + proposalId + '"]'), id);
    }

    async function retryWithHeldFrames(retry: Locator) {
      // Hold only this fixture's retry completion frames. Replay every callback,
      // without selecting one by its source, after the next focus choice is set.
      await retry.evaluate(button => {
        const view = window as RetryFrameWindow;
        if (view.__bookRetryFrames) throw new Error("Retry frame gate is already active");
        const request = view.requestAnimationFrame;
        const cancel = view.cancelAnimationFrame;
        const pending = new Map<number, FrameRequestCallback>();
        let nextId = 0;
        view.requestAnimationFrame = callback => {
          const id = --nextId;
          pending.set(id, callback);
          return id;
        };
        view.cancelAnimationFrame = id => {
          if (!pending.delete(id)) cancel.call(view, id);
        };
        view.__bookRetryFrames = {
          count() { return pending.size; },
          release() {
            view.requestAnimationFrame = request;
            view.cancelAnimationFrame = cancel;
            const callbacks = [...pending.values()];
            pending.clear();
            delete view.__bookRetryFrames;
            return new Promise<number>((resolve, reject) => request.call(view, timestamp => {
              try { for (const callback of callbacks) callback(timestamp); }
              catch (error) { reject(error); return; }
              request.call(view, () => resolve(callbacks.length));
            }));
          },
        };
        // A synchronous activation avoids requiring an animation frame for
        // Playwright's click-stability check while that frame is held here.
        (button as HTMLButtonElement).click();
      });
    }

    async function releaseRetryFrames(page: Page) {
      return page.evaluate(() => (window as RetryFrameWindow).__bookRetryFrames?.release() ?? 0);
    }

    await t.test("equal visible labels and actions survive refresh, cursor paging, check retry and reload", async () => {
      const context = await browser.newContext({ viewport: { width: 320, height: 800 }, serviceWorkers: "block" });
      try {
        const f = await fixture(context);
        await f.login();
        const baseline = await safeView(f.row(0));
        await loadMore(f.page, f.dialog);
        assert.deepEqual(await safeView(f.row(1)), baseline);
        await focusedProposal(f.page, f.proposals[1].id);
        for (const width of [320, 1280]) {
          await f.page.setViewportSize({ width, height: 800 });
          assert.equal(await f.dialog.evaluate(node => node.scrollWidth <= node.clientWidth + 1), true, "Dialog reflows at " + width);
          assert.equal(await f.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        }
        await f.dialog.getByRole("button", { name: "Päivitä lista" }).click();
        await f.dialog.getByRole("status").filter({ hasText: "Lista päivitettiin." }).waitFor();
        await loadMore(f.page, f.dialog);
        assert.deepEqual(await safeView(f.row(1)), baseline);
        const retry = f.row(2).getByRole("button", { name: /Yritä tarkistusta uudelleen/ });
        await retry.focus();
        await f.page.keyboard.press("Enter");
        await f.dialog.getByRole("status").filter({ hasText: "Vastaanotettu käsiteltäväksi" }).waitFor();
        assert.deepEqual(await safeView(f.row(2)), baseline);
        await focusedProposal(f.page, f.proposals[2].id);
        await f.page.reload();
        await f.login();
        assert.deepEqual(await safeView(f.row(0)), baseline);
        await loadMore(f.page, f.dialog);
        assert.deepEqual(await safeView(f.row(1)), baseline);
        assert.deepEqual(f.errors, []);
      } finally { await context.close(); }
    });

    await t.test("old list/page/check replies stay hidden and an unconfirmed write retains its retry id", async () => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
      try {
        const f = await fixture(context);
        await f.login();
        await safeView(f.row(0));
        f.state.legacyPage = true;
        await loadMore(f.page, f.dialog);
        await f.dialog.getByRole("status").filter({ hasText: "Toiminto ei valmistunut." }).waitFor();
        assert.equal(await f.row(1).count(), 0);
        assert.equal(await f.dialog.getByText("Legacy comparison must stay hidden").count(), 0);
        await safeView(f.row(0));
        f.state.legacyPage = false;
        await loadMore(f.page, f.dialog);
        await safeView(f.row(1));
        f.state.legacyCheck = true;
        await f.row(2).getByRole("button", { name: /Yritä tarkistusta uudelleen/ }).click();
        await f.dialog.getByRole("status").filter({ hasText: "Toiminto ei valmistunut." }).waitFor();
        assert.equal(await f.row(2).getByRole("button", { name: /Yritä tarkistusta uudelleen/ }).count(), 1);
        assert.equal(await f.dialog.getByText("Toimituksen arvioitavana", { exact: false }).count(), 0);
        f.state.legacyList = true;
        await f.dialog.getByRole("button", { name: "Päivitä lista" }).click();
        await f.dialog.getByRole("status").filter({ hasText: "Toiminto ei valmistunut." }).waitFor();
        await safeView(f.row(1));
        await f.page.reload();
        await f.login();
        await f.dialog.getByRole("status").filter({ hasText: "Toiminto ei valmistunut." }).waitFor();
        assert.equal(await f.dialog.locator('[data-book-page-row="proposals"]').count(), 0);
        assert.equal(await f.dialog.getByText("Legacy comparison must stay hidden").count(), 0);
        f.state.legacyList = false;
        await f.dialog.getByRole("button", { name: "Päivitä lista" }).click();
        await f.dialog.getByRole("status").filter({ hasText: "Lista päivitettiin." }).waitFor();
        await loadMore(f.page, f.dialog);
        await safeView(f.row(1));
        f.state.legacyWrite = true;
        await f.row(1).getByRole("button", { name: /Peru ehdotus/ }).click();
        const retryWrite = f.dialog.getByRole("button", { name: "Yritä samaa kirjoitusta uudelleen" });
        await retryWrite.waitFor();
        await f.dialog.getByRole("status").filter({ hasText: "Kirjoituksen tulos jäi epäselväksi." }).waitFor();
        assert.equal(await f.dialog.getByRole("button", { name: "Luo oma resepti" }).isDisabled(), true);
        await f.page.waitForFunction(() => document.activeElement?.textContent === "Yritä samaa kirjoitusta uudelleen");
        f.state.legacyWrite = false;
        await retryWrite.click();
        await f.dialog.getByRole("status").filter({ hasText: "Ehdotus peruttiin." }).waitFor();
        assert.equal(await retryWrite.count(), 0);
        assert.equal(f.writes.length, 2);
        assert.equal(f.writes[0], f.writes[1], "Receipt retry must reuse the original request id");
        await loadMore(f.page, f.dialog);
        await f.dialog.locator('[data-book-page-row="proposals"]').filter({ hasText: "Synteettinen ehdotus 2" }).filter({ hasText: "Peruttu" }).waitFor();
        assert.equal(await f.dialog.getByText("Legacy comparison must stay hidden").count(), 0);
        assert.deepEqual(f.errors, []);
      } finally { await context.close(); }
    });

    for (const outcome of ["confirmed", "unconfirmed"] as const) for (const moved of [false, true]) {
      await t.test(`write retry focus: ${outcome}, ${moved ? "later user choice" : "normal return"}`, async () => {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
        let page: Page | undefined;
        try {
          const f = await fixture(context);
          page = f.page;
          await f.login();
          await safeView(f.row(0));
          await loadMore(f.page, f.dialog);
          await safeView(f.row(1));
          f.state.legacyWrite = true;
          await f.row(1).getByRole("button", { name: /Peru ehdotus/ }).click();
          const retry = f.dialog.getByRole("button", { name: "Yritä samaa kirjoitusta uudelleen" });
          const status = f.dialog.getByRole("status");
          await status.filter({ hasText: "Kirjoituksen tulos jäi epäselväksi." }).waitFor();
          await retry.and(f.page.locator(":focus")).waitFor();
          assert.equal(await retry.isEnabled(), true);

          f.state.legacyWrite = outcome === "unconfirmed";
          await retryWithHeldFrames(retry);
          await status.filter({ hasText: outcome === "confirmed"
            ? "Ehdotus peruttiin." : "Kirjoituksen tulos jäi epäselväksi." }).waitFor();
          // The gate intentionally holds rAF, so observe its queue without
          // using Playwright's default animation-frame polling.
          await f.page.waitForFunction(() => ((window as RetryFrameWindow).__bookRetryFrames?.count() ?? 0) > 0,
            undefined, { polling: 10 });
          assert.equal(f.writes.length, 2);
          assert.equal(f.writes[0], f.writes[1], "Focus handling must preserve the unresolved write id");
          const laterTarget = f.dialog.getByRole("button", { name: outcome === "confirmed"
            ? "Näytä lisää ehdotuksia" : "Päivitä lista", exact: true });
          if (moved) await laterTarget.focus();
          assert.ok(await releaseRetryFrames(f.page) > 0, "The deferred callbacks actually ran");
          const expected = moved ? laterTarget : outcome === "confirmed"
            ? f.dialog.getByLabel("Nimi", { exact: true }) : retry;
          const active = await f.page.evaluate(() => ({
            tag: document.activeElement?.tagName, id: document.activeElement?.id,
            pageMore: document.activeElement?.getAttribute("data-book-page-more"),
          }));
          assert.equal(await expected.evaluate(node => node === document.activeElement), true,
            `${outcome}: ${moved ? "preserve the later focus choice" : "restore useful focus"}; ${JSON.stringify(active)}`);
          if (outcome === "confirmed") {
            assert.equal(await retry.count(), 0);
            if (!moved) await laterTarget.focus();
            const pagesBeforeEnter = f.proposalPages.length;
            await f.page.keyboard.press("Enter");
            await f.dialog.locator('[data-book-page-row="proposals"]').filter({ hasText: "Synteettinen ehdotus 2" })
              .filter({ hasText: "Peruttu" }).waitFor();
            assert.equal(f.proposalPages.length, pagesBeforeEnter + 1, "Enter requests exactly one cursor page");
            assert.equal(f.proposalPages.at(-1), true);
          } else {
            assert.equal(await retry.isEnabled(), true);
            assert.equal(await f.dialog.getByRole("button", { name: "Luo oma resepti" }).isDisabled(), true);
          }
          assert.equal(await f.dialog.getByText("Legacy comparison must stay hidden").count(), 0);
          assert.deepEqual(f.errors, []);
        } finally {
          try { if (page) await releaseRetryFrames(page); }
          finally { await context.close(); }
        }
      });
    }
  } finally {
    await browser.close();
  }
});
