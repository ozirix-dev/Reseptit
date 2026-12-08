import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { BookError, makeBookClient, type Book, type BookConfig, type EditorialDecision, type EditorialProposal,
  type Recipe, type RecipeContent, type WriteAction } from "./recipe-book-client";

import "./recipe-book.css";

const initialBook: Book = { recipes: [], proposals: [], isEditor: false };
const messages: Record<string, string> = {
  checking: "Päällekkäisyyttä tarkistetaan", duplicate_blocked: "Samankaltainen resepti löytyi",
  clarification_needed: "Ehdotus tarvitsee tarkennusta", owner_review_pending: "Toimituksen arvioitavana",
  withdrawn: "Peruttu", changes_requested: "Toimitus pyysi muutoksia",
  rejected: "Reseptiehdotusta ei hyväksytty julkiseen reseptikirjastoon. Kiitos ehdotuksesta.",
  approved_for_preparation: "Hyväksytty jatkovalmisteluun",
};
interface Fields { title: string; ingredients: string; instructions: string; servings: string; sourceUrl: string; notes: string }
type WriteResult = Awaited<ReturnType<ReturnType<typeof makeBookClient>["write"]>>;
interface ExitIntent { label: string; run: () => void; origin: HTMLElement | null }
interface PendingWrite { fingerprint: string; id: string; retry: () => Promise<void> }
type PageKind = "recipes" | "proposals" | "editorial";

function rejectedWrite(error: unknown): boolean {
  // A recognized database rejection is a rolled-back request, unlike a lost
  // or malformed response. Unknown transport outcomes keep their request ID.
  return error instanceof BookError && (error.status === 401 || error.code === "40001" ||
    (error.status >= 400 && error.status < 500 && /^(22|23|42)[0-9A-Z]{3}$/.test(error.code ?? "")));
}

function editable(content?: RecipeContent): Fields {
  return {
    title: content?.title ?? "", servings: content?.servings?.toString() ?? "", sourceUrl: content?.sourceUrl ?? "",
    notes: content?.notes ?? "", instructions: content?.instructions.join("\n") ?? "",
    ingredients: content?.ingredients.map(entry => entry.amount === null && !entry.unit
      ? entry.item : [entry.amount ?? "", entry.unit, entry.item].join(" | ")).join("\n") ?? "",
  };
}

function lines(value: string): string[] {
  return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
}

function readFields(fields: Fields): RecipeContent {
  const servings = fields.servings ? Number(fields.servings) : null;
  const sourceUrl = fields.sourceUrl.trim() || null;
  if (sourceUrl) {
    const link = new URL(sourceUrl);
    if (link.protocol !== "https:" || link.username || link.password) throw new Error("invalid source");
  }
  const ingredients = lines(fields.ingredients).map(line => {
    const parts = line.split("|").map(part => part.trim());
    if (parts.length === 1) return { item: line, amount: null, unit: "" };
    if (parts.length !== 3 || !parts[2] || (parts[0] && !/^\d+(?:[.,]\d+)?$/.test(parts[0]))) throw new Error("invalid ingredients");
    return { item: parts[2], amount: parts[0] ? Number(parts[0].replace(",", ".")) : null, unit: parts[1] };
  });
  return { title: fields.title.trim(), ingredients, instructions: lines(fields.instructions), servings, sourceUrl, notes: fields.notes };
}

