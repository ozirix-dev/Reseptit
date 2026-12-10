import assert from "node:assert/strict";
import test from "node:test";
import { cloudflareBeaconToken, minimizeBeaconPayload } from "../src/features/privacy/cloudflare-beacon";

const origin = "https://www.recipavo.com";
const token = "0123456789abcdef0123456789abcdef";

test("Cloudflare beacon token must be a 32-character hex site token", () => {
  assert.equal(cloudflareBeaconToken(token), token);
  assert.equal(cloudflareBeaconToken(undefined), null);
  assert.equal(cloudflareBeaconToken(""), null);
  assert.equal(cloudflareBeaconToken(token.toUpperCase()), null);
  assert.equal(cloudflareBeaconToken(token + "0"), null);
  assert.equal(cloudflareBeaconToken('x", "spa": false, "y": "'), null);
});

test("Cloudflare beacon payload keeps only paths for site URLs and origins for others", () => {
  const body = JSON.stringify({
    location: origin + "/?q=private-search&diet=vegan#private-fragment",
    landingPath: origin + "/menemen/?utm_source=x",
    referrer: "https://www.google.com/search?q=private-referrer",
    nested: { urls: [origin + "/en/recipes/?q=secret", "not a url"] },
    timings: { loadEventEnd: 123 },
  });
  const minimized = JSON.parse(minimizeBeaconPayload(body, origin)!);
  assert.equal(minimized.location, origin + "/");
  assert.equal(minimized.landingPath, origin + "/menemen/");
  assert.equal(minimized.referrer, "https://www.google.com/");
  assert.deepEqual(minimized.nested.urls, [origin + "/en/recipes/", "not a url"]);
  assert.equal(minimized.timings.loadEventEnd, 123);
  assert.doesNotMatch(JSON.stringify(minimized), /private|secret|utm_|#/);
  assert.equal(minimizeBeaconPayload("not json", origin), null, "unparseable payload is dropped");
  assert.equal(minimizeBeaconPayload(new URLSearchParams("q=x"), origin), null, "non-text payload is dropped");
});

test("Cloudflare beacon payload normalizes relative and encoded URLs and drops unsafe reports", () => {
  const one = (fields: Record<string, unknown>) => {
    const result = minimizeBeaconPayload(JSON.stringify(fields), origin);
    return result === null ? null : JSON.parse(result);
  };
  assert.deepEqual(one({ landingPath: "/haku/?q=synthetic-secret" }), { landingPath: "/haku/" });
  assert.deepEqual(one({ path: "/haku/#synthetic-secret" }), { path: "/haku/" });
  assert.deepEqual(one({ location: "//www.recipavo.com/?q=synthetic-secret" }), { location: origin + "/" });
  assert.deepEqual(one({ location: encodeURIComponent(origin + "/?q=synthetic-secret") }), { location: origin + "/" });
  assert.deepEqual(one({ referrer: "//evil.example/path?q=synthetic-secret" }), { referrer: "https://evil.example/" });
  assert.deepEqual(one({ lcp: { element: "div#main > img.hero" }, nt: "navigate" }), { lcp: { element: "div#main > img.hero" }, nt: "navigate" },
    "selectors and plain values pass");
  for (const unsafe of [
    { referrer: "/tietosuoja/" },
    { landingPath: "/en/privacy" },
    { landingPath: encodeURIComponent("/sv/integritet/") },
    { location: origin + "/th/privacy/?x=1" },
    { location: encodeURIComponent(encodeURIComponent(origin + "/tietosuoja/")) },
    { search: "synthetic-secret" },
    { nested: { q: "synthetic-secret" } },
    { nested: { searchTerm: "synthetic-secret" } },
    { free: "page?q=synthetic-secret" },
    { free: "%E0%A4%A" },
  ]) {
    assert.equal(one(unsafe), null, JSON.stringify(unsafe));
  }
});

test("Cloudflare beacon loads only after a grant and sends only while the grant lock is held", async (t) => {
  const appended: { src: string; type: string; attrs: Map<string, string> }[] = [];
  const beacons: { url: string; data: unknown }[] = [];
  const fetches: unknown[] = [];
  const xhrSends: unknown[] = [];
  const location = { href: origin + "/", pathname: "/" };
  class FakeXhr { open(_method: string, _url: string) {} send(data?: unknown) { xhrSends.push(data); } }
  const values = {
    navigator: { sendBeacon: (url: string, data?: unknown) => { beacons.push({ url: String(url), data }); return true; } },
    window: { location, XMLHttpRequest: FakeXhr, fetch: async (input: unknown) => { fetches.push(input); return new Response(); } },
    document: {
      createElement: () => {
        const attrs = new Map<string, string>();
        return { src: "", type: "", referrerPolicy: "", attrs, setAttribute: (key: string, value: string) => attrs.set(key, value) };
      },
      head: { appendChild: (element: { src: string; type: string; attrs: Map<string, string> }) => appended.push(element) },
    },
  };
  for (const [key, value] of Object.entries(values)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => { if (old) Object.defineProperty(globalThis, key, old); else Reflect.deleteProperty(globalThis, key); });
  }
  const { startCloudflareBeacon } = await import("../src/features/privacy/cloudflare-beacon");
  let granted = false;
  let lockHeld = true;
  let grantId = {};
  let lockWait = Promise.resolve();
  let lockError: Error | undefined;
  const pauseLock = () => {
    let resume!: () => void;
    lockWait = new Promise<void>(resolve => { resume = resolve; });
    return resume;
  };
  const grant = {
    granted: () => granted,
    current: () => granted ? grantId : undefined,
    whenGrantHeld: (action: () => void, expected: object | undefined) => {
      if (lockError) throw lockError;
      return lockWait.then(() => {
        if (!granted || !lockHeld || expected !== grantId) return false;
        action();
        return true;
      });
    },
  };
  const flush = () => new Promise(resolve => setTimeout(resolve, 10));

  assert.equal(await startCloudflareBeacon(grant, origin, token), false, "no beacon before consent");
  assert.equal(await startCloudflareBeacon({ ...grant, granted: () => true }, origin, null), false, "no beacon without a configured token");
  granted = true;
  location.pathname = "/tietosuoja/";
  assert.equal(await startCloudflareBeacon(grant, origin, token), false, "no beacon on a privacy page");
  location.pathname = "/";

  const resumeAfterWithdrawal = pauseLock();
  const withdrawnStart = startCloudflareBeacon(grant, origin, token);
  assert.equal(appended.length, 0, "the script waits for a verified grant");
  lockHeld = false;
  resumeAfterWithdrawal();
  assert.equal(await withdrawnStart, false, "a lost shared lock stops the first script request");
  assert.equal(appended.length, 0);
  lockHeld = true;

  const resumeAfterNavigation = pauseLock();
  const publicStart = startCloudflareBeacon(grant, origin, token);
  location.pathname = "/tietosuoja/";
  resumeAfterNavigation();
  assert.equal(await publicStart, false, "a privacy route stops a pending script request");
  assert.equal(appended.length, 0);
  location.pathname = "/";

  lockError = new Error("Lock request failed before returning a promise");
  assert.equal(await startCloudflareBeacon(grant, origin, token), false);
  assert.equal(appended.length, 0);
  lockError = undefined;

  const resumeObsolete = pauseLock();
  const obsoleteStart = startCloudflareBeacon(grant, origin, token);
  grantId = {};
  const resumeCurrent = pauseLock();
  const currentStart = startCloudflareBeacon(grant, origin, token);
  resumeObsolete();
  assert.equal(await obsoleteStart, false, "an older attempt does not inherit a new grant");
  assert.equal(appended.length, 0);
  assert.equal(await startCloudflareBeacon(grant, origin, token), false, "the newer grant already has a pending attempt");
  resumeCurrent();
  assert.equal(await currentStart, true, "the new grant appends under its own lock");
  assert.equal(await startCloudflareBeacon(grant, origin, token), false, "loaded once per document");
  assert.equal(appended.length, 1);
  assert.equal(appended[0].src, "https://static.cloudflareinsights.com/beacon.min.js");
  assert.equal(appended[0].type, "module");
  assert.deepEqual(JSON.parse(appended[0].attrs.get("data-cf-beacon")!), { token, spa: true });

  const report = "https://cloudflareinsights.com/cdn-cgi/rum";
  const payload = JSON.stringify({ location: origin + "/?q=private-search" });
  assert.equal(navigator.sendBeacon(report, payload), true);
  assert.equal(beacons.length, 0, "reports wait for the grant-lock check");
  await flush();
  assert.deepEqual(beacons.map(b => JSON.parse(String(b.data)).location), [origin + "/"]);
  navigator.sendBeacon("https://example.com/other", "untouched");
  assert.equal(beacons.at(-1)!.data, "untouched", "other beacons pass unchanged");

  navigator.sendBeacon(report, new Blob([payload]));
  await flush();
  assert.equal(JSON.parse(String(beacons.at(-1)!.data)).location, origin + "/", "Blob payloads are minimized too");

  const xhr = new (window.XMLHttpRequest as unknown as typeof FakeXhr)();
  xhr.open("POST", report);
  xhr.send(payload);
  await window.fetch(report, { method: "POST", body: payload });
  await flush();
  assert.equal(JSON.parse(String(xhrSends.at(-1))).location, origin + "/");
  assert.equal(fetches.length, 1);

  const count = () => ({ beacons: beacons.length, xhr: xhrSends.length, fetches: fetches.length });
  let before = count();
  navigator.sendBeacon(report, JSON.stringify({ location: origin + "/", referrer: origin + "/en/privacy/" }));
  location.pathname = "/sv/integritet/";
  navigator.sendBeacon(report, payload);
  await flush();
  location.pathname = "/";
  assert.deepEqual(count(), before, "no reports naming or sent from a privacy page");

  // A report issued on a public route is not sent once the page is a privacy page.
  navigator.sendBeacon(report, payload);
  location.pathname = "/tietosuoja/";
  await flush();
  location.pathname = "/";
  assert.deepEqual(count(), before, "route is re-checked under the lock before sending");

  // A slow Blob report issued under one grant never runs under a newer one.
  let release!: (text: string) => void;
  const slowBlob = Object.assign(new Blob([payload]), { text: () => new Promise<string>(resolve => { release = resolve; }) });
  navigator.sendBeacon(report, slowBlob);
  grantId = {};
  release(payload);
  await flush();
  assert.deepEqual(count(), before, "report bound to the grant at issue time");

  // Another tab stole the grant lock; this document has not yet noticed.
  lockHeld = false;
  navigator.sendBeacon(report, payload);
  await flush();
  assert.deepEqual(count(), before, "a lost grant lock stops reports before revocation is processed");

  granted = false;
  before = count();
  assert.equal(navigator.sendBeacon(report, payload), true, "dropped payload reports success to avoid fallbacks");
  navigator.sendBeacon(report, new Blob([payload]));
  const withdrawn = new (window.XMLHttpRequest as unknown as typeof FakeXhr)();
  withdrawn.open("POST", report);
  withdrawn.send(payload);
  await window.fetch(report, { method: "POST", body: payload });
  await flush();
  assert.deepEqual(count(), before, "no Cloudflare beacon transmission after withdrawal");
});
