// Append local QA evidence to the same npm build that produced the site.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const corpusFile = "data/recipe-book-corpus.json";
const appExtensions = new Set([".html", ".js", ".mjs", ".css"]);
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

export function assertLocalQaBuildCheckout(directory, head) {
  function git(cwd, args) {
    return execFileSync("git", ["--no-optional-locks", ...args], { cwd, encoding: "utf8" });
  }
  const repo = git(directory, ["rev-parse", "--show-toplevel"]).trim();
  if (!/^[a-f0-9]{40}$/.test(head ?? "") || git(repo, ["rev-parse", "HEAD"]).trim() !== head) {
    throw new Error("Local QA build checkout HEAD does not match");
  }
  const status = git(repo, ["status", "--porcelain=v1", "--untracked-files=all", "-z", "--", ".",
    ":(exclude,glob)qa-results/pages-runtime-*.json",
    ":(exclude,glob)qa-results/editorial-*.json",
    ":(exclude,glob)qa-results/pagination-*.json"]);
  const index = git(repo, ["ls-files", "-v", "-z"]);
  if (status || index.split("\0").some(entry => /^[a-zS] /.test(entry))) {
    throw new Error("Local QA build requires a clean checkout with visible source files");
  }
}

export async function writeLocalQaBuildEvidence(dist, head) {
  if (!/^[a-f0-9]{40}$/.test(head)) throw new Error("Local QA build HEAD is invalid");
  const corpus = await readFile(path.join(dist, corpusFile));
  if (JSON.parse(corpus.toString("utf8")).revision !== head) {
    throw new Error("Local QA build corpus does not match HEAD");
  }

  const files = { [corpusFile]: sha256(corpus) };
  async function visit(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await visit(file);
      else if (entry.isFile() && appExtensions.has(path.extname(entry.name))) {
        const name = path.relative(dist, file).split(path.sep).join("/");
        files[name] = sha256(await readFile(file));
      }
    }
  }
  await visit(dist);
  if (!files["index.html"] || !Object.keys(files).some(name => /\.(?:m?js)$/.test(name))) {
    throw new Error("Local QA build is missing the compiled app");
  }

  const evidenceFile = path.resolve(dist) + ".recipavo-qa-build.json";
  await writeFile(evidenceFile, JSON.stringify({ schemaVersion: 1, head, files }) + "\n");
  return evidenceFile;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { VITE_RECIPAVO_BOOK_LOCAL_TEST: local, VITE_RECIPAVO_BOOK_ENABLED: book,
    RECIPAVO_BOOK_RELEASE_SHA: head, npm_lifecycle_event: event, npm_execpath: npm } = process.env;
  if (event !== "build:qa" || local !== "true" || book !== "true" || !npm) {
    throw new Error("Run npm run build:qa with the local recipe book settings");
  }
  const site = fileURLToPath(new URL("../", import.meta.url));
  assertLocalQaBuildCheckout(site, head);
  const dist = path.join(site, "dist");
  // A failed build must not leave the previous proof usable.
  await writeFile(dist + ".recipavo-qa-build.json", "{}\n");
  const result = spawnSync(process.execPath, [npm, "run", "build"], { cwd: site, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("Local QA site build failed");
  assertLocalQaBuildCheckout(site, head);
  await writeLocalQaBuildEvidence(dist, head);
}
