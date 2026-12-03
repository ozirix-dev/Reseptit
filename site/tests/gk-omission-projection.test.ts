import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import type { FoodRecord } from "../scripts/nutrition-model";
import { originalPortionGk } from "../src/features/recipes/gk-portion";
import { publishedGlycemicLoadForRecipe } from "../src/features/recipes/glycemic-load-display";
import { originalGkClassDisclosure, portionCopy } from "../src/features/recipes/RecipePortionSummary";
import { glycemicLoadPilotResults } from "../src/generated/glycemic-load-pilot.generated";

const root = path.resolve(import.meta.dirname, "../..");

function usTotalFood(id: string, carbohydrate: number): FoodRecord {
  return {
    id, name: id, sourceUrl: "https://example.test/gk-fixture", retrievedAt: "2026-12-03",
    licence: "test fixture", state: "raw-edible-as-listed", basis: "per100g-edible",
    carbohydrateDefinition: "US_TOTAL_INCLUDING_FIBRE",
    componentValues: { CHO: carbohydrate, FIBT: 0, POLYL: 0 },
    componentIds: { CHO: 2034, FIBT: 2168, POLYL: 2260 },
    polyolsSourceVerified: true, polyolsEvidence: "The fixture source explicitly reports zero polyols.",
    per100g: { carbohydrate, fibre: 0, polyols: 0 },
  };
}

