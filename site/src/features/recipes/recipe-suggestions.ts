import type { RecipeLocale } from "@/types/content";
import { filterRecipes, normalizeSearchText, type GlycemicLoadFilterCategory, type RecipeFilters, type SearchRecipe } from "./recipe-search";

export function suggestionMessage(locale: RecipeLocale, query: string, count: number): string {
  const messages = {
    fi: `Ei täsmällisiä osumia haulla ”${query}”. Samankaltaisia reseptinimiä ${count}.`,
    en: `No exact matches for “${query}”. Similar recipe names (${count}).`,
    sv: `Inga exakta träffar för ”${query}”. Liknande receptnamn (${count}).`,
    th: `ไม่พบผลลัพธ์ที่ตรงกับ “${query}” พบสูตรที่มีชื่อคล้ายกัน ${count} สูตร`,
  };
  return messages[locale];
}

// The caller compares spans within one character of the query length.
function withinOneEdit(query: string, span: string): boolean {
  let i = 0;
  while (i < query.length && query[i] === span[i]) i++;
  if (query.length === span.length) return query.slice(i + 1) === span.slice(i + 1);
  if (query.length > span.length) return query.slice(i + 1) === span.slice(i);
  return query.slice(i) === span.slice(i + 1);
}

// Swedish -a can become -o- in compounds or -or in plurals. Permit
// one such change only when every other term starts a title word.
function swedishTitleVariant(words: string[], terms: string[]): boolean {
  let changes = 0;
  for (const term of terms) {
    if (words.some(word => word.startsWith(term))) continue;
    if (changes || term.length < 5 || !term.endsWith("a")) return false;
    const stem = term.slice(0, -1) + "o";
    if (!words.some(word => word.length > stem.length && word.startsWith(stem))) return false;
    changes++;
  }
  return changes === 1;
}

function titleScore(title: string, query: string, terms: string[], locale: RecipeLocale): number {
  const words = normalizeSearchText(title, locale).split(/[\s\p{Pd}]+/u);
  const compact = words.join("");
  if (compact.includes(query)) return 2;
  if (locale === "sv" && swedishTitleVariant(words, terms)) return 1;
  // Finnish kk → k (e.g. tikkuja → tikut). Keep at least five letters.
  if (locale === "fi" && query.length >= 7 && query.endsWith("kkuja") && compact.endsWith(query.slice(0, -5) + "kut")) return 1;

  // Thai titles often have no spaces. In spaced languages compare whole
  // words or adjacent words so a typo cannot match the middle of a word.
  if (locale === "th") {
    for (let start = 0; start <= compact.length - query.length + 1; start++) {
      for (let n = query.length - 1; n <= query.length + 1 && start + n <= compact.length; n++) {
        if (withinOneEdit(query, compact.slice(start, start + n))) return 1;
      }
    }
  } else {
    for (let start = 0; start < words.length; start++) {
      let span = "";
      for (let end = start; end < words.length; end++) {
        span += words[end];
        if (span.length > query.length + 1) break;
        if (span.length >= query.length - 1 && withinOneEdit(query, span)) return 1;
      }
    }
  }
  return 0;
}

// Only the recipe list offers alternatives. Never relax a facet, rewrite the
// user's query, or use approximate matching for ingredients or nutrition.
export function searchWithSuggestions(entries: SearchRecipe[], filters: RecipeFilters, locale: RecipeLocale,
  glCategories: Readonly<Record<string, GlycemicLoadFilterCategory>> = {}) {
  const recipes = filterRecipes(entries, filters, locale, glCategories);
  const exact = { recipes, suggested: false };
  if (recipes.length || filters.query.length > 100) return exact;
  const terms = normalizeSearchText(filters.query, locale).split(/[\s\p{Pd}]+/u).filter(Boolean);
  const query = terms.join("");
  if (query.length < 5 || !/^[\p{L}\p{M}]+$/u.test(query)) return exact;

  const eligible = filterRecipes(entries, { ...filters, query: "" }, locale, glCategories);
  const alternatives = eligible.map(recipe => ({ recipe, score: titleScore(recipe.title, query, terms, locale) }))
    .filter(match => match.score > 0).sort((a, b) => b.score - a.score)
    .slice(0, 3).map(match => match.recipe);
  return { recipes: alternatives, suggested: alternatives.length > 0 };
}
