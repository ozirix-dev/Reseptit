import { privacyLocaleFromPath } from "./privacy-copy";
import { siteTarget } from "../../content/site-target";
import { cloudflareBeaconConfigured, startCloudflareBeacon } from "./cloudflare-beacon";

export const analyticsEvents = [
  "Recipe Search", "Search Without Results", "Filter Recipes", "Reset Filters",
  "View Instructions", "Print Recipe", "Adjust Servings", "Start Cooking",
  "Complete Recipe", "Switch Language", "Open Glycemic Evidence", "Browse More Recipes",
] as const;
type AnalyticsEvent = (typeof analyticsEvents)[number];
type Choice = "granted" | "denied";

// Keep existing denials. Only the versioned, purpose-specific choice below
// can be restored. Legacy "granted" records are never permission.
const storageKey = "recipavo-analytics-choice-v2";
const withdrawalCookie = "__Host-recipavo-analytics-withdrawn";
const choiceLifetime = 180 * 24 * 60 * 60 * 1000;
const endpoint = "https://plausible.io/api/event";
const decisionLock = "recipavo-analytics-decisions";
const grantLock = "recipavo-analytics-current-grants";
const attributionHosts = new Set([
  "google.com", "google.fi", "google.se", "google.co.uk", "google.co.th",
  "bing.com", "duckduckgo.com", "facebook.com", "instagram.com", "reddit.com", "youtube.com", "t.co",
]);
let attributedLanding = false;
let documentChoice: Choice | null = null;
type DenialState = { record: string | null | undefined; cookie: boolean | undefined };
let grant: { clientId: string; release: () => void; denial: DenialState; expires: number; remembered: boolean } | undefined;
let decisionVersion = 0;
let withdrawalListener: BroadcastChannel | undefined;

function grantPrefix() {
  return cloudflareBeaconConfigured() ? "v3-plausible-rum:" : "v3-plausible:";
}

function savedExpiry() {
  try {
    const value = window.localStorage.getItem(storageKey);
    const prefix = grantPrefix();
    if (!value?.startsWith(prefix) || hasWithdrawalCookie()) return 0;
    const expiry = Number(value.slice(prefix.length));
    const now = Date.now();
    return Number.isSafeInteger(expiry) && value === prefix + expiry &&
      expiry > now && expiry <= now + choiceLifetime ? expiry : 0;
  } catch { return 0; }
}

// Require two matching records to resume. A withdrawal can erase the second
// even when both localStorage and cookie writes fail. Store no visitor ID.
function confirmation(operation: "read" | "save" | "erase", value?: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("recipavo-analytics-preference", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("choice");
    let blocked = false;
    open.onblocked = () => { blocked = true; reject(new Error("Preference blocked")); };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      if (blocked) { db.close(); return; }
      try {
        const tx = db.transaction("choice", operation === "read" ? "readonly" : "readwrite");
        const store = tx.objectStore("choice");
        const request = operation === "read" ? store.get("allow") :
          operation === "save" ? store.put(value, "allow") : store.delete("allow");
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) { reject(error); }
      finally { db.close(); }
    };
  });
}

function announceWithdrawal() {
  try {
    const channel = new BroadcastChannel(decisionLock);
    try { channel.postMessage("withdraw"); } finally { channel.close(); }
  } catch { /* The lock and saved-denial paths are independent. */ }
}

function listenForWithdrawal(version: number) {
  try {
    const channel = new BroadcastChannel(decisionLock);
    withdrawalListener = channel;
    channel.onmessage = event => {
      if (event.data === "withdraw" && version === decisionVersion) resetDocument();
    };
  } catch { /* The lock and saved-denial paths are independent. */ }
}

