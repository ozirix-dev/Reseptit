import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";

const api = "http://127.0.0.1:58521";
const publishable = process.env.BOOK_TEST_PUBLISHABLE;
const service = process.env.BOOK_TEST_SERVICE;
assert.ok(publishable && service, "local test keys required");
// Auth Admin endpoints require a service_role JWT in the Bearer header.
// sb_secret_* is an API key, not a JWT; keep it usable as an apikey elsewhere.
const adminJwt = process.env.BOOK_TEST_SERVICE_ROLE_JWT || service;
function assertLocalServiceRoleJwt(value) {
  assert.ok(typeof value === "string" && value.split(".").length === 3,
    "Auth Admin requires a local service_role JWT; set BOOK_TEST_SERVICE_ROLE_JWT from local Supabase status (sb_secret_* is not a JWT)");
  let claims;
  try { claims = JSON.parse(Buffer.from(value.split(".")[1], "base64url").toString("utf8")); }
  catch { assert.fail("Invalid local service_role JWT payload"); }
  assert.equal(claims.role, "service_role", "Auth Admin requires a service_role JWT");
}
assertLocalServiceRoleJwt(adminJwt);
assert.notEqual(adminJwt, publishable, "Admin Bearer token must not be the publishable key");

async function request(path, body, { token, key = publishable, status = 200 } = {}) {
  const response = await fetch(api + path, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => null);
  if (Array.isArray(status)) assert.ok(status.includes(response.status), path + " status " + response.status);
  else assert.equal(response.status, status, path + (typeof result?.code === "string" ? " (" + result.code + ")" : ""));
  return { result, cache: response.headers.get("Cache-Control") };
}
async function session() {
  const email = randomUUID() + "@example.test";
  const { result: link } = await request("/auth/v1/admin/generate_link", { type: "magiclink", email }, { key: service, token: adminJwt });
  const { result } = await request("/auth/v1/verify", { email, token: link.email_otp ?? link.properties?.email_otp, type: "email" });
  assert.ok(result.access_token && result.user.id);
  return result;
}
const a = await session(), b = await session();
assert.notEqual(a.user.id, b.user.id);
const rpc = (name, body, user, status = 200) => request("/rest/v1/rpc/recipe_book_" + name, body, { token: user?.access_token, status });
const privileged = (name, body) => request("/rest/v1/rpc/recipe_book_" + name, body, { key: service });
const payload = { title: "Savuinen porkkana", ingredients: [{ item: "porkkana", amount: null, unit: "" }],
  instructions: ["Kypsennä ja tarjoa."], servings: null, sourceUrl: null, notes: "Yksityiset muistiinpanot" };
const write = (action, target, revision, value, request_id = randomUUID(), rights_version = null) =>
  ({ action, target, expected_revision: revision, value, request_id, rights_version });
const create = write("create", null, null, payload);
const created = await rpc("write", create, a);
assert.match(created.cache ?? "", /private.*no-store/i);
const first = created.result;
// Page API enforces ownership, aligned offsets and editorial role.
const firstPage = await rpc("page", { kind: "recipes", page_offset: 0 }, a);
assert.equal(firstPage.result.length, 1);
assert.equal(firstPage.result[0].id, first.id);
assert.deepEqual((await rpc("page", { kind: "recipes", page_offset: 0 }, b)).result, []);
assert.deepEqual((await rpc("page", { kind: "recipes", page_offset: 100 }, a)).result, []);
// Real 101+ item boundary: the oldest record must remain reachable.
const bulkIds = [];
for (let index = 0; index < 101; index++) {
  const added = (await rpc("write", write("create", null, null,
    { ...payload, title: "Sivutustesti " + String(index).padStart(3, "0") }), a)).result;
  bulkIds.push(added.id);
}
const page0 = (await rpc("page", { kind: "recipes", page_offset: 0 }, a)).result;
const page1 = (await rpc("page", { kind: "recipes", page_offset: 100 }, a)).result;
assert.equal(page0.length, 100);
assert.equal(page1.length, 2);
assert.equal(new Set([...page0, ...page1].map(item => item.id)).size, 102);
assert.ok([...page0, ...page1].some(item => item.id === first.id));
const cursor0 = (await rpc("cursor_page", { kind: "recipes", after_cursor: null }, a)).result;
assert.equal(cursor0.items.length, 100);
assert.ok(cursor0.nextCursor?.at && cursor0.nextCursor?.id);
const addedBetweenPages = (await rpc("write", write("create", null, null,
  { ...payload, title: "Concurrent insert before cursor" }), a)).result;
