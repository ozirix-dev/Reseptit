import {execFileSync, spawnSync} from 'node:child_process';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from "node:assert/strict";
import test from "node:test";
import { applyEventPolicy, classifyPaths, shouldRunFiEditorialAudit } from "./select-ci-checks.mjs";
import { selectUnitTests } from "./run-unit-tests.mjs";

test("release gate inputs keep dependency-backed tests in the required build", () => {
  const inputs = [
    ".github/workflows/pages.yml",
    ".github/workflows/recipavo-production-manual.yml",
    ".github/workflows/recipavo-release-guard.yml",
    "scripts/recipavo-pages-production.ps1",
    "scripts/recipavo-actions-release-gate.mjs",
    "scripts/recipavo-actions-release-gate.test.mjs",
    "scripts/recipavo-release-workflow-contract.test.mjs",
    "scripts/recipavo-public-security-headers.json",
    "site/scripts/verify-pages-function-exports.mjs",
    "site/functions/api/feedback.ts",
    "site/functions/api/recipe-book-check.ts",
    "site/package.json",
    "site/package-lock.json",
  ];
  for (const event of ["pull_request", "push", "workflow_dispatch"]) {
    for (const file of [...inputs, ...inputs.map(file => file.replaceAll("/", "\\"))]) {
      const plan = applyEventPolicy(classifyPaths([file]), event);
      assert.equal(plan.needsNode, true, event + ": " + file);
    }
    for (const paths of [[], null, [""]]) {
      assert.equal(applyEventPolicy(classifyPaths(paths), event).needsNode, true,
        "missing or invalid paths retain release gate dependencies: " + event);
    }
    assert.equal(applyEventPolicy(classifyPaths(["README.md"], {
      classificationFailed: true,
    }), event).needsNode, true, "failed classification: " + event);
  }
});

test("release plan prose and ordinary docs keep the required build dependency-free", () => {
  for (const event of ["pull_request", "push"]) {
    for (const file of ["README.md", "docs/architecture/quality-plan.md",
      "docs/product/recipavo-actions-manual-release-2026-11-21.md",
      "docs/product/recipavo-pages-release-guard-2026-11-21.md"]) {
      const plan = applyEventPolicy(classifyPaths([file]), event);
      assert.equal(plan.needsNode, false, event + ": " + file);
      assert.equal(plan.runBuild, false, event + ": " + file);
      assert.equal(plan.runBrowser, false, event + ": " + file);
    }
  }
});

test("FI editorial audit detects recipe and projection changes without touching other chats' work", () => {
  for (const file of [
    "reseptit/paaruoat/example.md",
    "reseptit\\paaruoat\\example.md",
    "site/scripts/public-recipe-copy-r2.ts",
    "site/scripts/editorial-public-audit.ts",
    "site/scripts/gk80-editorial-display.ts",
    "site/scripts/recipe-quality-holds.ts",
    "site/scripts/public-recipe-quarantine.json",
    "site/src/content/markdown.ts",
    ".github/workflows/pages.yml",
  ]) assert.equal(shouldRunFiEditorialAudit([file]), true, file);

  for (const file of [
    "reseptit/_mallipohjat/resepti/resepti_pohja.md",
    "kaannokset/th/paaruoat/example.md",
    "site/src/features/feedback/FeedbackForm.tsx",
    "site/src/features/recipes/RecipePage.tsx",
    "docs/notes/recipe-process.md",
    "docs/research/nutrition-note.md",
    "meta/kaannokset/published-translation-pairs.json",
  ]) assert.equal(shouldRunFiEditorialAudit([file]), false, file);

  assert.equal(shouldRunFiEditorialAudit(["docs/notes.md", "reseptit/paaruoat/new.md"]), true);
  assert.equal(shouldRunFiEditorialAudit([]), false);
  assert.equal(shouldRunFiEditorialAudit(null), true); // Invalid selector input fails safe.
});

test("karnivore import and publication evidence changes run changed-content validation", () => {
  for (const file of [
    "tuonti/karnivore/paaruoat/example.md",
    "docs/reviews/new-recipes/karnivore-example.json",
  ]) {
    assert.equal(classifyPaths([file]).runContent, true, file);
    assert.equal(classifyPaths([file], { forceFull: true }).runContent, true, file);
  }
  assert.equal(classifyPaths(["docs/reviews/new-recipes/editorial-note.md"]).runContent, false);
});

