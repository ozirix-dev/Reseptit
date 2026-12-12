import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { parseEvidence, parseBuildEvidence, verifyPrCi } from "./verify-pr-ci.mjs";
import { fileURLToPath } from "node:url";

const selector = fileURLToPath(new URL("./select-recipe-ci-revision.sh", import.meta.url));
const bash = process.env.RECIPE_TEST_BASH || "bash";
const shellPath = (path) => path.replaceAll("\\", "/");

function git(cwd, ...args) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function fixture(t, { conflict = false, workflowChanged = false } = {}) {
  const tempParent = resolve(tmpdir());
  const temp = mkdtempSync(join(tempParent, "recipe-ci-revision-"));
  assert.equal(dirname(temp), tempParent);
  t.after(() => rmSync(temp, { recursive: true, force: true }));

  const origin = join(temp, "origin.git");
  const workspace = join(temp, "runner");
  git(temp, "init", "--bare", origin);
  git(temp, "init", "--initial-branch=main", workspace);
  git(workspace, "config", "user.name", "CI revision fixture");
  git(workspace, "config", "user.email", "ci-revision@example.invalid");
  git(workspace, "remote", "add", "origin", origin);

  function addCommit(name) {
    writeFileSync(join(workspace, name), name + "\n");
    git(workspace, "add", "--", name);
    git(workspace, "commit", "-m", name);
    return git(workspace, "rev-parse", "HEAD");
  }

  if (workflowChanged) {
    const dir = join(workspace, ".github", "workflows");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "pages.yml"), "original\n");
    git(workspace, "add", "--", ".github/workflows/pages.yml");
  }
  const base = addCommit("original-base");
  git(workspace, "switch", "-c", "feature");
  if (conflict) {
    writeFileSync(join(workspace, "original-base"), "feature\n");
    git(workspace, "add", "--", "original-base");
  }
  const head = addCommit("feature-change");
  git(workspace, "switch", "main");
  if (conflict) {
    writeFileSync(join(workspace, "original-base"), "main\n");
    git(workspace, "add", "--", "original-base");
  }
  if (workflowChanged) {
    writeFileSync(join(workspace, ".github", "workflows", "pages.yml"), "updated\n");
    git(workspace, "add", "--", ".github/workflows/pages.yml");
  }
  const nextBase = addCommit("concurrent-main-change");
  const freshTree = conflict ? "" : git(workspace, "merge-tree", "--write-tree", nextBase, head);

  git(workspace, "switch", "--detach", base);
  git(workspace, "merge", "--no-ff", "--no-edit", head);
  const eventMerge = git(workspace, "rev-parse", "HEAD");
  git(workspace, "push", "origin", base + ":refs/heads/main");

  const output = join(temp, "output");
  const summary = join(temp, "summary");
  function run({ event = "pull_request", baseMoves = false, prHead = head } = {}) {
    if (baseMoves) git(workspace, "push", "origin", nextBase + ":refs/heads/main");
    return spawnSync(bash, [shellPath(selector)], {
      cwd: workspace,
      encoding: "utf8",
      env: {
        ...process.env,
        GITHUB_EVENT_NAME: event,
        PR_BASE_REF: "main",
        PR_BASE_SNAPSHOT: base,
        PR_HEAD: prHead,
        EVENT_SHA: eventMerge,
        GITHUB_OUTPUT: shellPath(output),
        GITHUB_STEP_SUMMARY: shellPath(summary),
      },
    });
  }

  return {
    base, eventMerge, freshTree, head, nextBase, run,
    checkedOut: () => git(workspace, "rev-parse", "HEAD"),
    commitInfo: () => git(workspace, "show", "-s", "--format=%P %T", "HEAD"),
    result: () => readFileSync(output, "utf8"),
    report: () => readFileSync(summary, "utf8"),
  };
}

test("keeps the event merge when its base still matches", (t) => {
  const f = fixture(t);
  const r = f.run();
  assert.equal(r.status, 0, r.stderr);
  assert.equal(f.checkedOut(), f.eventMerge);
  assert.equal(parseEvidence(r.stdout).base, f.base);
  assert.equal(parseEvidence(r.stdout).tested, f.eventMerge);
  assert.equal(f.result(), "pr_base=" + f.base + "\ntested_sha=" + f.eventMerge + "\n");
});

