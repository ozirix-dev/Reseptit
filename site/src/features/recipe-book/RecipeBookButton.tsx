import { createContext, lazy, Suspense, useContext, useRef, useState, type ReactNode } from "react";
import type { RecipeLocale } from "@/types/content";
import { bookTrigger } from "./recipe-book-trigger";
import { configuredBook } from "./recipe-book-client";

const RecipeBookDialog = lazy(() => import("./RecipeBookDialog"));
const RecipeBookContext = createContext<{
  open: (trigger: HTMLButtonElement) => void;
  locale: RecipeLocale;
  isOpen: boolean;
} | null>(null);

function visible(element: HTMLElement | null): element is HTMLElement {
  if (!element?.isConnected || !element.getClientRects().length || element.closest("[hidden], [inert]")) return false;
  const closedMenu = element.closest("details:not([open])");
  if (closedMenu && closedMenu.querySelector(":scope > summary") !== element) return false;
  return getComputedStyle(element).visibility !== "hidden";
}

/** One dialog shared by the navigation and footer; it stays outside collapsible menus. */
export function RecipeBookProvider({ children, locale }: { children: ReactNode; locale: RecipeLocale }) {
  const [config] = useState(configuredBook);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement | null>(null);
  function close() {
    setOpen(false);
    const opener = trigger.current;
    requestAnimationFrame(() => {
      // A breakpoint change can close the menu while focus remains in the dialog.
      const summary = opener?.closest("details:not([open])")?.querySelector<HTMLElement>(":scope > summary") ?? null;
      const target = visible(opener) ? opener : visible(summary) ? summary : document.getElementById("main");
      if (visible(target)) target.focus({ preventScroll: true });
    });
  }
  return <RecipeBookContext.Provider value={config ? {
    open: opener => { trigger.current = opener; setOpen(true); },
    locale,
    isOpen: open,
  } : null}>
    {children}
    {config && open && <Suspense fallback={<p role="status" lang={locale}>{bookTrigger[locale].loading}</p>}>
      <RecipeBookDialog locale={locale} config={config} onClose={close} />
    </Suspense>}
  </RecipeBookContext.Provider>;
}

export function useRecipeBookEnabled() {
  return useContext(RecipeBookContext) !== null;
}

export function RecipeBookButton() {
  const book = useContext(RecipeBookContext);
  if (!book) return null;
  return <button className="recipe-book-trigger" type="button" aria-haspopup="dialog"
    aria-expanded={book.isOpen} onClick={event => book.open(event.currentTarget)} lang={book.locale}>{bookTrigger[book.locale].title}</button>;
}
