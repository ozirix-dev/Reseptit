import type { RecipeEntry } from "../types/content";

/** Editorial links between published Swedish recipes with a shared dish or technique. */
export const relatedRecipeRoutes: Readonly<Record<string, readonly string[] | undefined>> = {
  "/sv/recept/pohjoisafrikkalainen-harissa-shakshuka/": [
    "/sv/recept/shakshuka/",
    "/sv/recept/lahi-ita-kikherne-shakshuka/",
    "/sv/recept/valimerellinen-pinaatti-fetashakshuka/",
  ],
  "/sv/recept/menemen/": [
    "/sv/recept/lahi-ita-menemen-sumakilla/",
    "/sv/recept/valimerellinen-menemen-fetalla/",
  ],
  "/sv/recept/karibia-kookosriisi-pavuilla/": [
    "/sv/recept/nasi-lemak/",
    "/sv/recept/malesialainen-nasi-lemak-aamiaisella/",
  ],
  "/sv/recept/suklaa-raejuustokakku/": [
    "/sv/recept/meheva-suklaakakku/",
    "/sv/recept/punajuuri-suklaakakku/",
  ],
  "/sv/recept/kurpitsa-salviarisotto-sv/": [
    "/sv/recept/punajuuririsotto/",
  ],
  "/sv/recept/thai-mango-sticky-rice-tahmariisilla/": [
    "/sv/recept/thai-kookosriisi-mangolla/",
  ],
};

export function withRelatedRecipes(recipe: RecipeEntry, recipesByPath: ReadonlyMap<string, RecipeEntry>): RecipeEntry {
  const relatedRecipes = (relatedRecipeRoutes[recipe.routePath] ?? []).flatMap(path => {
    const target = recipesByPath.get(path);
    return target?.locale === recipe.locale ? [{ routePath: target.routePath, title: target.title }] : [];
  });
  return relatedRecipes.length ? { ...recipe, relatedRecipes } : recipe;
}
