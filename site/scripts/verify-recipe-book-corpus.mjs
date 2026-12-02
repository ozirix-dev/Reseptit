import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const revision = process.env.RECIPAVO_BOOK_RELEASE_SHA;
assert.match(revision ?? "", /^[a-f0-9]{40}$/, "Set the confirmed pilot runtime revision");
const checkout = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
assert.equal(revision, checkout, "Pilot runtime revision must match the checkout");
const corpus = JSON.parse(await readFile(new URL("../dist/data/recipe-book-corpus.json", import.meta.url), "utf8"));
assert.equal(corpus.schemaVersion, 1);
assert.equal(corpus.revision, checkout, "Pilot corpus must match the checkout");
assert.ok(Array.isArray(corpus.recipes) && corpus.recipes.length > 0, "Pilot corpus must contain published recipes");
console.log("Recipe book corpus verified for " + checkout + " (" + corpus.recipes.length + " public recipe versions)");
