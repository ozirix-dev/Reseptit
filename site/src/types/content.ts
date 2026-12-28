export type ContentStatus = "draft" | "published";

export interface ArticleEntry {
  kind: "article";
  slug: string;
  title: string;
  seoTitle: string;
  excerpt: string;
  publishedAt: string;
  updatedAt: string | null;
  routePath: string;
  status: ContentStatus;
  tags: string[];
  bodyHtml: string;
  bodyText: string;
  wordCount: number;
  readingTimeMinutes: number;
  author: string;
  featured: boolean;
}

export type RecipeLocale = "fi" | "en" | "sv" | "th";
export type RecipeNutritionEvidenceStatus = "current_estimate" | "partial_estimate" | "unverified_estimate" | "unavailable" | "review_required";
export type RecipeCategoryName = "alkuruoka" | "paaruoka" | "jalkiruoka" | "leivonnainen" | "aamupala" | "valipala";
export type RecipeDietClass = "keto" | "vhh_tiukka" | "vhh_valjempi";
/** Independently reviewed dietary compatibility, never inferred from keto or VHH. */
export type RecipeDietTag = "carnivore" | "vegetarian" | "vegan" | "pescatarian";

export interface RecipeIngredient {
  amount: number | null;
  unit: string;
  item: string;
  note?: string;
  eggSingular?: string;
  eggWeightWithoutShellG?: number;
  /** Display-only rounding step for whole egg mass; canonical amount stays unrounded. */
  eggGramsRoundingStepG?: number;
}

export interface RecipeImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes: string | null;
  srcSet: string | null;
  homeAvifSrc?: string;
  heroAvifSrc?: string;
}

export interface RecipeEntry {
  cuisine?: string | null;
  ingredientGroups?: string[];
  kind: "recipe";
  recipeId: string;
  slug: string;
  locale: RecipeLocale;
  title: string;
  category: RecipeCategoryName;
  /** Version-reviewed public cooking method, only present for exact source-bound corrections. */
  cookingMethod?: string[];
  /** Additional browsing categories inherited from the Finnish source. */
  additionalCategories?: RecipeCategoryName[];
  dietClass: RecipeDietClass | null;
  /** Only source-pinned recipe-level reviews populate this field. */
  dietTags?: RecipeDietTag[];
  /** Explicit editorial verification only; absence never implies gluten-free. */
  glutenFree?: boolean;
  routePath: string;
  relatedRecipes?: { routePath: string; title: string }[];
  image: RecipeImage | null;
  description: string;
  seoDescription?: string;
  ingredients: RecipeIngredient[];
  /** Public kitchen amounts and names when different from the source accounting inputs. */
  kitchenIngredients?: RecipeIngredient[];
  ingredientPreparation?: string[];
  instructionsHtml: string;
  instructionStepsHtml?: string[] | null;
  instructionsText: string[];
  notesHtml: string;
  servings: number;
  timeTotalMin: number | null;
  difficulty: string | null;
  tags: string[];
  /** Derived from canonical FI calculation evidence; absent older payloads remain unverified. */
  nutritionEvidenceStatus?: RecipeNutritionEvidenceStatus;
  nutrition: {
    carbsNetG: number | null;
    carbsTotalG: number | null;
    proteinG: number | null;
    fatG: number | null;
  };
}

export interface SiteContentIndex {
  articles: ArticleEntry[];
  recipes: RecipeEntry[];
}
