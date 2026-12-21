import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { localeIndexes } from "../src/content/route-data";
import { resolveSiteTarget } from "../src/content/site-target";
import { recipeLibraryPagePath, recipeLibraryPageSize } from "../src/features/recipes/recipe-pagination";
import { activeScripts, blockedByRobots, inspectNotFound, tags } from "./seo-audit";
import publicSecurityHeaders from "../../scripts/recipavo-public-security-headers.json" with { type: "json" };

const revisionHeader = "x-recipavo-commit";
const commitSha = /^[a-f0-9]{40}$/;
const revisionRetries = 6;
const revisionRetryDelayMs = 5_000;
const production = resolveSiteTarget(undefined, "production").baseUrl;
const notFound = "/__recipavo_release_probe_missing__/";
// Verify two #404 source-reviewed breakfast recipes across every published locale
// in addition to the index pages. These are artifact-vs-live checks, not deploy.
const issue404RecipeIds = [
  "valimerellinen-menemen-fetalla",
  "valimerellinen-pinaatti-fetashakshuka",
] as const;
const issue404RecipeSamples = issue404RecipeIds.flatMap(id =>
  Object.entries(localeIndexes).map(([locale, index]) => [locale, index + id + "/"] as const));
const issue404RecipeRoutes = new Set(issue404RecipeSamples.map(([, route]) => route));
const samples = [...Object.entries(localeIndexes), ["fi", recipeLibraryPagePath("fi", 2)], ...issue404RecipeSamples] as const;
const recipeSnapshot = (html: string, route: string, source: "live" | "artifact") => {
  const label = route + " " + source;
  const scripts = activeScripts(html).filter(script =>
    script.attributes.type === "application/ld+json");
  assert.equal(scripts.length, 1, label + ": expected exactly one Recipe JSON-LD");
  const data = JSON.parse(scripts[0].content) as {
    "@type"?: string; recipeIngredient?: unknown[]; recipeInstructions?: unknown[];
  };
  assert.equal(data["@type"], "Recipe", label + ": expected Recipe schema");
  assert.ok(Array.isArray(data.recipeIngredient) && data.recipeIngredient.length >= 2,
    label + ": missing structured ingredients");
  assert.ok(Array.isArray(data.recipeInstructions) && data.recipeInstructions.length >= 3,
    label + ": missing structured instructions");
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  assert.ok(h1?.trim(), label + ": missing recipe heading");
  const ingredients = html.match(/<ul class="ingredient-list">([\s\S]*?)<\/ul>/i)?.[1];
  assert.ok(ingredients?.trim(), label + ": missing visible ingredient list");
  return { h1, ingredients, data };
};
// https://mimesniff.spec.whatwg.org/#javascript-mime-type
const javascriptMime = /^(?:application\/(?:x-)?(?:ecmascript|javascript)|text\/(?:(?:x-)?(?:ecmascript|javascript)|javascript1\.[0-5]|jscript|livescript))$/;
const noIndex = (value: string) => /\b(?:noindex|none)\b/i.test(value);
const digest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const alternates = (html: string) => tags(html, "link")
  .filter(tag => tag.rel === "alternate" && tag.hreflang)
  .map(({ hreflang, href }) => [hreflang, href]).sort();