export function analyticsAvailable() {
  return siteTarget.production && typeof window !== "undefined" && window.location.origin === siteTarget.baseUrl &&
    typeof navigator !== "undefined" && Boolean(navigator.locks);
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

// Opaque identity of the current grant, or undefined.
export function currentGrant(): object | undefined {
  return grant;
}

// True only while this document holds an explicit, unwithdrawn grant.
export function hasCurrentGrant() {
  if (!grant || documentChoice !== "granted") return false;
  if (grantExpired(grant)) {
    clearGrant();
    return false;
  }
  return true;
}

// Compare only existing denial signals. An explicit grant can follow an older denial.
function readDenial(): DenialState {
  let record: DenialState["record"];
  let cookie: DenialState["cookie"];
  try {
    const value = window.localStorage.getItem(storageKey);
    record = isStoredDenial(value) ? value : null;
  } catch { /* undefined means the channel could not be read. */ }
  try { cookie = hasWithdrawalCookie(); } catch { /* Same for cookies. */ }
  return { record, cookie };
}

function denialChanged(previous: DenialState) {
  const current = readDenial();
  return (typeof current.record === "string" && current.record !== previous.record) ||
    (current.cookie === true && previous.cookie !== true) ||
    (previous.record !== undefined && current.record === undefined) ||
    (previous.cookie !== undefined && current.cookie === undefined);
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

function clearGrant() {
  withdrawalListener?.close();
  withdrawalListener = undefined;
  window.removeEventListener("pagehide", resetDocument);
  if (!grant) return;
  const { release } = grant;
  grant = undefined;
  if (documentChoice === "granted") documentChoice = null;
  window.removeEventListener("storage", reconcileGrant);
  window.removeEventListener("pageshow", reconcileGrant);
  window.removeEventListener("focus", reconcileGrant);
  release();
  notifyChoice();
}

function grantExpired(active: NonNullable<typeof grant>) {
  return Date.now() >= active.expires || denialChanged(active.denial) ||
    (active.remembered && !savedExpiry());
}

function reconcileGrant() {
  if (grant && grantExpired(grant)) clearGrant();
}

function resetDocument() {
  decisionVersion++;
  clearGrant();
}

// Take a shared, in-memory grant for this document. Acquiring or revoking
// grants is serialized with event dispatch through a separate decision lock.
function openGrant(version: number, denial: DenialState, restore: number) {
  return navigator.locks.request(decisionLock, () => new Promise<boolean>(resolve => {
    let ownedGrant: typeof grant;
    void navigator.locks.request(grantLock, { mode: "shared" }, async () => {
      const currentLocks = await navigator.locks.query();
      const clientId = currentLocks.held?.find(lock => lock.name === decisionLock)?.clientId;
      if (version !== decisionVersion || !clientId || denialChanged(denial)) {
        resolve(false);
        return;
      }
      const expires = restore || Date.now() + choiceLifetime;
      const record = grantPrefix() + expires;
      let remembered = false;
      if (restore) {
        if (savedExpiry() !== restore || await confirmation("read") !== record ||
            version !== decisionVersion || savedExpiry() !== restore) {
          resolve(false);
          return;
        }
        remembered = true;
      } else {
        // Commit only after the lock query succeeded. Never renew on a visit.
        try {
          await confirmation("save", record);
          if (version !== decisionVersion || denialChanged(denial)) {
            resolve(false);
            return;
          }
          if (denial.cookie) {
            document.cookie = withdrawalCookie + "=; Max-Age=0; Path=/; Secure; SameSite=Strict";
          }
          window.localStorage.setItem(storageKey, record);
          remembered = savedExpiry() === expires;
        } catch { /* Without durable storage consent lasts only in this document. */ }
      }
      if (version !== decisionVersion || denialChanged(denial)) {
        resolve(false);
        return;
      }
      const held = new Promise<void>(release => {
        ownedGrant = { clientId, release, denial: readDenial(), expires, remembered };
        grant = ownedGrant;
      });
      window.addEventListener("storage", reconcileGrant);
      window.addEventListener("pageshow", reconcileGrant);
      window.addEventListener("focus", reconcileGrant);
      documentChoice = "granted";
      notifyChoice();
      resolve(true);
      return held;
    }).catch(() => {
      if (ownedGrant && grant === ownedGrant) clearGrant();
      resolve(false);
    });
  }));
}

function startBeacon() {
  // Optional: Plausible's grant stands on its own.
  void startCloudflareBeacon({ granted: hasCurrentGrant, current: currentGrant, whenGrantHeld }, siteTarget.baseUrl)
    .catch(() => {});
}

export function restoreAnalyticsChoice() {
  if (!analyticsAvailable() || documentChoice !== null || grant) return;
  const expiry = savedExpiry();
  if (expiry) return decide("granted", expiry);
}

export function setAnalyticsChoice(choice: Choice) {
  return decide(choice, 0);
}

async function decide(choice: Choice, restore: number): Promise<boolean> {
  if (!analyticsAvailable()) return false;
  const version = ++decisionVersion;
  clearGrant();
  if (choice === "granted") {
    // A fresh channel hears only withdrawals announced after this attempt.
    // Capture the previous denial before waiting for either Web Lock.
    listenForWithdrawal(version);
    const denial = readDenial();
    window.addEventListener("pagehide", resetDocument);
    let opened = false;
    try {
      opened = await openGrant(version, denial, restore);
      // The Cloudflare beacon follows the same current grant as Plausible.
      if (opened) startBeacon();
      return opened;
    } catch {
      return false;
    } finally {
      if (!opened && version === decisionVersion) clearGrant();
    }
  }

  documentChoice = "denied";
  // Announce once at the user's decision, never after an asynchronous lock failure.
  announceWithdrawal();
  // Also revoke a record for a previous measurement scope, even if a
  // fallback cookie currently prevents that record from being restored.
  let erase = true;
  try { erase = window.localStorage.getItem(storageKey)?.startsWith("v3-") ?? false; }
  catch { /* Still try the independent withdrawal path. */ }
  const recorded = saveDenial();
  const erased = erase ? confirmation("erase").catch(() => {}) : undefined;
  try {
    // Steal all shared grants while holding the exclusive decision lock.
    // Losing the shared lock disables other open tabs even if storage and
    // cross-tab messaging are unavailable.
    await navigator.locks.request(decisionLock, () =>
      navigator.locks.request(grantLock, { steal: true }, () => {}));
  } catch {
    if (version === decisionVersion) notifyChoice();
    return false;
  } finally {
    await erased;
  }
  if (version === decisionVersion) notifyChoice();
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

// Run `action` only while this document still holds its shared grant lock,
// checked under the same decision lock that serializes grants and withdrawals.
// A withdrawal in another tab steals the grant lock, which stops this before
// this document has processed any storage, focus or broadcast signal.
// Pass `expected` (from currentGrant()) to bind a deferred action to the grant
// that existed when it was issued; a later grant never runs it.
export function whenGrantHeld(action: () => void, expected: object | undefined = grant): Promise<boolean> {
  const permittedGrant = grant;
  if (!permittedGrant || permittedGrant !== expected) return Promise.resolve(false);
  return navigator.locks.request(decisionLock, { mode: "shared" }, async () => {
    const state = await navigator.locks.query();
    if (grant !== permittedGrant || !state.held?.some(lock =>
      lock.name === grantLock && lock.mode === "shared" && lock.clientId === permittedGrant.clientId)) return false;

    // The withdrawing document may have saved its denial while its lock request failed.
    // Check again here even if this document has not processed a storage or focus event.
    if (grantExpired(permittedGrant)) {
      clearGrant();
      return false;
    }
    action();
    return true;
  }).catch(() => false);
}

function send(name: "pageview" | AnalyticsEvent, url: string) {
  void whenGrantHeld(() => {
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
  });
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
  // A grant given on a privacy page starts the beacon on the next public route.
  if (page) startBeacon();
  if (page && page !== previous) send("pageview", page);
  return page;
}
