"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");

async function observePreviewBuild(page, base, expectedHead, dist = path.resolve("site/dist")) {
  const root = await fs.realpath(dist);
  const corpus = JSON.parse(await fs.readFile(path.join(root, "data", "recipe-book-corpus.json"), "utf8"));
  assert.equal(corpus.revision, expectedHead, "Local browser build revision differs");

  const checks = [];
  let documents = 0;
  let scripts = 0;

  async function verify(response, url, type) {
    assert.ok(response.ok(), "Preview build response failed");
    const pathname = decodeURIComponent(url.pathname);
    assert.ok(!pathname.includes("\\") && !pathname.includes(":") && !pathname.includes("\0"),
      "Invalid preview build path");
    const relative = pathname.replace(/^\/+/, "") + (pathname.endsWith("/") ? "index.html" : "");
    const expected = await fs.realpath(path.resolve(root, relative));
    const underRoot = path.relative(root, expected);
    assert.ok(underRoot && !path.isAbsolute(underRoot) && underRoot !== ".." &&
      !underRoot.startsWith(".." + path.sep), "Preview build file escapes local dist");
    assert.ok((await response.body()).equals(await fs.readFile(expected)),
      "Preview body differs from local build for " + url.pathname);
    if (type === "document") documents++;
    if (type === "script") scripts++;
  }

  page.on("response", response => {
    const url = new URL(response.url());
    const type = response.request().resourceType();
    if (url.origin !== base || !["document", "script", "stylesheet"].includes(type)) return;
    if (response.status() >= 300 && response.status() < 400 && response.status() !== 304) return;
    checks.push(verify(response, url, type).then(() => null, error => error));
  });

  return async function assertPreviewBuild() {
    // Includes lazy chunks loaded after the first page assertion.
    const results = await Promise.all(checks);
    const failed = results.find(Boolean);
    if (failed) throw failed;
    assert.ok(documents > 0 && scripts > 0, "Missing browser document or script build evidence");
  };
}

module.exports = { observePreviewBuild };
