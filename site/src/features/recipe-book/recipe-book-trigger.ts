import type { RecipeLocale } from "@/types/content";

// Only these two strings are needed before the dialog's lazy chunk loads.
export const bookTrigger = {
  fi: { title: "Oma reseptikirja", loading: "Avataan reseptikirjaa…" },
  en: { title: "My recipe book", loading: "Opening your recipe book…" },
  sv: { title: "Min receptbok", loading: "Öppnar receptboken…" },
  th: { title: "สมุดสูตรอาหารของฉัน", loading: "กำลังเปิดสมุดสูตรอาหาร…" },
} satisfies Record<RecipeLocale, { title: string; loading: string }>;
