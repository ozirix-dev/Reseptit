import { classifyPublicGk, publicGkHighMin, publicGkLowMax, validGkRange } from "../src/features/recipes/gk-estimate";
import { reviewUnmatchedGiRanges, type GiRangeReview } from "./glycemic-load-recipe-binding";
import { addFractions, decimalFraction, fractionToNumber, multiplyFractions, normalizeCarbohydrate, type FoodRecord } from "./nutrition-model";

export interface GlycemicIndexRecord {
  id: string;
  gi: number;
  foodKey: string;
  preparationKey: string;
  food: string;
  preparation: string;
  qualityTier: "STRONG" | "SUPPLEMENTARY";
  referenceScale: "GLUCOSE_100";
  source: {
    title: string;
    authors?: string;
    url: string;
    table: string;
    year: number;
    published: boolean;
    iso26642Confirmed: boolean;
    participants?: number;
    referenceFood?: string;
    testDurationHours?: number;
    qualityEvidence: string;
  };
  /** Historical source retained without approval for ingredient-based calculations. */
  calculationUse?: "REFERENCE_ONLY";
  note?: string;
  matchKind?: "EXACT" | "ANALOG" | "CATEGORY_MEAN";
  confidence?: "HIGH" | "MEDIUM" | "LOW";
  evidenceKind?: "HUMAN_GI" | "PUBLISHED_IMPUTATION";
}

export interface GlycemicLoadIngredientInput {
  name: string;
  /** Reviewed recipe use, independent of GI matching keys; included in the input fingerprint. */
  ingredientUse?: "OAT_BRAN_IN_DOUGH" | "RYE_FLOUR_COATING" | "RICE_FLOUR_STEAMED_SHEET" | "WHEAT_FLOUR_ROUX";
  grams: number | null;
  /** Original recipe quantity, separate from the composition-backed calculation mass. */
  recipeQuantity?: { amount: number | null; unit: string | null; massGrams: number | null };
  fineliRecordId: string | null;
  giRecordId: string | null;
  foodKey?: string;
  preparationKey?: string;
  massEvidence?: string;
  giMatchEvidence?: string;
  excludedReason?: string;
  estimatedAvailableCarbohydratePerServingG?: number;
  availableCarbohydratePer100gRange?: { min: number; max: number; evidence: string };
  /** A source-backed conservative ceiling, not an estimate of actual available carbohydrate. */
  availableCarbohydrateUpperBoundPerServingG?: number;
  upperBoundEvidence?: string;
  negligibleAssumption?: string;
  /** Registered, glucose-scale GI records supplying the lower and upper limits. */
  unmatchedGiRange?: { sourceRecordIds: [string, string] };
}

export interface GlycemicLoadRecipeInput {
  recipeId: string;
  servings: number;
  ingredients: GlycemicLoadIngredientInput[];
}

/** Per-ingredient ceiling for omitting a positive, unmatched GI contribution. */
export const MAX_UNMATCHED_GI_INGREDIENT_CARBOHYDRATE_G = 1;
/** Editorial cap for all such omitted portions combined per serving; equality blocks. */
export const CUMULATIVE_OMITTED_CARBOHYDRATE_TOLERANCE_G = 2;

export interface GlycemicLoadResult {
  recipeId: string;
  servings: number;
  status: "CALCULATED" | "INSUFFICIENT SOURCE DATA";
  unroundedGlycemicLoadPerServing: number | null;
  glycemicLoadPerServing: number | null;
  glycemicLoadRangePerServing: { min: number; max: number } | null;
  omittedAvailableCarbohydratePerServingG: number;
  omittedAvailableCarbohydrateUpperBoundPerServingG: number;
  minimumGiCarbohydrateCoverage?: number | null;
  confidence: "HIGH" | "MEDIUM" | "LOW" | null;
  interpretation: string;
  ingredients: Array<{
    name: string;
    grams: number | null;
    recipeQuantity?: { amount: number | null; unit: string | null; massGrams: number | null };
    fineliRecordId: string | null;
    availableCarbohydratePer100g: number | null;
    availableCarbohydratePerServingG: number | null;
    availableCarbohydrateUpperBoundPerServingG?: number | null;
    availableCarbohydratePerServingRangeG: { min: number; max: number } | null;
    gi: number | null;
    giRecordId: string | null;
    qualityTier: GlycemicIndexRecord["qualityTier"] | null;
    matchKind: GlycemicIndexRecord["matchKind"] | null;
    confidence: GlycemicIndexRecord["confidence"] | null;
    giContribution: number | null;
    giContributionRange: { min: number; max: number } | null;
    giCandidates: Array<{
      id: string;
      gi: number;
      preparation: string;
      qualityTier: GlycemicIndexRecord["qualityTier"];
      preparationMatches: boolean;
      sourceUrl: string;
    }>;
    excludedReason?: string;
    issues: string[];
  }>;
  blockers: string[];
}

