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
  let cookie = "";
  const sends: { url: unknown; init: RequestInit | undefined }[] = [];
  const storage = {
    getItem: (key: string) => { if (storageFails) throw Error("storage denied"); return stored.get(key) ?? null; },
    setItem: (key: string, value: string) => { if (storageFails || writesFail) throw Error("storage denied"); stored.set(key, value); },
    removeItem: (key: string) => { if (storageFails || writesFail) throw Error("storage denied"); stored.delete(key); },
  };
  const values = {
    window: { location: { get origin() { return pageOrigin; } }, localStorage: storage, dispatchEvent() {} },
    document: {
      get cookie() { return cookie; },
      set cookie(value: string) { cookie = value.includes("Max-Age=0;") ? "" : value.split(";")[0]; },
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
  for (const value of ["granted:1", "granted:Infinity", `granted:${Date.now() + 60_000}:invalid`]) {
    stored.set(currentKey, value);
    assert.equal(getAnalyticsChoice(), null);
    track("Recipe Search");
  }
  storageFails = true;
  assert.equal(getAnalyticsChoice(), null);
  setAnalyticsChoice("granted");
  track("Recipe Search");
  assert.equal(trackPageview(null), null);
  assert.equal(getAnalyticsChoice(), "denied");
  setAnalyticsChoice("denied");
  track("Recipe Search");
  assert.equal(sends.length, 2);
  assert.equal(stored.get(currentKey)?.endsWith(":invalid"), true);

  storageFails = false;
  setAnalyticsChoice("granted");
  track("Recipe Search");
  assert.equal(sends.length, 3);
  writesFail = true;
  assert.equal(setAnalyticsChoice("denied"), true);
  assert.match(stored.get(currentKey) ?? "", /^granted:\d+$/);
  assert.equal(cookie, "__Host-recipavo-analytics-withdrawn=1");
  track("Recipe Search");
  assert.equal(sends.length, 3);
  assert.equal(getAnalyticsChoice(), "denied");

  writesFail = false;
  assert.equal(setAnalyticsChoice("granted"), true);
  assert.equal(cookie, "");
  assert.equal(getAnalyticsChoice(), "granted");
});
