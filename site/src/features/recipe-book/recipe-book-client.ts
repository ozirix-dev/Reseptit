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
interface ProposalVersion { id: string; revision: number; rightsVersion: string }
interface DraftReceipt { proposalId: string; revision: number; rightsVersion: string; snapshotSha256: string; receiptSha256: string }
interface DraftIdentity { recipe_id: string; url_slug: string; category: string }
interface EditorialHandoff {
  receipt: DraftReceipt;
  draftId: string;
  identity: DraftIdentity | null;
  draft: Omit<RecipeContent, "notes"> & { status: "draft"; language: "fi" };
}
export type WriteAction = "create" | "update" | "delete" | "propose" | "withdraw";

export interface BookConfig { url: string; key: string }

export class BookError extends Error {
  constructor(public readonly status: number, public readonly code?: string) {
    super("Recipe book request failed");
  }
}

export function makeBookClient(config: BookConfig) {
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
    list: (token: string) => call<Book>("/rest/v1/rpc/recipe_book_read", {}, token),
    page: <T>(token: string, kind: "recipes" | "proposals" | "editorial", offset: number) =>
      call<T[]>("/rest/v1/rpc/recipe_book_page", { kind, page_offset: offset }, token),
    cursorPage: <T>(token: string, kind: "recipes" | "proposals" | "editorial", cursor: { kind: "recipes" | "proposals" | "editorial"; at: string; id: string } | null) =>
      call<{ items: T[]; nextCursor: { kind: "recipes" | "proposals" | "editorial"; at: string; id: string } | null }>(
        "/rest/v1/rpc/recipe_book_cursor_page", { kind, after_cursor: cursor }, token),
    open: (token: string, id: string) => call<Recipe | null>("/rest/v1/rpc/recipe_book_read", { recipe_id: id }, token),
    write: (token: string, action: WriteAction, id: string | null, revision: number | null, content: RecipeContent | null, requestId: string) =>
      call<{ id: string; revision: number; status?: string }>("/rest/v1/rpc/recipe_book_write", {
        action, target: id, expected_revision: revision, value: content, request_id: requestId,
        rights_version: action === "propose" ? "recipe-proposal-v1" : null,
      }, token),
    editorial: (token: string) => call<EditorialProposal[]>("/rest/v1/rpc/recipe_book_editorial", {}, token),
    decide: (token: string, proposal: EditorialProposal, decision: EditorialDecision) =>
      call("/rest/v1/rpc/recipe_book_editorial", { proposal_id: proposal.id, expected_revision: proposal.revision, decision }, token),
    inspectHandoff: (token: string, proposal: ProposalVersion) =>
      call<DraftReceipt>("/rest/v1/rpc/recipe_book_handoff", { action: "inspect", proposal_id: proposal.id,
        expected_revision: proposal.revision, expected_rights: proposal.rightsVersion, expected_receipt_sha256: null }, token),
    prepareHandoff: (token: string, receipt: DraftReceipt, identity: DraftIdentity | null = null) =>
      call<EditorialHandoff>("/rest/v1/rpc/recipe_book_handoff", { action: "prepare", proposal_id: receipt.proposalId,
        expected_revision: receipt.revision, expected_rights: receipt.rightsVersion,
        expected_receipt_sha256: receipt.receiptSha256, expected_snapshot_sha256: receipt.snapshotSha256, editorial_identity: identity }, token),
    async check(token: string, id: string) {
      const response = await fetch("/api/recipe-book-check", {
        method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(30_000),
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) throw new BookError(response.status);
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
