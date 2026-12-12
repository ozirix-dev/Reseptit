import { checkPublicRecipeSubmission, type SimilarityRecipe } from "../../src/content/recipe-similarity";
import type { RecipeContent } from "../../src/features/recipe-book/recipe-book-client";

interface Environment {
  ASSETS?: { fetch(request: Request): Promise<Response> };
  RECIPAVO_BOOK_ENABLED?: string;
  RECIPAVO_BOOK_ALLOWED_ORIGIN?: string;
  RECIPAVO_BOOK_SERVICE_KEY?: string;
  RECIPAVO_BOOK_PUBLISHABLE_KEY?: string;
  RECIPAVO_BOOK_RELEASE_SHA?: string;
  RECIPAVO_BOOK_LOCAL_SUPABASE_URL?: string;
}
interface Context { request: Request; env: Environment }
interface Pending { id: string; snapshot: RecipeContent }
interface CheckInput extends Pending { queueRevision: string; pending: Pending[] }
interface Corpus { schemaVersion: 1; revision: string; recipes: SimilarityRecipe[] }

const productionProject = "https://yczkmjwbxmjzsjgevheh.supabase.co";
// Explicit, narrowly scoped local acceptance override. Production default is unchanged.
function supabaseOrigin(env: Environment): string | null {
  const local = env.RECIPAVO_BOOK_LOCAL_SUPABASE_URL;
  if (local === undefined) return productionProject;
  if (local !== "http://127.0.0.1:58521") return null;
  if (env.RECIPAVO_BOOK_ALLOWED_ORIGIN !== "http://127.0.0.1:4173") return null;
  return local;
}
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function reply(status: number, payload: object) {
  return Response.json(payload, { status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}

function fromSnapshot({ id, snapshot }: Pending): SimilarityRecipe {
  return {
    recipeId: "proposal:" + id, title: snapshot.title, locale: "fi", servings: snapshot.servings ?? 1,
    ingredients: snapshot.ingredients, instructions: snapshot.instructions, sourceUrl: snapshot.sourceUrl ?? undefined,
  };
}

export function classifyProposal(input: CheckInput, published: readonly SimilarityRecipe[]) {
  const snapshot = fromSnapshot(input);
  const pending = input.pending.map(fromSnapshot);
  const locales = ["fi","en","sv","th"];
  const all = locales.map(locale => {
    const library = new Map<string, (typeof published)[number]>();
    for (const recipe of published) {
      const prior = library.get(recipe.recipeId);
      if (!prior || recipe.locale === locale || (prior.locale !== locale && recipe.locale === "fi")) library.set(recipe.recipeId, recipe);
    }
    return checkPublicRecipeSubmission(snapshot, [...library.values()], locale === "fi" ? pending : []);
  });
  const publicMatches = new Map<string, { title: string; path: string }>();
  for (const result of all) for (const match of result.publicMatches) {
    if (publicMatches.has(match.recipeId)) continue;
    const recipe = published.find(item => item.recipeId === match.recipeId && item.locale === "fi")
      ?? published.find(item => item.recipeId === match.recipeId);
    if (recipe?.sourcePath) publicMatches.set(match.recipeId, { title: recipe.title, path: recipe.sourcePath });
  }
  const publicResult = all.some(entry => entry.publicStatus === "MATERIAL_DUPLICATE") ? "duplicate_blocked"
    : all.some(entry => entry.publicStatus === "UNCERTAIN") ? "clarification_needed" : "review_pending";
  // Private-only matches keep the existing internal hold. The submitter's
  // projection must never be used to admit an item to the editorial queue.
  const result = publicResult === "duplicate_blocked" ? "duplicate_blocked"
    : all.some(entry => entry.internal.status !== "NO_MATERIAL_MATCH") ? "clarification_needed" : "owner_review_pending";
  return {
    result, publicResult, publicMatches: [...publicMatches.values()].slice(0,8),
    detail: all.map((entry, index) => ({
      locale: locales[index], status: entry.internal.status, comparedRecipes: entry.internal.comparedRecipes,
      warnings: entry.internal.warnings, matches: entry.internal.matches.map(match => ({
        scope: match.scope, recipeId: match.recipeId, reasons: match.reasons,
      })),
    })),
  };
}

async function readCorpus(env: Environment, request: Request): Promise<Corpus> {
  if (!env.ASSETS) throw new Error("Recipe comparison assets unavailable");
  const url = new URL("/data/recipe-book-corpus.json", request.url);
  const response = await env.ASSETS.fetch(new Request(url, { cache: "no-store" }));
  if (!response.ok) throw new Error("Recipe comparison corpus unavailable");
  const corpus = await response.json() as Corpus | null;
  if (corpus?.schemaVersion !== 1 || corpus.revision !== env.RECIPAVO_BOOK_RELEASE_SHA ||
      !Array.isArray(corpus.recipes) || corpus.recipes.length === 0 ||
      corpus.recipes.some(entry => !entry || typeof entry.recipeId !== "string" ||
        !/^[a-z0-9-]+$/.test(entry.recipeId) || typeof entry.title !== "string" ||
        !["fi","en","sv","th"].includes(entry.locale) || !Number.isInteger(entry.servings) || entry.servings < 1 ||
        !Array.isArray(entry.ingredients) || !Array.isArray(entry.instructions) ||
        typeof entry.sourcePath !== "string" || !/^\/(?:[a-z0-9-]+\/)+$/.test(entry.sourcePath)) ||
      new Set(corpus.recipes.map(entry => entry.sourcePath)).size !== corpus.recipes.length) {
    throw new Error("Invalid or outdated recipe comparison corpus");
  }
  return corpus;
}

export async function onRequest({ request, env }: Context) {
  const project = supabaseOrigin(env);
  if (!project || env.RECIPAVO_BOOK_ENABLED !== "true" || !env.RECIPAVO_BOOK_ALLOWED_ORIGIN ||
      !env.RECIPAVO_BOOK_SERVICE_KEY?.startsWith("sb_secret_") || !env.RECIPAVO_BOOK_PUBLISHABLE_KEY?.startsWith("sb_publishable_") ||
      !env.RECIPAVO_BOOK_RELEASE_SHA || !/^[a-f0-9]{40}$/.test(env.RECIPAVO_BOOK_RELEASE_SHA)) return reply(404, {});
  if (request.method !== "POST") return reply(405, {});
  if (request.headers.get("Origin") !== env.RECIPAVO_BOOK_ALLOWED_ORIGIN) return reply(403, {});
  const authorization = request.headers.get("Authorization");
  if (!authorization || !/^Bearer [\w.-]{20,4096}$/.test(authorization)) return reply(401, {});
  let stage = "request-body";
  try {
    const reader = request.body?.getReader();
    if (!reader) return reply(400, {});
    const bytes = new Uint8Array(256);
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (length + value.length > bytes.length) { await reader.cancel(); return reply(413, {}); }
      bytes.set(value, length);
      length += value.length;
    }
    let payload: unknown;
    try { payload = JSON.parse(new TextDecoder().decode(bytes.subarray(0,length))); } catch { return reply(400, {}); }
    if (!payload || typeof payload !== "object" || !("id" in payload) || typeof payload.id !== "string" ||
        !uuid.test(payload.id) || Object.keys(payload).length !== 1) return reply(400, {});
    stage = "auth-fetch";
    const account = await fetch(project + "/auth/v1/user", {
      headers: { apikey: env.RECIPAVO_BOOK_PUBLISHABLE_KEY, Authorization: authorization },
      redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(6000),
    });
    if (account.status >= 300 && account.status < 400) {
      if (project === "http://127.0.0.1:58521") console.warn("BOOK_QA auth-redirect", account.status);
      return reply(503, {});
    }
    if (!account.ok) {
      if (project === "http://127.0.0.1:58521" && account.status >= 500) console.warn("BOOK_QA auth-http", account.status);
      return reply(account.status >= 500 ? 503 : 401, {});
    }
    const user = await account.json() as { id?: string; is_anonymous?: boolean };
    if (!user.id || !uuid.test(user.id) || user.is_anonymous) return reply(401, {});
    const args = { proposal_id: payload.id, submitter: user.id };
    const rpc = async(path: string, body: object) => {
      stage = "rpc-" + path;
      const response = await fetch(project + "/rest/v1/rpc/recipe_book_" + path, {
        method: "POST", redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(6000),
        headers: { apikey: env.RECIPAVO_BOOK_SERVICE_KEY!, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        if (project === "http://127.0.0.1:58521") console.warn("BOOK_QA rpc-http", path, response.status);
        throw new Error("Recipe submission check failed");
      }
      return response.json() as Promise<unknown>;
    };
    stage = "corpus";
    const corpus = await readCorpus(env, request);
    for (let attempt = 0; attempt < 2; attempt++) {
      const input = await rpc("check_input", args) as CheckInput | null;
      if (!input) return reply(404, {});
      stage = "classification";
      const assessment = classifyProposal(input, corpus.recipes);
      const saved = await rpc("check_finish_v2", {
        ...args, queue_revision: input.queueRevision, assessment: assessment.result,
        visible_assessment: assessment.publicResult,
        corpus_revision: env.RECIPAVO_BOOK_RELEASE_SHA, public_matches: assessment.publicMatches, review_detail: assessment.detail,
      });
      if (saved === true) return reply(200, { status: assessment.publicResult, projectionVersion: 1 });
    }
    return reply(409, {});
  } catch (error) {
    if (project === "http://127.0.0.1:58521") {
      const reason = error instanceof Error && ["Recipe comparison assets unavailable", "Recipe comparison corpus unavailable", "Invalid or outdated recipe comparison corpus", "Recipe submission check failed"].includes(error.message) ? error.message : "runtime exception";
      const message = error instanceof Error ? error.message : "";
      const category = /cache|no-store/i.test(message) ? "cache-option"
        : /private|loopback|local network|disallowed|prohibited/i.test(message) ? "network-policy"
        : /refused|connect|socket|network/i.test(message) ? "connection"
        : /timeout|abort/i.test(message) ? "timeout"
        : /redirect/i.test(message) ? "redirect"
        : "other";
      console.warn("BOOK_QA", stage, reason, category, error instanceof TypeError ? "TypeError" : "Error");
    }
    return reply(503, {});
  }
}