test("raw-fish evidence inputs always select their existing SHA-bound inventory regression", () => {
  const gate = "tests/chat4-raw-fish-evidence-gate.test.ts";
  const inventory = "docs/reviews/new-recipes/chat4-raw-fish-evidence-inventory.json";
  const inputs = ["reseptit", "kaannokset/en", "kaannokset/sv", "kaannokset/th"]
    .flatMap(root => ["graavisiika-tillilla", "muikunmati-rieskarullat"]
      .map(slug => root + "/alkuruoat/" + slug + ".md"));
  const inventoryFiles = Object.keys(JSON.parse(readFileSync(
    new URL("../../" + inventory, import.meta.url), "utf8")).files);
  assert.deepEqual([...inputs].sort(), inventoryFiles.sort(), "selector covers every bound path");
  for (const event of ["pull_request", "push", "workflow_dispatch"]) {
    for (const file of [inventory, ...inputs, inputs[0].replaceAll("/", "\\")]) {
      const plan = applyEventPolicy(classifyPaths([file]), event);
      assert.equal(plan.full, false, file);
      assert.equal(plan.needsNode, true, file);
      assert.deepEqual(plan.unitTests, [gate], file);
      assert.equal(plan.runBrowser, false, file);
      assert.equal(plan.runNutrition, false, file);
      assert.equal(plan.runGlycemic, false, file);
      if (file.startsWith("reseptit")) {
        assert.equal(plan.runContent, true, file);
        assert.equal(plan.runBuild, true, file);
      } else if (file.startsWith("kaannokset")) {
        assert.equal(plan.runContent, true, file);
        assert.equal(plan.runTranslationReview, true, file);
      }
    }
    const mixed = applyEventPolicy(classifyPaths([inventory, ...inputs]), event);
    assert.deepEqual(mixed.unitTests, [gate], "mixed changes run the gate once");
    assert.equal(mixed.runContent, true);
    assert.equal(mixed.runTranslationReview, true);
    for (const file of ["docs/reviews/new-recipes/editorial-note.md",
      "reseptit/alkuruoat/other-fish.md", "kaannokset/en/alkuruoat/other-fish.md"]) {
      assert.ok(!applyEventPolicy(classifyPaths([file]), event).unitTests.includes(gate), file);
    }
  }
  assert.deepEqual(classifyPaths([inventory], { forceFull: true }).unitTests, ["*"]);
});

