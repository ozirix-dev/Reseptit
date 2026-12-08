import assert from "node:assert/strict";
import test from "node:test";
import { applyAnalyticsChoice, type AnalyticsChoiceFailure } from "../src/features/privacy/choice-feedback";
import { privacyCopy } from "../src/features/privacy/privacy-copy";

test("Plausible sends only permitted production events after current consent", async (t) => {
  const origin = "https://www.recipavo.com";
  let pageOrigin = origin;
  let canonical = origin + "/?q=private-search#private-fragment";
  const stored = new Map<string, string>();
  const oldKey = "recipavo-analytics-choice";
  const currentKey = "recipavo-analytics-choice-v2";
  let storageFails = false;
  let writesFail = false;
  let cookieWritesFail = false;
  let cookie = "";
  const sends: { url: unknown; init: RequestInit | undefined }[] = [];
  const storage = {
    getItem: (key: string) => { if (storageFails) throw Error("storage denied"); return stored.get(key) ?? null; },
    setItem: (key: string, value: string) => { if (storageFails || writesFail) throw Error("storage denied"); stored.set(key, value); },
    removeItem: (key: string) => { if (storageFails || writesFail) throw Error("storage denied"); stored.delete(key); },
  };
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
  const flushDispatch = () => new Promise<void>(resolve => setImmediate(resolve));
  const values = {
    navigator: { locks },
    window: Object.assign(new EventTarget(), { location: { get origin() { return pageOrigin; } }, localStorage: storage }),
    document: {
      get cookie() { return cookie; },
      set cookie(value: string) { if (cookieWritesFail) throw Error("cookie denied"); cookie = value.split(";")[0]; },
      referrer: "https://www.google.com/search?q=private-referrer#private-fragment",
      querySelector: () => ({ href: canonical }),
    },
    fetch: async (url: unknown, init?: RequestInit) => { sends.push({ url, init }); return new Response(); },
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
  const analytics = await import("../src/features/privacy/analytics");
  const { track, trackPageview, setAnalyticsChoice, getAnalyticsChoice } = analytics;
  stored.set(oldKey, `granted:${Date.now() + 60_000}`);
  track("Recipe Search");
  assert.equal(getAnalyticsChoice(), null);
  assert.equal(trackPageview(null), null);
  await setAnalyticsChoice("denied");
  track("Recipe Search");
  await flushDispatch();
  assert.equal(sends.length, 0);

  await setAnalyticsChoice("granted");
  const current = trackPageview(null);
  assert.equal(current, origin + "/");
  trackPageview(current);
  track("Recipe Search");
  track("unapproved" as Parameters<typeof track>[0]);
  await flushDispatch();
  assert.equal(sends.length, 2);
  await flushDispatch();
  assert.deepEqual(sends.map(({ url, init }) => ({
    url, credentials: init?.credentials, referrerPolicy: init?.referrerPolicy,
    payload: JSON.parse(String(init?.body)),
  })), [
    { url: "https://plausible.io/api/event", credentials: "omit", referrerPolicy: "no-referrer",
      payload: { domain: "recipavo.com", name: "pageview", url: origin + "/", referrer: "https://google.com/" } },
    { url: "https://plausible.io/api/event", credentials: "omit", referrerPolicy: "no-referrer",
      payload: { domain: "recipavo.com", name: "Recipe Search", url: origin + "/" } },
  ]);

  for (const excluded of [origin + "/tietosuoja/", "https://example.org/"]) {
    canonical = excluded;
    assert.equal(trackPageview(null), null);
    track("Recipe Search");
  }
  canonical = origin + "/";
  pageOrigin = "https://recipavo-preview.pages.dev";
  track("Recipe Search");
  pageOrigin = origin;
  await setAnalyticsChoice("denied");
  track("Recipe Search");


  stored.set(currentKey, "denied:1");
  const loadDocument = async (name: string) =>
    import(new URL("../src/features/privacy/analytics.ts?document=" + name, import.meta.url).href) as Promise<typeof analytics>;

  const expired = await loadDocument("expired-denial");
  assert.equal(expired.getAnalyticsChoice(), null);

  // Both durable writes fail after an explicit grant, leaving a valid
  // record produced by a previous app version readable in later documents.
  const stale = "granted:" + (Date.now() + 60_000);
  stored.set(currentKey, stale);
  assert.equal(await setAnalyticsChoice("granted"), true);
  assert.equal(stored.get(currentKey), stale);
  track("Recipe Search");
  const beforeWithdrawal = sends.length;
  writesFail = true;
  cookieWritesFail = true;
  assert.equal(await setAnalyticsChoice("denied"), false);
  assert.equal(getAnalyticsChoice(), "denied");
  track("Recipe Search");
  assert.equal(trackPageview(null), null);
  assert.equal(stored.get(currentKey), stale);
  assert.equal(cookie, "");

  const newTab = await loadDocument("new-tab");
  assert.equal(newTab.getAnalyticsChoice(), null);
  assert.equal(newTab.trackPageview(null), null);
  newTab.track("Recipe Search");

  // Reload after browser writes recover must still ignore the stale grant.
  writesFail = false;
  cookieWritesFail = false;
  const reload = await loadDocument("reload");
  assert.equal(reload.getAnalyticsChoice(), null);
  assert.equal(reload.trackPageview(null), null);
  reload.track("Recipe Search");
  await flushDispatch();
  assert.equal(sends.length, beforeWithdrawal);

  assert.equal(await reload.setAnalyticsChoice("granted"), true);
  reload.track("Recipe Search");
  await flushDispatch();
  assert.equal(sends.length, beforeWithdrawal + 1);
  window.dispatchEvent(new Event("pagehide"));
  reload.track("Recipe Search");
  await flushDispatch();
  assert.equal(sends.length, beforeWithdrawal + 1, "a restored document cannot resume its previous grant");

  // A functioning denial fallback still suppresses the prompt on later loads.
  writesFail = true;
  assert.equal(await reload.setAnalyticsChoice("denied"), true);
  assert.equal(cookie, "__Host-recipavo-analytics-withdrawn=1");
  const fallback = await loadDocument("cookie-denial");
  assert.equal(fallback.getAnalyticsChoice(), "denied");
  assert.equal(fallback.trackPageview(null), null);

  writesFail = false;
  assert.equal(await reload.setAnalyticsChoice("denied"), true);
  cookie = "";
  const persisted = await loadDocument("storage-denial");
  assert.equal(persisted.getAnalyticsChoice(), "denied");
  assert.equal(persisted.trackPageview(null), null);
  await flushDispatch();
  assert.equal(sends.length, beforeWithdrawal + 1);

  await t.test("dispatch observes denial changes without a notification or a successful lock revocation", async () => {
    const isolated = await loadDocument("dispatch-denial");
    const older = "denied:" + (Date.now() + 60_000);
    cookie = "";
    stored.set(currentKey, older);
    let expected = sends.length;
    async function checkSend(permitted: boolean) {
      isolated.track("Recipe Search");
      await flushDispatch();
      if (permitted) expected++;
      assert.equal(sends.length, expected);
    }
    assert.equal(await isolated.setAnalyticsChoice("granted"), true);
    await checkSend(true);
    stored.set(currentKey, "denied:1"); // Expiry alone cannot withdraw a newer explicit choice.
    await checkSend(true);
    stored.set(currentKey, "denied:" + (Date.now() + 120_000));
    await checkSend(false);
    assert.equal(isolated.getAnalyticsChoice(), "denied");
    assert.equal(await isolated.setAnalyticsChoice("granted"), true);
    cookie = "__Host-recipavo-analytics-withdrawn=1";
    await checkSend(false);
    assert.equal(await isolated.setAnalyticsChoice("granted"), true);
    storageFails = true;
    await checkSend(false);
    storageFails = false;
    assert.equal(await isolated.setAnalyticsChoice("granted"), true);
    await checkSend(true);
    window.dispatchEvent(new Event("pagehide"));
  });

  await t.test("withdrawal messages invalidate pending grants and cannot invalidate a later explicit grant", async () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, "BroadcastChannel");
    const channels: TestChannel[] = [];
    const messages: string[] = [];
    class TestChannel {
      onmessage: ((event: { data: string }) => void) | null = null;
      closed = false;
      constructor() { channels.push(this); }
      close() { this.closed = true; }
      postMessage(value: string) {
        messages.push(value);
        throw new DOMException("Synthetic channel unavailability", "InvalidStateError");
      }
    }
    Object.defineProperty(globalThis, "BroadcastChannel", { configurable: true, value: TestChannel });
    try {
      const isolated = await loadDocument("withdrawal-message");
      const pending = isolated.setAnalyticsChoice("granted");
      channels[0].onmessage!({ data: "withdraw" });
      assert.equal(await pending, false);
      assert.equal(channels[0].closed, true);
      assert.equal(await isolated.setAnalyticsChoice("granted"), true);
      const previous = channels[1];
      assert.equal(await isolated.setAnalyticsChoice("denied"), true, "the lock still succeeds when posting throws");
      assert.deepEqual(messages, ["withdraw"]);
      assert.equal(previous.closed, true);
      assert.equal(await isolated.setAnalyticsChoice("granted"), true);
      previous.onmessage!({ data: "withdraw" });
      const before = sends.length;
      isolated.track("Recipe Search");
      await flushDispatch();
      assert.equal(sends.length, before + 1);
      window.dispatchEvent(new Event("pagehide"));
      assert.ok(channels.every(channel => channel.closed));
    } finally {
      if (original) Object.defineProperty(globalThis, "BroadcastChannel", original);
      else Reflect.deleteProperty(globalThis, "BroadcastChannel");
    }
  });

  const beforeWithoutLocks = sends.length;
  // Without an origin-wide lock manager, even an explicit click must fail
  // closed. A legacy affirmative record is still readable in this document.
  stored.set(currentKey, stale);
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: {} });
  assert.equal(persisted.analyticsAvailable(), false);
  assert.equal(await persisted.setAnalyticsChoice("granted"), false);
  persisted.track("Recipe Search");
  assert.equal(persisted.trackPageview(null), null);
  await flushDispatch();
  assert.equal(sends.length, beforeWithoutLocks);
});

