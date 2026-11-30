import { lazy, Suspense, useState } from "react";
import { configuredBook } from "./recipe-book-client";

const RecipeBookDialog = lazy(() => import("./RecipeBookDialog"));
const config = configuredBook();

export function RecipeBookButton() {
  const [open, setOpen] = useState(false);
  if (!config) return null;
  return <>
    <button type="button" onClick={() => setOpen(true)} lang="fi">Oma reseptikirja</button>
    {open && <Suspense fallback={<p role="status" lang="fi">Avataan reseptikirjaa…</p>}>
      <RecipeBookDialog config={config} onClose={() => setOpen(false)} />
    </Suspense>}
  </>;
}
