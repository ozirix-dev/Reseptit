// Cloudflare Web Analytics (RUM) beacon, loaded only after the same explicit,
// document-scoped analytics grant as Plausible. The beacon reads the browser
// Performance API, so it is terminal-device measurement and never loads before
// consent. Automatic edge injection stays off; this is the manual snippet.
//
// Every beacon transmission passes a guard that
//   1. sends the payload only while this document still holds its grant lock,
//      checked like Plausible's send(), so a withdrawal in this or another tab
//      stops later measurements; privacy pages are never measured, and
//   2. reduces URLs and paths in the payload (absolute, relative or encoded) to
//      origin + path, so search terms (?q=), filter values and fragments never
//      reach Cloudflare. External referrers are reduced to their origin. A
//      payload that cannot be parsed, names a privacy route, has a
//      search-like key or still carries a query string is dropped whole.

import { privacyLocaleFromPath } from "./privacy-copy";

const scriptSource = "https://static.cloudflareinsights.com/beacon.min.js";
const reportHost = "cloudflareinsights.com";
const tokenPattern = /^[0-9a-f]{32}$/;

let started = false;
let pendingGrant: object | undefined;
let guardInstalled = false;

// Build-time constant, identical in prerendered HTML and in the browser.
export function cloudflareBeaconConfigured() {
  return cloudflareBeaconToken() !== null;
}

export function cloudflareBeaconToken(raw: unknown = import.meta.env?.VITE_RECIPAVO_CF_BEACON_TOKEN) {
  return typeof raw === "string" && tokenPattern.test(raw) ? raw : null;
}

export function isBeaconReport(target: string | URL) {
  try {
    const url = new URL(String(target), window.location.href);
    // Manual snippet reports to cloudflareinsights.com; a proxied zone would use
    // the site's own /cdn-cgi/rum. Both go through the guard.
    return (url.hostname === reportHost || url.origin === window.location.origin) &&
      url.pathname.startsWith("/cdn-cgi/rum");
  } catch {
    return false;
  }
}

class DropReport extends Error {}

// Keys that could only carry user input. A report naming one is dropped.
const forbiddenKey = /search|query|term|keyword|^q$/i;

function decodeFully(value: string) {
  let current = value;
  for (let i = 0; i < 4; i++) {
    let next: string;
    try { next = decodeURIComponent(current); } catch { throw new DropReport(); }
    if (next === current) return current;
    current = next;
  }
  throw new DropReport();
}

// A string that is a URL or a path (absolute, protocol-relative, root-relative
// or percent-encoded) is reduced to origin + path for this site, or origin for
// other sites. Privacy routes, query strings and fragments are never kept:
// a report that names a privacy route, or any other string still carrying a
// query, is dropped as a whole.
function minimizeString(value: string, siteOrigin: string) {
  const decoded = decodeFully(value.trim());
  const urlLike = /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(decoded) || decoded.startsWith("/");
  if (!urlLike) {
    if (decoded.includes("?")) throw new DropReport();
    return value;
  }
  let url: URL;
  try { url = new URL(decoded, siteOrigin + "/"); } catch { throw new DropReport(); }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new DropReport();
  const external = url.origin !== siteOrigin;
  const path = decodeFully(url.pathname);
  if (!external && privacyLocaleFromPath(path) !== undefined) throw new DropReport();
  if (external) return url.origin + "/";
  return decoded.startsWith("/") && !decoded.startsWith("//") ? url.pathname : url.origin + url.pathname;
}

function minimizeValue(value: unknown, siteOrigin: string): unknown {
  if (typeof value === "string") return minimizeString(value, siteOrigin);
  if (Array.isArray(value)) return value.map(item => minimizeValue(item, siteOrigin));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => {
      if (forbiddenKey.test(key)) throw new DropReport();
      return [key, minimizeValue(item, siteOrigin)];
    }));
  }
  return value;
}

// Returns the minimized JSON text, or null when the payload must be dropped.
export function minimizeBeaconPayload(body: unknown, siteOrigin: string): string | null {
  if (typeof body !== "string") return null;
  try {
    return JSON.stringify(minimizeValue(JSON.parse(body), siteOrigin));
  } catch {
    return null;
  }
}

