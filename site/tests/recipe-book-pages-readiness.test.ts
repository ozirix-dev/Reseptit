import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import { performance } from "node:perf_hooks";

import { createRequire } from "node:module";
import type { RequestListener, ServerResponse } from "node:http";

const require = createRequire(import.meta.url);
const { waitForPagesRuntime } = require("../../supabase/tests/recipe-book-pages-readiness.cjs");
const origin = "http://127.0.0.1:4173";

async function setup(t: import("node:test").TestContext, respond: RequestListener) {
  const server = createServer(respond);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.closeAllConnections();
    return new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  });
  const worker = Object.assign(new EventEmitter(), { exitCode: null as number | null, signalCode: null });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  return { worker, origin, runtime: `http://127.0.0.1:${address.port}` };
}

function readiness(error: unknown) {
  assert.ok(error instanceof Error);
  assert.ok("readiness" in error, error);
  return error.readiness as { status: string; detail: string; budgetMs: number };
}

function boundedTestClock(readTime: () => number) {
  const deadline = performance.now() + 5000;
  return () => {
    assert.ok(performance.now() < deadline, "Readiness fixture did not complete within five seconds of real time");
    return readTime();
  };
}

function reply(response: ServerResponse, code: number) {
  response.writeHead(code, { "content-type": "application/json", "cache-control": "private, no-store" });
  response.end("{}");
}

test("waits for a delayed Function and verifies both HTTP contracts", async t => {
  const methods: (string | undefined)[] = [];
  const env = await setup(t, (request, response) => {
    assert.equal(request.url, "/api/recipe-book-check");
    methods.push(request.method);
    if (request.method === "POST") {
      assert.equal(request.headers.origin, origin);
      assert.equal(request.headers.authorization, undefined);
      reply(response, 401);
    } else {
      reply(response, methods.length === 1 ? 404 : 405);
    }
  });
  assert.equal((await waitForPagesRuntime({ ...env, budgetMs: 5000 })).status, "ready");
  assert.deepEqual(methods, ["GET", "GET", "POST"]);
});

test("identifies premature worker exit while the request is pending", async t => {
  let worker: Awaited<ReturnType<typeof setup>>["worker"];
  const env = await setup(t, () => {
    worker.exitCode = 17;
    worker.emit("exit", 17, null);
  });
  worker = env.worker;
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs: 5000 }),
    error => readiness(error).status === "process-exited" && readiness(error).detail === "Exit code 17");
  assert.equal(worker.listenerCount("exit"), 0);
});

test("the unauthenticated POST cannot outlive the shared readiness budget", async t => {
  let didPost = false;
  const env = await setup(t, (request, response) => {
    if (request.method === "GET") reply(response, 405);
    else didPost = true;
  });
  const budgetMs = 1000;
  const start = performance.now();
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs }),
    error => readiness(error).status === "http-unavailable" &&
      readiness(error).detail === "No HTTP response to unauthenticated POST" && readiness(error).budgetMs === budgetMs);
  assert.ok(didPost);
  assert.ok(performance.now() - start < 3500, "A stalled POST must be aborted");
});

test("preserves a persistent 404 when the budget expires just before the next GET", async t => {
  const budgetMs = 1000;
  let elapsed = 0;
  const methods: (string | undefined)[] = [];
  const env = await setup(t, (request, response) => {
    methods.push(request.method);
    // Leave time for the poll delay and the loop guard, but none for the next probe.
    if (methods.length === 2) elapsed = budgetMs - 2;
    reply(response, 404);
  });
  const now = boundedTestClock(() => elapsed === 0 ? 0 : Math.min(elapsed++, budgetMs));
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs, now }),
    error => readiness(error).status === "unexpected-function-response" && readiness(error).detail === "GET HTTP 404");
  assert.deepEqual(methods, ["GET", "GET"]);
});

test("preserves the GET response when no budget remains to start the POST", async t => {
  const budgetMs = 5000;
  let elapsed = 0;
  const methods: (string | undefined)[] = [];
  const env = await setup(t, (request, response) => {
    methods.push(request.method);
    elapsed = budgetMs;
    reply(response, 405);
  });
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs, now: boundedTestClock(() => elapsed) }),
    error => readiness(error).status === "unexpected-function-response" && readiness(error).detail === "GET HTTP 405");
  assert.deepEqual(methods, ["GET"]);
});

test("a valid POST response arriving at the deadline cannot signal readiness", async t => {
  const budgetMs = 5000;
  let elapsed = 0;
  const env = await setup(t, (request, response) => {
    if (request.method === "POST") elapsed = budgetMs;
    reply(response, request.method === "GET" ? 405 : 401);
  });
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs, now: boundedTestClock(() => elapsed) }),
    error => readiness(error).status === "unexpected-function-response" &&
      readiness(error).detail === "GET HTTP 405; unauthenticated POST HTTP 401");
});

test("reports a GET timeout after an earlier 404", async t => {
  const methods: (string | undefined)[] = [];
  const env = await setup(t, (request, response) => {
    methods.push(request.method);
    if (methods.length === 1) reply(response, 404);
  });
  const budgetMs = 1000;
  const start = performance.now();
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs }),
    error => readiness(error).status === "http-unavailable" &&
      readiness(error).detail === "No HTTP response to GET" && readiness(error).budgetMs === budgetMs);
  assert.ok(methods.length >= 2 && methods.every(method => method === "GET"));
  assert.ok(performance.now() - start < 3500, "A stalled GET must be aborted");
});

test("rejects a matching status served without the Function headers", async t => {
  const env = await setup(t, (_request, response) => {
    response.writeHead(405, { "content-type": "text/html" });
    response.end("<h1>Wrong handler</h1>");
  });
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs: 5000 }),
    error => readiness(error).status === "unexpected-function-response" && readiness(error).detail === "GET HTTP 405");
});

test("rejects an incorrect response from the unauthenticated POST", async t => {
  const env = await setup(t, (request, response) => reply(response, request.method === "GET" ? 405 : 403));
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs: 5000 }),
    error => readiness(error).status === "unexpected-function-response" && /POST HTTP 403/.test(readiness(error).detail));
});

test("rejects a public cache policy from a lookalike Function", async t => {
  const env = await setup(t, (request, response) => {
    if (request.method === "GET") reply(response, 405);
    else {
      response.writeHead(401, { "content-type": "application/json", "cache-control": "public, no-store" });
      response.end("{}");
    }
  });
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs: 5000 }),
    error => readiness(error).status === "unexpected-function-response" && /POST HTTP 401/.test(readiness(error).detail));
});

test("rejects GET 405 with no-store but without private", async t => {
  const env = await setup(t, (_request, response) => {
    response.writeHead(405, { "content-type": "application/json", "cache-control": "no-store" });
    response.end("{}");
  });
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs: 5000 }),
    error => readiness(error).status === "unexpected-function-response" && readiness(error).detail === "GET HTTP 405");
});
