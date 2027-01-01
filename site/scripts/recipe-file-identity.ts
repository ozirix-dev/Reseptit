/**
 * Published FI recipes whose file name differs from their recipe_id.
 * Every other recipe must use its recipe_id as the file name; readers still
 * verify the recipe_id inside the file, so an unlisted mismatch keeps failing.
 */
export const RECIPE_FILE_STEMS: Readonly<Record<string, string>> = {
  "vhh-kaalilaatikko": "kaalilaatikko",
  "vhh-pyttipannu": "pyttipannu-vhh",
};

const idsByStem = new Map(Object.entries(RECIPE_FILE_STEMS).map(([id, stem]) => [stem, id]));

export function recipeFileStem(recipeId: string): string {
  return Object.hasOwn(RECIPE_FILE_STEMS, recipeId) ? RECIPE_FILE_STEMS[recipeId]! : recipeId;
}

/** A file named after a listed recipe_id would be shadowed by the real file, so reject it. */
export function recipeIdFromFileStem(stem: string): string {
  if (Object.hasOwn(RECIPE_FILE_STEMS, stem))
    throw new Error("Recipe file name conflicts with listed identity: " + stem);
  return idsByStem.get(stem) ?? stem;
}
