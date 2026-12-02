import { lazy, Suspense, useRef, useState } from "react";
import { configuredBook } from "./recipe-book-client";

const RecipeBookDialog = lazy(() => import("./RecipeBookDialog"));
const config = configuredBook();

export function RecipeBookButton() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function close() {
    setOpen(false);
    // The trigger remains mounted; restore keyboard focus after dismissing the modal.
    requestAnimationFrame(() => trigger.current?.focus());
  }
  if (!config) return null;
  return <>
    <button ref={trigger} type="button" onClick={() => setOpen(true)} lang="fi">Oma reseptikirja</button>
    {open && <Suspense fallback={<p role="status" lang="fi">Avataan reseptikirjaa…</p>}>
      <RecipeBookDialog config={config} onClose={close} />
    </Suspense>}
  </>;
}
