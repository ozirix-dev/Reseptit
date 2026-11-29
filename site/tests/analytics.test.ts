import assert from "node:assert/strict";
import test from "node:test";

test("Plausible sends only permitted production events after current consent", async (t) => {
  const origin = "https://www.recipavo.com";
  let pageOrigin = origin;
  let canonical = origin + "/?q=private-search#private-fragment";
  const stored = new Map<string, string>();
  const oldKey = "recipavo-analytics-choice";
  const currentKey = "recipavo-analytics-choice-v2";
  let storageFails = false;
  let writesFail = false;
  let cookieWritesFail = false;
  let cookie = "";
  const sends: { url: unknown; init: RequestInit | undefined }[] = [];
  const storage = {
    getItem: (key: string) => { if (storageFails) throw Error("storage denied"); return stored.get(key) ?? null; },
    setItem: (key: string, value: string) => { if (storageFails || writesFail) throw Error("storage denied"); stored.set(key, value); },
    removeItem: (key: string) => { if (storageFails || writesFail) throw Error("storage denied"); stored.delete(key); },
  };
  const values = {
    window: Object.assign(new EventTarget(), { location: { get origin() { return pageOrigin; } }, localStorage: storage }),
    document: {
      get cookie() { return cookie; },
      set cookie(value: string) { if (cookieWritesFail) throw Error("cookie denied"); cookie = value.split(";")[0]; },
      referrer: "https://www.google.com/search?q=private-referrer#private-fragment",
      querySelector: () => ({ href: canonical }),
    },
    fetch: async (url: unknown, init?: RequestInit) => { sends.push({ url, init }); return new Response(); },
  };
  for (const [key, value] of Object.entries(values)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => { if (old) Object.defineProperty(globalThis, key, old); else Reflect.deleteProperty(globalThis, key); });
  }
  const oldTarget = process.env.RECIPAVO_BUILD_TARGET;
  const oldPreview = process.env.RECIPAVO_PREVIEW_ORIGIN;
  process.env.RECIPAVO_BUILD_TARGET = "production";
  delete process.env.RECIPAVO_PREVIEW_ORIGIN;
  t.after(() => {
    if (oldTarget === undefined) delete process.env.RECIPAVO_BUILD_TARGET;
    else process.env.RECIPAVO_BUILD_TARGET = oldTarget;
    if (oldPreview !== undefined) process.env.RECIPAVO_PREVIEW_ORIGIN = oldPreview;
  });
  const analytics = await import("../src/features/privacy/analytics");
  const { track, trackPageview, setAnalyticsChoice, getAnalyticsChoice } = analytics;
  stored.set(oldKey, `granted:${Date.now() + 60_000}`);
  track("Recipe Search");
  assert.equal(getAnalyticsChoice(), null);
  assert.equal(trackPageview(null), null);
  setAnalyticsChoice("denied");
  track("Recipe Search");
  assert.equal(sends.length, 0);

  setAnalyticsChoice("granted");
  const current = trackPageview(null);
  assert.equal(current, origin + "/");
  trackPageview(current);
  track("Recipe Search");
  track("unapproved" as Parameters<typeof track>[0]);
  assert.equal(sends.length, 2);
  assert.deepEqual(sends.map(({ url, init }) => ({
    url, credentials: init?.credentials, referrerPolicy: init?.referrerPolicy,
    payload: JSON.parse(String(init?.body)),
  })), [
    { url: "https://plausible.io/api/event", credentials: "omit", referrerPolicy: "no-referrer",
      payload: { domain: "recipavo.com", name: "pageview", url: origin + "/", referrer: "https://google.com/" } },
    { url: "https://plausible.io/api/event", credentials: "omit", referrerPolicy: "no-referrer",
      payload: { domain: "recipavo.com", name: "Recipe Search", url: origin + "/" } },
  ]);

  for (const excluded of [origin + "/tietosuoja/", "https://example.org/"]) {
    canonical = excluded;
    assert.equal(trackPageview(null), null);
    track("Recipe Search");
  }
  canonical = origin + "/";
  pageOrigin = "https://recipavo-preview.pages.dev";
  track("Recipe Search");
  pageOrigin = origin;
  setAnalyticsChoice("denied");
  track("Recipe Search");


  stored.set(currentKey, "denied:1");
  const loadDocument = async (name: string) =>
    import(new URL("../src/features/privacy/analytics.ts?document=" + name, import.meta.url).href) as Promise<typeof analytics>;

  const expired = await loadDocument("expired-denial");
  assert.equal(expired.getAnalyticsChoice(), null);

  // Both durable writes fail after an explicit grant, leaving a valid
  // record produced by a previous app version readable in later documents.
  const stale = "granted:" + (Date.now() + 60_000);
  stored.set(currentKey, stale);
  assert.equal(setAnalyticsChoice("granted"), true);
  assert.equal(stored.get(currentKey), stale);
  track("Recipe Search");
  const beforeWithdrawal = sends.length;
  writesFail = true;
  cookieWritesFail = true;
  assert.equal(setAnalyticsChoice("denied"), false);
  assert.equal(getAnalyticsChoice(), "denied");
  track("Recipe Search");
  assert.equal(trackPageview(null), null);
  assert.equal(stored.get(currentKey), stale);
  assert.equal(cookie, "");

  const newTab = await loadDocument("new-tab");
  assert.equal(newTab.getAnalyticsChoice(), null);
  assert.equal(newTab.trackPageview(null), null);
  newTab.track("Recipe Search");

  // Reload after browser writes recover must still ignore the stale grant.
  writesFail = false;
  cookieWritesFail = false;
  const reload = await loadDocument("reload");
  assert.equal(reload.getAnalyticsChoice(), null);
  assert.equal(reload.trackPageview(null), null);
  reload.track("Recipe Search");
  assert.equal(sends.length, beforeWithdrawal);

  assert.equal(reload.setAnalyticsChoice("granted"), true);
  reload.track("Recipe Search");
  assert.equal(sends.length, beforeWithdrawal + 1);
  window.dispatchEvent(new Event("pagehide"));
  reload.track("Recipe Search");
  assert.equal(sends.length, beforeWithdrawal + 1, "a restored document cannot resume its previous grant");

  // A functioning denial fallback still suppresses the prompt on later loads.
  writesFail = true;
  assert.equal(reload.setAnalyticsChoice("denied"), true);
  assert.equal(cookie, "__Host-recipavo-analytics-withdrawn=1");
  const fallback = await loadDocument("cookie-denial");
  assert.equal(fallback.getAnalyticsChoice(), "denied");
  assert.equal(fallback.trackPageview(null), null);

  writesFail = false;
  assert.equal(reload.setAnalyticsChoice("denied"), true);
  cookie = "";
  const persisted = await loadDocument("storage-denial");
  assert.equal(persisted.getAnalyticsChoice(), "denied");
  assert.equal(persisted.trackPageview(null), null);
  assert.equal(sends.length, beforeWithdrawal + 1);
});
