import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { type TestContext } from "node:test";
import { classifyProposal, onRequest } from "../functions/api/recipe-book-check";
import type { SimilarityRecipe } from "../src/content/recipe-similarity";
import { BookError, makeBookClient, type EditorialProposal, type WriteAction } from "../src/features/recipe-book/recipe-book-client";

const snapshot = {
  title: "Synteettinen sämpylä", servings: 4, sourceUrl: null,
  ingredients: [
    { item: "vehnäjauho", amount: 400, unit: "g" }, { item: "maito", amount: 200, unit: "ml" },
    { item: "kananmuna", amount: 80, unit: "g" }, { item: "voi", amount: 40, unit: "g" },
    { item: "kuivahiiva", amount: 8, unit: "g" }, { item: "suola", amount: 4, unit: "g" },
  ], instructions: ["Vaivaa, kohota ja paista uunissa."],
};
const unrelated: SimilarityRecipe = {
  recipeId: "public-fixture", title: "Synteettinen kalakeitto", locale: "fi", servings: 4,
  ingredients: [{ item: "lohi", amount: 600, unit: "g" }, { item: "peruna", amount: 800, unit: "g" },
    { item: "porkkana", amount: 300, unit: "g" }, { item: "vesi", amount: 1000, unit: "ml" }],
  instructions: ["Keitä perunat ja kypsennä kala."], sourcePath: "/fi/paaruoat/public-fixture/",
};
function input(pending = false) {
  return { id: randomUUID(), snapshot, queueRevision: "1",
    pending: pending ? [{ id: randomUUID(), snapshot }] : [] };
}

test("the public projection is stable while a private duplicate remains internally held", () => {
  const baseline = classifyProposal(input(), [unrelated]);
  const held = classifyProposal(input(true), [unrelated]);
  assert.equal(baseline.result, "owner_review_pending");
  assert.equal(held.result, "clarification_needed");
  assert.equal(baseline.publicResult, "review_pending");
  assert.equal(held.publicResult, baseline.publicResult);
  assert.deepEqual(held.publicMatches, baseline.publicMatches);
  assert.equal(held.detail[0].status, "MATERIAL_DUPLICATE");
});

test("a published duplicate and its links stay visible with a full private match list", () => {
  const candidate = input();
  const published: SimilarityRecipe = { ...snapshot, sourceUrl: undefined, recipeId: "zz-public", locale: "fi",
    sourcePath: "/fi/leivat/zz-public/" };
  const baseline = classifyProposal(candidate, [published]);
  const held = classifyProposal({ ...candidate,
    pending: Array.from({ length: 20 }, () => ({ id: randomUUID(), snapshot })) }, [published]);
  assert.equal(held.result, "duplicate_blocked");
  assert.equal(held.publicResult, "duplicate_blocked");
  assert.deepEqual(held.publicMatches, baseline.publicMatches);
  assert.deepEqual(held.publicMatches, [{ title: published.title, path: published.sourcePath }]);
});

function fixture(t: TestContext, inputs: ReturnType<typeof input>[], saves: (boolean | "missing-contract")[], anonymous = false) {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const user = randomUUID();
  const finish: Record<string, unknown>[] = [];
  const paths: string[] = [];
  let inputIndex = 0;
  let saveIndex = 0;
  globalThis.fetch = async (url, init) => {
    const target = new URL(String(url));
    paths.push(target.pathname);
    if (target.pathname === "/auth/v1/user") return Response.json({ id: user, is_anonymous: anonymous });
    if (target.pathname.endsWith("/recipe_book_check_input")) return Response.json(inputs[inputIndex++]);
    assert.equal(target.pathname, "/rest/v1/rpc/recipe_book_check_finish_v2");
    finish.push(JSON.parse(String(init?.body)));
    const result = saves[saveIndex++];
    return result === "missing-contract" ? Response.json({}, { status: 404 }) : Response.json(result);
  };
  const revision = "a".repeat(40);
  const origin = "http://127.0.0.1:4173";
  const env = {
    RECIPAVO_BOOK_ENABLED: "true", RECIPAVO_BOOK_ALLOWED_ORIGIN: origin,
    RECIPAVO_BOOK_SERVICE_KEY: "sb_secret_" + randomUUID(),
    RECIPAVO_BOOK_PUBLISHABLE_KEY: "sb_publishable_" + randomUUID(),
    RECIPAVO_BOOK_RELEASE_SHA: revision,
    ASSETS: { fetch: async () => Response.json({ schemaVersion: 1, revision, recipes: [unrelated] }) },
  };
  const request = new Request(origin + "/api/recipe-book-check", {
    method: "POST", headers: { Origin: origin, Authorization: "Bearer " + randomUUID(), "Content-Type": "application/json" },
    body: JSON.stringify({ id: inputs[0].id }),
  });
  return { request, env, finish, paths };
}