test("rebuilds the test merge against current main without changing the PR head", (t) => {
  const f = fixture(t);
  const r = f.run({ baseMoves: true });
  assert.equal(r.status, 0, r.stderr);
  assert.notEqual(f.checkedOut(), f.eventMerge);
  assert.equal(f.commitInfo(), [f.nextBase, f.head, f.freshTree].join(" "));
  assert.ok(f.report().split("\n").includes("Tested tree: " + f.freshTree));
  assert.deepEqual(parseEvidence(r.stdout), { base: f.nextBase, head: f.head, tested: f.checkedOut(), tree: f.freshTree });
  assert.equal(f.result(), "pr_base=" + f.nextBase + "\ntested_sha=" + f.checkedOut() + "\n");
});

test("fails closed if the current base conflicts with the PR head", (t) => {
  const f = fixture(t, { conflict: true });
  const r = f.run({ baseMoves: true });
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /Cannot merge the pinned PR head/);
  assert.equal(f.checkedOut(), f.eventMerge);
});

test("fails closed if the workflow changed on the current base", (t) => {
  const f = fixture(t, { workflowChanged: true });
  const r = f.run({ baseMoves: true });
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /workflow changed between the event and fresh test merge/);
  assert.equal(f.checkedOut(), f.eventMerge);
});

test("rejects an event merge paired with the wrong PR head", (t) => {
  const f = fixture(t);
  const r = f.run({ prHead: f.base });
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stderr, /not the expected two-parent PR merge/);
});