function moduleEntry(html: string, origin: string, route: string, source: "live" | "artifact") {
  const pageUrl = origin + route;
  const declaredBase = tags(html, "base").find(tag => tag.href !== undefined)?.href;
  const baseUrl = URL.parse(declaredBase ?? pageUrl, pageUrl) ?? pageUrl;
  const entries: { url: URL; bootstrap?: { content: string; media: string; waitForPaint: string } }[] = [];
  const label = `${route} ${source} module entry`;
  for (const { attributes, content } of activeScripts(html)) {
    const { type, src, "data-entry": deferred } = attributes;
    if (type?.toLowerCase() !== "module") continue;
    // The image-priority bootstrap in prerender.ts defers loading the same Vite entry.
    const imports = src === undefined
      ? [...content.matchAll(/const importEntry = \(\) => \{ void import\("([^"]+)"\); \};/g)]
      : [];
    assert.ok(imports.length <= 1, label + ": ambiguous inline module");
    if (deferred !== undefined) {
      assert.ok(src === undefined && !imports.length && /^\/assets\/index-[\w-]+\.js$/.test(deferred)
        && content.includes("const importEntry = () => { void import(entry); };"), label + ": invalid deferred entry");
    }
    const entry = src ?? deferred ?? imports[0]?.[1];
    if (!entry?.trim()) continue;
    const url = URL.parse(entry, baseUrl);
    assert.ok(url, label + ": invalid URL " + entry);
    if (url.origin === origin) {
      const bootstrap = deferred === undefined && !imports.length ? undefined
        : { content, media: attributes["data-media"], waitForPaint: attributes["data-wait-for-paint"] };
      entries.push({ url, bootstrap });
    }
  }
  assert.equal(entries.length, 1, label + ": expected one first-party module entry");
  const [{ url, bootstrap }] = entries;
  assert.match(url.pathname, /^\/assets\/[\w.-]+\.js$/, label + ": expected a generated JavaScript asset");
  assert.equal(url.href, origin + url.pathname, label + ": expected a plain asset URL");
  return { path: url.pathname, bootstrap };
}

export async function verifyProductionRelease(
  expectedSha: string,
  origin: string,
  dist: string,
  request = fetch,
  { previousSha, delay = wait }: { previousSha?: string; delay?: (ms: number) => Promise<void> } = {},
) {
  assert.match(expectedSha, commitSha, "Expected a full commit SHA");
  if (previousSha !== undefined) assert.match(previousSha, commitSha, "Expected a full previous commit SHA");
  assert.equal(origin, production, "Expected the Recipavo production origin");
  const artifact = (file: string) => readFile(path.join(dist, file.replace(/^\//, "")));
  const headers = (await artifact("_headers")).toString("utf8");
  assert.deepEqual([...headers.matchAll(/^\s*X-Recipavo-Commit:[ \t]*(\S+)\s*$/gmi)].map(match => match[1]),
    [expectedSha], "Artifact revision stamp differs from expected SHA");
  const summaries: { route: string; revision: string | null; cachedMetadata?: true }[] = [];
  const get = (route: string) => request(origin + route, {
    redirect: "manual", signal: AbortSignal.timeout(15_000),
  });
  // Share the retry budget across every HTML route in this verification.
  let retriesLeft = revisionRetries;
  const checkHtml = async (route: string, status: number) => {
    let response = await get(route);
    while (previousSha && previousSha !== expectedSha && retriesLeft > 0 &&
      response.status === status && response.headers.get(revisionHeader) === previousSha) {
      await response.body?.cancel();
      retriesLeft -= 1;
      console.warn(`${route}: still serving ${previousSha}; waiting for ${expectedSha} (${retriesLeft} retries left after this one)`);
      await delay(revisionRetryDelayMs);
      response = await get(route);
    }
    assert.equal(response.status, status, route);
    assert.equal(response.headers.get(revisionHeader), expectedSha, route + " revision");
    assert.match(response.headers.get("content-type") ?? "", /text\/html/i, route);
    if (status === 200) {
      assert.ok(!noIndex(response.headers.get("x-robots-tag") ?? ""), route + " header indexing policy");
      for (const [name, expected] of Object.entries(publicSecurityHeaders)) {
        assert.equal(response.headers.get(name), expected, `${route} ${name}`);
      }
    }
    summaries.push({ route, revision: expectedSha });
    return response.text();
  };
  const checkFile = async (route: string, expected: Buffer, requireJavaScript = false) => {
    const checkMime = (response: Response, label: string) => {
      if (!requireJavaScript) return;
      const header = response.headers.get("content-type") ?? "";
      assert.match(header.split(";", 1)[0].trim().toLowerCase(), javascriptMime,
        `${label} Content-Type: expected JavaScript, received ${header || "(missing)"}`);
    };
    const expectedDigest = digest(expected);
    const response = await get(route);
    assert.equal(response.status, 200, route);
    checkMime(response, route);
    const revision = response.headers.get(revisionHeader);
    assert.equal(digest(new Uint8Array(await response.arrayBuffer())), expectedDigest, route + " content");
    if (revision === expectedSha) {
      summaries.push({ route, revision });
      return;
    }
    const fresh = await get(route + "?recipavo_revision=" + expectedSha);
    assert.equal(fresh.status, 200, route + " revision probe");
    checkMime(fresh, route + " revision probe");
    assert.equal(fresh.headers.get(revisionHeader), expectedSha, route + " revision probe");
    assert.equal(digest(new Uint8Array(await fresh.arrayBuffer())), expectedDigest, route + " revision probe content");
    summaries.push({ route, revision, cachedMetadata: true });
  };

  const entries = new Set<string>();
  for (const [lang, route] of samples) {
    const html = await checkHtml(route, 200);
    const localHtml = (await artifact(route + "index.html")).toString("utf8");
    assert.ok(tags(html, "h1").length === 1 && html.includes('<div id="root">'), route + " prerendered page");
    if (issue404RecipeRoutes.has(route)) {
      // An HTML 200 with the correct revision is insufficient if recipe
      // ingredients, full preparation or nutrition differ from the artifact.
      const expected = recipeSnapshot(localHtml, route, "artifact");
      const live = recipeSnapshot(html, route, "live");
      assert.equal(live.h1, expected.h1, route + " live recipe heading differs from artifact");
      assert.equal(live.ingredients, expected.ingredients,
        route + " live ingredient list differs from artifact");
      assert.deepEqual(live.data, expected.data,
        route + " live Recipe JSON-LD (ingredients/steps/nutrition) differs from artifact");
    }
    if (route === recipeLibraryPagePath("fi", 2)) {
      const cards = tags(html, "article").filter(tag => tag.class === "recipe-card").length;
      assert.ok(cards > 0 && cards <= recipeLibraryPageSize, route + " prerendered library cards");
    }
    assert.deepEqual(tags(html, "html").map(tag => tag.lang), [lang], route + " language");
    assert.deepEqual(tags(html, "link").filter(tag => tag.rel === "canonical").map(tag => tag.href),
      [origin + route], route + " canonical");
    const expectedAlternates = alternates(localHtml);
    assert.ok(expectedAlternates.length > 0 && expectedAlternates.every(([, href]) =>
      href.startsWith(origin + "/")), route + " artifact alternates");
    assert.deepEqual(alternates(html), expectedAlternates, route + " hreflang");
    assert.ok(!tags(html, "meta").some(tag => /^(robots|googlebot)$/i.test(tag.name ?? "") &&
      noIndex(tag.content ?? "")), route + " must be indexable");
    const expectedEntry = moduleEntry(localHtml, origin, route, "artifact");
    const liveEntry = moduleEntry(html, origin, route, "live");
    assert.deepEqual(liveEntry, expectedEntry, route + " live module entry differs from artifact");
    entries.add(liveEntry.path);
  }
  assert.deepEqual(inspectNotFound(await checkHtml(notFound, 404)), []);

  const robots = await artifact("/robots.txt");
  const sitemap = await artifact("/sitemap.xml");
  assert.match(robots.toString(), /^Sitemap:\s+https:\/\/www\.recipavo\.com\/sitemap\.xml\s*$/m);
  for (const [, route] of samples) {
    for (const crawler of ["*", "googlebot"]) assert.ok(!blockedByRobots(robots.toString(), route, crawler), route);
    assert.ok(sitemap.toString().includes(`<loc>${origin}${route}</loc>`), route + " sitemap");
  }
  await checkFile("/robots.txt", robots);
  await checkFile("/sitemap.xml", sitemap);
  for (const entry of entries) await checkFile(entry, await artifact(entry), true);
  return { expectedSha, origin, summaries };
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const [, , sha, origin, dist, ...extra] = process.argv;
  if (!sha || !origin || !dist || extra.length) {
    throw new Error("Usage: npm run verify:production -- <commit-sha> https://www.recipavo.com <stamped-dist-directory>");
  }
  const previousSha = process.env.RECIPAVO_PREVIOUS_LIVE_SHA || undefined;
  console.log(JSON.stringify(await verifyProductionRelease(sha, origin, dist, fetch, { previousSha }), null, 2));
}
