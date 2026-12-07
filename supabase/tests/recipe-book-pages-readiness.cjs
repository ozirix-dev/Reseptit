const { performance } = require("node:perf_hooks");
const { setTimeout: delay } = require("node:timers/promises");

const STARTUP_BUDGET_MS = 60_000;
const REQUEST_BUDGET_MS = 1_200;
const POLL_INTERVAL_MS = 200;
const NOT_STARTED = Symbol("probe not started");

async function waitForPagesRuntime({ worker, runtime, origin, budgetMs = STARTUP_BUDGET_MS, now = () => performance.now() }) {
  const started = now();
  const stopped = new AbortController();
  const stop = () => stopped.abort();
  worker.once("error", stop);
  worker.once("exit", stop);

  let status = "http-unavailable";
  let detail = "No HTTP response";
  const remaining = () => Math.ceil(budgetMs - (now() - started));
  const evidence = () => ({ status, elapsedMs: Math.round(now() - started), budgetMs, detail });
  const fail = () => {
    const readiness = evidence();
    throw Object.assign(new Error(`Pages readiness ${status} (${readiness.elapsedMs}/${budgetMs} ms): ${detail}`), {
      readiness,
    });
  };
  const checkWorker = () => {
    if (stopped.signal.aborted || worker.exitCode != null || worker.signalCode != null) {
      status = "process-exited";
      detail = worker.signalCode ?? (worker.exitCode == null ? "Process could not start" : `Exit code ${worker.exitCode}`);
      fail();
    }
  };

  async function probe(method) {
    const timeLeft = remaining();
    if (timeLeft <= 0) return NOT_STARTED;
    let response;
    try {
      response = await fetch(new URL("/api/recipe-book-check", runtime), {
        method,
        headers: method === "POST" ? { Origin: origin } : undefined,
        redirect: "manual",
        signal: AbortSignal.any([stopped.signal, AbortSignal.timeout(Math.min(timeLeft, REQUEST_BUDGET_MS))]),
      });
    } catch {
      return null;
    }
    const cache = (response.headers.get("cache-control") ?? "").toLowerCase().split(",").map(item => item.trim());
    const contract = cache.includes("private") && cache.includes("no-store") && !cache.includes("public") &&
      /^application\/json(?:\s*;|$)/i.test(response.headers.get("content-type") ?? "");
    void response.body?.cancel().catch(() => {});
    return { code: response.status, contract };
  }

  try {
    while (remaining() > 0) {
      checkWorker();
      const get = await probe("GET");
      checkWorker();
      if (get === NOT_STARTED) break;
      if (get) {
        status = "unexpected-function-response";
        detail = `GET HTTP ${get.code}`;
        // A 404 may be a route that has not loaded yet or the Function failing closed.
        // Neither is readiness. Allow it only until the shared deadline.
        if (get.code !== 404) {
          if (get.code !== 405 || !get.contract) fail();
          const post = await probe("POST");
          checkWorker();
          if (post === NOT_STARTED) break;
          if (!post) {
            status = "http-unavailable";
            detail = "No HTTP response to unauthenticated POST";
          } else {
            detail += `; unauthenticated POST HTTP ${post.code}`;
            if (post.code !== 401 || !post.contract) fail();
            if (remaining() <= 0) fail();
            status = "ready";
            return evidence();
          }
        }
      } else {
        status = "http-unavailable";
        detail = "No HTTP response to GET";
      }
      const timeLeft = remaining();
      if (timeLeft > 0) {
        await delay(Math.min(timeLeft, POLL_INTERVAL_MS), undefined, { signal: stopped.signal }).catch(() => {});
      }
    }
    checkWorker();
    fail();
  } finally {
    worker.off("error", stop);
    worker.off("exit", stop);
  }
}

module.exports = { waitForPagesRuntime };
