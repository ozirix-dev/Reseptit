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
    return new Promise<void>(resolve => server.close(resolve));
  });
  const worker = Object.assign(new EventEmitter(), { exitCode: null as number | null, signalCode: null });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  return { worker, origin, runtime: `http://127.0.0.1:${address.port}` };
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
    error => error.readiness.status === "process-exited" && error.readiness.detail === "Exit code 17");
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
    error => error.readiness.status === "http-unavailable" && error.readiness.budgetMs === budgetMs);
  assert.ok(didPost);
  assert.ok(performance.now() - start < 3500, "A stalled POST must be aborted");
});

test("fails closed on a persistent 404", async t => {
  const env = await setup(t, (_request, response) => reply(response, 404));
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs: 1000 }),
    error => error.readiness.status === "unexpected-function-response" && error.readiness.detail === "GET HTTP 404");
});

test("rejects a matching status served without the Function headers", async t => {
  const env = await setup(t, (_request, response) => {
    response.writeHead(405, { "content-type": "text/html" });
    response.end("<h1>Wrong handler</h1>");
  });
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs: 5000 }),
    error => error.readiness.status === "unexpected-function-response" && error.readiness.detail === "GET HTTP 405");
});

test("rejects an incorrect response from the unauthenticated POST", async t => {
  const env = await setup(t, (request, response) => reply(response, request.method === "GET" ? 405 : 403));
  await assert.rejects(waitForPagesRuntime({ ...env, budgetMs: 5000 }),
    error => error.readiness.status === "unexpected-function-response" && /POST HTTP 403/.test(error.readiness.detail));
});