// Removing a previously seen record must not shift the keyset boundary.
const removedBeforeCursor = cursor0.items[0].id;
assert.ok(bulkIds.includes(removedBeforeCursor));
await rpc("write", write("delete", removedBeforeCursor, 1, null), a);
const cursor1 = (await rpc("cursor_page", { kind: "recipes", after_cursor: cursor0.nextCursor }, a)).result;
assert.equal(cursor1.items.length, 2);
assert.equal(new Set([...cursor0.items, ...cursor1.items].map(item => item.id)).size, 102);
assert.ok(!cursor1.items.some(item => item.id === addedBetweenPages.id));
await rpc("write", write("delete", addedBetweenPages.id, 1, null), a);
await rpc("cursor_page", { kind: "recipes", after_cursor: { at: "bad", id: "bad" } }, a, 400);
await rpc("cursor_page", { kind: "recipes", after_cursor: { ...cursor0.nextCursor, extra: true } }, a, 400);
await rpc("cursor_page", { kind: "proposals", after_cursor: cursor0.nextCursor }, a, 400);
assert.equal(cursor0.nextCursor.kind, "recipes");
await rpc("cursor_page", { kind: "editorial", after_cursor: null }, a, [401,403,404]);
assert.deepEqual((await rpc("cursor_page", { kind: "recipes", after_cursor: null }, b)).result.items, []);

assert.deepEqual((await rpc("page", { kind: "recipes", page_offset: 100 }, b)).result, []);
for (const id of bulkIds.filter(id => id !== removedBeforeCursor)) await rpc("write", write("delete", id, 1, null), a);
await rpc("page", { kind: "recipes", page_offset: -1 }, a, 400);
await rpc("page", { kind: "recipes", page_offset: 1 }, a, 400);
await rpc("page", { kind: "editorial", page_offset: 0 }, a, [401,403,404]);
assert.deepEqual((await rpc("write", create, a)).result, first);
await rpc("write", { ...create, value: { ...payload, title: "Toinen sisältö" } }, a, 400);
assert.equal((await rpc("read", {}, b)).result.recipes.length, 0);
assert.equal((await rpc("read", { recipe_id: first.id }, b)).result, null);
await rpc("write", write("update", first.id, 1, payload), b, [409, 500]);
await rpc("write", write("delete", first.id, 1, null), b, [409, 500]);
await rpc("read", {}, null, [401, 403, 404]);
await rpc("editorial", {}, b, [401, 403, 404]);

const changed = { ...payload, title: "Paahdetut porkkanat" };
const updated = (await rpc("write", write("update", first.id, 1, changed), a)).result;
assert.equal(updated.revision, 2);
await rpc("write", write("update", first.id, 1, payload), a, [409, 500]);
await rpc("write", write("propose", first.id, 2, null), a, 400);
const proposal = (await rpc("write", write("propose", first.id, 2, null, undefined, "recipe-proposal-v1"), a)).result;
assert.equal(proposal.status, "checking");
const duplicateSubmit = (await rpc("write", write("propose", first.id, 2, null, undefined, "recipe-proposal-v1"), a)).result;
assert.equal(duplicateSubmit.id, proposal.id);
assert.equal((await rpc("read", {}, b)).result.proposals.length, 0);
await rpc("check_input", { proposal_id: proposal.id, submitter: a.user.id }, b, [401, 403, 404]);
assert.equal((await privileged("check_input", { proposal_id: proposal.id, submitter: b.user.id })).result, null);
const checkArgs = { proposal_id: proposal.id, submitter: a.user.id };
const input = (await privileged("check_input", checkArgs)).result;
assert.equal(input.snapshot.title, changed.title);
assert.equal("notes" in input.snapshot, false);
assert.equal(input.snapshot.servings, null);
const newer = { ...payload, title: "Yksityinen uudempi versio" };
const final = (await rpc("write", write("update", first.id, 2, newer), a)).result;
assert.equal(final.revision, 3);
assert.equal((await privileged("check_input", checkArgs)).result.snapshot.title, changed.title);
const finishArgs = { ...checkArgs, assessment: "owner_review_pending", corpus_revision: "7".repeat(40),
  public_matches: [], review_detail: { fixture: true } };