const valid = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;

function exactAvailableCarbohydrate(available: number, food: FoodRecord | undefined) {
  if (food?.carbohydrateDefinition !== "EU_TOTAL_INCLUDING_POLYOLS"
    && food?.carbohydrateDefinition !== "US_TOTAL_INCLUDING_FIBRE") return decimalFraction(available);
  // Normalization has already validated the source fields and their bindings.
  const total = decimalFraction(food.per100g.carbohydrate!);
  const polyols = decimalFraction(food.per100g.polyols!);
  const excluded = food.carbohydrateDefinition === "US_TOTAL_INCLUDING_FIBRE"
    ? addFractions(polyols, decimalFraction(food.per100g.fibre!))
    : polyols;
  return addFractions(total, { n: -excluded.n, d: excluded.d });
}

export type GlycemicLoadClass = "LOW" | "MEDIUM" | "HIGH";

/** Public recipe cards display one significant digit; retain the exact estimate internally. */
export function roundGlycemicLoadForDisplay(value: number): number {
  if (!valid(value)) throw new Error("Glycemic load must be a finite non-negative number.");
  return Number(value.toPrecision(1));
}

/** Standard GL bands apply to the nearest whole-number estimate, avoiding decimal gaps. */
export function classifyGlycemicLoad(value: number): GlycemicLoadClass {
  if (!valid(value)) throw new Error("Glycemic load must be a finite non-negative number.");
  const wholeNumber = Math.round(value);
  if (wholeNumber <= 10) return "LOW";
  if (wholeNumber <= 19) return "MEDIUM";
  return "HIGH";
}

function categoryMeanMatchesFood(foodKey: string, foodName: string, ingredientName: string): boolean {
  const text = `${foodName} ${ingredientName}`.normalize("NFC").toLocaleLowerCase("fi-FI");
  const patterns: Record<string, RegExp> = {
    dairy: /maito|milk|cream|kerma|jogurtti|yogurt|juusto|cheese|rahka|quark|paneer|feta|ricotta|voi|butter|dairy/,
    "plain-yogurt-category-mean": /jogurtti|yogurt/,
    "bakery-products-category-mean": /jauho|flour|mannasuurimo|semolina|leipä|bread|kaura|oat|vehnä|wheat|ruis|rye/,
    "bread-category-mean": /leipä|bread|sämpylä|bun|pita|flatbread|toast/,
    "sugar-syrups-category-mean": /soker|sugar|siirappi|syrup|hunaja|honey|hillo|jam|molasses/,
    "honey-category-mean": /hunaja|honey/,
    "peanut": /pähkinä|nut|maapähkinä|peanut|mantel|almond|pistaasi|pistachio|cashew|saksanpähkinä|walnut/,
    vegetable: /vihannes|vegetable|porkkana|carrot|kaali|cabbage|kukkakaali|cauliflower|pinaatti|spinach|paprika|pepper|tomaatti|tomato|kurkku|cucumber|munakoiso|eggplant|kesäkurpitsa|zucchini|selleri|celery|sieni|mushroom|papu|bean|herne|pea|paksoi|bok choy|sipuli|onion|okra|parsakaali|broccoli/,
    "fruit-category-mean": /hedelmä|fruit|appelsiini|orange|sitruuna|lemon|lime|limetti|taateli|date|banaani|banana|omena|apple|viikuna|fig|persikka|peach|rypäle|grape|marja|berry/,
    legume: /papu|bean|kikherne|chickpea|linssi|lentil|soija|soy|tofu|mung|herne|pea/,
    soup: /keitto|soup|broth/,
    "potatoes-category-mean": /peruna|potato/,
    "rice-category-mean": /riisi|rice/,
    "pasta-category-mean": /pasta|makaroni|noodle|nuudeli/,
    "curry-paste": /currytahna|curry paste/,
  };
  return patterns[foodKey]?.test(text) ?? false;
}

