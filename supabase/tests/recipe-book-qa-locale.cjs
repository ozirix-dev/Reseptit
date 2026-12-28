"use strict";

const assert = require("node:assert/strict");
const { bookCopy } = require("../../site/src/features/recipe-book/recipe-book-copy.ts");
const { bookTrigger } = require("../../site/src/features/recipe-book/recipe-book-trigger.ts");

const locale = process.env.RECIPAVO_QA_LOCALE ?? "fi";
const paths = { fi: "/", en: "/en/recipes/", sv: "/sv/recept/", th: "/th/recipes/" };
assert.ok(Object.hasOwn(paths, locale), "Expected fi, en, sv or th for recipe-book QA");
const title = bookTrigger[locale].title;

async function openDialog(page) {
  await page.locator(".site-footer").getByRole("button", { name: title, exact: true }).click();
  const dialog = page.getByRole("dialog", { name: title, exact: true });
  assert.equal(await dialog.getAttribute("lang"), locale, "Recipe book language mismatch");
  return dialog;
}

module.exports = { locale, entryPath: paths[locale], copy: bookCopy[locale], title, openDialog };
