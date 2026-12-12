import assert from "node:assert/strict";
import test from "node:test";
import { browserEngineName } from "./launch-browser";

test("browser engine defaults to chromium and accepts only Playwright engines", () => {
  assert.equal(browserEngineName(undefined), "chromium");
  assert.equal(browserEngineName(""), "chromium");
  assert.equal(browserEngineName("firefox"), "firefox");
  assert.equal(browserEngineName(" webkit "), "webkit");
  assert.throws(() => browserEngineName("chrome"), /Unknown PLAYWRIGHT_BROWSER_ENGINE: chrome/);
  assert.throws(() => browserEngineName("toString"), /Unknown PLAYWRIGHT_BROWSER_ENGINE/);
});