function hasClearFoodFamilyMismatch(foodKey: string, foodName: string, ingredientName: string): boolean {
  const source = `${foodKey} ${foodName}`.normalize("NFC").toLocaleLowerCase("fi-FI");
  const ingredient = ingredientName.normalize("NFC").toLocaleLowerCase("fi-FI");
  const riceVinegar = /riisiviinietik|rice\s+(?:wine\s+)?vinegar/.test(ingredient);
  const sourceIsRice = /riisi|rice/.test(source) && !/etikka|vinegar/.test(source);
  if (riceVinegar && sourceIsRice) return true;

  const milkChocolate = /maitosukla|milk\s+chocolate|suklaa|chocolate/.test(ingredient);
  const sourceIsDairy = foodKey === "dairy" || /maito|milk|dairy|cream|kerma|yogurt|jogurtti/.test(source);
  return milkChocolate && sourceIsDairy;
}

/** A finished-bakery category cannot represent a ground almond ingredient.
 * Use composition identity as well as names: copying GI keys or renaming a row
 * must not turn AFCD almond meal into a tested bakery product. Baking a mixed
 * recipe does not establish an ingredient-level analogy to that category.
 */
function almondBakeryMismatch(ingredient: GlycemicLoadIngredientInput, food: FoodRecord | undefined, gi: GlycemicIndexRecord): boolean {
  const bakery = gi.id === "bakery-products-category-mean-gi-58"
    || gi.foodKey === "bakery-products-category-mean";
  if (!bakery) return false;
  const identity = `${food?.name ?? ""} ${food?.state ?? ""} ${ingredient.name}`
    .normalize("NFKC").toLocaleLowerCase("fi-FI").replace(/[-_]/g, " ");
  const almondMeal = /almond\s+(?:meal|flour)|(?:ground|milled|defatted)\s+almond|manteli(?:jauho|jauhe)|jauhettu\w*\s+mantel/.test(identity);
  return /^afcd-F006077(?:-|$)/i.test(food?.id ?? ingredient.fineliRecordId ?? "") || almondMeal;
}

/** Finished bakery means do not measure these reviewed ingredient/preparation pairs.
 * Keep the recipe use separate from GI keys so copying a record's keys cannot
 * approve an ingredient. Other unreviewed flour uses remain a tracked follow-up.
 */
function reviewedBakeryUseMismatch(ingredient: GlycemicLoadIngredientInput, gi: GlycemicIndexRecord): boolean {
  return (gi.id === "bakery-products-category-mean-gi-58" || gi.foodKey === "bakery-products-category-mean")
    && ["OAT_BRAN_IN_DOUGH", "RYE_FLOUR_COATING", "RICE_FLOUR_STEAMED_SHEET", "WHEAT_FLOUR_ROUX"].includes(ingredient.ingredientUse ?? "");
}

/**
 * Calculate an ingredient-based GL estimate. Every positive carbohydrate
 * contribution is included or counted toward the cumulative editorial tolerance.
 */
