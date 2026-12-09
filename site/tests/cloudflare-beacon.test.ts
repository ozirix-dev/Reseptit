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

test("Cloudflare beacon loads only after a grant and sends nothing after withdrawal", async (t) => {
  const appended: { src: string; type: string; attrs: Map<string, string> }[] = [];
  const beacons: { url: string; data: unknown }[] = [];
  const fetches: unknown[] = [];
  const xhrSends: unknown[] = [];
  class FakeXhr { open(_method: string, _url: string) {} send(data?: unknown) { xhrSends.push(data); } }
  const values = {
    navigator: { sendBeacon: (url: string, data?: unknown) => { beacons.push({ url: String(url), data }); return true; } },
    window: { location: { href: origin + "/" }, XMLHttpRequest: FakeXhr, fetch: async (input: unknown) => { fetches.push(input); return new Response(); } },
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
  const permitted = () => granted;

  assert.equal(startCloudflareBeacon(permitted, origin, token), false, "no beacon before consent");
  assert.equal(startCloudflareBeacon(() => true, origin, null), false, "no beacon without a configured token");
  assert.equal(appended.length, 0);

  granted = true;
  assert.equal(startCloudflareBeacon(permitted, origin, token), true);
  assert.equal(startCloudflareBeacon(permitted, origin, token), false, "loaded once per document");
  assert.equal(appended.length, 1);
  assert.equal(appended[0].src, "https://static.cloudflareinsights.com/beacon.min.js");
  assert.equal(appended[0].type, "module");
  assert.deepEqual(JSON.parse(appended[0].attrs.get("data-cf-beacon")!), { token, spa: true });

  const report = "https://cloudflareinsights.com/cdn-cgi/rum";
  const payload = JSON.stringify({ location: origin + "/?q=private-search" });
  assert.equal(navigator.sendBeacon(report, payload), true);
  assert.deepEqual(beacons.map(b => JSON.parse(String(b.data)).location), [origin + "/"]);
  navigator.sendBeacon("https://example.com/other", "untouched");
  assert.equal(beacons.at(-1)!.data, "untouched", "other beacons pass unchanged");

  navigator.sendBeacon(report, new Blob([payload]));
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(JSON.parse(String(beacons.at(-1)!.data)).location, origin + "/", "Blob payloads are minimized too");

  const xhr = new (window.XMLHttpRequest as unknown as typeof FakeXhr)();
  xhr.open("POST", report);
  xhr.send(payload);
  assert.equal(JSON.parse(String(xhrSends.at(-1))).location, origin + "/");

  await window.fetch(report, { method: "POST", body: payload });
  assert.equal(fetches.length, 1);

  granted = false;
  const before = { beacons: beacons.length, xhr: xhrSends.length, fetches: fetches.length };
  assert.equal(navigator.sendBeacon(report, payload), true, "dropped payload reports success to avoid fallbacks");
  navigator.sendBeacon(report, new Blob([payload]));
  await new Promise(resolve => setTimeout(resolve, 10));
  const withdrawn = new (window.XMLHttpRequest as unknown as typeof FakeXhr)();
  withdrawn.open("POST", report);
  withdrawn.send(payload);
  await window.fetch(report, { method: "POST", body: payload });
  assert.deepEqual({ beacons: beacons.length, xhr: xhrSends.length, fetches: fetches.length }, before,
    "no Cloudflare beacon transmission after withdrawal");
});
