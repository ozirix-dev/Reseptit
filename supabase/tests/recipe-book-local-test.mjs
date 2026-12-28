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
  const code = typeof result?.code === "string" && /^(?:[A-Z0-9]{5}|PGRST[A-Z0-9]{3})$/.test(result.code) ? result.code : null;
  const diagnostic = path + " status " + response.status + (code ? " code " + code : "");
  if (Array.isArray(status)) assert.ok(status.includes(response.status), diagnostic);
  else assert.equal(response.status, status, diagnostic);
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
const rpc = async (name, body, user, status = 200) => {
  const response = await request("/rest/v1/rpc/recipe_book_" + name, body, { token: user?.access_token, status });
  if (status === 200 && ["read", "write", "cursor_page"].includes(name) && response.result !== null) {
    assert.equal(response.result.projectionVersion, 1, name + " must identify the projected response");
  }
  if (status === 200 && name === "page") {
    assert.ok(Array.isArray(response.result));
    for (const row of response.result) assert.equal(row.projectionVersion, 1, "Every nonempty page row must be projected");
  }
  return response;
};
const privileged = (name, body, status = 200) => request("/rest/v1/rpc/recipe_book_" + name, body, { key: service, status });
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
// Updating an unread recipe can move it ahead of an issued cursor. The old
// cursor should still reach the other row, and a refresh should recover both.
const moved = cursor1.items.find(item => bulkIds.includes(item.id));
assert.ok(moved);
const movedTitle = "Updated across cursor";
await rpc("write", write("update", moved.id, 1, { ...payload, title: movedTitle }), a);
const tail = (await rpc("cursor_page", { kind: "recipes", after_cursor: cursor0.nextCursor }, a)).result;
assert.deepEqual(tail.items.map(item => item.id), [first.id]);
assert.equal(tail.nextCursor, null);
const fresh = (await rpc("cursor_page", { kind: "recipes", after_cursor: null }, a)).result;
assert.equal(fresh.items[0].id, moved.id);
assert.equal(fresh.items[0].revision, 2);
assert.equal(fresh.items[0].title, movedTitle);
assert.ok(fresh.nextCursor);
const rest = (await rpc("cursor_page", { kind: "recipes", after_cursor: fresh.nextCursor }, a)).result;
const refreshedIds = [...fresh.items, ...rest.items].map(item => item.id);
assert.equal(refreshedIds.length, 102);
assert.deepEqual(new Set(refreshedIds), new Set([
  ...bulkIds.filter(id => id !== removedBeforeCursor), first.id, addedBetweenPages.id,
]));
assert.equal(rest.nextCursor, null);
console.log("Recipe cursor update: old boundary and refreshed 102 distinct records passed.");
await rpc("write", write("delete", addedBetweenPages.id, 1, null), a);
await rpc("cursor_page", { kind: "recipes", after_cursor: { at: "bad", id: "bad" } }, a, 400);
await rpc("cursor_page", { kind: "recipes", after_cursor: { ...cursor0.nextCursor, extra: true } }, a, 400);
await rpc("cursor_page", { kind: "proposals", after_cursor: cursor0.nextCursor }, a, 400);
assert.equal(cursor0.nextCursor.kind, "recipes");
await rpc("cursor_page", { kind: "editorial", after_cursor: null }, a, [401,403,404]);
assert.deepEqual((await rpc("cursor_page", { kind: "recipes", after_cursor: null }, b)).result.items, []);

assert.deepEqual((await rpc("page", { kind: "recipes", page_offset: 100 }, b)).result, []);
for (const id of bulkIds.filter(id => id !== removedBeforeCursor)) {
  await rpc("write", write("delete", id, id === moved.id ? 2 : 1, null), a);
}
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
const updateRequest = write("update", first.id, 1, changed);
const updated = (await rpc("write", updateRequest, a)).result;
assert.deepEqual((await rpc("write", updateRequest, a)).result, updated);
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
const finishArgs = { ...checkArgs, assessment: "owner_review_pending", visible_assessment: "review_pending", corpus_revision: "7".repeat(40),
  public_matches: [], review_detail: { fixture: true } };
assert.match(input.queueRevision, /^[0-9]+$/);
for (const revision of [null, (BigInt(input.queueRevision) - 1n).toString()]) {
  assert.equal((await privileged("check_finish_v2", { ...finishArgs, queue_revision: revision })).result, false);
  // check_input only returns the owner's still-checking proposal, its snapshot and the current queue revision.
  assert.deepEqual((await privileged("check_input", checkArgs)).result, input);
}
assert.equal((await privileged("check_finish_v2", { ...finishArgs, queue_revision: input.queueRevision })).result, true);