test("the Pages response uses the visible projection and the database receives both states", async t => {
  const setup = fixture(t, [input(true)], [true]);
  const response = await onRequest(setup);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("Cache-Control") ?? "", /private.*no-store/);
  assert.deepEqual(await response.json(), { status: "review_pending", projectionVersion: 1 });
  assert.equal(setup.finish.length, 1);
  assert.equal(setup.finish[0].assessment, "clarification_needed");
  assert.equal(setup.finish[0].visible_assessment, "review_pending");
  assert.deepEqual(setup.finish[0].public_matches, []);
  assert.ok(Array.isArray(setup.finish[0].review_detail));
});

test("a queue-version retry can change the internal hold without changing the visible result", async t => {
  const first = input();
  const second = { ...input(true), id: first.id, queueRevision: "2" };
  const setup = fixture(t, [first, second], [false, true]);
  const response = await onRequest(setup);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "review_pending", projectionVersion: 1 });
  assert.deepEqual(setup.finish.map(item => [item.queue_revision, item.assessment, item.visible_assessment]),
    [["1", "owner_review_pending", "review_pending"], ["2", "clarification_needed", "review_pending"]]);
});

test("a new server against an old database fails closed without falling back to the old writer", async t => {
  const setup = fixture(t, [input(true)], ["missing-contract"]);
  const response = await onRequest(setup);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {});
  assert.equal(setup.finish.length, 1);
  assert.equal(setup.paths.includes("/rest/v1/rpc/recipe_book_check_finish"), false);
});

test("two changed queue versions retain the existing bounded conflict response", async t => {
  const candidate = input(true);
  const setup = fixture(t, [candidate, { ...candidate, queueRevision: "2" }], [false, false]);
  const response = await onRequest(setup);
  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), {});
  assert.equal(setup.finish.length, 2);
});

test("an anonymous Auth session never reaches either private check RPC", async t => {
  const setup = fixture(t, [input(true)], [true], true);
  const response = await onRequest(setup);
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {});
  assert.deepEqual(setup.paths, ["/auth/v1/user"]);
  assert.equal(setup.finish.length, 0);
});

function clientFixture(t: TestContext) {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  let payload: unknown;
  const requests: { path: string; body: Record<string, unknown> }[] = [];
  globalThis.fetch = async (url, init) => {
    requests.push({ path: new URL(String(url), "http://127.0.0.1:4173").pathname,
      body: JSON.parse(String(init?.body)) });
    return Response.json(payload);
  };
  return { client: makeBookClient({ url: "http://127.0.0.1:58521", key: randomUUID() }), token: randomUUID(),
    respond: (value: unknown) => { payload = value; }, requests };
}
const requiresProjection = (error: unknown) => error instanceof BookError &&
  error.status === 503 && error.code === "BOOK_PROJECTION_REQUIRED";

test("the browser refuses old list, cursor and nonempty page responses before displaying private states", async t => {
  const { client, token, respond } = clientFixture(t);
  const oldProposal = { id: randomUUID(), recipeId: randomUUID(), revision: 1, status: "clarification_needed",
    publicMatches: [{ title: "Legacy match", path: "/fi/leivat/legacy/" }] };
  respond({ recipes: [], proposals: [oldProposal], isEditor: false });
  await assert.rejects(client.list(token), requiresProjection);
  for (const kind of ["recipes", "proposals", "editorial"] as const) {
    respond({ items: [oldProposal], nextCursor: null });
    await assert.rejects(client.cursorPage(token, kind, null), requiresProjection);
    respond([oldProposal]);
    await assert.rejects(client.page(token, kind, 100), requiresProjection);
  }
  for (const projectionVersion of [0, "1", null]) {
    respond({ recipes: [], proposals: [oldProposal], isEditor: false, projectionVersion });
    await assert.rejects(client.list(token), requiresProjection);
  }
});

