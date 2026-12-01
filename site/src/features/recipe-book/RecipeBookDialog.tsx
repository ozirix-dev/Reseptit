import { useEffect, useRef, useState, type FormEvent } from "react";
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
  const lastRequest = useRef<{ fingerprint: string; id: string } | undefined>(undefined);
  const busy = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  function resetSession() {
    setToken(""); setBook(initialBook); setQueue([]); setRecipe(null); setFields(editable());
    setRecipeCursor(null); setProposalCursor(null); setEditorCursor(null);
    setRights(false); setDeleteConfirm(false); setSent(false); setCode(""); lastRequest.current = undefined;
  }

  async function execute(work: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setPending(true); setNotice("");
    try { await work(); }
    catch (error) {
      if (error instanceof BookError && error.status === 401) {
        resetSession(); setNotice("Kirjaudu uudelleen.");
      } else if (error instanceof BookError && error.code === "40001") {
        setNotice("Resepti tai ehdotus on muuttunut. Avaa ajantasainen versio uudelleen.");
      } else setNotice("Toiminto ei valmistunut. Tarkista tiedot ja yritä uudelleen.");
    } finally { busy.current = false; setPending(false); }
  }

  async function refresh(accessToken: string) {
    const current = await client.list(accessToken);
    const recipes = await client.cursorPage<Book["recipes"][number]>(accessToken, "recipes", null);
    const proposals = await client.cursorPage<Book["proposals"][number]>(accessToken, "proposals", null);
    const editorial = current.isEditor
      ? await client.cursorPage<EditorialProposal>(accessToken, "editorial", null)
      : { items: [] as EditorialProposal[], nextCursor: null };
    setBook({ ...current, recipes: recipes.items, proposals: proposals.items });
    setRecipeCursor(recipes.nextCursor); setProposalCursor(proposals.nextCursor);
    setMoreRecipes(recipes.nextCursor !== null); setMoreProposals(proposals.nextCursor !== null);
    setQueue(editorial.items); setEditorCursor(editorial.nextCursor);
    setMoreEditorial(editorial.nextCursor !== null);
  }

  function appendDistinct<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
    const seen = new Set(existing.map(item => item.id));
    return [...existing, ...incoming.filter(item => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    })];
  }

  function loadMore(kind: "recipes" | "proposals" | "editorial") {
    void execute(async () => {
      if (kind === "recipes") {
        if (!recipeCursor) return;
        const page = await client.cursorPage<Book["recipes"][number]>(token, kind, recipeCursor);
        setBook(old => ({ ...old, recipes: appendDistinct(old.recipes, page.items) }));
        setRecipeCursor(page.nextCursor); setMoreRecipes(page.nextCursor !== null);
      } else if (kind === "proposals") {
        if (!proposalCursor) return;
        const page = await client.cursorPage<Book["proposals"][number]>(token, kind, proposalCursor);
        setBook(old => ({ ...old, proposals: appendDistinct(old.proposals, page.items) }));
        setProposalCursor(page.nextCursor); setMoreProposals(page.nextCursor !== null);
      } else {
        if (!editorCursor) return;
        const page = await client.cursorPage<EditorialProposal>(token, kind, editorCursor);
        setQueue(old => appendDistinct(old, page.items));
        setEditorCursor(page.nextCursor); setMoreEditorial(page.nextCursor !== null);
      }
    });
  }

  function open(next: Recipe | null) {
    setRecipe(next); setFields(editable(next?.content)); setRights(false); setDeleteConfirm(false);
  }

  async function write(action: WriteAction, id: string | null, rev: number | null, content: RecipeContent | null = null) {
    const fingerprint = JSON.stringify([action,id,rev,content]);
    const request = lastRequest.current?.fingerprint === fingerprint
      ? lastRequest.current : { fingerprint, id: crypto.randomUUID() };
    lastRequest.current = request;
    const result = await client.write(token, action, id, rev, content, request.id);
    lastRequest.current = undefined;
    return result;
  }

  function authenticate(event: FormEvent) {
    event.preventDefault();
    void execute(async () => {
      if (!sent) { await client.sendOtp(email.trim()); setSent(true); setNotice("Koodi pyydetty."); return; }
      const session = await client.verifyOtp(email.trim(), code.trim());
      setToken(session.access_token); setCode(""); await refresh(session.access_token);
    });
  }

  function save(event: FormEvent) {
    event.preventDefault();
    void execute(async () => {
      const content = readFields(fields);
      const result = await write(recipe ? "update" : "create", recipe?.id ?? null, recipe?.revision ?? null, content);
      open({ id: result.id, revision: result.revision, content });
      setNotice("Tallennettu omaan reseptikirjaan.");
      await refresh(token);
    });
  }

  function suggest() {
    if (!recipe || !rights || JSON.stringify(fields) !== JSON.stringify(editable(recipe.content))) return;
    void execute(async () => {
      const result = await write("propose", recipe.id, recipe.revision);
      setRights(false);
      if (result.status === "checking") {
        try { await client.check(token, result.id); }
        catch { setNotice("Ehdotus tallennettiin. Voit yrittää päällekkäisyyden tarkistusta uudelleen."); }
      }
      await refresh(token);
    });
  }

  function field(name: keyof Fields, value: string) {
    setFields(old => ({ ...old, [name]: value })); setRights(false);
  }

  return <dialog className="recipe-book-dialog" ref={dialog} aria-labelledby="recipe-book-title" aria-describedby="recipe-book-privacy" onCancel={event => { event.preventDefault(); onClose(); }} lang="fi">
    <h2 id="recipe-book-title">Oma reseptikirja</h2>
    <button type="button" autoFocus onClick={onClose}>Sulje</button>
    <p id="recipe-book-privacy">Kirjoita tänne omia yksityisiä reseptejäsi. Julkaisuehdotuksen lähettäminen toimitukselle on erillinen toiminto.</p>
    <p role="status">{notice}</p>
    {!token ? <form onSubmit={authenticate}>
      <label>Sähköposti <input type="email" required autoComplete="email" value={email} disabled={sent || pending}
        onChange={event => setEmail(event.target.value)} /></label>
      {sent && <label>Kertakoodi <input inputMode="numeric" autoComplete="one-time-code" required value={code}
        onChange={event => setCode(event.target.value)} /></label>}
      <button disabled={pending}>{sent ? "Kirjaudu" : "Lähetä kertakoodi"}</button>
      {sent && <button type="button" disabled={pending} onClick={() => { setSent(false); setCode(""); }}>Vaihda sähköpostia</button>}
    </form> : <>
      <button type="button" disabled={pending} onClick={() => void execute(async () => {
        try { await client.signOut(token); } finally { resetSession(); }
      })}>Kirjaudu ulos</button>{" "}
      <button type="button" disabled={pending} onClick={() => void execute(() => refresh(token))}>Päivitä lista</button>
      <h3>Omat reseptit</h3>
      {!pending && !notice && book.recipes.length === 0 && <p>Sinulla ei vielä ole omia reseptejä. Aloita luomalla ensimmäinen reseptisi.</p>}
      <button type="button" disabled={pending} onClick={() => {
        open(null); requestAnimationFrame(() => recipeTitle.current?.focus());
      }}>Luo oma resepti</button>
      <ul>{book.recipes.map(item => <li key={item.id}><button type="button" disabled={pending} onClick={() => void execute(async () => {
        const opened = await client.open(token, item.id);
        if (opened) open(opened); else setNotice("Reseptiä ei löytynyt.");
      })}>{item.title}</button></li>)}</ul>
      {moreRecipes && <button type="button" disabled={pending} onClick={() => loadMore("recipes")}>Näytä lisää reseptejä</button>}
      <form onSubmit={save}>
        <fieldset disabled={pending}>
          <legend>{recipe ? "Muokkaa reseptiä" : "Uusi yksityinen resepti"}</legend>
          <label>Nimi <input ref={recipeTitle} required maxLength={180} value={fields.title} onChange={event => field("title", event.target.value)} /></label>
          <label>Annosmäärä <input type="number" min="1" max="999" step="1" value={fields.servings}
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
        <label><input type="checkbox" checked={rights} onChange={event => setRights(event.target.checked)} />
          Minulla on oikeus ehdottaa tätä versiota. Toimitukselle siirtyvät resepti ja lähde ilman yksityisiä muistiinpanoja.
        </label>
        <button type="button" disabled={pending || !rights || JSON.stringify(fields) !== JSON.stringify(editable(recipe.content))}
          onClick={suggest}>Ehdota toimitukselle</button>
        <label><input type="checkbox" checked={deleteConfirm} onChange={event => setDeleteConfirm(event.target.checked)} />
          Vahvistan reseptin ja sen ehdotusten poistamisen
        </label>
        <button type="button" disabled={pending || !deleteConfirm} onClick={() => void execute(async () => {
          await write("delete", recipe.id, recipe.revision); open(null); await refresh(token);
        })}>Poista resepti</button>
      </>}
      <h3>Omat ehdotukset</h3>
      <ul>{book.proposals.map(item => <li key={item.id}>
        {book.recipes.find(entry => entry.id === item.recipeId)?.title ?? "Resepti"} · versio {item.revision} · {messages[item.status]}
        {item.publicMatches?.map(match => <p key={match.path}><a href={match.path}>{match.title}</a></p>)}
        {item.status === "checking" && <button type="button" disabled={pending} onClick={() => void execute(async () => {
          await client.check(token, item.id); await refresh(token);
        })}>Yritä tarkistusta uudelleen</button>}
        {["checking","duplicate_blocked","clarification_needed","owner_review_pending","changes_requested","approved_for_preparation"].includes(item.status) &&
          <button type="button" disabled={pending} onClick={() => void execute(async () => {
            await write("withdraw", item.id, item.revision); await refresh(token);
          })}>Peru ehdotus</button>}
      </li>)}</ul>
      {moreProposals && <button type="button" disabled={pending} onClick={() => loadMore("proposals")}>Näytä lisää ehdotuksia</button>}
      {book.isEditor && <><h3>Toimituksen arvioitavat ehdotukset</h3>
        {queue.map(item => <article key={item.id}>
          <h4>{item.snapshot.title}</h4>
          <p>Versio {item.revision} · vertailurevisio {item.libraryRevision}</p>
          <ul>{item.snapshot.ingredients.map((ingredient,index) => <li key={index}>{ingredient.amount ?? ""} {ingredient.unit} {ingredient.item}</li>)}</ul>
          <ol>{item.snapshot.instructions.map((step,index) => <li key={index}>{step}</li>)}</ol>
          {item.snapshot.sourceUrl && <p>Lähde {item.snapshot.sourceUrl}</p>}
          <p>Oikeusvahvistus {item.rightsVersion}</p>
          {([["approved_for_preparation","Hyväksy jatkovalmisteluun"],["changes_requested","Pyydä muutoksia"],["rejected","Hylkää"]] as [EditorialDecision,string][]).map(([decision,label]) =>
            <button key={decision} type="button" disabled={pending} onClick={() => void execute(async () => {
              await client.decide(token, item, decision); await refresh(token);
            })}>{label}</button>)}
        </article>)}
        {moreEditorial && <button type="button" disabled={pending} onClick={() => loadMore("editorial")}>Näytä lisää toimituksen ehdotuksia</button>}
      </>}
    </>}
  </dialog>;
}
