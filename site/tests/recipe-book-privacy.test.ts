import assert from "node:assert/strict";
import test from "node:test";
import { recipeBookPrivacy } from "../src/features/privacy/recipe-book-privacy";

test("recipe-book privacy notice states the same limits and retention in every locale", () => {
  for (const [locale, copy] of Object.entries(recipeBookPrivacy)) {
    for (const value of Object.values(copy)) assert.ok(value.trim().length > 0, locale);
    // recipe_book.max_recipes(), max_open_proposals() and receipt_retention().
    for (const number of ["500", "20", "30"]) assert.match(copy.retention, new RegExp(`(^|\\D)${number}(\\D|$)`), `${locale}: ${number}`);
    assert.match(copy.account, /Supabase/, locale);
    assert.match(copy.recipes, /Cloudflare/, locale);
  }
});