assert.match(b.user.id, /^[0-9a-f-]{36}$/);
execFileSync("psql", ["-X","-v","ON_ERROR_STOP=1","-q","-c", "insert into recipe_book.editorial_users values ('" + b.user.id + "')"],
  { env: { ...process.env, PGHOST: "127.0.0.1", PGPORT: "58522", PGUSER: "postgres", PGDATABASE: "postgres", PGPASSWORD: "postgres" }, stdio: "pipe" });
const { result: queue, cache } = await rpc("editorial", {}, b);
assert.match(cache ?? "", /private.*no-store/i);
assert.equal(queue.length, 1);
assert.equal((await rpc("page", { kind: "editorial", page_offset: 0 }, b)).result.length, 1);

// SEC-02: the per-member limit of 20 open proposals is a private SQL function.
// The pagination boundary needs 102 pending proposals from one member, so this
// disposable database raises only that limit for the fixture and restores it.
const setOpenProposalLimit = limit => execFileSync("psql", ["-X","-v","ON_ERROR_STOP=1","-q","-c",
  "create or replace function recipe_book.max_open_proposals() returns integer language sql immutable set search_path = '' as $$ select " +
  Number(limit) + " $$"],
  { env: { ...process.env, PGHOST: "127.0.0.1", PGPORT: "58522", PGUSER: "postgres", PGDATABASE: "postgres", PGPASSWORD: "postgres" }, stdio: "pipe" });
