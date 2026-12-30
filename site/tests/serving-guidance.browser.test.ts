import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import test from "node:test";
import path from "node:path";
import { siteTarget } from "../src/content/site-target";
import { siteContent } from "../src/generated/content.generated";
import { recipeUi } from "../src/features/recipes/recipe-i18n";
import { toolUi } from "../src/features/recipes/recipe-tools";
import { formatRecipeIngredient } from "../src/features/recipes/servings";
import { launchBrowser } from "./launch-browser";

const base = "http://127.0.0.1:4177";
const recipes = [
  { locale: "fi", recipeId: "meksikolainen-quesadilla-sienilla" },
  { locale: "en", recipeId: "uunimuna-avokadot" },
  { locale: "sv", recipeId: "korealainen-bindaetteok-aamiaiseksi" },
  { locale: "th", recipeId: "indonesialainen-pisang-goreng-aamiaiseksi" },
] as const;

test("serving guidance, scaling and reset work across locales", async () => {
  const server = spawn(process.execPath, [path.resolve("node_modules/vite/bin/vite.js"), "preview", "--host", "127.0.0.1", "--port", "4177", "--strictPort"], { stdio: "pipe" });
  let output = "";
  server.stdout.on("data", (data) => { output += data; });
  server.stderr.on("data", (data) => { output += data; });
  let browser: Awaited<ReturnType<typeof launchBrowser>> | undefined;
  let context: Awaited<ReturnType<NonNullable<typeof browser>["newContext"]>> | undefined;

  try {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      if (server.exitCode !== null) throw Error(`Preview exited: ${output}`);
      try { ready = (await fetch(`${base}/`)).ok; } catch { /* startup */ }
      if (ready) break;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    assert.ok(ready, output);

    browser = await launchBrowser();
    context = await browser.newContext();
    await context.route(`${siteTarget.baseUrl}/kuvat/**`, async (route) => {
      await route.fulfill({ path: path.resolve("public/kuvat", new URL(route.request().url()).pathname.split("/kuvat/")[1]) });
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });

    for (const spec of recipes) {
      const recipe = siteContent.recipes.find((entry) => entry.locale === spec.locale && entry.recipeId === spec.recipeId);
      assert.ok(recipe, `${spec.locale}: recipe ${spec.recipeId}`);
      const labels = recipeUi[spec.locale];
      const tools = toolUi[spec.locale];
      const displayIngredients = recipe.kitchenIngredients ?? recipe.ingredients;
      const originalServings = recipe.servings;
      assert.equal(originalServings % 2, 0, `${spec.recipeId}: even base serving count`);

      await page.goto(`${base}${recipe.routePath}`);
      const servingControl = page.locator(".serving-control");
      const decrease = page.getByRole("button", { name: labels.decrease, exact: true });
      const increase = page.getByRole("button", { name: labels.increase, exact: true });
      const reset = page.locator(".serving-control__reset");
      const servingOutput = page.locator(".serving-control output");
      const ingredientRows = page.locator(".ingredient-list li");
      const guidance = page.locator("#recipe-scaling-guidance");
      const scaledNote = page.locator(".recipe-scaled-note");

      await decrease.waitFor();
      await page.locator(".recipe-steps input[type=checkbox]").first().waitFor();
      assert.equal(await guidance.innerText(), tools.scalingGuidance, `${spec.locale}: persistent guidance`);
      assert.ok(await guidance.isVisible(), `${spec.locale}: guidance visible`);
      assert.equal(await reset.innerText(), tools.resetServings, `${spec.locale}: reset label`);
      assert.equal(await reset.isDisabled(), true, `${spec.locale}: reset disabled at original servings`);
      assert.equal(await scaledNote.count(), 0, `${spec.locale}: no scaled note at original servings`);
      assert.equal(Number(await servingOutput.innerText()), originalServings, `${spec.locale}: original serving count`);

      const expectedLines = (servings: number) =>
        displayIngredients.map((ingredient) => formatRecipeIngredient(ingredient, servings, originalServings, spec.locale));
      const assertIngredientLines = async (servings: number) => {
        assert.deepEqual(await ingredientRows.allInnerTexts(), expectedLines(servings), `${spec.locale}: ingredient rows at ${servings} servings`);
      };

      const originalLines = expectedLines(originalServings);
      await assertIngredientLines(originalServings);
      const amountless = displayIngredients.flatMap((ingredient, index) => ingredient.amount === null ? [index] : []);
      const measuredWithUnits = displayIngredients.flatMap((ingredient, index) => ingredient.amount !== null && ingredient.unit ? [index] : []);
      assert.ok(amountless.length > 0, `${spec.recipeId}: amountless ingredient`);
      assert.ok(measuredWithUnits.length > 0, `${spec.recipeId}: measured ingredient with unit`);

      const methodHtml = await page.locator(".recipe-steps").evaluate((node) => node.outerHTML);
      const halfServings = originalServings / 2;
      for (let i = 0; i < halfServings; i++) await decrease.click();
      assert.equal(Number(await servingOutput.innerText()), halfServings, `${spec.locale}: half serving count`);
      await assertIngredientLines(halfServings);
      const halfLines = expectedLines(halfServings);
      for (const index of amountless) assert.equal(halfLines[index], originalLines[index], `${spec.locale}: amountless row ${index + 1}`);
      for (const index of measuredWithUnits) assert.ok(halfLines[index]?.includes(displayIngredients[index]!.unit), `${spec.locale}: unit on row ${index + 1}`);
      assert.equal(await reset.isDisabled(), false, `${spec.locale}: reset enabled after scaling`);
      assert.equal(await scaledNote.innerText(), tools.scaled(originalServings), `${spec.locale}: half scaling note`);
      assert.equal(await page.locator(".recipe-steps").evaluate((node) => node.outerHTML), methodHtml, `${spec.locale}: method unchanged at half servings`);

      await reset.click();
      assert.equal(Number(await servingOutput.innerText()), originalServings, `${spec.locale}: reset from half`);
      assert.equal(await reset.isDisabled(), true, `${spec.locale}: reset disabled after half reset`);
      assert.equal(await scaledNote.count(), 0, `${spec.locale}: scaling note removed after half reset`);
      await assertIngredientLines(originalServings);

      for (let i = 0; i < originalServings; i++) await increase.click();
      const doubleServings = originalServings * 2;
      assert.equal(Number(await servingOutput.innerText()), doubleServings, `${spec.locale}: double serving count`);
      await assertIngredientLines(doubleServings);
      const doubleLines = expectedLines(doubleServings);
      for (const index of amountless) assert.equal(doubleLines[index], originalLines[index], `${spec.locale}: amountless row ${index + 1} at double servings`);
      for (const index of measuredWithUnits) assert.ok(doubleLines[index]?.includes(displayIngredients[index]!.unit), `${spec.locale}: unit on row ${index + 1} at double servings`);
      assert.equal(await scaledNote.innerText(), tools.scaled(originalServings), `${spec.locale}: double scaling note`);
      assert.equal(await page.locator(".recipe-steps").evaluate((node) => node.outerHTML), methodHtml, `${spec.locale}: method unchanged at double servings`);

      for (const width of [320, 390, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        const baseSize = await reset.evaluate(node => parseFloat(getComputedStyle(node).fontSize));
        for (const scale of [1, 2]) {
          const label = `${spec.locale} ${width}px ${scale * 100}%`;
          const style = scale === 2 ? await page.addStyleTag({ content: "html { font-size: 200% !important; }" }) : null;
          try {
            const layout = await reset.evaluate(async button => {
              await document.fonts.ready;
              const control = button.closest(".serving-control")!;
              const guidance = document.getElementById("recipe-scaling-guidance")!;
              const bounds = button.getBoundingClientRect();
              const range = document.createRange();
              range.selectNodeContents(button);
              const text = range.getBoundingClientRect();
              return {
                fontSize: parseFloat(getComputedStyle(button).fontSize),
                pageFits: document.documentElement.scrollWidth <= innerWidth,
                controlFits: control.scrollWidth <= control.clientWidth,
                textFits: text.top >= bounds.top - 1 && text.bottom <= bounds.bottom + 1 &&
                  text.left >= bounds.left - 1 && text.right <= bounds.right + 1,
                guidanceClear: bounds.bottom <= guidance.getBoundingClientRect().top + 1,
                targets: Array.from(control.querySelectorAll("button"), node => {
                  const { width, height } = node.getBoundingClientRect();
                  return width >= 44 && height >= 44;
                }),
              };
            });
            assert.ok(Math.abs(layout.fontSize - baseSize * scale) < 0.1, `${label}: reset text size`);
            assert.ok(layout.pageFits && layout.controlFits, `${label}: no horizontal overflow`);
            assert.ok(layout.textFits, `${label}: reset text stays inside button`);
            assert.ok(layout.guidanceClear, `${label}: reset stays above guidance`);
            assert.deepEqual(layout.targets, [true, true, true], `${label}: 44px button targets`);
          } finally {
            await style?.evaluate(node => node.remove());
          }
        }
      }

      await reset.click();
      assert.equal(Number(await servingOutput.innerText()), originalServings, `${spec.locale}: reset from double`);
      assert.equal(await reset.isDisabled(), true, `${spec.locale}: reset disabled after double reset`);
      assert.equal(await scaledNote.count(), 0, `${spec.locale}: scaling note removed after double reset`);
      await assertIngredientLines(originalServings);
      assert.deepEqual(errors, [], `${spec.locale}: page and console errors`);
    }
  } finally {
    await context?.close();
    await browser?.close();
    server.kill();
  }
});
