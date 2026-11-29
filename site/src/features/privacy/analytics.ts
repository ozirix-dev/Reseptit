import { privacyLocaleFromPath } from "./privacy-copy";
import { siteTarget } from "../../content/site-target";

export const analyticsEvents = [
  "Recipe Search", "Search Without Results", "Filter Recipes", "Reset Filters",
  "View Instructions", "Print Recipe", "Adjust Servings", "Start Cooking",
  "Complete Recipe", "Switch Language", "Open Glycemic Evidence", "Browse More Recipes",
] as const;
type AnalyticsEvent = (typeof analyticsEvents)[number];
type Choice = "granted" | "denied";

// Require fresh consent after the analytics shutdown.
const storageKey = "recipavo-analytics-choice-v2";
const withdrawalCookie = "__Host-recipavo-analytics-withdrawn";
const choiceLifetime = 180 * 24 * 60 * 60 * 1000;
const endpoint = "https://plausible.io/api/event";
const attributionHosts = new Set([
  "google.com", "google.fi", "google.se", "google.co.uk", "google.co.th",
  "bing.com", "duckduckgo.com", "facebook.com", "instagram.com", "reddit.com", "youtube.com", "t.co",
]);
let attributedLanding = false;
let storageBlocked = false;

export function analyticsAvailable() {
  return siteTarget.production && typeof window !== "undefined" && window.location.origin === siteTarget.baseUrl;
}

export function getAnalyticsChoice(): Choice | null {
  if (!analyticsAvailable()) return null;
  if (storageBlocked || hasWithdrawal()) return "denied";
  try {
    const [choice, storedExpiry, extra] = (window.localStorage.getItem(storageKey) ?? "").split(":");
    const expiry = Number(storedExpiry);
    const now = Date.now();
    return extra === undefined && (choice === "granted" || choice === "denied") &&
      Number.isSafeInteger(expiry) && expiry > now && expiry <= now + choiceLifetime ? choice : null;
  } catch {
    return null;
  }
}

function hasWithdrawal() {
  try {
    return document.cookie.split(";").some(cookie => cookie.trim() === `${withdrawalCookie}=1`);
  } catch {
    return true;
  }
}

function saveWithdrawal(withdrawn: boolean) {
  const value = withdrawn ? "1" : "";
  const maxAge = withdrawn ? choiceLifetime / 1000 : 0;
  try {
    document.cookie = `${withdrawalCookie}=${value}; Max-Age=${maxAge}; Path=/; Secure; SameSite=Strict`;
    return document.cookie.split(";").some(cookie => cookie.trim() === `${withdrawalCookie}=1`) === withdrawn;
  } catch {
    return false;
  }
}

export function setAnalyticsChoice(choice: Choice): boolean {
  if (!analyticsAvailable()) return false;
  let persisted = false;
  try {
    const record = `${choice}:${Date.now() + choiceLifetime}`;
    window.localStorage.setItem(storageKey, record);
    persisted = window.localStorage.getItem(storageKey) === record;
  } catch { /* Storage is unavailable. */ }

  if (choice === "granted" && persisted && hasWithdrawal()) persisted = saveWithdrawal(false);
  if (!persisted) {
    try { window.localStorage.removeItem(storageKey); } catch { /* Storage is unavailable. */ }
    // Preserve an explicit withdrawal even if the existing grant could not be removed.
    if (choice === "denied") persisted = saveWithdrawal(true);
  }
  storageBlocked = !persisted;
  window.dispatchEvent(new Event(storageKey));
  return persisted;
}

export function subscribeToAnalyticsChoice(callback: () => void) {
  window.addEventListener(storageKey, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(storageKey, callback);
    window.removeEventListener("storage", callback);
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