test("raw-fish inventory-only change emits the gate in the real CI selector outputs", () => {
  const root = mkdtempSync(path.join(tmpdir(), "recipe-raw-fish-selector-"));
  const output = path.join(root, "github-output.txt");
  try {
    execFileSync(process.execPath, [fileURLToPath(new URL("./select-ci-checks.mjs", import.meta.url))], {
      encoding: "utf8",
      env: {
        ...process.env,
        CHANGED_PATHS_JSON: JSON.stringify(["docs/reviews/new-recipes/chat4-raw-fish-evidence-inventory.json"]),
        GITHUB_OUTPUT: output, EVENT_NAME: "pull_request", FORCE_FULL: "false",
      },
    });
    const rows = readFileSync(output, "utf8");
    assert.match(rows, /^needs_node=true$/m);
    assert.match(rows, /^unit_tests=tests\/chat4-raw-fish-evidence-gate\.test\.ts$/m);
    assert.match(rows, /^run_browser=false$/m);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("exact quarantine JSON changes force the FI parity audit but not unrelated JSON", () => {
  const path = "site/scripts/public-recipe-quarantine.json";
  assert.equal(shouldRunFiEditorialAudit([path]), true);
  assert.equal(shouldRunFiEditorialAudit(["site/scripts/public-recipe-quarantine-notes.json"]), false);
  assert.equal(shouldRunFiEditorialAudit(["docs/reviews/quarantine-notes.json"]), false);
  for (const event of ["pull_request", "push"]) {
    const plan = applyEventPolicy(classifyPaths([path]), event);
    assert.equal(plan.runBuild, true, "quarantine must regenerate published content: " + event);
    assert.equal(plan.runStatic, true);
  }
});

test("changed-path selector writes the actual CI editorial audit gate", () => {
  const root = mkdtempSync(path.join(tmpdir(), "recipe-editorial-selector-"));
  const selector = fileURLToPath(new URL("./select-ci-checks.mjs", import.meta.url));
  const output = path.join(root, "github-output.txt");
  const verify = (paths, event, expected, forceFull = false) => {
    writeFileSync(output, "");
    execFileSync(process.execPath, [selector], {
      encoding: "utf8",
      env: {
        ...process.env,
        CHANGED_PATHS_JSON: JSON.stringify(paths),
        GITHUB_OUTPUT: output,
        EVENT_NAME: event,
        FORCE_FULL: String(forceFull),
      },
    });
    const rows = readFileSync(output, "utf8");
    assert.match(rows, new RegExp("^run_editorial_audit=" + String(expected) + "$", "m"),
      event + ": " + paths.join(","));
  };
  try {
    verify(["reseptit/paaruoat/old.md"], "pull_request", true);
    verify(["site/scripts/public-recipe-copy-r2.ts"], "pull_request", true);
    verify(["site/scripts/public-recipe-quarantine.json"], "pull_request", true);
    verify(["site/scripts/public-recipe-quarantine.json"], "push", true);
    verify([".github/workflows/pages.yml"], "pull_request", true);
    verify(["site/src/features/feedback/FeedbackForm.tsx"], "pull_request", false);
    verify(["kaannokset/en/paaruoat/translation.md"], "pull_request", false);
    verify(["kaannokset/en/paaruoat/translation.md"], "push", false);
    verify(["docs/notes.md"], "pull_request", false);
    verify(["docs/notes.md"], "workflow_dispatch", true, true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("docs-only changes select no site build or test suite", () => {
  const plan = classifyPaths(["docs/notes/recipe-process.md"]);
  assert.equal(plan.full, false);
  assert.equal(plan.needsNode, false);
  assert.deepEqual(plan.unitTests, []);
  assert.equal(plan.runBrowser, false);
  assert.equal(plan.runBuild, false);
});

test("only the exact local Wrangler cache rule gets lightweight Git-based selection", () => {
  const root = mkdtempSync(path.join(tmpdir(), "recipe-ci-ignore-"));
  const git = (...args) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
  const selector = fileURLToPath(new URL("./select-ci-checks.mjs", import.meta.url));
  const write = (contents) => writeFileSync(path.join(root, ".gitignore"), contents);
  const original = "/site/public/data/\n";
  const cacheRule = "/.wrangler/cache/\n";
  try {
    git("init", "--quiet");
    git("config", "core.autocrlf", "false");
    git("config", "user.name", "CI selector test");
    git("config", "user.email", "selector@example.invalid");
    git("config", "commit.gpgsign", "false");
    write(original);
    git("add", ".gitignore");
    git("commit", "--quiet", "-m", "base");
    const base = git("rev-parse", "HEAD");
    const plan = (contents, extra = {}) => {
      write(contents);
      git("add", ".gitignore");
      const head = git("write-tree");
      return JSON.parse(execFileSync(process.execPath, [selector], {
        cwd: root, encoding: "utf8",
        env: {
          ...process.env, CHANGED_PATHS_JSON: "", GITHUB_OUTPUT: "",
          EVENT_NAME: "pull_request", BASE_SHA: base, HEAD_SHA: head,
          FORCE_FULL: "false", ...extra,
        },
      }));
    };
    const allowed = plan(original + cacheRule);
    assert.equal(allowed.full, false);
    assert.equal(allowed.needsNode, false);
    assert.equal(plan(original + cacheRule, { FORCE_FULL: "true" }).full, true);
    assert.equal(plan(original + cacheRule, { CHANGED_PATHS_JSON: '[".gitignore"]' }).full, true);
    for (const contents of [cacheRule, original + ".wrangler/\n", original + cacheRule.repeat(2), original + cacheRule + "/dist/\n"]) {
      assert.equal(plan(contents).full, true);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("lightweight cache ignore changes retain mixed-change gates", () => {
  for (const file of [
    "reseptit/paaruoat/example.md",
    "kaannokset/th/example.md",
    "meta/kaannokset/f25-release-gate.json",
    "docs/nutrition/glycemic-load-recipe-bindings.json",
    "docs/nutrition/calculations/example.json",
    ".github/workflows/pages.yml",
    "site/new-unknown-config.toml",
  ]) {
    for (const event of ["pull_request", "push"]) {
      const expected = applyEventPolicy(classifyPaths([file]), event);
      const actual = applyEventPolicy(classifyPaths([".gitignore", file], { cacheIgnoreOnly: true }), event);
      assert.deepEqual(actual, expected, `${event}: ${file}`);
    }
  }
});

test("image checks reuse a fresh site build and run in their dedicated suite", () => {
  for (const file of ["kuvat/paaruoat/kana.webp", "site/tests/image-pipeline.test.ts"]) {
    const plan = classifyPaths([file]);
    assert.equal(plan.runBuild, true);
    assert.equal(plan.runImages, true);
    assert.equal(plan.runStatic, true);
    assert.equal(plan.runBrowser, false);
    assert.deepEqual(plan.unitTests, []);
  }
});

test("translation evidence selects one dedicated suite and no build", () => {
  const plan = classifyPaths(["meta/kaannokset/codex-review-evidence.json", "site/scripts/translation-semantic-review.ts"]);
  assert.equal(plan.runTranslationReview, true);
  assert.equal(plan.runBuild, false);
  assert.deepEqual(plan.unitTests, []);
  const recipe = classifyPaths(["kaannokset/th/paaruoat/bouillabaisse.md"]);
  assert.equal(recipe.runContent, true);
  assert.equal(recipe.runTranslationReview, true);
  assert.equal(recipe.runBuild, false);
});

test("ordinary FI recipes retain publication/build gates without redundant full model suites", () => {
  for (const operation of ["add", "edit", "delete"]) {
    const plan = classifyPaths(["reseptit/paaruoat/munakoiso-kesakurpitsalasagne.md"]);
    assert.equal(plan.runContent, true, operation);
    assert.equal(plan.runNutrition, false, operation);
    assert.equal(plan.runGlycemic, false, operation);
    assert.equal(plan.runBuild, true, operation);
    assert.deepEqual(plan.unitTests, [], operation);
    assert.equal(plan.runBrowser, false, operation);
    assert.equal(plan.full, false, operation);
  }
});

test("deduplicate only the files run by scheduled dedicated npm suites", () => {
  const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const unitOnly = "tests/recipe-schema.test.ts";
  const nutrition = ["tests/nutrition-model.test.ts", "tests/nutrition-evidence.test.ts"];
  const glycemic = ["tests/glycemic-load.test.ts", "tests/glycemic-coverage-inventory.test.ts"];
  for (const [name, expected] of [["test:nutrition", nutrition], ["test:glycemic", glycemic]]) {
    assert.deepEqual(scripts[name].split(/\s+/), ["tsx", "--test", ...expected]);
  }
  const testPaths = [...nutrition, ...glycemic, unitOnly].map(file => `site/${file}`);
  assert.deepEqual(classifyPaths(testPaths).unitTests, [...nutrition, ...glycemic, unitOnly].sort());
  const nutritionOnly = classifyPaths(["site/scripts/nutrition-audit.ts", ...testPaths]);
  assert.equal(nutritionOnly.runNutrition, true);
  assert.equal(nutritionOnly.runGlycemic, false);
  assert.deepEqual(nutritionOnly.unitTests, [...glycemic, unitOnly].sort());
  const mixed = classifyPaths(["reseptit/paaruoat/esimerkki.md", ...testPaths]);
  assert.equal(mixed.runNutrition, false);
  assert.equal(mixed.runGlycemic, false);
  assert.deepEqual(mixed.unitTests, [...nutrition, ...glycemic, unitOnly].sort());
  assert.deepEqual(classifyPaths(testPaths, { forceFull: true }).unitTests, ["*"]);
});

test("nutrition model binding tests execute exactly once without losing standalone coverage", () => {
  const binding = "tests/nutrition-model-binding.test.ts";
  const model = "tests/nutrition-model.test.ts";
  const unrelated = "tests/recipe-schema.test.ts";
  const raw = readFileSync(new URL("../" + model, import.meta.url), "utf8");
  assert.match(raw, /^import ['"]\.\/nutrition-model-binding\.test['"];?$/m,
    "the model must still import its binding regressions");
  const selected = selectUnitTests([binding, model, unrelated, "tests/navigation.test.ts"]);
  assert.deepEqual(selected, [model, unrelated]);
  assert.deepEqual(selectUnitTests([binding, unrelated]), [binding, unrelated]);

  for (const event of ["pull_request", "push", "workflow_dispatch"]) {
    const direct = applyEventPolicy(classifyPaths(["site/" + binding]), event);
    assert.deepEqual(direct.unitTests, [binding]);
    const both = applyEventPolicy(classifyPaths(["site/" + binding, "site/" + model, "site/" + unrelated]), event);
    assert.deepEqual(both.unitTests, [model, unrelated]);
    const dedicated = applyEventPolicy(classifyPaths([
      "site/" + binding, "site/" + model, "site/" + unrelated, "site/scripts/nutrition-model.ts",
    ]), event);
    assert.equal(dedicated.runNutrition, true);
    assert.deepEqual(dedicated.unitTests, [unrelated]);
  }
  const full = classifyPaths(["site/" + binding], { forceFull: true });
  assert.deepEqual(full.unitTests, ["*"]);
});

test("PR and main push build and validate recipe content without unrelated full regression suites", () => {
  const recipePath = ["reseptit/paaruoat/munakoiso-kesakurpitsalasagne.md"];
  const pullRequest = applyEventPolicy(classifyPaths(recipePath), "pull_request");
  const mainPush = applyEventPolicy(classifyPaths(recipePath), "push");
  for (const plan of [pullRequest, mainPush]) {
    assert.equal(plan.runNutrition, false);
    assert.equal(plan.runGlycemic, false);
    assert.equal(plan.runBuild, true);
    assert.equal(plan.runStatic, true);
    assert.equal(plan.runContent, true);
  }
});

test("separately passing recipe and GI/GK PR path sets remain audited when combined", () => {
  const recipePrPaths = ["reseptit/paaruoat/munakoiso-kesakurpitsalasagne.md"];
  const giPrPaths = ["docs/nutrition/glycemic-load-pilot-input.json", "docs/nutrition/glycemic-index-records.json"];
  const recipePr = classifyPaths(recipePrPaths);
  const giPr = classifyPaths(giPrPaths);
  const combined = classifyPaths([...recipePrPaths, ...giPrPaths]);
  assert.equal(recipePr.runGlycemic, false);
  assert.equal(recipePr.runNutrition, false);
  assert.equal(recipePr.runBuild, true);
  assert.equal(giPr.runGlycemic, true);
  assert.equal(giPr.runBuild, true);
  assert.equal(combined.runGlycemic, true);
  assert.equal(combined.runNutrition, false);
  assert.deepEqual(combined.unitTests, []);

  const combinedPr = applyEventPolicy(classifyPaths([...recipePrPaths, ...giPrPaths]), "pull_request");
  const combinedMainPush = applyEventPolicy(classifyPaths([...recipePrPaths, ...giPrPaths]), "push");
  for (const plan of [combinedPr, combinedMainPush]) {
    assert.equal(plan.runNutrition, false);
    assert.equal(plan.runGlycemic, true);
    assert.equal(plan.runBuild, true);
    assert.equal(plan.runStatic, true);
    assert.deepEqual(plan.unitTests, []);
  }
});

test("added published numbers or calculation evidence triggers strict nutrition gate", () => {
  const recipe = "reseptit/jalkiruoat/pina-colada-hedelmajaatelo.md";
  const evidence = "docs/nutrition/calculations/pina-colada-hedelmajaatelo.json";
  const onlyRecipe = classifyPaths([recipe]);
  assert.equal(onlyRecipe.runBuild, true);
  assert.equal(onlyRecipe.runNutrition, false);
  assert.equal(onlyRecipe.runGlycemic, false);
  assert.equal(onlyRecipe.runContent, true);
  const withEvidence = classifyPaths([recipe, evidence]);
  assert.equal(withEvidence.runNutrition, true);
  assert.equal(withEvidence.runGlycemic, true);
  assert.equal(withEvidence.runBuild, true);
  assert.equal(withEvidence.runContent, true);
  assert.equal(classifyPaths(["site/scripts/nutrition-evidence.ts"]).runNutrition, true);
  const risky = classifyPaths(["site/package.json"]);
  assert.equal(risky.full, true);
});

test("GI/GK model changes retain calculation regression and build audits", () => {
  const plan = classifyPaths(["site/scripts/glycemic-load-model.ts"]);
  assert.deepEqual(plan.unitTests, []);
  assert.equal(plan.runGlycemic, true);
  assert.equal(plan.runBuild, true);
  assert.equal(plan.runBrowser, false);
});

test("GI/GK recipe bindings, aliases, and calculation snapshots select GI/GK checks", () => {
  for (const file of [
    "docs/nutrition/glycemic-load-recipe-bindings.json",
    "docs/nutrition/glycemic-load-recipe-aliases.json",
    "docs/nutrition/glycemic-coverage-current-2026-10-25.json",
  ]) {
    const plan = classifyPaths([file]);
    assert.equal(plan.runGlycemic, true, file);
    assert.equal(plan.runBuild, true, file);
    assert.deepEqual(plan.unitTests, [], file);
  }
});

test("nutrition references and recipe calculations select audit and evidence checks", () => {
  const reference = classifyPaths(["docs/nutrition/fineli-release-20-reference.json"]);
  assert.equal(reference.runNutrition, true);
  assert.equal(reference.runBuild, true);
  assert.equal(reference.runGlycemic, false);

  const calculation = classifyPaths(["docs/nutrition/calculations/example-recipe.json"]);
  assert.equal(calculation.runContent, true);
  assert.equal(calculation.runNutrition, true);
  assert.equal(calculation.runGlycemic, true);
  assert.equal(calculation.runBuild, true);
});

test("unknown nutrition JSON is fail-closed while report Markdown stays lightweight", () => {
  assert.equal(classifyPaths(["docs/nutrition/new-calculation-source.json"]).full, true);
  const report = classifyPaths(["docs/nutrition/fineli-integration-plan.md"]);
  assert.equal(report.full, false);
  assert.equal(report.needsNode, false);
  assert.deepEqual(report.unitTests, []);
});

test("UI changes run the build and browser checks", () => {
  const plan = classifyPaths(["site/src/features/recipes/recipe-card.tsx"]);
  assert.equal(plan.runBuild, true);
  assert.equal(plan.runBrowser, true);
  assert.equal(plan.full, false);
});

test("generated-content tests prepare only their generated input", () => {
  const plan = classifyPaths(["site/tests/published-content.test.ts"]);
  assert.equal(plan.runContentSync, true);
  assert.equal(plan.runBuild, false);
  assert.deepEqual(plan.unitTests, ["tests/published-content.test.ts"]);
});

test("GK80 translation history and presentation tests regenerate content before focused CI", () => {
  const plan=classifyPaths(["site/tests/gk80-release6.test.ts","site/tests/gk80-editorial-translation-release.test.ts"]);
  assert.equal(plan.runContentSync,true);
  assert.equal(plan.runBuild,false);
  assert.deepEqual(plan.unitTests,["tests/gk80-editorial-translation-release.test.ts","tests/gk80-release6.test.ts"]);
});

test("static and browser tests build the output before their focused runners", () => {
  const staticPlan = classifyPaths(["site/tests/static-output.test.ts"]);
  assert.equal(staticPlan.runBuild, true);
  assert.equal(staticPlan.runStatic, true);
  assert.deepEqual(staticPlan.unitTests, []);

  const browserPlan = classifyPaths(["site/tests/browser-smoke.test.ts"]);
  assert.equal(browserPlan.runBuild, true);
  assert.equal(browserPlan.runBrowser, true);
  assert.deepEqual(browserPlan.unitTests, []);
});

test("all static tests build dist and run once under the final CI event policy", () => {
  const tests = ["tests/static-output.test.ts","tests/seo-audit.test.ts","tests/blog.test.ts","tests/navigation.test.ts"];
  const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.deepEqual(scripts["test:static"].split(/\s+/).slice(2), tests);

  const unrelatedTest = "tests/recipe-schema.test.ts";
  for (const file of tests) {
    const changed = "site/" + file;
    for (const event of ["pull_request", "push", "workflow_dispatch"]) {
      const targeted = applyEventPolicy(classifyPaths([changed]), event);
      assert.equal(targeted.runBuild, true, file);
      assert.equal(targeted.runStatic, true, file);
      assert.equal(targeted.runContentSync, false, file);
      assert.deepEqual(targeted.unitTests, [], file);
      const mixed = applyEventPolicy(classifyPaths([changed, "site/" + unrelatedTest]), event);
      assert.equal(mixed.runBuild, true, file);
      assert.equal(mixed.runStatic, true, file);
      assert.deepEqual(mixed.unitTests, [unrelatedTest], file);
    }
  }
  assert.deepEqual(classifyPaths(tests.map(file => "site/" + file), { forceFull: true }).unitTests, ["*"]);
});

test("all translation tests run on direct edits or once in the dedicated translation suite", () => {
  const tests = ["tests/translations.test.ts","tests/translation-review.test.ts","tests/translation-batch-partition.test.ts","tests/translation-publication-index.test.ts","tests/f25-source-release-gate.test.ts"];
  const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.deepEqual(scripts["test:translations"].split(/\s+/).slice(2), tests);

  const unrelatedTest = "tests/recipe-schema.test.ts";
  for (const file of tests) {
    const changed = "site/" + file;
    const targeted = classifyPaths([changed]);
    assert.equal(targeted.runTranslationReview, false, file);
    assert.deepEqual(targeted.unitTests, [file], file);
    for (const event of ["pull_request", "push", "workflow_dispatch"]) {
      const mixed = applyEventPolicy(classifyPaths([
        changed, "site/" + unrelatedTest, "meta/kaannokset/codex-review-evidence.json",
      ]), event);
      assert.equal(mixed.runTranslationReview, true, file);
      assert.deepEqual(mixed.unitTests, [unrelatedTest], file);
    }
  }
  const full = classifyPaths(tests.map(file => "site/" + file), { forceFull: true });
  assert.equal(full.runTranslationReview, true);
  assert.deepEqual(full.unitTests, ["*"]);
});

test("workflow and classification failures select the full fallback", () => {
  assert.equal(classifyPaths([".github/workflows/pages.yml"]).full, true);
  assert.equal(classifyPaths([], { classificationFailed: true }).full, true);
  assert.equal(classifyPaths(["site/new-unknown-config.toml"]).full, true);
});

test("full fallback retains the changed-content gate for mixed and forced runs", () => {
  const translation = "kaannokset/th/paaruoat/hyderabadi-kanabiryani.md";
  const other = "site/scripts/approved-recipe-note-edits.ts";
  for (const paths of [[translation, other], [other, translation]]) {
    const plan = classifyPaths(paths);
    assert.equal(plan.full, true);
    assert.equal(plan.runContent, true);
  }
  assert.equal(classifyPaths([translation], { forceFull: true }).runContent, true);
  assert.equal(classifyPaths(["reseptit/_mallipohjat/resepti/resepti_pohja.md"]).runContent, false);
  assert.equal(classifyPaths([other, "docs/nutrition/calculations/bouillabaisse.json"]).runContent, true);
});

test('only exact unbound planning JSONs avoid a full suite; adjacent packets remain protected', () => {
  for (const file of [
    'docs/nutrition/gk80-carnitas-couscous/operation145/next-queue.json',
    'docs/nutrition/gk80-operation146/queue.json',
    'docs/nutrition/gk80-run8/inventory.json',
  ]) {
    const plan = classifyPaths([file]);
    assert.equal(plan.full, false, file);
    assert.equal(plan.needsNode, false, file);
  }
  for (const file of [
    'docs/nutrition/gk80-operation146/inputs.json',
    'docs/nutrition/gk100-approved-releases/v31-eight.json',
    'docs/research/example/candidate.json',
    'docs/research/example/verify.py',
    'docs/research/example/review.md',
  ]) assert.equal(classifyPaths([file]).full, true, file);
  const combined = classifyPaths(['docs/nutrition/gk80-run8/inventory.json', 'docs/nutrition/food-records.json']);
  assert.equal(combined.runGlycemic, true);
  assert.equal(combined.runNutrition, true);
  assert.equal(combined.runBuild, true);
});

test('malformed changed paths fall back to full checks without crashing', () => {
  for (const paths of [null, {}, [false], [3], [''], ['  '], ['docs/notes.md', null]]) {
    const plan = classifyPaths(paths);
    assert.equal(plan.full, true);
    assert.equal(plan.runBuild, true);
    assert.equal(plan.runBrowser, true);
  }
});

test('search tests build the GK-derived filter data before running', () => {
  const plan = classifyPaths(['site/tests/recipe-search.test.ts']);
  assert.equal(plan.runBuild, true);
  assert.equal(plan.runStatic, true);
  assert.equal(plan.runContentSync, false);
});

test('malformed CLI input emits full-check outputs and a classification error', () => {
  const fixture = mkdtempSync(path.join(tmpdir(), 'recipe-ci-input-'));
  try {
    const output = path.join(fixture, 'outputs');
    const result = JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL('./select-ci-checks.mjs', import.meta.url))], {
      env: {...process.env, CHANGED_PATHS_JSON: '[false]', GITHUB_OUTPUT: output,
        EVENT_NAME: 'pull_request', FORCE_FULL: 'false'},
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    }));
    assert.equal(result.full, true);
    assert.equal(result.runBuild, true);
    assert.ok(readFileSync(output, 'utf8').includes('classification_error=true'));
  } finally { rmSync(fixture, {recursive: true, force: true}); }
});

test("three-tier browser selection keeps docs and content fast", () => {
  assert.deepEqual(classifyPaths(["docs/review/new-recipe.md"]).browserSuites, []);
  assert.deepEqual(classifyPaths(["reseptit/paaruoat/kana.md"]).browserSuites, []);
  assert.deepEqual(classifyPaths(["kaannokset/th/paaruoat/kana.md"]).browserSuites, []);
  assert.deepEqual(classifyPaths(["kuvat/paaruoat/kana.webp"]).browserSuites, []);
});

test("UI and blog changes select the essential browser test", () => {
  for (const p of ["site/src/styles.css", "site/src/features/recipes/home-preview.css", "site/src/features/blog/blog-data.ts"]) {
    const plan = classifyPaths([p]);
    assert.deepEqual(plan.browserSuites, ["smoke"], p);
    assert.equal(plan.runBuild, true, p);
    assert.equal(plan.runBrowser, true, p);
  }
});

test("riskier browser changes add only their relevant deep suites", () => {
  assert.deepEqual(classifyPaths(["site/src/features/recipes/RecipesPage.tsx"]).browserSuites, ["smoke", "ui"]);
  assert.deepEqual(classifyPaths(["site/src/router.tsx"]).browserSuites, ["smoke", "ui", "routes"]);
  assert.deepEqual(classifyPaths(["site/src/SiteNavigation.tsx"]).browserSuites, ["smoke", "ui", "routes"]);
  assert.deepEqual(classifyPaths(["site/src/SeoMeta.tsx"]).browserSuites, ["smoke", "ui", "routes"]);
  assert.deepEqual(classifyPaths(["site/src/features/recipes/image-layout.ts"]).browserSuites, ["smoke", "images"]);
  const search = classifyPaths(["site/src/features/recipes/recipe-search.ts"]);
  assert.deepEqual(search.browserSuites, ["smoke", "ui"]);
  assert.ok(search.unitTests.includes("tests/recipe-search.test.ts"));
});

test("every main push reaches revision-bound CI, while README-only changes stay lightweight", () => {
  const workflow = readFileSync(new URL("../../.github/workflows/pages.yml", import.meta.url), "utf8");
  const push = workflow.match(/^  push:\n([\s\S]*?)(?=^  pull_request:)/m);
  assert.ok(push, "main push trigger must exist");
  assert.match(push[1], /^    branches: \[main\]$/m);
  assert.doesNotMatch(push[1], /^    paths(?:-ignore)?:/m);
  const plan = applyEventPolicy(classifyPaths(["README.md"]), "push");
  assert.equal(plan.full, false);
  assert.equal(plan.runBuild, false);
  assert.equal(plan.runBrowser, false);
  assert.equal(plan.needsNode, false);
});

test("recipe book source-only UI changes run the dialog regression suite", () => {
  for (const file of ["site/src/features/recipe-book/RecipeBookDialog.tsx", "site/src/features/recipe-book/recipe-book.css"]) {
    const plan = classifyPaths([file]);
    assert.deepEqual(plan.browserSuites, ["smoke", "ui"], file);
    assert.equal(plan.runBuild, true, file);
    assert.equal(plan.runStatic, true, file);
  }
});

test("test-file changes select relevant suite without running all browsers", () => {
  assert.deepEqual(classifyPaths(["site/tests/ci-essential.browser.test.ts"]).browserSuites, ["smoke"]);
  assert.deepEqual(classifyPaths(["site/tests/browser-smoke.test.ts"]).browserSuites, ["ui"]);
  assert.deepEqual(classifyPaths(["site/tests/navigation.browser.test.ts"]).browserSuites, ["ui"]);
  assert.deepEqual(classifyPaths(["site/tests/route-loading.browser.test.ts"]).browserSuites, ["routes"]);
  assert.deepEqual(classifyPaths(["site/tests/responsive-images.browser.test.ts"]).browserSuites, ["images"]);
  assert.equal(classifyPaths(["site/tests/new-experimental.browser.test.ts"]).full, true);
});

test("multi-file diffs take a union; unknown or CI changes fail closed", () => {
  const p = classifyPaths(["site/src/features/recipes/image-layout.ts", "site/src/router.tsx"]);
  assert.deepEqual(p.browserSuites, ["smoke", "ui", "routes", "images"]);
  const unknown = classifyPaths(["site/src/features/assistant/unknown.ts"]);
  assert.equal(unknown.full, true);
  assert.deepEqual(unknown.browserSuites, ["smoke", "ui", "routes", "images"]);
  const ci = classifyPaths([".github/workflows/pages.yml"]);
  assert.equal(ci.full, true);
  assert.deepEqual(ci.browserSuites, ["smoke", "ui", "routes", "images"]);
});

test("browser-specific output is absent from docs-only and present on UI changes", () => {
  const content = classifyPaths(["docs/review/only-report.md"]);
  assert.equal(content.runBrowser, false);
  const changed = classifyPaths(["site/src/styles.css"]);
  assert.equal(changed.runBrowser, true);
  assert.deepEqual(changed.browserSuites, ["smoke"]);
});

test("an added TypeScript test requires typechecking without a browser build", () => {
  const plan = classifyPaths(["site/tests/new-test-regression.test.ts"]);
  assert.equal(plan.runTypecheck, true);
  assert.equal(plan.runContentSync, true);
  assert.equal(plan.runBuild, false);
  assert.equal(plan.runBrowser, false);
  assert.deepEqual(plan.unitTests, ["tests/new-test-regression.test.ts"]);

  // The early selector check also runs on docs-only PRs without dependencies.
  // Run the compiler proof separately after npm ci.
  if (process.env.VERIFY_TYPECHECK !== "true") return;
  const tsc = fileURLToPath(new URL("../node_modules/typescript/bin/tsc", import.meta.url));
  const fixture = mkdtempSync(path.join(tmpdir(), "recipe-typecheck-"));
  try {
    copyFileSync(new URL("../tsconfig.json", import.meta.url), path.join(fixture, "tsconfig.json"));
    mkdirSync(path.join(fixture, "tests"));
    const source = path.join(fixture, "tests/new-test-regression.test.ts");
    writeFileSync(source, 'const value: number = 1;\nvoid value;\n');
    const run = () => spawnSync(process.execPath, [tsc, "--pretty", "false", "-p", "tsconfig.json"], {
      cwd: fixture, encoding: "utf8",
    });
    const valid = run();
    assert.equal(valid.status, 0, valid.stdout || valid.stderr);
    writeFileSync(source, 'const value: number = "oops";\nvoid value;\n');
    const invalid = run();
    assert.ok(invalid.status > 0, invalid.stdout || invalid.stderr);
    assert.match(invalid.stdout, /new-test-regression\.test\.ts.+TS2322/);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test("local GI/GK projection changes run calculation and nutrition regressions", () => {
  for (const path of ["site/scripts/gi_gk_maintainer.py", "site/scripts/gi_sqlite_capture_reads.mjs",
                      "site/scripts/gi_sqlite_asset_map.py", "site/tests/test_gi_sqlite_maintainer.py"]) {
    const plan = classifyPaths([path]);
    assert.ok(plan.runGlycemic && plan.runNutrition && plan.needsNode, path);
  }
});


test("GK-only checks retain the nutrition inventory needed by GK coverage and tests", () => {
  const plan = classifyPaths(["site/scripts/glycemic-load-model.ts"]);
  assert.equal(plan.runGlycemic, true);
  assert.equal(plan.runNutrition, false);
  const workflow = readFileSync(new URL("../../.github/workflows/pages.yml", import.meta.url), "utf8");
  assert.match(workflow, /name: Generate nutrition and GK outputs required by isolated TypeScript checks[\s\S]*?npm run content:sync\s+npm run audit:nutrition -- --strict\s+npm run audit:glycemic-load/);
  assert.match(workflow, /name: Audit published nutrition evidence \(risk-based, strict\)\s+if: [^\n]*run_glycemic == 'true'/);
});
