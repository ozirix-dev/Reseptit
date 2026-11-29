import { privacyLocaleFromPath } from "./privacy-copy";
import { siteTarget } from "../../content/site-target";

export const analyticsEvents = [
  "Recipe Search", "Search Without Results", "Filter Recipes", "Reset Filters",
  "View Instructions", "Print Recipe", "Adjust Servings", "Start Cooking",
  "Complete Recipe", "Switch Language", "Open Glycemic Evidence", "Browse More Recipes",
] as const;
type AnalyticsEvent = (typeof analyticsEvents)[number];
type Choice = "granted" | "denied";

// Stored preferences are denial-only. Earlier affirmative records are ignored.
const storageKey = "recipavo-analytics-choice-v2";
const withdrawalCookie = "__Host-recipavo-analytics-withdrawn";
const choiceLifetime = 180 * 24 * 60 * 60 * 1000;
const endpoint = "https://plausible.io/api/event";
const attributionHosts = new Set([
  "google.com", "google.fi", "google.se", "google.co.uk", "google.co.th",
  "bing.com", "duckduckgo.com", "facebook.com", "instagram.com", "reddit.com", "youtube.com", "t.co",
]);
let attributedLanding = false;
let documentChoice: Choice | null = null;
let withdrawalChannel: BroadcastChannel | null | undefined;

export function analyticsAvailable() {
  return siteTarget.production && typeof window !== "undefined" && window.location.origin === siteTarget.baseUrl;
}

function isStoredDenial(value: string | null) {
  const [choice, storedExpiry, extra] = (value ?? "").split(":");
  const expiry = Number(storedExpiry);
  const now = Date.now();
  return extra === undefined && choice === "denied" && Number.isSafeInteger(expiry) &&
    expiry > now && expiry <= now + choiceLifetime;
}

function hasWithdrawalCookie() {
  return document.cookie.split(";").some(cookie => cookie.trim() === withdrawalCookie + "=1");
}

export function getAnalyticsChoice(): Choice | null {
  if (!analyticsAvailable()) return null;
  if (documentChoice !== null) return documentChoice;
  try {
    if (isStoredDenial(window.localStorage.getItem(storageKey))) return "denied";
  } catch { /* Fall back to the denial cookie. */ }
  try {
    if (hasWithdrawalCookie()) return "denied";
  } catch { /* Without an explicit grant, this document never sends. */ }
  return null;
}

function saveDenial() {
  try {
    const record = "denied:" + (Date.now() + choiceLifetime);
    window.localStorage.setItem(storageKey, record);
    if (window.localStorage.getItem(storageKey) === record) return true;
  } catch { /* Fall back to the denial cookie. */ }
  try {
    document.cookie = withdrawalCookie + "=1; Max-Age=" + choiceLifetime / 1000 + "; Path=/; Secure; SameSite=Strict";
    return hasWithdrawalCookie();
  } catch {
    return false;
  }
}

function notifyChoice() {
  window.dispatchEvent(new Event(storageKey));
}

function receiveWithdrawal() {
  documentChoice = "denied";
  notifyChoice();
}

function monitorWithdrawals() {
  if (withdrawalChannel !== undefined) return withdrawalChannel;
  window.addEventListener("storage", event => {
    if (event.key === storageKey && isStoredDenial(event.newValue)) receiveWithdrawal();
  });
  window.addEventListener("pagehide", () => {
    if (documentChoice === "granted") documentChoice = null;
  });
  try {
    withdrawalChannel = new window.BroadcastChannel(storageKey);
    withdrawalChannel.addEventListener("message", event => {
      if (event.data === "denied") receiveWithdrawal();
    });
  } catch {
    withdrawalChannel = null;
  }
  return withdrawalChannel;
}

export function setAnalyticsChoice(choice: Choice): boolean {
  if (!analyticsAvailable()) return false;
  const channel = monitorWithdrawals();
  // A new document can never inherit permission, even if a withdrawal
  // could not be written to any browser storage.
  documentChoice = choice;
  const recorded = choice === "granted" || saveDenial();
  if (choice === "denied") {
    try { channel?.postMessage("denied"); } catch { /* Other documents start without permission. */ }
  }
  notifyChoice();
  return recorded;
}

export function subscribeToAnalyticsChoice(callback: () => void) {
  window.addEventListener(storageKey, callback);
  window.addEventListener("storage", callback);
  window.addEventListener("pageshow", callback);
  return () => {
    window.removeEventListener(storageKey, callback);
    window.removeEventListener("storage", callback);
    window.removeEventListener("pageshow", callback);
  };
}


function landingReferrer() {
  if (attributedLanding) return undefined;
  attributedLanding = true;
  if (!document.referrer) return undefined;
  const source = new URL(document.referrer);
  const host = source.hostname.replace(/^(www|m|l)\./, "");
  return attributionHosts.has(host) ? `https://${host}/` : undefined;
}

function send(name: "pageview" | AnalyticsEvent, url: string) {
  const referrer = name === "pageview" ? landingReferrer() : undefined;
  void fetch(endpoint, {
    method: "POST",
    mode: "cors",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify({ domain: "recipavo.com", name, url, referrer }),
  }).catch(() => {});
}

// The SEO code creates this URL from published routes. Query strings, fragments,
// full referrer URLs, free text and link destinations never enter the payload.
function currentPage() {
  if (getAnalyticsChoice() !== "granted") return null;
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) return null;
  const url = new URL(canonical.href);
  if (url.origin !== siteTarget.baseUrl || privacyLocaleFromPath(url.pathname)) return null;
  return url.origin + url.pathname;
}

export function track(event: AnalyticsEvent) {
  if (!analyticsEvents.includes(event)) return;
  const page = currentPage();
  if (page) send(event, page);
}

export function trackPageview(previous: string | null) {
  const page = currentPage();
  if (page && page !== previous) send("pageview", page);
  return page;
}
