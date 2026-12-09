import { analyticsAvailable, whenGrantHeld } from "./analytics";
import { privacyLocaleFromPath, privacyPaths } from "./privacy-copy";

// Public Cloudflare Web Analytics site token (manual JS snippet setup).
// Empty keeps the beacon off. The token is visible in page source by design.
export const cloudflareWebAnalyticsToken = "";

export const beaconSource = "https://static.cloudflareinsights.com/beacon.min.js";
const reportHosts = new Set(["cloudflareinsights.com", "static.cloudflareinsights.com"]);
const privacyRoutes = Object.values(privacyPaths).map(path => path.replace(/\/$/, ""));
let started = false;
let guarded = false;

export function validBeaconToken(token: string) {
  return /^[0-9a-f]{32}$/.test(token);
}

export const cloudflareBeaconConfigured = validBeaconToken(cloudflareWebAnalyticsToken);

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

// Read a report body as text. Unknown body types are dropped (fail closed).
async function bodyText(body: unknown): Promise<string | null> {
  if (body === undefined || body === null) return "";
  if (typeof body === "string") return body;
  if (body instanceof URLSearchParams) return body.toString();
  if (typeof Blob !== "undefined" && body instanceof Blob) return body.text();
  return null;
}

function mentionsPrivacyRoute(text: string) {
  let decoded = text;
  try { decoded = decodeURIComponent(text); } catch { /* Keep the raw text. */ }
  return privacyRoutes.some(route => text.includes(route) || decoded.includes(route));
}

// Deliver a Cloudflare report only if no URL in it names a privacy page, no
// privacy page is open when it is issued or delivered, and this document still holds
// its shared analytics grant under the decision lock (the same check Plausible
// uses). Reports wait for that check, so a report started during unload can be
// lost; losing a report is preferred to sending one without consent.
async function deliverIfPermitted(input: unknown, body: unknown, deliver: () => void) {
  if (privacyLocaleFromPath(window.location.pathname) !== undefined) return false;
  const text = await bodyText(body).catch(() => null);
  if (text === null || mentionsPrivacyRoute(requestUrl(input) + "\n" + text)) return false;
  return whenGrantHeld(() => {
    if (privacyLocaleFromPath(window.location.pathname) === undefined) deliver();
  });
}

// Cloudflare's script keeps running after it loads and has no stop switch.
// Every report request it can make goes through deliverIfPermitted. Requests
// already handed to the browser cannot be recalled.
function installReportGuard() {
  if (guarded) return;
  guarded = true;
  const nav = navigator as Navigator & { sendBeacon?: Navigator["sendBeacon"] };
  if (typeof nav.sendBeacon === "function") {
    const sendBeacon = nav.sendBeacon.bind(nav);
    nav.sendBeacon = (url, data) => {
      if (!isBeaconReport(url)) return sendBeacon(url, data);
      void deliverIfPermitted(url, data, () => { sendBeacon(url, data); });
      return true;
    };
  }
  if (typeof window.fetch === "function") {
    const originalFetch = window.fetch.bind(window);
    window.fetch = (input, init) => {
      if (!isBeaconReport(input)) return originalFetch(input, init);
      return new Promise<Response>((resolve, reject) => {
        void deliverIfPermitted(input, init?.body, () => { originalFetch(input, init).then(resolve, reject); })
          .then(sent => { if (!sent) reject(new TypeError("Analytics consent is not active")); });
      });
    };
  }
  if (typeof XMLHttpRequest === "function") {
    const targets = new WeakMap<XMLHttpRequest, unknown>();
    const { open, send } = XMLHttpRequest.prototype;
    XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: unknown[]) {
      targets.set(this, args[1]);
      return (open as (...rest: unknown[]) => void).apply(this, args);
    } as typeof open;
    XMLHttpRequest.prototype.send = function (this: XMLHttpRequest, body?: Document | XMLHttpRequestBodyInit | null) {
      const target = targets.get(this);
      if (!isBeaconReport(target)) return send.call(this, body);
      void deliverIfPermitted(target, body, () => { send.call(this, body); });
    };
  }
}

// Load the beacon once per document, only after an explicit grant held here.
export async function startCloudflareBeacon(token = cloudflareWebAnalyticsToken) {
  if (started) return true;
  if (!validBeaconToken(token) || !analyticsAvailable() ||
    privacyLocaleFromPath(window.location.pathname) !== undefined) return false;
  return whenGrantHeld(() => {
    if (started || privacyLocaleFromPath(window.location.pathname) !== undefined) return;
    installReportGuard();
    const script = document.createElement("script");
    script.defer = true;
    script.src = beaconSource;
    script.setAttribute("data-cf-beacon", JSON.stringify({ token, spa: true }));
    document.head.appendChild(script);
    started = true;
  }).then(() => started);
}