export function calculateGlycemicLoad(
  input: GlycemicLoadRecipeInput,
  foodRecords: FoodRecord[],
  giRecords: GlycemicIndexRecord[],
  { requireBoundedGi = false, recipeMarkdown, giRangeReview, omissionUpperBoundsPer100g }: {
    requireBoundedGi?: boolean;
    recipeMarkdown?: string;
    giRangeReview?: GiRangeReview;
    /** Verified GK149 per-100 g sources for explicit per-serving omission ceilings. */
    omissionUpperBoundsPer100g?: ReadonlyMap<number, number>;
  } = {},
): GlycemicLoadResult {
  if (!input.recipeId || !Number.isInteger(input.servings) || input.servings <= 0 || !input.ingredients.length) {
    throw new Error("A glycemic-load input needs a recipe ID, positive servings, and ingredients.");
  }

  const foodsById = new Map(foodRecords.map((record) => [record.id, record]));
  const giById = new Map(giRecords.map((record) => [record.id, record]));
  const blockers: string[] = [];
  let totalLoad = 0;
  let totalLoadMin = 0;
  // The bounded route uses source decimals throughout; keep historical point
  // arithmetic and serialization unchanged.
  const hasProposedRange = input.ingredients.some(row => row.unmatchedGiRange !== undefined);
  const exactScale = hasProposedRange ? 10000n * BigInt(input.servings) : 1n;
  let exactMin = decimalFraction(0);
  let exactMax = decimalFraction(0);
  function addExactRange(grams: number, minCarbs: number, maxCarbs: number, minGi: number, maxGi: number) {
    const mass = decimalFraction(grams);
    exactMin = addFractions(exactMin, multiplyFractions(mass, multiplyFractions(decimalFraction(minCarbs), decimalFraction(minGi))));
    exactMax = addFractions(exactMax, multiplyFractions(mass, multiplyFractions(decimalFraction(maxCarbs), decimalFraction(maxGi))));
  }
  function exactClass(total: typeof exactMin) {
    const denominator = total.d * exactScale;
    if (total.n <= BigInt(publicGkLowMax) * denominator) return "LOW";
    return total.n < BigInt(publicGkHighMin) * denominator ? "MEDIUM" : "HIGH";
  }
  let totalLoadMax = 0;
  let hasRange = false;
  const boundedGi = requireBoundedGi || hasProposedRange;
  const rangeEvidence = reviewUnmatchedGiRanges(input, foodRecords, giRecords, recipeMarkdown, giRangeReview);
  let hasUnmatchedGiRange = false;
  let matchedCarbohydrateMin = 0;
  let unmatchedCarbohydrateMax = 0;
  let unknownCarbohydrate = false;
  let confidence: "HIGH" | "MEDIUM" | "LOW" = "HIGH";
  let omittedAvailableCarbohydratePerServingG = 0;
  let omittedAvailableCarbohydrateUpperBoundPerServingG = 0;
  const perServingFactor = { n: 1n, d: 100n * BigInt(input.servings) };
  function exactPerServing(grams: number, per100g: ReturnType<typeof decimalFraction>) {
    return multiplyFractions(per100g, multiplyFractions(decimalFraction(grams), perServingFactor));
  }
  const exactUpperBounds = new Map<number, ReturnType<typeof decimalFraction>>();
  for (const [index, per100g] of omissionUpperBoundsPer100g ?? []) {
    const row = Number.isInteger(index) && index >= 0 ? input.ingredients[index] : undefined;
    if (!row || typeof row.excludedReason !== "string" || !row.excludedReason.trim() || row.giRecordId !== null
      || typeof row.upperBoundEvidence !== "string" || !row.upperBoundEvidence.trim()
      || row.estimatedAvailableCarbohydratePerServingG !== undefined
      || !valid(row.grams) || !valid(per100g) || per100g > 100 || !valid(row.availableCarbohydrateUpperBoundPerServingG)
      || row.grams * per100g / 100 / input.servings !== row.availableCarbohydrateUpperBoundPerServingG) {
      blockers.push(`${input.recipeId}: ingredient index ${index}: invalid source composition for the documented omission upper bound.`);
      continue;
    }
    exactUpperBounds.set(index, exactPerServing(row.grams, decimalFraction(per100g)));
  }
  let exactOmittedCarbohydrate = decimalFraction(0);
  function addOmission(reported: number, exact = decimalFraction(reported)) {
    // Keep the reporting arithmetic and compare policy limits against source decimals.
    omittedAvailableCarbohydratePerServingG += reported;
    exactOmittedCarbohydrate = addFractions(exactOmittedCarbohydrate, exact);
  }

  const ingredients = input.ingredients.map((ingredient, index) => {
    const issues: string[] = [];
    const giCandidates = ingredient.foodKey
      ? giRecords.filter((record) => record.foodKey === ingredient.foodKey && record.calculationUse !== "REFERENCE_ONLY"
        && !reviewedBakeryUseMismatch(ingredient, record)
        && !almondBakeryMismatch(ingredient, foodsById.get(ingredient.fineliRecordId ?? ""), record)).map((record) => ({
        id: record.id,
        gi: record.gi,
        preparation: record.preparation,
        qualityTier: record.qualityTier,
        preparationMatches: record.preparationKey === ingredient.preparationKey,
        sourceUrl: record.source.url,
      }))
      : [];

    if (ingredient.excludedReason) {
      // An explicit rejected source cannot be laundered through an omission override.
      const referenceOnly = giById.get(ingredient.giRecordId ?? "")?.calculationUse === "REFERENCE_ONLY";
      const estimatedCarbs = ingredient.estimatedAvailableCarbohydratePerServingG;
      const upperBound = ingredient.availableCarbohydrateUpperBoundPerServingG;
      const validUpperBound = upperBound === undefined || (valid(upperBound) && Boolean(ingredient.upperBoundEvidence));
      const documentedZero = !referenceOnly && valid(estimatedCarbs) && estimatedCarbs === 0 && Boolean(ingredient.negligibleAssumption);
      const smallEstimate = valid(estimatedCarbs) && estimatedCarbs > 0 && estimatedCarbs < MAX_UNMATCHED_GI_INGREDIENT_CARBOHYDRATE_G && Boolean(ingredient.negligibleAssumption);
      const exactUpperBound = exactUpperBounds.get(index);
      const smallUpperBound = upperBound !== undefined && validUpperBound && upperBound > 0
        && (exactUpperBound
          ? exactUpperBound.n < BigInt(MAX_UNMATCHED_GI_INGREDIENT_CARBOHYDRATE_G) * exactUpperBound.d
          : upperBound < MAX_UNMATCHED_GI_INGREDIENT_CARBOHYDRATE_G);
      const smallOmission = !boundedGi && !referenceOnly && (smallEstimate || smallUpperBound);
      if (!documentedZero) {
        if (validUpperBound && upperBound !== undefined) unmatchedCarbohydrateMax += upperBound;
        else if (valid(estimatedCarbs) && estimatedCarbs > 0 && ingredient.negligibleAssumption) unmatchedCarbohydrateMax += estimatedCarbs;
        else unknownCarbohydrate = true;
      }
      if (smallOmission) {
        const omittedAmount = smallUpperBound ? upperBound! : estimatedCarbs!;
        addOmission(omittedAmount, smallUpperBound ? exactUpperBound : undefined);
        if (smallUpperBound) omittedAvailableCarbohydrateUpperBoundPerServingG += upperBound!;
        confidence = "LOW";
      }
      const issue = referenceOnly
        ? "GI record is reference-only; an explicit binding cannot qualify for an omission override."
        : documentedZero
        ? `Source-documented zero available carbohydrate: ${ingredient.negligibleAssumption}`
        : smallUpperBound ? `Conservative available-carbohydrate upper bound counted toward cumulative 2 g/serving editorial tolerance; this is not an actual nutrient estimate: ${ingredient.upperBoundEvidence}`
          : smallEstimate ? `Individual sub-1 g contribution counted toward cumulative 2 g/serving editorial tolerance: ${ingredient.negligibleAssumption}`
            : !validUpperBound ? "Available-carbohydrate upper bound is invalid or lacks source evidence."
              : ingredient.excludedReason || "Ingredient amount or Fineli mapping is missing; it is not treated as zero.";
      if (!documentedZero && !smallOmission) blockers.push(`${input.recipeId}: ${ingredient.name}: ${issue}`);
      if (ingredient.unmatchedGiRange !== undefined) {
        blockers.push(`${input.recipeId}: ${ingredient.name}: a GI range requires a matched composition and edible mass.`);
      }
      return {
        name: ingredient.name,
        grams: ingredient.grams,
        ...(ingredient.recipeQuantity ? { recipeQuantity: ingredient.recipeQuantity } : {}),
        fineliRecordId: ingredient.fineliRecordId,
        availableCarbohydratePer100g: null,
        availableCarbohydratePerServingG: !referenceOnly && (documentedZero || smallEstimate) ? estimatedCarbs ?? null : null,
        availableCarbohydrateUpperBoundPerServingG: !referenceOnly && smallUpperBound ? upperBound! : null,
        availableCarbohydratePerServingRangeG: null,
        gi: null,
        giRecordId: ingredient.giRecordId,
        qualityTier: null,
        matchKind: null,
        confidence: documentedZero || smallOmission ? "LOW" as const : null,
        giContribution: null,
        giContributionRange: null,
        giCandidates,
        excludedReason: ingredient.excludedReason,
        issues: [issue],
      };
    }

    if (!valid(ingredient.grams)) issues.push("Ingredient mass is missing or invalid.");
    const food = ingredient.fineliRecordId ? foodsById.get(ingredient.fineliRecordId) : undefined;
    if (!food) issues.push("Fineli food record is missing.");

    let availablePer100g: number | null = null;
    if (food) {
      try {
        const normalized = normalizeCarbohydrate(food);
        availablePer100g = normalized.available;
        if (!valid(availablePer100g)) issues.push("Available carbohydrate is missing or its definition is unresolved.");
      } catch (error) {
        issues.push(String(error));
      }
    }

    const carbohydrateRange = ingredient.availableCarbohydratePer100gRange;
    if (carbohydrateRange) {
      hasRange = true;
      if (!valid(carbohydrateRange.min) || !valid(carbohydrateRange.max) || carbohydrateRange.max < carbohydrateRange.min || !carbohydrateRange.evidence) {
        issues.push("Available-carbohydrate range is invalid or lacks evidence.");
      }
    }

    let availablePerServing: number | null = null;
    if (valid(ingredient.grams) && valid(availablePer100g)) {
      availablePerServing = availablePer100g * ingredient.grams / 100 / input.servings;
    }
    const availablePerServingRange = valid(ingredient.grams) && carbohydrateRange
      ? { min: carbohydrateRange.min * ingredient.grams / 100 / input.servings, max: carbohydrateRange.max * ingredient.grams / 100 / input.servings }
      : null;
    if (availablePerServingRange) availablePerServing = availablePerServingRange.max;
    if (availablePerServing === null || issues.length) unknownCarbohydrate = true;
    const sourcePer100g = carbohydrateRange?.max ?? availablePer100g;
    // Rounding can hide a positive source amount even when the reported value is zero.
    const exactAvailablePerServing = (availablePerServing === 0 || (!boundedGi && ingredient.giRecordId === null))
      && valid(ingredient.grams) && valid(availablePerServing) && valid(sourcePer100g)
      ? exactPerServing(ingredient.grams,
        carbohydrateRange ? decimalFraction(sourcePer100g) : exactAvailableCarbohydrate(sourcePer100g, food),
      )
      : null;

    const unmatchedGiRange = ingredient.unmatchedGiRange;
    if (unmatchedGiRange !== undefined && (ingredient.giRecordId !== null || (availablePerServing === null || availablePerServing <= 0))) {
      issues.push("An unmatched GI range requires positive available carbohydrate and no assigned GI record.");
    }

    let gi: number | null = null;
    let qualityTier: GlycemicIndexRecord["qualityTier"] | null = null;
    let giContribution: number | null = null;
    let giContributionRange: { min: number; max: number } | null = null;
    let matchKind: GlycemicIndexRecord["matchKind"] | null = null;
    let ingredientConfidence: GlycemicIndexRecord["confidence"] | null = null;
    if (availablePerServing !== null && (availablePerServing > 0 || (exactAvailablePerServing && exactAvailablePerServing.n > 0n))) {
      const matchedGi = ingredient.giRecordId ? giById.get(ingredient.giRecordId) : undefined;
      if (matchedGi && availablePerServing > 0) {
        gi = matchedGi.gi;
        qualityTier = matchedGi.qualityTier;
        matchKind = matchedGi.matchKind ?? "EXACT";
        ingredientConfidence = matchedGi.confidence ?? (matchedGi.qualityTier === "STRONG" ? "HIGH" : "LOW");
      }
      const match = matchedGi?.matchKind ?? "EXACT";
      const sourceValid = Boolean(matchedGi && matchedGi.calculationUse !== "REFERENCE_ONLY" && valid(matchedGi.gi) && ingredient.giMatchEvidence
        && matchedGi.source.url && matchedGi.source.published && matchedGi.referenceScale === "GLUCOSE_100");
      const keysMatch = Boolean(matchedGi && ingredient.foodKey && ingredient.preparationKey
        && matchedGi.foodKey === ingredient.foodKey
        && matchedGi.preparationKey === ingredient.preparationKey);
      const categoryMeanMatch = Boolean(matchedGi && match === "CATEGORY_MEAN"
        && (!ingredient.foodKey || ingredient.foodKey === matchedGi.foodKey)
        && (!ingredient.preparationKey || ingredient.preparationKey === matchedGi.preparationKey)
        && categoryMeanMatchesFood(matchedGi.foodKey, food?.name ?? "", ingredient.name));
      const foodFamilyMismatch = Boolean(matchedGi && food && (hasClearFoodFamilyMismatch(matchedGi.foodKey, food.name, ingredient.name) || almondBakeryMismatch(ingredient, food, matchedGi) || reviewedBakeryUseMismatch(ingredient, matchedGi)));
      const matchValid = Boolean(matchedGi && !foodFamilyMismatch && (match === "CATEGORY_MEAN" ? categoryMeanMatch : keysMatch)
        && ["EXACT", "ANALOG", "CATEGORY_MEAN"].includes(match));
      if (!sourceValid || !matchValid) {
        const reason = !matchedGi ? ingredient.giMatchEvidence || "GI evidence is missing."
          : matchedGi.calculationUse === "REFERENCE_ONLY" ? "GI record is reference-only; its evidence is not approved for ingredient-based calculation."
          : reviewedBakeryUseMismatch(ingredient, matchedGi) ? "Reviewed bran/flour use cannot use a finished bakery-products GI category mean; copied GI keys do not establish a food/preparation match."
          : almondBakeryMismatch(ingredient, food, matchedGi) ? "Almond meal/flour cannot use a finished bakery-products GI category mean; copied keys or recipe baking do not establish a valid food/preparation analogy."
          : foodFamilyMismatch ? "GI food family does not match the ingredient (for example, rice is not rice vinegar or dairy is not milk chocolate)."
          : "GI value is unpublished, off-scale, or its food/preparation match lacks a rationale.";
        unmatchedCarbohydrateMax += availablePerServing;
        if (unmatchedGiRange && ingredient.giRecordId === null && issues.length === 0) {
          const approved = rangeEvidence.get(index);
          if (!approved) {
            issues.push("Unmatched GI range needs current source bindings and an approved food and preparation match.");
          } else {
            const minimumCarbohydrate = availablePerServingRange?.min ?? availablePerServing;
            giContributionRange = { min: minimumCarbohydrate * approved.min.gi / 100, max: availablePerServing * approved.max.gi / 100 };
            totalLoadMin += giContributionRange.min;
            totalLoadMax += giContributionRange.max;
            addExactRange(ingredient.grams!, carbohydrateRange?.min ?? availablePer100g!,
              carbohydrateRange?.max ?? availablePer100g!, approved.min.gi, approved.max.gi);
            hasUnmatchedGiRange = true;
            ingredientConfidence = confidence = "LOW";
          }
        } else if (!boundedGi && ingredient.giRecordId === null && exactAvailablePerServing && exactAvailablePerServing.n > 0n
          && exactAvailablePerServing.n < BigInt(MAX_UNMATCHED_GI_INGREDIENT_CARBOHYDRATE_G) * exactAvailablePerServing.d) {
          const roundedToZero = availablePerServing === 0;
          const reportedOmission = roundedToZero ? fractionToNumber(exactAvailablePerServing) : availablePerServing;
          if (!Number.isFinite(reportedOmission) || reportedOmission <= 0) {
            issues.push("The positive omitted available carbohydrate cannot be reported reliably per serving.");
          } else {
            // The public coverage reconciles each reported omission with the recipe total.
            availablePerServing = reportedOmission;
            if (availablePerServingRange) availablePerServingRange.max = reportedOmission;
            addOmission(reportedOmission, exactAvailablePerServing);
            confidence = "LOW";
            const amount = roundedToZero ? String(reportedOmission) : reportedOmission.toFixed(3);
            issues.push(`Individual sub-1 g contribution omitted and counted toward cumulative 2 g/serving editorial tolerance (${amount} g available carbohydrate): ${reason}`);
          }
        } else issues.push(reason);
      } else if (availablePerServing > 0) {
        if (match !== "EXACT" || matchedGi!.qualityTier !== "STRONG") ingredientConfidence = "LOW";
        else ingredientConfidence = matchedGi!.confidence ?? "HIGH";
        if (ingredientConfidence === "LOW" || match === "ANALOG" || match === "CATEGORY_MEAN") confidence = "LOW";
        else if (ingredientConfidence === "MEDIUM" && confidence === "HIGH") confidence = "MEDIUM";
        const giValue = matchedGi!.gi;
        giContribution = availablePerServing * giValue / 100;
        const minCarbs = availablePerServingRange?.min ?? availablePerServing;
        matchedCarbohydrateMin += minCarbs;
        giContributionRange = {
          min: minCarbs * giValue / 100,
          max: availablePerServing * giValue / 100,
        };
        totalLoad += giContribution;
        totalLoadMin += giContributionRange.min;
        totalLoadMax += giContributionRange.max;
        if (hasProposedRange && issues.length === 0) {
          addExactRange(ingredient.grams!, carbohydrateRange?.min ?? availablePer100g!,
            carbohydrateRange?.max ?? availablePer100g!, giValue, giValue);
        }
      }
    }

    for (const issue of issues) {
      if (!issue.startsWith("Individual sub-1 g contribution omitted and counted toward cumulative 2 g/serving editorial tolerance")) blockers.push(`${input.recipeId}: ${ingredient.name}: ${issue}`);
    }
    return {
      name: ingredient.name,
      grams: ingredient.grams,
      ...(ingredient.recipeQuantity ? { recipeQuantity: ingredient.recipeQuantity } : {}),
      fineliRecordId: ingredient.fineliRecordId,
      availableCarbohydratePer100g: availablePer100g,
      availableCarbohydratePerServingG: availablePerServing,
      availableCarbohydrateUpperBoundPerServingG: null,
      availableCarbohydratePerServingRangeG: availablePerServingRange,
      gi,
      giRecordId: ingredient.giRecordId,
      qualityTier,
      matchKind,
      confidence: ingredientConfidence,
      giContribution,
      giContributionRange,
      giCandidates,
      issues,
    };
  });

  if (exactOmittedCarbohydrate.n >= BigInt(CUMULATIVE_OMITTED_CARBOHYDRATE_TOLERANCE_G) * exactOmittedCarbohydrate.d) blockers.push(`${input.recipeId}: cumulative omitted available carbohydrate is ${omittedAvailableCarbohydratePerServingG.toFixed(3)} g/serving, at or above the 2 g editorial tolerance.`);
  // Compare the unrounded endpoints and keep the range in the existing display
  // model. A full GK unit is an editorial maximum for this missing-GI route.
  const exactWidthNumerator = exactMax.n * exactMin.d - exactMin.n * exactMax.d;
  const exactWidthDenominator = exactScale * exactMax.d * exactMin.d;
  const exactRange = hasUnmatchedGiRange ? {
    min: fractionToNumber({ n: exactMin.n, d: exactScale * exactMin.d }),
    max: fractionToNumber({ n: exactMax.n, d: exactScale * exactMax.d }),
  } : null;
  if (exactRange && (!validGkRange(exactRange)
      || exactWidthNumerator > exactWidthDenominator || exactClass(exactMin) !== exactClass(exactMax)
      || (exactWidthNumerator > 0n && exactRange.min === exactRange.max)
      || classifyPublicGk(exactRange.min) !== exactClass(exactMin)
      || classifyPublicGk(exactRange.max) !== exactClass(exactMax))) {
    blockers.push(`${input.recipeId}: GI uncertainty spans more than one GK unit or crosses a public class boundary.`);
  }
  const coverageDenominator = matchedCarbohydrateMin + unmatchedCarbohydrateMax;
  const complete = blockers.length === 0;
  return {
    recipeId: input.recipeId,
    servings: input.servings,
    status: complete ? "CALCULATED" : "INSUFFICIENT SOURCE DATA",
    unroundedGlycemicLoadPerServing: complete && !hasUnmatchedGiRange ? totalLoad : null,
    glycemicLoadPerServing: complete && !hasUnmatchedGiRange ? Math.round((totalLoad + Number.EPSILON) * 100) / 100 : null,
    glycemicLoadRangePerServing: complete && exactRange ? exactRange
      : complete && hasRange ? {
      min: Math.round((totalLoadMin + Number.EPSILON) * 100) / 100,
      max: Math.round((totalLoadMax + Number.EPSILON) * 100) / 100,
    } : null,
    omittedAvailableCarbohydratePerServingG,
    omittedAvailableCarbohydrateUpperBoundPerServingG,
    ...(boundedGi && (hasProposedRange || requireBoundedGi && unmatchedCarbohydrateMax > 0) && {
      minimumGiCarbohydrateCoverage: unknownCarbohydrate || coverageDenominator === 0 ? null : matchedCarbohydrateMin / coverageDenominator,
    }),
    confidence: complete ? confidence : null,
    interpretation: hasUnmatchedGiRange
      ? "Ingredient-based estimate. Unmatched GI contributions need source-backed limits. Coverage is the minimum estimated share of available carbohydrate with matched GI evidence."
      : "Ingredient-based estimate only; actual prepared-meal response varies. Positive contributions are included when source-supported. An unmatched individual ingredient portion may be omitted only below 1 g available carbohydrate per serving, and all such omissions must total less than the 2 g/serving editorial tolerance.",
    ingredients,
    blockers,
  };
}