assert.match(input.queueRevision, /^[0-9]+$/);
for (const revision of [null, (BigInt(input.queueRevision) - 1n).toString()]) {
  assert.equal((await privileged("check_finish", { ...finishArgs, queue_revision: revision })).result, false);
  // check_input only returns the owner's still-checking proposal, its snapshot and the current queue revision.
  assert.deepEqual((await privileged("check_input", checkArgs)).result, input);
}
assert.equal((await privileged("check_finish", { ...finishArgs, queue_revision: input.queueRevision })).result, true);

assert.match(b.user.id, /^[0-9a-f-]{36}$/);
execFileSync("psql", ["-X","-v","ON_ERROR_STOP=1","-q","-c", "insert into recipe_book.editorial_users values ('" + b.user.id + "')"],
  { env: { ...process.env, PGHOST: "127.0.0.1", PGPORT: "58522", PGUSER: "postgres", PGDATABASE: "postgres", PGPASSWORD: "postgres" }, stdio: "pipe" });
const { result: queue, cache } = await rpc("editorial", {}, b);
assert.match(cache ?? "", /private.*no-store/i);
assert.equal(queue.length, 1);
assert.equal((await rpc("page", { kind: "editorial", page_offset: 0 }, b)).result.length, 1);

 // Boundary fixture for both owner proposal pages and editorial pages.
 // The already-approved proposal above is not in the pending editorial queue.
const proposalFixtures = [];
for (let index = 0; index < 101; index++) {
  const draft = (await rpc("write", write("create", null, null,
    { ...payload, title: "Ehdotussivutus " + String(index).padStart(3, "0") }), a)).result;
  const submitted = (await rpc("write", write("propose", draft.id, 1, null,
    undefined, "recipe-proposal-v1"), a)).result;
  const input = (await privileged("check_input", {
    proposal_id: submitted.id, submitter: a.user.id
  })).result;
  assert.equal((await privileged("check_finish", {
    proposal_id: submitted.id, submitter: a.user.id, queue_revision: input.queueRevision,
    assessment: "owner_review_pending", corpus_revision: "7".repeat(40),
    public_matches: [], review_detail: { fixture: true }
  })).result, true);
  proposalFixtures.push({ recipeId: draft.id, proposalId: submitted.id });
}
const ownerProposals0 = (await rpc("page", { kind: "proposals", page_offset: 0 }, a)).result;
const ownerProposals1 = (await rpc("page", { kind: "proposals", page_offset: 100 }, a)).result;
assert.equal(ownerProposals0.length, 100);
assert.ok(ownerProposals1.length >= 2);
assert.equal(new Set([...ownerProposals0, ...ownerProposals1].map(item => item.id)).size,
  ownerProposals0.length + ownerProposals1.length);
assert.deepEqual((await rpc("page", { kind: "proposals", page_offset: 0 }, b)).result, []);
const editorial0 = (await rpc("page", { kind: "editorial", page_offset: 0 }, b)).result;
const editorial1 = (await rpc("page", { kind: "editorial", page_offset: 100 }, b)).result;
assert.equal(editorial0.length, 100);
assert.equal(editorial1.length, 2);
assert.equal(new Set([...editorial0, ...editorial1].map(item => item.id)).size, 102);
const proposalsCursor0 = (await rpc("cursor_page", { kind: "proposals", after_cursor: null }, a)).result;
const proposalsCursor1 = (await rpc("cursor_page", {
  kind: "proposals", after_cursor: proposalsCursor0.nextCursor
}, a)).result;
assert.equal(proposalsCursor0.items.length, 100);
assert.equal(proposalsCursor0.nextCursor.kind, "proposals");
assert.equal(proposalsCursor1.items.length, 2);
assert.equal(new Set([...proposalsCursor0.items, ...proposalsCursor1.items].map(item => item.id)).size, 102);
const editorialCursor0 = (await rpc("cursor_page", { kind: "editorial", after_cursor: null }, b)).result;
const editorialCursor1 = (await rpc("cursor_page", {
  kind: "editorial", after_cursor: editorialCursor0.nextCursor
}, b)).result;
assert.equal(editorialCursor0.items.length, 100);
assert.equal(editorialCursor0.nextCursor.kind, "editorial");
await rpc("cursor_page", { kind: "recipes", after_cursor: editorialCursor0.nextCursor }, a, 400);
assert.equal(editorialCursor1.items.length, 2);
assert.equal(new Set([...editorialCursor0.items, ...editorialCursor1.items].map(item => item.id)).size, 102);
assert.deepEqual((await rpc("cursor_page", { kind: "proposals", after_cursor: null }, b)).result.items, []);