export interface BeaconGrant {
  // Synchronous pre-check: false means the payload is dropped at once.
  granted: () => boolean;
  // Opaque identity of the current grant, captured when a report is issued.
  current: () => object | undefined;
  // Runs the transmission only while that same grant's lock is still held.
  whenGrantHeld: (action: () => void, expected: object | undefined) => Promise<boolean>;
}

function onPrivacyPage() {
  const path = window.location?.pathname;
  // Unknown location counts as a privacy page: fail closed.
  return typeof path !== "string" || privacyLocaleFromPath(path) !== undefined;
}

// Minimize the payload and refuse any that is unreadable, issued on a privacy
// page, or names a privacy route in any form (see minimizeString).
export function reportBody(body: unknown, siteOrigin: string): string | null {
  return onPrivacyPage() ? null : minimizeBeaconPayload(body, siteOrigin);
}

function installGuard(grant: BeaconGrant, siteOrigin: string) {
  if (guardInstalled) return;
  guardInstalled = true;

  // Every report is re-checked asynchronously under the grant lock, then
  // forwarded through the native transport. Dropped reports look delivered
  // so that the beacon does not retry by other means.
  const forward = (data: unknown, transmit: (body: string) => void) => {
    // Bind the report to the page and grant at the moment it was issued.
    if (onPrivacyPage() || !grant.granted()) return;
    const issuedUnder = grant.current();
    if (!issuedUnder) return;
    const text = typeof Blob !== "undefined" && data instanceof Blob ? data.text() : Promise.resolve(data);
    void text.then(value => {
      const body = reportBody(value, siteOrigin);
      if (body !== null) return grant.whenGrantHeld(() => {
        // Re-check the route under the lock, just before the native send.
        if (!onPrivacyPage()) transmit(body);
      }, issuedUnder);
    }).catch(() => {});
  };

  const nativeSendBeacon = navigator.sendBeacon?.bind(navigator);
  if (nativeSendBeacon) {
    navigator.sendBeacon = (url: string | URL, data?: BodyInit | null) => {
      if (!isBeaconReport(url)) return nativeSendBeacon(url, data);
      forward(data, body => { nativeSendBeacon(url, body); });
      return true;
    };
  }

  const xhr = window.XMLHttpRequest?.prototype;
  if (xhr) {
    const nativeOpen = xhr.open;
    const nativeSend = xhr.send;
    const reports = new WeakSet<XMLHttpRequest>();
    xhr.open = function (this: XMLHttpRequest, ...args: Parameters<XMLHttpRequest["open"]>) {
      if (isBeaconReport(args[1])) reports.add(this); else reports.delete(this);
      return nativeOpen.apply(this, args as unknown as Parameters<typeof nativeOpen>);
    } as XMLHttpRequest["open"];
    xhr.send = function (this: XMLHttpRequest, data?: Document | XMLHttpRequestBodyInit | null) {
      if (!reports.has(this)) return nativeSend.call(this, data);
      forward(data, body => { nativeSend.call(this, body); });
    };
  }

  const nativeFetch = window.fetch?.bind(window);
  if (nativeFetch) {
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const target = input instanceof Request ? input.url : input;
      if (!isBeaconReport(target)) return nativeFetch(input, init);
      if (!(input instanceof Request)) forward(init?.body, body => { void nativeFetch(input, { ...init, body }).catch(() => {}); });
      return Promise.resolve(new Response(null, { status: 204 }));
    };
  }
}

// The script request itself needs the same live grant as later reports.
export async function startCloudflareBeacon(grant: BeaconGrant, siteOrigin: string, token = cloudflareBeaconToken()) {
  if (started || !token || onPrivacyPage() || !grant.granted()) return false;
  const expected = grant.current();
  if (!expected || pendingGrant === expected) return false;

  pendingGrant = expected;
  let appended = false;
  try {
    await grant.whenGrantHeld(() => {
      if (started || onPrivacyPage() || grant.current() !== expected) return;
      installGuard(grant, siteOrigin);
      const script = document.createElement("script");
      script.type = "module";
      script.src = scriptSource;
      script.referrerPolicy = "strict-origin";
      script.setAttribute("data-cf-beacon", JSON.stringify({ token, spa: true }));
      document.head.appendChild(script);
      started = true;
      appended = true;
    }, expected);
    return appended;
  } catch {
    return false;
  } finally {
    if (pendingGrant === expected) pendingGrant = undefined;
  }
}
