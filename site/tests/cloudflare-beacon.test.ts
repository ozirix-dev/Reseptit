import assert from "node:assert/strict";
import test from "node:test";

test("Cloudflare beacon loads and reports only while this document holds analytics consent", async (t) => {
  const origin = "https://www.recipavo.com";
  let pathname = "/";
  const stored = new Map<string, string>();
  const held = new Set<{ name: string; mode: LockMode; clientId: string; reject: (reason: unknown) => void }>();
  const locks = {
    query: async () => ({ held: [...held] }),
    request<T>(name: string, optionsOrCallback: LockOptions | (() => T | Promise<T>), lockCallback?: () => T | Promise<T>) {
      const options = typeof optionsOrCallback === "function" ? {} : optionsOrCallback;
      const callback = typeof optionsOrCallback === "function" ? optionsOrCallback : lockCallback!;
      if (options.steal) {
        for (const lock of held) {
          if (lock.name === name) {
            held.delete(lock);
            lock.reject(new DOMException("Lock revoked", "AbortError"));
          }
        }
      }
      return new Promise<T>((resolve, reject) => {
        const lock = { name, mode: options.mode ?? "exclusive" as const, clientId: "unit-document", reject };
        held.add(lock);
        void Promise.resolve().then(callback).then(resolve, reject).finally(() => held.delete(lock));
      });
    },
  };
  const beacons: string[] = [];
  const fetches: string[] = [];
  const xhrs: string[] = [];
  const scripts: { src: string; defer: boolean; attributes: Map<string, string> }[] = [];
  class FakeXhr {
    url = "";
    open(_method: string, url: string) { this.url = url; }
    send() { xhrs.push(this.url); }
  }
  const values = {
    navigator: { locks, sendBeacon: (url: string | URL) => { beacons.push(String(url)); return true; } },
    window: Object.assign(new EventTarget(), {
      location: { origin, get href() { return origin + pathname; }, get pathname() { return pathname; } },
      localStorage: {
        getItem: (key: string) => stored.get(key) ?? null,
        setItem: (key: string, value: string) => { stored.set(key, value); },
        removeItem: (key: string) => { stored.delete(key); },
      },
      fetch: async (input: unknown) => { fetches.push(String(input)); return new Response(); },
    }),
    document: {
      cookie: "",
      referrer: "",
      querySelector: () => ({ href: origin + pathname }),
      head: { appendChild: (script: (typeof scripts)[number]) => { scripts.push(script); } },
      createElement: () => {
        const attributes = new Map<string, string>();
        return { src: "", defer: false, attributes, setAttribute: (key: string, value: string) => { attributes.set(key, value); } };
      },
    },
    XMLHttpRequest: FakeXhr,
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

  const { setAnalyticsChoice } = await import("../src/features/privacy/analytics");
  const beacon = await import("../src/features/privacy/cloudflare-beacon");
  const token = "0123456789abcdef0123456789abcdef";
  const report = "https://cloudflareinsights.com/cdn-cgi/rum";
  const sendAll = () => {
    navigator.sendBeacon(report, "{}");
    void window.fetch(report).catch(() => {});
    const xhr = new XMLHttpRequest();
    xhr.open("POST", report);
    xhr.send("{}");
  };

  assert.equal(beacon.cloudflareWebAnalyticsToken, "", "the beacon stays off until a site token is configured");
  assert.equal(beacon.startCloudflareBeacon(), false);
  assert.equal(beacon.startCloudflareBeacon(token), false, "no consent, no beacon");
  assert.equal(scripts.length, 0);

  assert.equal(await setAnalyticsChoice("granted"), true);
  assert.equal(beacon.startCloudflareBeacon("not-a-token"), false);
  pathname = "/tietosuoja/";
  assert.equal(beacon.startCloudflareBeacon(token), false, "privacy pages never load the beacon");
  pathname = "/";
  assert.equal(beacon.startCloudflareBeacon(token), true);
  assert.equal(beacon.startCloudflareBeacon(token), false, "one beacon per document");
  assert.equal(scripts.length, 1);
  assert.equal(scripts[0].src, beacon.beaconSource);
  assert.equal(scripts[0].defer, true);
  assert.deepEqual(JSON.parse(scripts[0].attributes.get("data-cf-beacon")!), { token, spa: true });

  sendAll();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual([beacons.length, fetches.length, xhrs.length], [1, 1, 1], "reports pass with consent");

  pathname = "/en/privacy/";
  sendAll();
  pathname = "/";
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual([beacons.length, fetches.length, xhrs.length], [1, 1, 1], "privacy pages are never reported");

  // Another tab saves a denial without any event reaching this document.
  stored.set("recipavo-analytics-choice-v2", "denied:" + (Date.now() + 60_000));
  sendAll();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual([beacons.length, fetches.length, xhrs.length], [1, 1, 1], "a saved denial stops reports at once");

  stored.clear();
  assert.equal(await setAnalyticsChoice("granted"), true);
  sendAll();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual([beacons.length, fetches.length, xhrs.length], [2, 2, 2], "a new explicit grant resumes reports");

  // Another tab withdraws by stealing the shared grant lock.
  await locks.request("recipavo-analytics-current-grants", { steal: true }, () => {});
  await new Promise(resolve => setImmediate(resolve));
  sendAll();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual([beacons.length, fetches.length, xhrs.length], [2, 2, 2], "a revoked grant stops reports");

  assert.equal(await setAnalyticsChoice("granted"), true);
  assert.equal(await setAnalyticsChoice("denied"), true);
  sendAll();
  navigator.sendBeacon("https://www.recipavo.com/api/other", "{}");
  void window.fetch("https://plausible.io/api/event");
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(beacons, [report, report, "https://www.recipavo.com/api/other"], "only Cloudflare reports are filtered");
  assert.deepEqual(fetches, [report, report, "https://plausible.io/api/event"]);
  assert.deepEqual(xhrs, [report, report]);
});
