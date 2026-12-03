// Append local QA evidence to the same npm build that produced the site.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const corpusFile = "data/recipe-book-corpus.json";
const appExtensions = new Set([".html", ".js", ".mjs", ".css"]);
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");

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

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) &&
    process.env.VITE_RECIPAVO_BOOK_LOCAL_TEST === "true") {
  const site = fileURLToPath(new URL("../", import.meta.url));
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: site, encoding: "utf8" }).trim();
  if (process.env.npm_lifecycle_event !== "build" || process.env.RECIPAVO_BOOK_RELEASE_SHA !== head) {
    throw new Error("Local QA evidence must be recorded by npm run build on the pinned checkout");
  }
  await writeLocalQaBuildEvidence(path.join(site, "dist"), head);
}