test("production GK projection distinguishes a positive omission below report precision from source zero", { timeout: 60_000 }, async () => {
  const reviewed: Record<string, unknown> = JSON.parse(await readFile(path.join(root, "docs/nutrition/gk-reviewed-portions.json"), "utf8"));
  const originals = glycemicLoadPilotResults.filter(row => row.originalGkCoverage && !Object.hasOwn(reviewed, row.recipeId)).slice(0, 2);
  const [positive, zero] = originals;
  assert.ok(positive && zero, "the fixture needs two legacy coverage rows without portion overrides");
  const { recipeId: positiveId } = positive;
  const { recipeId: zeroId } = zero;
  const expectedOmission = 0.0000004;
  const fixtures = [
    { recipeId: positiveId, food: usTotalFood("fixture-positive", expectedOmission) },
    { recipeId: zeroId, food: usTotalFood("fixture-zero", 0) },
  ];

  const scratch = await mkdtemp(path.join(tmpdir(), "recipavo-gk-omission-"));
  const checkout = path.join(scratch, "checkout");
  const git = (cwd: string, ...args: string[]) => execFileSync("git", ["-C", cwd, ...args], {
    encoding: "utf8", timeout: 30_000,
  });
  try {
    const head = git(root, "rev-parse", "HEAD").trim();
    git(root, "clone", "--quiet", "--shared", "--no-checkout", "--", root, checkout);
    git(checkout, "checkout", "--quiet", "--detach", head);
    const tracked = git(root, "diff", "--name-only", "-z", "--no-renames", "HEAD");
    const untracked = git(root, "ls-files", "--others", "--exclude-standard", "-z", "--", "site", "reseptit", "kaannokset", "docs", "meta");
    for (const file of new Set((tracked + untracked).split("\0").filter(Boolean))) {
      if (["site/node_modules", "site/src/generated"].some(dir => file === dir || file.startsWith(dir + "/"))) continue;
      const target = path.join(checkout, file);
      await mkdir(path.dirname(target), { recursive: true });
      try {
        await cp(path.join(root, file), target, { verbatimSymlinks: true });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        await rm(target, { force: true });
      }
    }

    const fixtureSite = path.join(checkout, "site");
    await symlink(path.join(root, "site/node_modules"), path.join(fixtureSite, "node_modules"), process.platform === "win32" ? "junction" : "dir");
    const generatedDir = path.join(fixtureSite, "src/generated");
    await mkdir(generatedDir, { recursive: true });
    await writeFile(path.join(generatedDir, "content.generated.ts"), await readFile(path.join(root, "site/src/generated/content.generated.ts")));

    const generator = path.join(fixtureSite, "scripts/glycemic-load-pilot.ts");
    const source = await readFile(generator, "utf8");
    const anchor = "const versionCoverage = countGkVersions(results,gkOnlyVariants);";
    assert.equal(source.split(anchor).length, 2, "locate the production reporting boundary");
    // Install approved-legacy model results under real public identities. The calculator,
    // omission reconciliation, serialization and filter generation still run in production code.
    const injected = `for (const { recipeId, food } of ${JSON.stringify(fixtures)}) {
  const index = results.findIndex(result => result.recipeId === recipeId);
  if (index < 0 || !currentLegacyInputs.has(recipeId)) throw new Error("Missing legacy GK fixture identity: " + recipeId);
  const result = calculateGlycemicLoad({
    recipeId, servings: 1,
    ingredients: [{ name: food.name, grams: 100, fineliRecordId: food.id, giRecordId: null }],
  }, [food], []);
  results[index] = result;
  currentLegacyInputs.set(recipeId, result);
}
`;
    await writeFile(generator, source.replace(anchor, injected + anchor));
    const env = { ...process.env };
    delete env.RECIPE_SOURCE_ROOT;
    const run = spawnSync(process.execPath, ["--import", "tsx", "scripts/glycemic-load-pilot.ts"], {
      cwd: fixtureSite, env, encoding: "utf8", timeout: 30_000, maxBuffer: 8 * 1024 * 1024,
    });
    assert.equal(run.status, 0, `GK generator failed (${run.error ?? run.signal ?? "exit"}):\n${run.stdout}\n${run.stderr}`);

    const { glycemicLoadPilotResults: rows } = await import(pathToFileURL(path.join(generatedDir, "glycemic-load-pilot.generated.ts")).href) as typeof import("../src/generated/glycemic-load-pilot.generated");
    const { glycemicLoadFilterCategories: filters } = await import(pathToFileURL(path.join(generatedDir, "glycemic-load-filters.generated.ts")).href) as typeof import("../src/generated/glycemic-load-filters.generated");
    for (const [recipeId, omitted] of [[positiveId, true], [zeroId, false]] as const) {
      const row = publishedGlycemicLoadForRecipe(recipeId, rows);
      assert.ok(row, recipeId);
      assert.equal(row.glycemicLoadPerServing, 0, recipeId);
      assert.equal(row.confidence, omitted ? "LOW" : "HIGH", recipeId);
      const portion = originalPortionGk(row);
      assert.equal(portion.category, "LOW", recipeId);
      assert.equal(portion.omissionLimitsClass, omitted, `${recipeId} public omission limitation`);
      const disclosure = originalGkClassDisclosure(portion, "fi", { detailedOmissions: !!row.originalGkCoverage });
      assert.equal(disclosure.category, omitted ? undefined : "LOW", `${recipeId} disclosed serving class`);
      assert.equal(disclosure.text, omitted ? portionCopy.fi.omittedClass : portionCopy.fi.class.LOW, recipeId);
      assert.equal(filters[recipeId], omitted ? undefined : "low", `${recipeId} generated listing category`);
      assert.equal(row.omittedAvailableCarbohydratePerServingG, omitted ? expectedOmission : 0, recipeId);
      assert.deepEqual(row.originalGkCoverage, omitted ? { estimatedOmissionG: expectedOmission, upperBoundOmissionG: 0 } : undefined, recipeId);
      if (omitted) {
        const tolerance = row.sourceReferences.find(source => source.title === "Documented small-contribution editorial tolerance");
        assert.ok(tolerance, `${recipeId} public omission evidence`);
        assert.ok(tolerance.note.includes(`${expectedOmission} g available carbohydrate`), `${recipeId} positive amount in public omission evidence`);
      }
    }
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
});