test("an incompatible pagination retry cannot append a legacy row or trigger an unversioned fallback", async t => {
  const { client, token, respond, requests } = clientFixture(t);
  const cursor = { kind: "proposals" as const, at: "2026-12-12T00:00:00Z", id: randomUUID() };
  const row = { id: randomUUID(), recipeId: randomUUID(), revision: 1, status: "review_pending", publicMatches: [] };
  respond({ items: [row], nextCursor: cursor, projectionVersion: 1 });
  const loaded = (await client.cursorPage<typeof row>(token, "proposals", null)).items;
  respond({ items: [{ ...row, id: randomUUID(), status: "clarification_needed" }], nextCursor: null });
  await assert.rejects(client.cursorPage(token, "proposals", cursor), requiresProjection);
  assert.deepEqual(loaded, [row]);
  respond({ items: [row], nextCursor: null, projectionVersion: 1 });
  assert.deepEqual((await client.cursorPage<typeof row>(token, "proposals", cursor)).items, [row]);
  assert.deepEqual(requests.map(request => request.path), Array(3).fill("/rest/v1/rpc/recipe_book_cursor_page"));
});

test("empty legacy arrays and null recipe reads remain harmless while unmarked object responses fail closed", async t => {
  const { client, token, respond } = clientFixture(t);
  for (const kind of ["recipes", "proposals", "editorial"] as const) {
    respond([]);
    assert.deepEqual(await client.page(token, kind, 100), []);
    respond({ items: [], nextCursor: null });
    await assert.rejects(client.cursorPage(token, kind, null), requiresProjection);
  }
  respond(null);
  assert.equal(await client.open(token, randomUUID()), null);
  respond({ id: randomUUID(), revision: 1, content: snapshot });
  await assert.rejects(client.open(token, randomUUID()), requiresProjection);
  respond({ status: "owner_review_pending" });
  await assert.rejects(client.check(token, randomUUID()), requiresProjection);
  respond({ status: "review_pending", projectionVersion: 1 });
  await client.check(token, randomUUID());
});

test("all write actions require projected receipts and preserve the request id on replay", async t => {
  const { client, token, respond, requests } = clientFixture(t);
  for (const action of ["create", "update", "delete", "propose", "withdraw"] satisfies WriteAction[]) {
    const id = randomUUID(), requestId = randomUUID();
    const oldReceipt = { id, revision: 1, ...(action === "propose" ? { status: "owner_review_pending" } : {}) };
    respond(oldReceipt);
    await assert.rejects(client.write(token, action, id, 1, null, requestId), requiresProjection);
    const receipt = { ...oldReceipt, ...(action === "propose" ? { status: "review_pending" } : {}), projectionVersion: 1 };
    respond(receipt);
    assert.deepEqual(await client.write(token, action, id, 1, null, requestId), receipt);
    assert.deepEqual(await client.write(token, action, id, 1, null, requestId), receipt);
    assert.deepEqual(requests.slice(-3).map(request => request.body.request_id), Array(3).fill(requestId));
  }
});

test("marked owner reads and pages preserve the safe public projection", async t => {
  const { client, token, respond } = clientFixture(t);
  const row = { id: randomUUID(), recipeId: randomUUID(), revision: 1, status: "review_pending", publicMatches: [] };
  const book = { recipes: [], proposals: [row], isEditor: false, projectionVersion: 1 };
  respond(book);
  assert.deepEqual(await client.list(token), book);
  respond([{ ...row, projectionVersion: 1 }]);
  assert.deepEqual(await client.page(token, "proposals", 0), [{ ...row, projectionVersion: 1 }]);
  const recipe = { id: row.recipeId, revision: 1, content: snapshot, projectionVersion: 1 };
  respond(recipe);
  assert.deepEqual(await client.open(token, row.recipeId), recipe);
});

test("the separate privileged editorial RPC keeps its existing decision contract", async t => {
  const { client, token, respond, requests } = clientFixture(t);
  const proposal: EditorialProposal = { id: randomUUID(), revision: 1, snapshot,
    rightsVersion: "recipe-proposal-v1", libraryRevision: "a".repeat(40) };
  respond([proposal]);
  assert.deepEqual(await client.editorial(token), [proposal]);
  respond({ id: proposal.id, status: "changes_requested" });
  assert.deepEqual(await client.decide(token, proposal, "changes_requested"), { id: proposal.id, status: "changes_requested" });
  assert.deepEqual(requests.map(request => request.path), Array(2).fill("/rest/v1/rpc/recipe_book_editorial"));
});