test("keeps the exact event checkout for non-PR builds", (t) => {
  const f = fixture(t);
  const r = f.run({ event: "push" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(f.checkedOut(), f.eventMerge);
  assert.equal(f.result(), "pr_base=\ntested_sha=" + f.eventMerge + "\n");
});

function evidenceFixture(options={}) {
  const B="a".repeat(40),H="b".repeat(40),T="c".repeat(40),M="d".repeat(40),S="e".repeat(40),N="f".repeat(40);
  let prReads=0,runReads=0;
  const pr={number:1,state:"open",draft:false,head:{sha:H,repo:{full_name:"ozirix-dev/Reseptit"}},base:{ref:"main",sha:B,repo:{full_name:"ozirix-dev/Reseptit"}},mergeable:true,merge_commit_sha:M};
  const run={id:2,repository:{full_name:"ozirix-dev/Reseptit"},head_repository:{full_name:"ozirix-dev/Reseptit"},path:".github/workflows/pages.yml",event:"pull_request",head_sha:H,status:"completed",conclusion:"success",run_attempt:1,pull_requests:[{number:1,head:{sha:H,repo:{url:"https://api.github.com/repos/ozirix-dev/Reseptit"}},base:{ref:"main",repo:{url:"https://api.github.com/repos/ozirix-dev/Reseptit"}}}]};
  const job={id:3,name:"build",run_id:2,run_attempt:1,head_sha:H,status:"completed",conclusion:"success",steps:[{name:"Verify the tested revision",status:"completed",conclusion:"success"}]};
  const api=path=>{
    if(path.endsWith("/pulls/1")){prReads++;return {...pr,...(options.pr??{}),...(options.moves&&prReads>1?{base:{...pr.base,sha:N},merge_commit_sha:S}:{})};}
    if(path.endsWith("/git/ref/heads/main")) return {object:{sha:options.moves&&prReads>1?N:B}};
    if(path.endsWith("/git/commits/"+M)) return {sha:M,parents:[{sha:B},{sha:H}],tree:{sha:T},...(options.commit??{})};
    if(path.endsWith("/git/commits/"+S)) return {sha:S,parents:[{sha:N},{sha:H}],tree:{sha:T}};
    if(path.endsWith("/actions/runs/2")){runReads++;return {...run,...(options.run??{}),...(options.rerun&&runReads>1?{run_attempt:2}:{})};}
    if(path.endsWith("/attempts/1/jobs?per_page=100"))return {total_count:1,jobs:[{...job,...(options.job??{})}]};
    throw new Error("Unexpected fixture API path "+path);
  };
  const record=`RECIPE_CI_REVISION_V1 base=${options.testedBase??B} head=${options.testedHead??H} tested=${S} tree=${options.testedTree??T}`;
  const log=options.log===undefined?buildEvidenceLog(record):buildEvidenceLog(options.log);
  return {api,readLog:()=>log,record,B,H,T,M,S,N};
}

const preflightCases = [
  ["accepts stale PR base metadata when live main and merge parents match", {pr:{base:{ref:"main",sha:"f".repeat(40),repo:{full_name:"ozirix-dev/Reseptit"}}}}, ""],
  [
    "accepts a fresh local test commit with the same base, HEAD and tree",
    {},
    ""
  ],
  [
    "rejects a stale base",
    {
      "testedBase": "ffffffffffffffffffffffffffffffffffffffff"
    },
    "differs"
  ],
  [
    "rejects a wrong tested head",
    {
      "testedHead": "ffffffffffffffffffffffffffffffffffffffff"
    },
    "differs"
  ],
  [
    "rejects a wrong tested tree",
    {
      "testedTree": "ffffffffffffffffffffffffffffffffffffffff"
    },
    "differs"
  ],
  [
    "rejects missing evidence",
    {
      "log": "no evidence"
    },
    "exactly one"
  ],
  [
    "rejects malformed evidence",
    {
      "log": "RECIPE_CI_REVISION_V1 base=bad"
    },
    "Malformed"
  ],
  [
    "rejects a failing run",
    {
      "run": {
        "conclusion": "failure"
      }
    },
    "successful Recipe site"
  ],
  [
    "rejects another PR association",
    {
      "run": {
        "pull_requests": []
      }
    },
    "association"
  ],
  [
    "rejects another workflow",
    {
      "run": {
        "path": ".github/workflows/other.yml"
      }
    },
    "successful Recipe site"
  ],
  [
    "rejects a failed build",
    {
      "job": {
        "conclusion": "failure"
      }
    },
    "successful build"
  ],
  [
    "rejects incorrect merge parents",
    {
      "commit": {
        "parents": [
          {
            "sha": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
          },
          {
            "sha": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
          }
        ]
      }
    },
    "unexpected parents"
  ],
  [
    "rejects a base change after CI evidence was read",
    {
      "moves": true
    },
    "changed during verification"
  ],
  [
    "rejects a new CI attempt after reading evidence",
    {
      "rerun": true
    },
    "changed during verification"
  ]
];
for (const [name, options, expected] of preflightCases) {
  test("merge evidence preflight: " + name, async () => {
    const f = evidenceFixture(options);
    if (expected) await assert.rejects(verifyPrCi(f.api, f.readLog, 1, 2), new RegExp(expected));
    else {
      const result = await verifyPrCi(f.api, f.readLog, 1, 2);
      assert.equal(result.tested, f.S);
      assert.equal(result.tree, f.T);
      assert.equal(result.candidate, f.M);
    }
  });
}
test("merge evidence preflight rejects duplicate records", () => {
  const f = evidenceFixture();
  assert.throws(() => parseEvidence(f.record + "\n" + f.record), /exactly one/);
});

function buildEvidenceLog(record) {
  return [
    "2026-12-12T10:00:00.0000000Z ##[group]Run bash .github/scripts/select-recipe-ci-revision.sh",
    "2026-12-12T10:00:00.0100000Z ##[endgroup]",
    "2026-12-12T10:00:00.1234567Z " + record,
    "2026-12-12T10:00:01.0000000Z ##[group]Run actions/setup-node@v7.2.0",
    "",
  ].join("\n");
}

test("merge evidence preflight accepts the selector step in a real-shaped Actions log", async () => {
  const f = evidenceFixture();
  assert.equal(parseBuildEvidence(buildEvidenceLog(f.record)).tree, f.T);
  assert.equal((await verifyPrCi(f.api, f.readLog, 1, 2)).tree, f.T);
});

test("merge evidence preflight rejects a marker only in a later step", async () => {
  const f = evidenceFixture();
  const log = buildEvidenceLog("").trimEnd() + "\n" + f.record + "\n";
  await assert.rejects(verifyPrCi(f.api, () => log, 1, 2), /outside the revision selector step/);
});

test("merge evidence preflight rejects duplicate selector headings", async () => {
  const f = evidenceFixture();
  const log = buildEvidenceLog(f.record) + "##[group]Run bash .github/scripts/select-recipe-ci-revision.sh\n";
  await assert.rejects(verifyPrCi(f.api, () => log, 1, 2), /exactly one revision selector step/);
});

test("merge evidence preflight rejects a duplicate record in another step", async () => {
  const f = evidenceFixture();
  await assert.rejects(verifyPrCi(f.api, () => buildEvidenceLog(f.record) + f.record + "\n", 1, 2), /exactly one CI revision evidence record/);
});

test("merge evidence preflight rejects missing next step boundary", () => {
  const f = evidenceFixture();
  assert.throws(() => parseBuildEvidence("##[group]Run bash .github/scripts/select-recipe-ci-revision.sh\n" + f.record), /Missing revision selector step boundary/);
});
