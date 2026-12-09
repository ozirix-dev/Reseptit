// Cloudflare Web Analytics (RUM) beacon, loaded only after the same explicit,
// document-scoped analytics grant as Plausible. The beacon reads the browser
// Performance API, so it is terminal-device measurement and never loads before
// consent. Automatic edge injection stays off; this is the manual snippet.
//
// Every beacon transmission passes a guard that
//   1. drops the payload unless this document still holds a current grant, so a
//      withdrawal in this or another tab stops later measurements, and
//   2. reduces URLs in the payload to origin + path, so search terms (?q=),
//      filter values and fragments never reach Cloudflare. External referrers
//      are reduced to their origin. A payload that cannot be parsed is dropped.

const scriptSource = "https://static.cloudflareinsights.com/beacon.min.js";
const reportHost = "cloudflareinsights.com";
const tokenPattern = /^[0-9a-f]{32}$/;

let started = false;
let guardInstalled = false;

export function cloudflareBeaconToken(raw: unknown = import.meta.env?.VITE_RECIPAVO_CF_BEACON_TOKEN) {
  return typeof raw === "string" && tokenPattern.test(raw) ? raw : null;
}

export function isBeaconReport(target: string | URL) {
  try {
    const url = new URL(String(target), window.location.href);
    return url.hostname === reportHost && url.pathname.startsWith("/cdn-cgi/rum");
  } catch {
    return false;
  }
}

function minimizeUrl(value: string, siteOrigin: string) {
  if (!/^https?:\/\//i.test(value)) return value;
  try {
    const url = new URL(value);
    return url.origin === siteOrigin ? url.origin + url.pathname : url.origin + "/";
  } catch {
    return value;
  }
}

function minimizeValue(value: unknown, siteOrigin: string): unknown {
  if (typeof value === "string") return minimizeUrl(value, siteOrigin);
  if (Array.isArray(value)) return value.map(item => minimizeValue(item, siteOrigin));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, minimizeValue(item, siteOrigin)]));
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

function installGuard(permitted: () => boolean, siteOrigin: string) {
  if (guardInstalled) return;
  guardInstalled = true;

  const nativeSendBeacon = navigator.sendBeacon?.bind(navigator);
  if (nativeSendBeacon) {
    navigator.sendBeacon = (url: string | URL, data?: BodyInit | null) => {
      if (!isBeaconReport(url)) return nativeSendBeacon(url, data);
      if (typeof Blob !== "undefined" && data instanceof Blob) {
        // Read the Blob, then forward only a minimized copy under a current grant.
        void data.text().then(text => {
          const body = permitted() ? minimizeBeaconPayload(text, siteOrigin) : null;
          if (body !== null) nativeSendBeacon(url, body);
        }).catch(() => {});
        return true;
      }
      const body = permitted() ? minimizeBeaconPayload(data, siteOrigin) : null;
      // Report success for a dropped payload so the beacon does not retry by other means.
      return body === null ? true : nativeSendBeacon(url, body);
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
      const body = permitted() ? minimizeBeaconPayload(data, siteOrigin) : null;
      if (body !== null) nativeSend.call(this, body);
    };
  }

  const nativeFetch = window.fetch?.bind(window);
  if (nativeFetch) {
    window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
      const target = input instanceof Request ? input.url : input;
      if (!isBeaconReport(target)) return nativeFetch(input, init);
      const body = permitted() && !(input instanceof Request) ? minimizeBeaconPayload(init?.body, siteOrigin) : null;
      return body === null ? Promise.resolve(new Response(null, { status: 204 })) : nativeFetch(input, { ...init, body });
    };
  }
}

// Load the beacon once per document, after an explicit grant. `permitted`
// must reflect the current grant at the moment of each transmission.
export function startCloudflareBeacon(permitted: () => boolean, siteOrigin: string, token = cloudflareBeaconToken()) {
  if (started || !token || !permitted()) return false;
  installGuard(permitted, siteOrigin);
  const script = document.createElement("script");
  script.type = "module";
  script.src = scriptSource;
  script.referrerPolicy = "strict-origin";
  script.setAttribute("data-cf-beacon", JSON.stringify({ token, spa: true }));
  document.head.appendChild(script);
  started = true;
  return true;
}
