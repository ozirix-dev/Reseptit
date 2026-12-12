import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { isScopedPolyolEvidence, loadScopedPolyolC } from "./gk80-polyol-c";
import { isRecoveryEvidence, loadRecovery } from "./gk80-uunikanapasta";
import { verifyNutritionEvidence } from "./nutrition-evidence";
import { resolveNutritionFieldApproval, type NutritionBatchRecipe } from "./nutrition-field-approval";
import type { Calculation } from "./nutrition-model";
import type { RecipeNutritionEvidenceStatus } from "../src/types/content";

type RecipeForEvidence = Parameters<typeof verifyNutritionEvidence>[0];
type TranslationsForEvidence = Parameters<typeof verifyNutritionEvidence>[2];

/** The audit and public build must use the same per-recipe verdict. */
export async function assessNutritionEvidence(
  root: string,
  recipe: RecipeForEvidence,
  evidence: Calculation | null,
  batchEntry: NutritionBatchRecipe | undefined,
  translations: TranslationsForEvidence = [],
) {
  const approval = evidence ? await resolveNutritionFieldApproval(root, evidence, batchEntry?.partialNutrition) : undefined;
  const checked = verifyNutritionEvidence(recipe, evidence, translations, approval);
  const { values } = checked;
  const batchErrors = evidence && (!evidence.batchId || batchEntry?.recipeId !== recipe.recipe_id)
    ? [`calculation evidence is not listed in a matching batch manifest (${evidence.batchId ?? "missing batchId"})`]
    : [];
  const evidenceErrors = [...checked.errors, ...batchErrors];
  const conflicts = values.carbs_net_per_serving_g != null && values.carbs_total_per_serving_g != null
    && values.carbs_net_per_serving_g > values.carbs_total_per_serving_g;
  const status = conflicts || (evidence !== null && evidenceErrors.length > 0) ? "CONFLICT REQUIRES REVIEW" : checked.status;
  return { ...checked, status, evidence, evidenceErrors };
}

/** Loads existing calculation and approval records; it never creates approvals. */
export async function createNutritionEvidenceChecker(root: string, publishedRecipeIds?: ReadonlySet<string>) {
  const batchDirectory = path.join(root, "docs/nutrition/batches");
  const batchFiles = await readdir(batchDirectory).catch((error: NodeJS.ErrnoException) => error.code === "ENOENT" ? [] : Promise.reject(error));
  const batches = new Map<string, Map<string, NutritionBatchRecipe>>();
  for (const filename of batchFiles.filter((name) => name.endsWith(".json"))) {
    const batch = JSON.parse(await readFile(path.join(batchDirectory, filename), "utf8")) as { batchId?: string; recipes?: NutritionBatchRecipe[] };
    if (!batch.batchId || filename !== `${batch.batchId}.json` || !Array.isArray(batch.recipes) || batches.has(batch.batchId)) throw new Error(`Invalid or duplicate nutrition batch manifest: ${filename}`);
    const entries = new Map<string, NutritionBatchRecipe>();
    for (const entry of batch.recipes) {
      const previous = entry.recipeId ? entries.get(entry.recipeId) : undefined;
      if ((entry.partialNutrition !== undefined && (!entry.recipeId || previous))
          || previous?.partialNutrition !== undefined) {
        throw Error("Invalid or duplicate partial nutrition batch entry: " + filename);
      }
      if (entry.recipeId) entries.set(entry.recipeId, entry);
    }
    batches.set(batch.batchId, entries);
  }
  const evidenceDirectory = path.join(root, "docs/nutrition/calculations");
  const evidenceFiles = await readdir(evidenceDirectory).catch((error: NodeJS.ErrnoException) => error.code === "ENOENT" ? [] : Promise.reject(error));
  const evidenceByRecipe = new Map<string, Calculation>();
  for (const filename of evidenceFiles.filter((name) => name.endsWith(".json"))) {
    const evidence = JSON.parse(await readFile(path.join(evidenceDirectory, filename), "utf8")) as Calculation;
    if (!evidence.recipeId || evidenceByRecipe.has(evidence.recipeId)) throw new Error(`Duplicate or invalid nutrition evidence recipeId in ${filename}`);
    if (filename !== `${evidence.recipeId}.json`) throw new Error(`Nutrition evidence filename must match recipeId: ${filename}`);
    if (isRecoveryEvidence(evidence)) await loadRecovery(root, evidence.recipeId);
    if (isScopedPolyolEvidence(evidence)) await loadScopedPolyolC(root, evidence.recipeId);
    evidenceByRecipe.set(evidence.recipeId, evidence);
  }
  // The audit supplies every published source, including retained quarantined
  // history. A public build evaluates only recipes that can have public routes.
  if (publishedRecipeIds) {
    for (const recipeId of evidenceByRecipe.keys()) if (!publishedRecipeIds.has(recipeId)) throw new Error(`Nutrition evidence has no published source recipe: ${recipeId}`);
  }
  for (const [batchId, entries] of batches) {
    for (const [recipeId, entry] of entries) {
      if (entry.partialNutrition !== undefined && evidenceByRecipe.get(recipeId)?.batchId !== batchId) {
        throw Error("Partial nutrition approval has no matching calculation: " + recipeId);
      }
    }
  }
  return (recipe: RecipeForEvidence, translations: TranslationsForEvidence = []) => {
    const evidence = evidenceByRecipe.get(recipe.recipe_id) ?? null;
    const batchEntry = evidence?.batchId ? batches.get(evidence.batchId)?.get(recipe.recipe_id) : undefined;
    return assessNutritionEvidence(root, recipe, evidence, batchEntry, translations);
  };
}

export function nutritionEvidenceDisplayStatus(
  checked: Awaited<ReturnType<typeof assessNutritionEvidence>>,
): RecipeNutritionEvidenceStatus {
  if (checked.status === "CONFLICT REQUIRES REVIEW") return "review_required";
  if (checked.status === "ESTIMATE WITH EVIDENCE") return "current_estimate";
  if (checked.status === "PARTIAL ESTIMATE WITH EVIDENCE") return "partial_estimate";
  return Object.values(checked.values).some(value => value !== null) ? "unverified_estimate" : "unavailable";
}