export default function RecipeBookDialog({ config, onClose }: { config: BookConfig; onClose: () => void }) {
  const [client] = useState(() => makeBookClient(config));
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [token, setToken] = useState("");
  const [book, setBook] = useState<Book>(initialBook);
  const [bookLoaded, setBookLoaded] = useState(false);
  const [queue, setQueue] = useState<EditorialProposal[]>([]);
  type Cursor = { kind: "recipes" | "proposals" | "editorial"; at: string; id: string } | null;
  const [recipeCursor, setRecipeCursor] = useState<Cursor>(null);
  const [proposalCursor, setProposalCursor] = useState<Cursor>(null);
  const [editorCursor, setEditorCursor] = useState<Cursor>(null);
  const [moreRecipes, setMoreRecipes] = useState(false);
  const [moreProposals, setMoreProposals] = useState(false);
  const [moreEditorial, setMoreEditorial] = useState(false);
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [fields, setFields] = useState<Fields>(() => editable());
  const [rights, setRights] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const recipeTitle = useRef<HTMLInputElement>(null);
  const servingsInput = useRef<HTMLInputElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const codeInput = useRef<HTMLInputElement>(null);
  const newRecipeButton = useRef<HTMLButtonElement>(null);
  const refreshButton = useRef<HTMLButtonElement>(null);
  const nextAuthFocus = useRef<"email" | "code" | "book" | null>(null);
  const nextPageFocus = useRef<{ kind: PageKind; origin: HTMLElement; index: number | null; onlyIfRemoved?: boolean } | null>(null);
  const keepRefreshFocus = useRef(false);
  const continueButton = useRef<HTMLButtonElement>(null);
  const retryButton = useRef<HTMLButtonElement>(null);
  const lastRequest = useRef<PendingWrite | undefined>(undefined);
  const busy = useRef(false);
  const [badInput, setBadInput] = useState(false);
  const [unresolved, setUnresolved] = useState(false);
  const [intent, setIntent] = useState<ExitIntent | null>(null);
  const dirty = badInput || JSON.stringify(fields) !== JSON.stringify(editable(recipe?.content));

  function dirtyNow() {
    return dirty || servingsInput.current?.validity.badInput === true;
  }

  useEffect(() => {
    if (!token || !(dirty || pending || unresolved)) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [token, dirty, pending, unresolved]);

  useEffect(() => { if (intent) continueButton.current?.focus(); }, [intent]);

  // Authentication changes which controls exist. Move focus only after the
  // requested transition has committed and pending controls are enabled.
  useEffect(() => {
    if (pending || !nextAuthFocus.current) return;
    const target = nextAuthFocus.current === "email" ? emailInput.current
      : nextAuthFocus.current === "code" ? codeInput.current : newRecipeButton.current;
    if (target && !target.disabled) {
      nextAuthFocus.current = null;
      target.focus();
    }
  }, [pending, sent, token]);

  // Keep the initiating control focusable during the read. After React has
  // committed the appended rows, move only the focus that still belongs to it.
  useLayoutEffect(() => {
    if (pending || !nextPageFocus.current) return;
    const { kind, origin, index, onlyIfRemoved } = nextPageFocus.current;
    nextPageFocus.current = null;
    if (onlyIfRemoved && origin.isConnected) return;
    const active = document.activeElement;
    if (active !== origin && (origin.isConnected || active !== document.body)) return;
    const row = index === null ? null
      : dialog.current?.querySelectorAll<HTMLElement>(`[data-book-page-row="${kind}"]`)[index];
    const target = kind === "recipes" ? row?.querySelector<HTMLElement>("button:not(:disabled)") ?? row : row;
    const heading = dialog.current?.querySelector<HTMLElement>(`[data-book-page-heading="${kind}"]`);
    (target ?? heading ?? (kind === "editorial" ? refreshButton.current : null))?.focus();
  }, [pending, book, queue]);

  // Dirty editor fieldset disable can eject focus during refresh — sometimes to
  // body/fieldset, sometimes to the next focusable control. Reclaim while the
  // refresh control still owns focus intent. Clear that intent on deliberate
  // Tab or pointerdown outside the refresh control so rAF reclaim cannot steal
  // a later user focus move. Do not clear on bare focusin: fieldset ejection
  // also fires focusin and must still be reclaimed. When the hold survives
  // until pending ends, restore once — enabling the fieldset can otherwise
  // park focus back in the dirty editor (refresh-success-dirty).
  useLayoutEffect(() => {
    if (!pending) {
      if (keepRefreshFocus.current) {
        keepRefreshFocus.current = false;
        const origin = refreshButton.current;
        if (origin?.isConnected && origin.getClientRects().length && document.activeElement !== origin) {
          origin.focus({ preventScroll: true });
        }
      }
      return;
    }
    if (!keepRefreshFocus.current) return;
    const origin = refreshButton.current;
    if (!origin?.isConnected || !origin.getClientRects().length) return;

    const reclaim = () => {
      if (!keepRefreshFocus.current) return;
      if (!origin.isConnected || !origin.getClientRects().length) return;
      if (document.activeElement !== origin) origin.focus({ preventScroll: true });
    };
    reclaim();
    const frame = requestAnimationFrame(reclaim);

    const release = () => { keepRefreshFocus.current = false; };
    const releaseOnTab = (event: KeyboardEvent) => {
      if (event.key === "Tab") release();
    };
    const releaseOnPointer = (event: PointerEvent) => {
      if (event.target instanceof Node && origin.contains(event.target)) return;
      release();
    };
    document.addEventListener("keydown", releaseOnTab, true);
    document.addEventListener("pointerdown", releaseOnPointer, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", releaseOnTab, true);
      document.removeEventListener("pointerdown", releaseOnPointer, true);
    };
  }, [pending]);

  function restoreFocus(origin: HTMLElement | null) {
    requestAnimationFrame(() => {
      if (origin?.isConnected && origin.getClientRects().length && !origin.matches(":disabled")) origin.focus();
      else if (emailInput.current?.isConnected && !emailInput.current.disabled) emailInput.current.focus();
      else if (closeButton.current?.isConnected && !closeButton.current.disabled) closeButton.current.focus();
    });
  }

  function requestExit(label: string, run: () => void) {
    if (busy.current || intent) return;
    if (!dirtyNow() && !lastRequest.current) { run(); return; }
    setIntent({ label, run, origin: document.activeElement instanceof HTMLElement ? document.activeElement : null });
  }

  function finishIntent(discard: boolean) {
    if (!intent || busy.current) return;
    const { run, origin } = intent;
    setIntent(null);
    restoreFocus(origin);
    if (discard) run();
  }

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function resetSession() {
    nextAuthFocus.current = "email";
    nextPageFocus.current = null;
    setToken(""); setBook(initialBook); setBookLoaded(false); setQueue([]); setRecipe(null); setFields(editable());
    setRecipeCursor(null); setProposalCursor(null); setEditorCursor(null);
    setRights(false); setDeleteConfirm(false); setSent(false); setCode(""); lastRequest.current = undefined;
    setBadInput(false); setUnresolved(false); setIntent(null);
  }

  async function execute(work: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setPending(true); setNotice("");
    try { await work(); }
    catch (error) {
      if (error instanceof BookError && error.status === 401) {
        const lost = dirtyNow() || unresolved || !!lastRequest.current;
        resetSession(); setNotice(lost ? "Istunto päättyi. Tallentamatonta sisältöä ei voitu säilyttää. Tarkista reseptikirjasi uudelleen kirjautumisen jälkeen." : "Kirjaudu uudelleen.");
      } else if (lastRequest.current) {
        setNotice("Kirjoituksen tulos jäi epäselväksi. Selvitä edellinen pyyntö ennen uutta kirjoitusta.");
        requestAnimationFrame(() => retryButton.current?.focus());
      } else if (error instanceof BookError && error.code === "40001") {
        setNotice("Resepti tai ehdotus on muuttunut. Avaa ajantasainen versio uudelleen.");
      } else setNotice("Toiminto ei valmistunut. Tarkista tiedot ja yritä uudelleen.");
    } finally { busy.current = false; setPending(false); }
  }

  async function refresh(accessToken: string, beforeUpdate?: (proposals: Book["proposals"]) => void) {
    const current = await client.list(accessToken);
    const recipes = await client.cursorPage<Book["recipes"][number]>(accessToken, "recipes", null);
    const proposals = await client.cursorPage<Book["proposals"][number]>(accessToken, "proposals", null);
    const editorial = current.isEditor
      ? await client.cursorPage<EditorialProposal>(accessToken, "editorial", null)
      : { items: [] as EditorialProposal[], nextCursor: null };
    beforeUpdate?.(proposals.items);
    setBook({ ...current, recipes: recipes.items, proposals: proposals.items });
    setBookLoaded(true);
    setRecipeCursor(recipes.nextCursor); setProposalCursor(proposals.nextCursor);
    setMoreRecipes(recipes.nextCursor !== null); setMoreProposals(proposals.nextCursor !== null);
    setQueue(editorial.items); setEditorCursor(editorial.nextCursor);
    setMoreEditorial(editorial.nextCursor !== null);
  }

  function refreshBook() {
    const previous = new Map(book.proposals.map(item => [item.id, item.status]));
    keepRefreshFocus.current = true;
    void execute(() => refresh(token, proposals => {
      const active = document.activeElement;
      if (active instanceof HTMLElement) {
        const pageControl = active.closest<HTMLElement>("[data-book-page-row], [data-book-page-more]");
        const kind = pageControl?.dataset.bookPageRow ?? pageControl?.dataset.bookPageMore;
        if (kind === "recipes" || kind === "proposals" || kind === "editorial") {
          nextPageFocus.current = { kind, origin: active, index: null, onlyIfRemoved: true };
        }
      }
      const changed = proposals.filter(item => previous.has(item.id) && previous.get(item.id) !== item.status);
      if (changed.length === 0) setNotice("Lista päivitettiin.");
      else if (changed.length === 1 && messages[changed[0].status]) {
        setNotice("Ehdotuksen uusi tila: " + messages[changed[0].status]);
      } else setNotice("Ehdotusten tilat päivitettiin.");
    }));
  }

  function retryProposalCheck(id: string, origin: HTMLButtonElement) {
    if (busy.current || lastRequest.current) return;
    void execute(async () => {
      await client.check(token, id);
      await refresh(token, proposals => {
        const index = proposals.findIndex(item => item.id === id);
        const updated = proposals[index];
        const label = updated && messages[updated.status];
        setNotice(label ? `Ehdotuksen tila: ${label}.` : updated
          ? "Ehdotuksen tila päivitettiin." : "Ehdotusta ei näy päivitetyssä listassa.");
        const active = document.activeElement;
        if (active === origin && updated?.status !== "checking") {
          nextPageFocus.current = { kind: "proposals", origin, index: index < 0 ? null : index };
        } else if (active instanceof HTMLElement) {
          const pageControl = active.closest<HTMLElement>("[data-book-page-row], [data-book-page-more]");
          const kind = pageControl?.dataset.bookPageRow ?? pageControl?.dataset.bookPageMore;
          if (kind === "recipes" || kind === "proposals" || kind === "editorial") {
            nextPageFocus.current = { kind, origin: active, index: null, onlyIfRemoved: true };
          }
        }
      });
    });
  }

  function appendDistinct<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
    const seen = new Set(existing.map(item => item.id));
    return [...existing, ...incoming.filter(item => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })];
  }

  function loadMore(kind: PageKind, origin: HTMLButtonElement) {
    if (busy.current) return;
    function rememberFocus<T extends { id: string }>(existing: T[], incoming: T[], hasMore: boolean) {
      if (document.activeElement !== origin) return;
      const seen = new Set(existing.map(item => item.id));
      const hasNew = incoming.some(item => !seen.has(item.id));
      if (hasNew || !hasMore) nextPageFocus.current = { kind, origin, index: hasNew ? existing.length : null };
    }
    void execute(async () => {
      if (kind === "recipes") {
        if (!recipeCursor) return;
        const page = await client.cursorPage<Book["recipes"][number]>(token, kind, recipeCursor);
        rememberFocus(book.recipes, page.items, page.nextCursor !== null);
        setBook(old => ({ ...old, recipes: appendDistinct(old.recipes, page.items) }));
        setRecipeCursor(page.nextCursor); setMoreRecipes(page.nextCursor !== null);
      } else if (kind === "proposals") {
        if (!proposalCursor) return;
        const page = await client.cursorPage<Book["proposals"][number]>(token, kind, proposalCursor);
        rememberFocus(book.proposals, page.items, page.nextCursor !== null);
        setBook(old => ({ ...old, proposals: appendDistinct(old.proposals, page.items) }));
        setProposalCursor(page.nextCursor); setMoreProposals(page.nextCursor !== null);
      } else {
        if (!editorCursor) return;
        const page = await client.cursorPage<EditorialProposal>(token, kind, editorCursor);
        rememberFocus(queue, page.items, page.nextCursor !== null);
        setQueue(old => appendDistinct(old, page.items));
        setEditorCursor(page.nextCursor); setMoreEditorial(page.nextCursor !== null);
      }
    });
  }

  function open(next: Recipe | null) {
    const nextFields = editable(next?.content);
    if (servingsInput.current?.validity.badInput) servingsInput.current.value = nextFields.servings;
    setRecipe(next); setFields(nextFields); setBadInput(false); setRights(false); setDeleteConfirm(false);
  }

  async function refreshAfterWrite(message: string, unsavedAfterWrite: boolean) {
    setNotice(message);
    try { await refresh(token); }
    catch (error) {
      if (error instanceof BookError && error.status === 401) {
        resetSession(); setNotice(message + (unsavedAfterWrite
          ? " Istunto päättyi. Tallentamatonta sisältöä ei voitu säilyttää. Tarkista reseptikirjasi uudelleen kirjautumisen jälkeen."
          : " Istunto päättyi. Kirjaudu uudelleen."));
      } else setNotice(message + " Listan päivitys ei onnistunut. Voit päivittää listan uudelleen.");
    }
  }

  async function write(action: WriteAction, id: string | null, rev: number | null, content: RecipeContent | null,
    onSuccess: (result: WriteResult) => Promise<string> | string): Promise<void> {
    const fingerprint = JSON.stringify([action,id,rev,content]);
    if (lastRequest.current && lastRequest.current.fingerprint !== fingerprint) throw new Error("Unresolved write");
    const request: PendingWrite = lastRequest.current ?? {
      fingerprint, id: crypto.randomUUID(), retry: () => write(action, id, rev, content, onSuccess),
    };
    lastRequest.current = request;
    let result: WriteResult;
    try {
      result = await client.write(token, action, id, rev, content, request.id);
      if (!result || typeof result.id !== "string" || !result.id || !Number.isInteger(result.revision)) {
        throw new Error("Unconfirmed write receipt");
      }
    } catch (error) {
      if (rejectedWrite(error)) { lastRequest.current = undefined; setUnresolved(false); }
      else setUnresolved(true);
      throw error;
    }
    lastRequest.current = undefined; setUnresolved(false);
    // A confirmed save/delete resolves the edited form, but a proposal mutation
    // does not save separate draft changes. Capture this before resetting state.
    const unsavedAfterWrite = (action === "propose" || action === "withdraw") && dirtyNow();
    await refreshAfterWrite(await onSuccess(result), unsavedAfterWrite);
  }

  function retryWrite() {
    const request = lastRequest.current;
    if (!request) return;
    void execute(request.retry).then(() => requestAnimationFrame(() => {
      if (lastRequest.current) retryButton.current?.focus();
      else (recipeTitle.current ?? emailInput.current ?? closeButton.current)?.focus();
    }));
  }

  function authenticate(event: FormEvent) {
    event.preventDefault();
    void execute(async () => {
      if (!sent) {
        await client.sendOtp(email.trim());
        nextAuthFocus.current = "code"; setSent(true); setNotice("Koodi pyydetty."); return;
      }
      const session = await client.verifyOtp(email.trim(), code.trim());
      nextAuthFocus.current = "book";
      setToken(session.access_token); setCode(""); await refresh(session.access_token);
    });
  }

  function save(event: FormEvent) {
    event.preventDefault();
    if (lastRequest.current || intent) return;
    void execute(async () => {
      const content = readFields(fields);
      await write(recipe ? "update" : "create", recipe?.id ?? null, recipe?.revision ?? null, content, result => {
        open({ id: result.id, revision: result.revision, content });
        return "Tallennettu omaan reseptikirjaan.";
      });
    });
  }

  function suggest() {
    if (!recipe || !rights || dirtyNow() || lastRequest.current || intent) return;
    void execute(() => write("propose", recipe.id, recipe.revision, null, async result => {
      setRights(false);
      if (result.status === "checking") {
        try { await client.check(token, result.id); }
        catch { return "Ehdotus tallennettiin. Voit yrittää päällekkäisyyden tarkistusta uudelleen."; }
      }
      return "Ehdotus tallennettiin.";
    }));
  }

  function field(name: keyof Fields, value: string) {
    setFields(old => ({ ...old, [name]: value })); setRights(false);
  }

  return <dialog className={token ? "recipe-book-dialog recipe-book-dialog--editor" : "recipe-book-dialog"} ref={dialog} aria-labelledby="recipe-book-title" aria-describedby="recipe-book-privacy" onCancel={event => {
      event.preventDefault();
      if (intent) finishIntent(false);
      else requestExit("sulje reseptikirja", onClose);
    }} lang="fi">
    <h2 id="recipe-book-title">Oma reseptikirja</h2>
    <p id="recipe-book-privacy">Kirjoita tänne omia yksityisiä reseptejäsi. Julkaisuehdotuksen lähettäminen toimitukselle on erillinen toiminto.</p>
    <p role="status">{pending ? "Toimintoa käsitellään…" : notice}</p>
    {intent && <section role="group" aria-labelledby="recipe-book-discard-title">
      <h3 id="recipe-book-discard-title">{unresolved ? "Kirjoituksen tulos on epäselvä" : "Tallentamattomia muutoksia"}</h3>
      <p id="recipe-book-discard-description">{unresolved
        ? "Poistuminen ei peru palvelimelle lähetettyä pyyntöä. Jos poistut, tarkista reseptikirjasi ennen uuden tallennuksen tekemistä. Tallentamaton sisältö ja tämän istunnon uusintatunniste menetetään."
        : "Muutokset menetetään, jos jatkat poistumista."}</p>
      <button type="button" ref={continueButton} aria-describedby="recipe-book-discard-title recipe-book-discard-description"
        onClick={() => finishIntent(false)}>{unresolved ? "Jatka selvittämistä" : "Jatka muokkausta"}</button>
      <button type="button" onClick={() => finishIntent(true)}>{unresolved ? "Poistu silti ja " : "Hylkää muutokset ja "}{intent.label}</button>
    </section>}
    <div hidden={!!intent}>
    <button type="button" ref={closeButton} autoFocus disabled={pending} onClick={() => requestExit("sulje reseptikirja", onClose)}>Sulje</button>
    {!token ? <form onSubmit={authenticate}>
      <label>Sähköposti <input ref={emailInput} type="email" required autoComplete="email" value={email} disabled={sent || pending}
        onChange={event => setEmail(event.target.value)} /></label>
      {sent && <label>Kertakoodi <input ref={codeInput} inputMode="numeric" autoComplete="one-time-code" required value={code}
        onChange={event => setCode(event.target.value)} /></label>}
      <button disabled={pending}>{sent ? "Kirjaudu" : "Lähetä kertakoodi"}</button>
      {sent && <button type="button" disabled={pending} onClick={() => {
        nextAuthFocus.current = "email"; setSent(false); setCode("");
      }}>Vaihda sähköpostia</button>}
    </form> : <>
      <button type="button" disabled={pending} onClick={() => requestExit("kirjaudu ulos", () => void execute(async () => {
        try { await client.signOut(token); } finally { resetSession(); }
      }))}>Kirjaudu ulos</button>{" "}
      {unresolved && <section aria-labelledby="recipe-book-retry-title">
        <h3 id="recipe-book-retry-title">Selvitä edellinen kirjoitus</h3>
        <p id="recipe-book-retry-description">Uusinta lähettää saman pyynnön samalla tunnisteella. Muut kirjoitukset ja muokkaus ovat estettyjä, kunnes tulos selviää.</p>
        <button type="button" ref={retryButton} disabled={pending} aria-describedby="recipe-book-retry-description" onClick={retryWrite}>Yritä samaa kirjoitusta uudelleen</button>
      </section>}
      <button type="button" ref={refreshButton} aria-disabled={pending} onClick={refreshBook}>Päivitä lista</button>
      <h3 data-book-page-heading="recipes" tabIndex={-1}>Omat reseptit</h3>
      {bookLoaded && !pending && book.recipes.length === 0 && <p>Sinulla ei vielä ole omia reseptejä. Aloita luomalla ensimmäinen reseptisi.</p>}
      <button type="button" ref={newRecipeButton} disabled={pending || unresolved} onClick={() => requestExit("luo uusi resepti", () => {
        open(null); requestAnimationFrame(() => recipeTitle.current?.focus());
      })}>Luo oma resepti</button>
      <ul>{book.recipes.map(item => <li key={item.id} data-book-page-row="recipes" tabIndex={-1}><button type="button" disabled={pending || unresolved} onClick={event => {
        const opener = event.currentTarget;
        requestExit("avaa resepti", () => {
          let didOpen = false;
          void execute(async () => {
            const opened = await client.open(token, item.id);
            if (opened) { open(opened); didOpen = true; }
            else setNotice("Reseptiä ei löytynyt.");
          }).then(() => restoreFocus(didOpen ? recipeTitle.current : opener));
        });
      }}>{item.title}</button></li>)}</ul>
      {moreRecipes && <button type="button" aria-disabled={pending} data-book-page-more="recipes" onClick={event => loadMore("recipes", event.currentTarget)}>Näytä lisää reseptejä</button>}
      <form onSubmit={save}>
        <fieldset disabled={pending || unresolved}>
          <legend>{recipe ? "Muokkaa reseptiä" : "Uusi yksityinen resepti"}</legend>
          <label>Nimi <input ref={recipeTitle} required maxLength={180} value={fields.title} onChange={event => field("title", event.target.value)} /></label>
          <label>Annosmäärä <input ref={servingsInput} type="number" min="1" max="999" step="1" value={fields.servings}
            onInput={event => { setBadInput(event.currentTarget.validity.badInput); setRights(false); }}
            onChange={event => field("servings", event.target.value)} /></label>
          <label>Ainekset, yksi per rivi. Voit kirjoittaa määrän muodossa 2 | dl | maito.
            <textarea rows={4} value={fields.ingredients} onChange={event => field("ingredients", event.target.value)} />
          </label>
          <label>Valmistusvaiheet, yksi per rivi
            <textarea rows={4} value={fields.instructions} onChange={event => field("instructions", event.target.value)} />
          </label>
          <label>Lähteen HTTPS-osoite <input type="url" maxLength={2048} value={fields.sourceUrl}
            onChange={event => field("sourceUrl", event.target.value)} /></label>
          <label>Yksityiset muistiinpanot <textarea maxLength={6000} value={fields.notes}
            onChange={event => field("notes", event.target.value)} /></label>
          <button>Tallenna yksityisenä</button>
        </fieldset>
      </form>
      {recipe && <>
        <label><input type="checkbox" checked={rights} disabled={pending || unresolved} onChange={event => setRights(event.target.checked)} />
          Minulla on oikeus ehdottaa tätä versiota. Toimitukselle siirtyvät resepti ja lähde ilman yksityisiä muistiinpanoja.
        </label>
        <button type="button" disabled={pending || unresolved || !rights || dirty}
          onClick={suggest}>Ehdota toimitukselle</button>
        <label><input type="checkbox" checked={deleteConfirm} disabled={pending || unresolved} onChange={event => setDeleteConfirm(event.target.checked)} />
          Vahvistan reseptin ja sen ehdotusten poistamisen
        </label>
        <button type="button" disabled={pending || unresolved || !deleteConfirm} onClick={() =>
          requestExit("poista resepti", () => void execute(() => write("delete", recipe.id, recipe.revision, null, () => {
            open(null); return "Resepti poistettiin.";
          })))}>Poista resepti</button>
      </>}
      <h3 data-book-page-heading="proposals" tabIndex={-1}>Omat ehdotukset</h3>
      <ul>{book.proposals.map(item => <li key={item.id} data-book-page-row="proposals" tabIndex={-1}>
        {book.recipes.find(entry => entry.id === item.recipeId)?.title ?? "Resepti"} · versio {item.revision} · {messages[item.status]}
        {item.publicMatches?.map(match => <p key={match.path}><a href={match.path}>{match.title}</a></p>)}
        {item.status === "checking" && <button type="button" disabled={unresolved} aria-disabled={pending || unresolved}
          onClick={event => retryProposalCheck(item.id, event.currentTarget)}>Yritä tarkistusta uudelleen</button>}
        {["checking","duplicate_blocked","clarification_needed","owner_review_pending","changes_requested","approved_for_preparation"].includes(item.status) &&
          <button type="button" disabled={pending || unresolved} onClick={() => void execute(() =>
            write("withdraw", item.id, item.revision, null, () => "Ehdotus peruttiin."))}>Peru ehdotus</button>}
      </li>)}</ul>
      {moreProposals && <button type="button" aria-disabled={pending} data-book-page-more="proposals" onClick={event => loadMore("proposals", event.currentTarget)}>Näytä lisää ehdotuksia</button>}
      {book.isEditor && <><h3 data-book-page-heading="editorial" tabIndex={-1}>Toimituksen arvioitavat ehdotukset</h3>
        {queue.map(item => <article key={item.id} data-book-page-row="editorial" tabIndex={-1}>
          <h4>{item.snapshot.title}</h4>
          <p>Versio {item.revision} · vertailurevisio {item.libraryRevision}</p>
          <ul>{item.snapshot.ingredients.map((ingredient,index) => <li key={index}>{ingredient.amount ?? ""} {ingredient.unit} {ingredient.item}</li>)}</ul>
          <ol>{item.snapshot.instructions.map((step,index) => <li key={index}>{step}</li>)}</ol>
          {item.snapshot.sourceUrl && <p>Lähde {item.snapshot.sourceUrl}</p>}
          <p>Oikeusvahvistus {item.rightsVersion}</p>
          {([["approved_for_preparation","Hyväksy jatkovalmisteluun"],["changes_requested","Pyydä muutoksia"],["rejected","Hylkää"]] as [EditorialDecision,string][]).map(([decision,label]) =>
            <button key={decision} type="button" disabled={pending || unresolved} onClick={() => void execute(async () => {
              if (lastRequest.current) return;
              await client.decide(token, item, decision); await refresh(token);
            })}>{label}</button>)}
        </article>)}
        {moreEditorial && <button type="button" aria-disabled={pending} data-book-page-more="editorial" onClick={event => loadMore("editorial", event.currentTarget)}>Näytä lisää toimituksen ehdotuksia</button>}
      </>}
    </>}
    </div>
  </dialog>;
}
