import { analyticsAvailable, analyticsPermitted } from "./analytics";
import { privacyLocaleFromPath } from "./privacy-copy";

// Public Cloudflare Web Analytics site token (manual JS snippet setup).
// Empty keeps the beacon off. The token is visible in page source by design.
export const cloudflareWebAnalyticsToken = "";

export const beaconSource = "https://static.cloudflareinsights.com/beacon.min.js";
const reportHosts = new Set(["cloudflareinsights.com", "static.cloudflareinsights.com"]);
let started = false;
let guarded = false;

function requestUrl(input: unknown) {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  if (typeof input === "object" && input !== null && "url" in input) return String((input as { url: unknown }).url);
  return String(input);
}

export function isBeaconReport(input: unknown) {
  try {
    const url = new URL(requestUrl(input), window.location.href);
    return reportHosts.has(url.hostname) || url.pathname.startsWith("/cdn-cgi/rum");
  } catch {
    return false;
  }
}

// Cloudflare's script keeps running after it loads and has no stop switch.
// Every report goes through this check, so withdrawal in this or another tab
// stops reports at once, without a reload. Privacy pages are never reported.
export function beaconReportAllowed() {
  return analyticsPermitted() && privacyLocaleFromPath(window.location.pathname) === undefined;
}

function installReportGuard() {
  if (guarded) return;
  guarded = true;
  const nav = navigator as Navigator & { sendBeacon?: Navigator["sendBeacon"] };
  if (typeof nav.sendBeacon === "function") {
    const sendBeacon = nav.sendBeacon.bind(nav);
    nav.sendBeacon = (url, data) => isBeaconReport(url) && !beaconReportAllowed() ? true : sendBeacon(url, data);
  }
  if (typeof window.fetch === "function") {
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input, init) => isBeaconReport(input) && !beaconReportAllowed()
      ? Promise.reject(new TypeError("Analytics consent is not active"))
      : originalFetch(input, init);
  }
  if (typeof XMLHttpRequest === "function") {
    const targets = new WeakMap<XMLHttpRequest, unknown>();
    const { open, send } = XMLHttpRequest.prototype;
    XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: unknown[]) {
      targets.set(this, args[1]);
      return (open as (...rest: unknown[]) => void).apply(this, args);
    } as typeof open;
    XMLHttpRequest.prototype.send = function (this: XMLHttpRequest, body?: Document | XMLHttpRequestBodyInit | null) {
      if (isBeaconReport(targets.get(this)) && !beaconReportAllowed()) return;
      return send.call(this, body);
    };
  }
}

// Load the beacon once per document, only after an explicit grant here.
export function startCloudflareBeacon(token = cloudflareWebAnalyticsToken) {
  if (started || !/^[0-9a-f]{32}$/.test(token) || !analyticsAvailable() || !beaconReportAllowed()) return false;
  installReportGuard();
  const script = document.createElement("script");
  script.defer = true;
  script.src = beaconSource;
  script.setAttribute("data-cf-beacon", JSON.stringify({ token, spa: true }));
  document.head.appendChild(script);
  started = true;
  return true;
}