setOpenProposalLimit(200);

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
  assert.equal((await privileged("check_finish_v2", {
    proposal_id: submitted.id, submitter: a.user.id, queue_revision: input.queueRevision,
    assessment: "owner_review_pending", visible_assessment: "review_pending", corpus_revision: "7".repeat(40),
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

// The real Auth/PostgREST path rejects a proposal above the open limit with
// HTTP 400 and SQLSTATE 23R01; the rejection writes no proposal or receipt.
setOpenProposalLimit(1);
{
  const draft = (await rpc("write", write("create", null, null, { ...payload, title: "Rajan yli" }), a)).result;
  const before = (await rpc("read", {}, a)).result.proposals.length;
  const response = await request("/rest/v1/rpc/recipe_book_write",
    write("propose", draft.id, 1, null, undefined, "recipe-proposal-v1"), { token: a.access_token, status: 400 });
  assert.equal(response.result?.code, "23R01");
  assert.equal((await rpc("read", {}, a)).result.proposals.length, before);
  await rpc("write", write("delete", draft.id, 1, null), a);
}
setOpenProposalLimit(20);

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
  assert.equal((await privileged("check_finish_v2", {
    proposal_id: submitted.id, submitter: a.user.id, queue_revision: check.queueRevision,
    assessment: "owner_review_pending", visible_assessment: "review_pending", corpus_revision: "7".repeat(40),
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

const withdrawRequest = write("withdraw", proposal.id, 2, null);
const withdrawn = (await rpc("write", withdrawRequest, a)).result;
assert.deepEqual((await rpc("write", withdrawRequest, a)).result, withdrawn);
assert.equal((await rpc("read", {}, a)).result.proposals[0].status, "withdrawn");
assert.equal((await rpc("editorial", {}, b)).result.length, 0);
const deleteRequest = write("delete", first.id, 3, null);
const deleted = (await rpc("write", deleteRequest, a)).result;
assert.deepEqual((await rpc("write", deleteRequest, a)).result, deleted);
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

  // Real Auth/PostgREST non-interference, including stored state and old clients.
  // This uses only this disposable stack and synthetic recipes/accounts.
  const projectionContent = {
    title: "Synteettinen sämpylä", servings: 4, sourceUrl: null,
    ingredients: [
      { item: "vehnäjauho", amount: 400, unit: "g" }, { item: "maito", amount: 200, unit: "ml" },
      { item: "kananmuna", amount: 80, unit: "g" }, { item: "voi", amount: 40, unit: "g" },
      { item: "kuivahiiva", amount: 8, unit: "g" }, { item: "suola", amount: 4, unit: "g" },
    ], instructions: ["Vaivaa, kohota ja paista uunissa."],
  };
  const projectionCorpus = [{
    recipeId: "projection-public", title: "Synteettinen kalakeitto", locale: "fi", servings: 4,
    ingredients: [{ item: "lohi", amount: 600, unit: "g" }, { item: "peruna", amount: 800, unit: "g" },
      { item: "porkkana", amount: 300, unit: "g" }, { item: "vesi", amount: 1000, unit: "ml" }],
    instructions: ["Keitä perunat ja kypsennä kala."], sourcePath: "/fi/paaruoat/projection-public/",
  }];
  const projectionEnv = { ...env, ASSETS: { fetch: async () =>
    Response.json({ schemaVersion: 1, revision, recipes: projectionCorpus }) } };
  const projectionRecipes = [];
  const visible = row => ({ status: row.status, publicMatches: row.publicMatches });
  const expectedProjection = { status: "review_pending", publicMatches: [] };
  const sql = command => execFileSync("psql", ["-X","-v","ON_ERROR_STOP=1","-At","-c",command],
    { env: { ...process.env, PGHOST: "127.0.0.1", PGPORT: "58522", PGUSER: "postgres", PGDATABASE: "postgres", PGPASSWORD: "postgres" }, encoding: "utf8", stdio: ["ignore","pipe","pipe"] }).trim();
  function fixtureId(id) { assert.match(id, /^[0-9a-f-]{36}$/); return "'" + id + "'"; }
  async function createProjectionRecipe(session, content = projectionContent) {
    const recipe = (await rpc("write", write("create", null, null, content), session)).result;
    projectionRecipes.push({ session, recipe });
    const proposeRequest = write("propose", recipe.id, 1, null, undefined, "recipe-proposal-v1");
    const proposal = (await rpc("write", proposeRequest, session)).result;
    return { recipe, proposal, proposeRequest };
  }
  async function checkProjection(item, session) {
    const result = await callChecker(item.proposal.id, session, projectionEnv);
    assert.equal(result.status, 200);
    assert.match(result.headers.get("Cache-Control") ?? "", /private.*no-store/);
    assert.deepEqual(await result.json(), { status: "review_pending", projectionVersion: 1 });
  }
  async function assertProjectionViews(id, offset = 0, expected = expectedProjection) {
    const ownRead = await rpc("read", {}, a);
    assert.match(ownRead.cache ?? "", /private.*no-store/);
    const fromRead = ownRead.result.proposals.find(row => row.id === id);
    if (offset === 0) { assert.ok(fromRead); assert.deepEqual(visible(fromRead), expected); }
    else assert.equal(fromRead, undefined, "The fixture must really be beyond the first page");
    const fromOffset = await rpc("page", { kind: "proposals", page_offset: offset }, a);
    assert.match(fromOffset.cache ?? "", /private.*no-store/);
    const offsetRow = fromOffset.result.find(row => row.id === id);
    assert.ok(offsetRow); assert.deepEqual(visible(offsetRow), expected);
    let cursor = (await rpc("cursor_page", { kind: "proposals", after_cursor: null }, a)).result;
    if (offset) {
      assert.equal(cursor.items.length, 100); assert.ok(cursor.nextCursor);
      cursor = (await rpc("cursor_page", { kind: "proposals", after_cursor: cursor.nextCursor }, a)).result;
    }
    const cursorRow = cursor.items.find(row => row.id === id);
    assert.ok(cursorRow); assert.deepEqual(visible(cursorRow), expected);
    assert.equal(cursorRow.reviewDetail, undefined);
    assert.equal(cursorRow.review_detail, undefined);
  }
  try {
    const baseline = await createProjectionRecipe(a);
    await checkProjection(baseline, a);
    await assertProjectionViews(baseline.proposal.id);
    assert.equal(sql("select status from recipe_book.proposals where id=" + fixtureId(baseline.proposal.id)), "owner_review_pending");
    // Remove the baseline from the internal comparison queue before varying B.
    await rpc("write", write("withdraw", baseline.proposal.id, 1, null), a);
    const privateOther = await createProjectionRecipe(b);
    await checkProjection(privateOther, b);
    const held = await createProjectionRecipe(a);
    await checkProjection(held, a);
    await assertProjectionViews(held.proposal.id);
    await assertProjectionViews(held.proposal.id); // reload retains exactly the same projection
    assert.equal(sql("select status from recipe_book.proposals where id=" + fixtureId(held.proposal.id)), "clarification_needed");
    assert.ok(!(await rpc("editorial", {}, b)).result.some(row => row.id === held.proposal.id), "Internal hold must survive the visible projection");
    // PostgREST maps the existing SQLSTATE 40001 (transaction rollback) to HTTP 500.
    // Assert the exact database rejection as well, so an unrelated 500 cannot pass.
    const heldDecision = await rpc("editorial", { proposal_id: held.proposal.id, expected_revision: 1, decision: "approved_for_preparation" }, b, 500);
    assert.equal(heldDecision.result?.code, "40001");
    assert.equal(sql("select status from recipe_book.proposals where id=" + fixtureId(held.proposal.id)), "clarification_needed");
    const repeated = write("propose", held.recipe.id, 1, null, undefined, "recipe-proposal-v1");
    const repeatedResult = (await rpc("write", repeated, a)).result;
    assert.equal(repeatedResult.status, "review_pending");
    assert.deepEqual((await rpc("write", repeated, a)).result, repeatedResult, "New receipts preserve exact idempotent responses");
    assert.deepEqual((await rpc("write", held.proposeRequest, a)).result, held.proposal, "The original checking receipt remains idempotent");
    assert.equal((await callChecker(held.proposal.id, b, projectionEnv)).status, 404);
    await rpc("read", {}, undefined, [401,403,404]);
    assert.equal((await rpc("read", {}, b)).result.proposals.some(row => row.id === held.proposal.id), false);

    // Simulate records and idempotency receipts written before this migration.
    const legacyMatches = JSON.stringify([{ title: "Legacy comparison", path: "/fi/paaruoat/projection-public/" }]);
    for (const oldStatus of ["clarification_needed", "duplicate_blocked", "owner_review_pending"]) {
      sql("update recipe_book.proposals set status='" + oldStatus + "', public_status=null, public_matches='" + legacyMatches + "'::jsonb where id=" + fixtureId(held.proposal.id));
      sql("update recipe_book.receipts set projection_version=0, response=(response - 'projectionVersion') || jsonb_build_object('status','" + oldStatus + "','publicMatches','" + legacyMatches + "'::jsonb) where owner_id=" + fixtureId(a.user.id) + " and request_id=" + fixtureId(repeated.request_id));
      await assertProjectionViews(held.proposal.id);
      const oldReceipt = (await rpc("write", repeated, a)).result;
      assert.equal(oldReceipt.status, "review_pending");
      assert.equal(oldReceipt.publicMatches, undefined);
      assert.deepEqual((await rpc("write", repeated, a)).result, oldReceipt);
      const newRequest = write("propose", held.recipe.id, 1, null, undefined, "recipe-proposal-v1");
      assert.equal((await rpc("write", newRequest, a)).result.status, "review_pending");
    }

    // Put the legacy target beyond both the offset and keyset page boundaries.
    // As above, only this disposable fixture raises the SEC-02 open-proposal limit.
    setOpenProposalLimit(200);
    for (let index = 0; index < 100; index++) {
      await createProjectionRecipe(a, { ...projectionContent, title: "Projection page fixture " + index });
    }
    await assertProjectionViews(held.proposal.id, 100);
    const decided = await rpc("editorial", { proposal_id: held.proposal.id, expected_revision: 1, decision: "changes_requested" }, b);
    assert.equal(decided.result.status, "changes_requested");
    await assertProjectionViews(held.proposal.id, 100, { status: "changes_requested", publicMatches: [] });
    await rpc("write", write("withdraw", held.proposal.id, 1, null), a);
    await assertProjectionViews(held.proposal.id, 100, { status: "withdrawn", publicMatches: [] });

    const oldWriter = await createProjectionRecipe(a);
    const oldArgs = { proposal_id: oldWriter.proposal.id, submitter: a.user.id };
    const oldInput = (await privileged("check_input", oldArgs)).result;
    const oldFinish = { ...oldArgs, queue_revision: oldInput.queueRevision, assessment: "owner_review_pending",
      corpus_revision: revision, public_matches: [], review_detail: {} };
    await privileged("check_finish", oldFinish, 400);
    assert.deepEqual((await privileged("check_input", oldArgs)).result, oldInput, "An old server must not mutate or receive successful completion");
    await privileged("check_finish_v2", oldFinish, [400,404]);
    await privileged("check_finish_v2", { ...oldFinish, visible_assessment: null }, 400);
    await privileged("check_finish_v2", { ...oldFinish, visible_assessment: "owner_review_pending" }, 400);
    await privileged("check_finish_v2", { ...oldFinish, visible_assessment: "clarification_needed" }, 400);
    await privileged("check_finish_v2", { ...oldFinish, visible_assessment: "review_pending", public_matches: { invalid: true } }, 400);
    await rpc("check_finish_v2", { ...oldFinish, visible_assessment: "review_pending" }, a, [401,403,404]);
    await rpc("check_finish_v2", { ...oldFinish, visible_assessment: "review_pending" }, b, [401,403,404]);
    assert.deepEqual((await privileged("check_input", oldArgs)).result, oldInput);
    setOpenProposalLimit(20);
    console.log("PASS: submitter projection, private queue isolation, legacy records and receipts, pagination, editor decisions and versioned writes");
  } finally {
    for (const { session, recipe } of projectionRecipes.reverse()) {
      await rpc("write", write("delete", recipe.id, recipe.revision, null), session);
    }
  }
} finally {
  globalThis.fetch = originalFetch;
}
console.log("PASS: protected server classification against the published corpus with real local auth and database");
