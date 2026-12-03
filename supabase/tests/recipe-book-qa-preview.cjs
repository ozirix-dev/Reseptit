"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const { createHash } = require("node:crypto");
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const path = require("node:path");

async function observePreviewBuild(page, base, expectedHead, dist = path.resolve("site/dist")) {
  const root = await fs.realpath(dist);
  const evidence = JSON.parse(await fs.readFile(path.resolve(dist) + ".recipavo-qa-build.json", "utf8"));
  assert.ok(evidence?.schemaVersion === 1 && evidence.head === expectedHead &&
    evidence.files && Object.getPrototypeOf(evidence.files) === Object.prototype,
  "Local browser build receipt does not match the tested HEAD");
  const corpusFile = "data/recipe-book-corpus.json";
  const corpus = await fs.readFile(path.join(root, corpusFile));
  assert.equal(JSON.parse(corpus.toString("utf8")).revision, expectedHead, "Local browser build revision differs");
  assert.equal(sha256(corpus), evidence.files[corpusFile], "Local corpus differs from the recorded build");

  const checks = [];

  async function verify(response, url) {
    assert.ok(response.ok(), "Preview build response failed");
    const pathname = decodeURIComponent(url.pathname);
    assert.ok(!pathname.includes("\\") && !pathname.includes(":") && !pathname.includes("\0"),
      "Invalid preview build path");
    const relative = pathname.replace(/^\/+/, "") + (pathname.endsWith("/") ? "index.html" : "");
    const name = path.posix.normalize(relative);
    assert.ok(Object.hasOwn(evidence.files, name) && /^[a-f0-9]{64}$/.test(evidence.files[name]),
      "Browser file is missing from the recorded build: " + url.pathname);
    assert.equal(sha256(await response.body()), evidence.files[name],
      "Preview body differs from the recorded build for " + url.pathname);
  }

  page.on("response", response => {
    const url = new URL(response.url());
    const type = response.request().resourceType();
    if (url.origin !== base || !["document", "script", "stylesheet"].includes(type)) return;
    if (response.status() >= 300 && response.status() < 400 && response.status() !== 304) return;
    checks.push(verify(response, url).then(() => ({ type }), error => ({ error })));
  });

  async function assertPreviewBuild(since = 0) {
    const types = new Set();
    // Keep checking earlier responses and any lazy chunks observed while waiting.
    for (const [index, check] of checks.entries()) {
      const result = await check;
      if ("error" in result) throw result.error;
      if (index >= since) types.add(result.type);
    }
    assert.ok(types.has("document") && types.has("script"), "Missing browser document or script build evidence");
  }
  assertPreviewBuild.checkpoint = () => {
    const since = checks.length;
    return () => assertPreviewBuild(since);
  };
  return assertPreviewBuild;
}

async function observeUncachedPreviewBuild(page, base, expectedHead, dist) {
  // Native zoom navigates twice. Route the preview so each navigation exposes
  // response bytes for the manifest check, even when the server sends ETags.
  await page.route(url => url.origin === base, route => route.fallback());
  return observePreviewBuild(page, base, expectedHead, dist);
}

module.exports = { observePreviewBuild, observeUncachedPreviewBuild };