for (const item of proposalFixtures) {
  await rpc("write", write("delete", item.recipeId, 1, null), a);
}

assert.equal(queue[0].id, proposal.id);
assert.equal(queue[0].snapshot.title, changed.title);
assert.equal("notes" in queue[0].snapshot, false);
assert.equal("owner_id" in queue[0], false);
await rpc("editorial", { proposal_id: proposal.id, expected_revision: 2, decision: "rejected" }, a, [401, 403, 404]);
const decisionResponse = await rpc("editorial", { proposal_id: proposal.id, expected_revision: 2, decision: "approved_for_preparation" }, b);
assert.match(decisionResponse.cache ?? "", /private.*no-store/i);
const decision = decisionResponse.result;
assert.equal(decision.status, "approved_for_preparation");
assert.equal((await rpc("read", {}, a)).result.proposals[0].status, decision.status);
assert.equal((await rpc("read", {}, a)).result.proposals[0].review_detail, undefined);

 // Exercise the remaining editorial decisions on distinct version-locked submissions.
for (const editorialDecision of ["changes_requested", "rejected"]) {
  const draft = (await rpc("write", write("create", null, null,
    { ...payload, title: "Toimituspäätös " + editorialDecision }), a)).result;
  const submitted = (await rpc("write", write("propose", draft.id, 1, null,
    undefined, "recipe-proposal-v1"), a)).result;
  const check = (await privileged("check_input", { proposal_id: submitted.id, submitter: a.user.id })).result;
  assert.equal((await privileged("check_finish", {
    proposal_id: submitted.id, submitter: a.user.id, queue_revision: check.queueRevision,
    assessment: "owner_review_pending", corpus_revision: "7".repeat(40),
    public_matches: [], review_detail: { fixture: true }
  })).result, true);
  const review = (await rpc("editorial", {}, b)).result;
  assert.ok(review.some(item => item.id === submitted.id));
  const decisionResponse = await rpc("editorial", {
    proposal_id: submitted.id, expected_revision: 1, decision: editorialDecision
  }, b);
  assert.match(decisionResponse.cache ?? "", /private.*no-store/i);
  const result = decisionResponse.result;
  assert.equal(result.status, editorialDecision);
  assert.equal((await rpc("read", {}, a)).result.proposals.find(item => item.id === submitted.id).status, editorialDecision);
  await rpc("write", write("delete", draft.id, 1, null), a);
}

await rpc("write", write("withdraw", proposal.id, 2, null), a);
assert.equal((await rpc("read", {}, a)).result.proposals[0].status, "withdrawn");
assert.equal((await rpc("editorial", {}, b)).result.length, 0);
await rpc("write", write("delete", first.id, 3, null), a);
const own = (await rpc("read", {}, a)).result;
assert.equal(own.recipes.length, 0);
assert.equal(own.proposals.length, 0);
console.log("PASS: two email OTP sessions, owner isolation, idempotency, revisions, locked snapshot, editorial authorization, withdrawal, deletion and no-store");