test("Analytics choice feedback distinguishes failures and ignores obsolete decisions", async (t) => {
  const deferred = () => {
    let settle: (saved: boolean) => void = () => { throw Error("not initialized"); };
    const promise = new Promise<boolean>(resolve => { settle = resolve; });
    return { promise, settle };
  };
  const makeFixture = () => {
    const attempt = { current: 0 };
    const feedback: AnalyticsChoiceFailure[] = [];
    const pendingStates: boolean[] = [];
    let focused = 0;
    const run = (next: "granted" | "denied", save: () => Promise<boolean>) =>
      applyAnalyticsChoice(attempt, next, save, value => feedback.push(value), () => { focused++; }, value => pendingStates.push(value));
    return { attempt, feedback, pendingStates, run, focusCount: () => focused };
  };

  await t.test("failed grant is reported without moving focus; successful retry clears it", async () => {
    const f = makeFixture();
    await f.run("granted", async () => false);
    assert.deepEqual(f.feedback, ["grant"]);
    assert.equal(f.focusCount(), 0);
    await f.run("granted", async () => true);
    assert.deepEqual(f.feedback, ["grant", null]);
    assert.equal(f.focusCount(), 1);
  });

  await t.test("failed denial retains its distinct feedback", async () => {
    const f = makeFixture();
    await f.run("denied", async () => false);
    assert.deepEqual(f.feedback, ["denial"]);
    assert.equal(f.focusCount(), 0);
  });

  await t.test("unexpected rejection fails without unhandled promise", async () => {
    const f = makeFixture();
    await f.run("granted", async () => { throw Error("synthetic"); });
    assert.deepEqual(f.feedback, ["grant"]);
    assert.equal(f.focusCount(), 0);
  });

  await t.test("older grant failure cannot replace a later successful denial", async () => {
    const f = makeFixture();
    const earlier = deferred();
    const first = f.run("granted", () => earlier.promise);
    await f.run("denied", async () => true);
    earlier.settle(false);
    await first;
    assert.deepEqual(f.feedback, [null]);
    assert.equal(f.focusCount(), 1);
  });

  await t.test("older successful grant cannot move focus after a later failed denial", async () => {
    const f = makeFixture();
    const earlier = deferred();
    const first = f.run("granted", () => earlier.promise);
    await f.run("denied", async () => false);
    earlier.settle(true);
    await first;
    assert.deepEqual(f.feedback, ["denial"]);
    assert.equal(f.focusCount(), 0);
  });

  await t.test("older denial failure cannot replace a later successful grant", async () => {
    const f = makeFixture();
    const earlier = deferred();
    const first = f.run("denied", () => earlier.promise);
    await f.run("granted", async () => true);
    earlier.settle(false);
    await first;
    assert.deepEqual(f.feedback, [null]);
    assert.equal(f.focusCount(), 1);
  });

  await t.test("component cleanup invalidates an outstanding result", async () => {
    const f = makeFixture();
    const earlier = deferred();
    const first = f.run("granted", () => earlier.promise);
    f.attempt.current++;
    earlier.settle(true);
    await first;
    assert.deepEqual(f.feedback, []);
    assert.equal(f.focusCount(), 0);
  });

  await t.test("only the latest choice can clear pending feedback", async () => {
    const f = makeFixture();
    const earlier = deferred();
    const latest = deferred();
    const first = f.run("granted", () => earlier.promise);
    const second = f.run("denied", () => latest.promise);
    assert.deepEqual(f.pendingStates, [true, true]);
    earlier.settle(true);
    await first;
    assert.deepEqual(f.pendingStates, [true, true]);
    assert.deepEqual(f.feedback, []);
    assert.equal(f.focusCount(), 0);
    latest.settle(false);
    await second;
    assert.deepEqual(f.pendingStates, [true, true, false]);
    assert.deepEqual(f.feedback, ["denial"]);
    assert.equal(f.focusCount(), 0);
  });

  await t.test("all four languages have distinct grant and denial failure copy", () => {
    for (const labels of Object.values(privacyCopy)) {
      assert.ok(labels.grantFailed.trim());
      assert.notEqual(labels.grantFailed, labels.saveFailed);
    }
    assert.equal(Object.keys(privacyCopy).length, 4);
  });
});
