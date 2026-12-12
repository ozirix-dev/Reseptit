import { siteTarget } from "../../content/site-target";

export interface RecipeIngredient { item: string; amount: number | null; unit: string }
export interface RecipeContent {
  title: string;
  ingredients: RecipeIngredient[];
  instructions: string[];
  servings: number | null;
  sourceUrl: string | null;
  notes?: string;
}
export interface RecipeSummary { id: string; revision: number; title: string }
export interface Recipe extends Omit<RecipeSummary, "title"> { content: RecipeContent }
export interface Proposal {
  id: string;
  recipeId: string;
  revision: number;
  status: string;
  publicMatches?: { title: string; path: string }[];
}
export interface Book { recipes: RecipeSummary[]; proposals: Proposal[]; isEditor: boolean }
export interface EditorialProposal {
  id: string;
  revision: number;
  snapshot: RecipeContent;
  rightsVersion: string;
  libraryRevision: string;
}
export type EditorialDecision = "approved_for_preparation" | "changes_requested" | "rejected";
export type WriteAction = "create" | "update" | "delete" | "propose" | "withdraw";

export interface BookConfig { url: string; key: string }

export class BookError extends Error {
  constructor(public readonly status: number, public readonly code?: string) {
    super("Recipe book request failed");
  }
}

export function makeBookClient(config: BookConfig) {
  function projected<T>(value: T): T {
    if (!value || typeof value !== "object" || !("projectionVersion" in value) || value.projectionVersion !== 1) {
      throw new BookError(503, "BOOK_PROJECTION_REQUIRED");
    }
    return value;
  }
  async function call<T>(path: string, body: unknown, token?: string): Promise<T> {
    const response = await fetch(config.url + path, {
      method: "POST", cache: "no-store", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(30_000),
      headers: { apikey: config.key, "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
      body: JSON.stringify(body),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({})) as { code?: string };
      throw new BookError(response.status, error.code);
    }
    return (response.status === 204 ? undefined : await response.json()) as T;
  }
  return {
    sendOtp: (email: string) => call("/auth/v1/otp", { email, create_user: true }),
    verifyOtp: (email: string, otp: string) => call<{ access_token: string }>("/auth/v1/verify", { email, token: otp, type: "email" }),
    signOut: (token: string) => call("/auth/v1/logout?scope=local", {}, token),
    list: (token: string) => call<Book>("/rest/v1/rpc/recipe_book_read", {}, token).then(projected),
    async page<T>(token: string, kind: "recipes" | "proposals" | "editorial", offset: number) {
      const rows = await call<T[]>("/rest/v1/rpc/recipe_book_page", { kind, page_offset: offset }, token);
      if (!Array.isArray(rows)) throw new BookError(503, "BOOK_PROJECTION_REQUIRED");
      // Empty legacy pages disclose no fields. Every returned row must use the
      // new projection before callers can append it to an already-loaded list.
      rows.forEach(projected);
      return rows;
    },
    cursorPage: <T>(token: string, kind: "recipes" | "proposals" | "editorial", cursor: { kind: "recipes" | "proposals" | "editorial"; at: string; id: string } | null) =>
      call<{ items: T[]; nextCursor: { kind: "recipes" | "proposals" | "editorial"; at: string; id: string } | null }>(
        "/rest/v1/rpc/recipe_book_cursor_page", { kind, after_cursor: cursor }, token).then(projected),
    open: (token: string, id: string) => call<Recipe | null>("/rest/v1/rpc/recipe_book_read", { recipe_id: id }, token)
      .then(value => value === null ? null : projected(value)),
    write: (token: string, action: WriteAction, id: string | null, revision: number | null, content: RecipeContent | null, requestId: string) =>
      call<{ id: string; revision: number; status?: string }>("/rest/v1/rpc/recipe_book_write", {
        action, target: id, expected_revision: revision, value: content, request_id: requestId,
        rights_version: action === "propose" ? "recipe-proposal-v1" : null,
      }, token).then(projected),
    editorial: (token: string) => call<EditorialProposal[]>("/rest/v1/rpc/recipe_book_editorial", {}, token),
    decide: (token: string, proposal: EditorialProposal, decision: EditorialDecision) =>
      call("/rest/v1/rpc/recipe_book_editorial", { proposal_id: proposal.id, expected_revision: proposal.revision, decision }, token),
    async check(token: string, id: string) {
      const response = await fetch("/api/recipe-book-check", {
        method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(30_000),
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) throw new BookError(response.status);
      projected(await response.json());
    },
  };
}

export function configuredBook(): BookConfig | null {
  const raw = import.meta.env.VITE_RECIPAVO_BOOK_URL as string | undefined;
  const key = import.meta.env.VITE_RECIPAVO_BOOK_PUBLISHABLE_KEY as string | undefined;
  if (import.meta.env.VITE_RECIPAVO_BOOK_ENABLED !== "true" || !raw || !key) return null;
  try {
    const url = new URL(raw);
    const local = !siteTarget.production && import.meta.env.VITE_RECIPAVO_BOOK_LOCAL_TEST === "true" &&
      url.protocol === "http:" && url.hostname === "127.0.0.1" && url.port === "58521";
    if (url.pathname !== "/" || url.username || url.password || url.search || url.hash ||
        (!local && (url.protocol !== "https:" || url.hostname !== "yczkmjwbxmjzsjgevheh.supabase.co" || url.port))) return null;
    if (!local && !key.startsWith("sb_publishable_")) return null;
    return { url: url.origin, key };
  } catch {
    return null;
  }
}