// Exercise the production handler with real local auth and PostgREST, rebinding only its fixed origin.
const workerPath = new URL("../../site/functions/api/recipe-book-check.ts", import.meta.url);
const { onRequest } = await import(workerPath.href);
const { siteContent } = await import(new URL("../../site/src/generated/content.generated.ts", import.meta.url).href);
const originalFetch = globalThis.fetch;
const project = "https://yczkmjwbxmjzsjgevheh.supabase.co";
const origin = "http://127.0.0.1:4173";
const revision = "a".repeat(40);
const corpus = siteContent.recipes.map(recipe => ({
  recipeId: recipe.recipeId, title: recipe.title, locale: recipe.locale, servings: recipe.servings,
  ingredients: recipe.kitchenIngredients ?? recipe.ingredients, instructions: recipe.instructionsText,
  cookingMethods: recipe.cookingMethod, category: recipe.category, sourcePath: recipe.routePath,
}));
const env = {
  ASSETS: { fetch: async request => {
    assert.equal(new URL(request.url).pathname, "/data/recipe-book-corpus.json");
    return Response.json({ schemaVersion: 1, revision, recipes: corpus });
  } },
  RECIPAVO_BOOK_ENABLED: "true", RECIPAVO_BOOK_ALLOWED_ORIGIN: origin,
  RECIPAVO_BOOK_SERVICE_KEY: service, RECIPAVO_BOOK_PUBLISHABLE_KEY: publishable,
  RECIPAVO_BOOK_RELEASE_SHA: revision,
};
async function callChecker(id, session, config = env) {
  const request = new Request(origin + "/api/recipe-book-check", {
    method: "POST", headers: { Authorization: "Bearer " + session.access_token, Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ id }),
  });
  return onRequest({ request, env: config });
}
globalThis.fetch = async (url, init) => {
  const target = new URL(url);
  if (target.origin === project) return originalFetch(api + target.pathname, init);
  assert.equal(target.origin, api, "test may only fetch the isolated local service");
  return originalFetch(url, init);
};
try {
  const known = siteContent.recipes.find(item => item.recipeId === "kermainen-lohipata" && item.locale === "fi");
  assert.ok(known);
  const duplicate = { title: known.title, ingredients: (known.kitchenIngredients ?? known.ingredients)
    .map(({ item, amount, unit }) => ({ item, amount, unit })), instructions: known.instructionsText,
    servings: known.servings, sourceUrl: null };
  const saved = (await rpc("write", write("create", null, null, duplicate), a)).result;
  const offer = (await rpc("write", write("propose", saved.id, 1, null, undefined, "recipe-proposal-v1"), a)).result;
  assert.equal((await callChecker(offer.id, b)).status, 404);
  assert.equal((await callChecker(offer.id, a, { ...env, RECIPAVO_BOOK_ENABLED: "false" })).status, 404);
  assert.equal((await callChecker(offer.id, a, { ...env, ASSETS: undefined })).status, 503);
  assert.equal((await callChecker(offer.id, a, { ...env, RECIPAVO_BOOK_RELEASE_SHA: undefined })).status, 404);
  assert.equal((await callChecker(offer.id, a, { ...env, ASSETS: { fetch: async () => Response.json({ schemaVersion: 1, revision: "b".repeat(40), recipes: corpus }) } })).status, 503);
  assert.equal((await rpc("read", {}, a)).result.proposals.find(item => item.id === offer.id).status, "checking");
  const result = await callChecker(offer.id, a);
  assert.equal(result.status, 200);
  assert.match(result.headers.get("Cache-Control") ?? "", /private.*no-store/);
  assert.equal((await result.json()).status, "duplicate_blocked");
  const ownProposal = (await rpc("read", {}, a)).result.proposals.find(item => item.id === offer.id);
  assert.equal(ownProposal.status, "duplicate_blocked");
  assert.ok(ownProposal.publicMatches.some(item => item.path === known.routePath));
  assert.equal((await rpc("editorial", {}, b)).result.length, 0);
  await rpc("write", write("delete", saved.id, 1, null), a);
} finally {
  globalThis.fetch = originalFetch;
}
console.log("PASS: protected server classification against the published corpus with real local auth and database");

const { testEditorialHandoff } = await import('./recipe-book-editorial-handoff.mjs');
await testEditorialHandoff({ api, publishable, author: a, editor: b, rpc, write, privileged });
console.log("PASS: private editorial handoff, locked FI draft, replay protection and withdrawal");
