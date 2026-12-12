// Read-only evidence check. Does not authorize a merge, bypass review, or change GitHub settings.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
const repo = "ozirix-dev/Reseptit";
const apiBase = "repos/ozirix-dev/Reseptit";
const shaPattern = /^[0-9a-f]{40}$/;
const marker = "RECIPE_CI_REVISION_V1";
const fail = message=>{throw new Error(message)};
export function parseEvidence(log) {
  const clean=log.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,"");
  const lines=clean.split(/\r?\n/).map(line=>line.replace(/^\d{4}-\d\d-\d\dT\S+ /,"")).filter(line=>line.startsWith(marker+" "));
  if(lines.length!==1) fail("Expected exactly one CI revision evidence record");
  const match=lines[0].match(/^RECIPE_CI_REVISION_V1 base=([0-9a-f]{40}) head=([0-9a-f]{40}) tested=([0-9a-f]{40}) tree=([0-9a-f]{40})$/);
  if(!match) fail("Malformed CI revision evidence");
  return {base:match[1],head:match[2],tested:match[3],tree:match[4]};
}
// Bind the record to the selector's runner step, not merely the successful build.
export function parseBuildEvidence(log) {
  const clean=log.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g,"");
  const lines=clean.split(/\r?\n/).map(line=>line.replace(/^\d{4}-\d\d-\d\dT\S+ /,""));
  const heading="##[group]Run bash .github/scripts/select-recipe-ci-revision.sh";
  const starts=lines.flatMap((line,index)=>line===heading?[index]:[]);
  if(starts.length!==1) fail("Expected exactly one revision selector step");
  const start=starts[0];
  const end=lines.findIndex((line,index)=>index>start&&line.startsWith("##[group]Run "));
  if(end<0) fail("Missing revision selector step boundary");
  const records=lines.flatMap((line,index)=>line.startsWith(marker+" ")?[index]:[]);
  if(records.length!==1) fail("Expected exactly one CI revision evidence record");
  if(records[0]<=start||records[0]>=end) fail("CI revision evidence is outside the revision selector step");
  return parseEvidence(lines[records[0]]);
}

async function livePair(api,number) {
  const pr=await api(`${apiBase}/pulls/${number}`);
  const ref=await api(`${apiBase}/git/ref/heads/main`);
  const head=pr.head?.sha,base=ref.object?.sha,candidate=pr.merge_commit_sha;
  if(pr.number!==number||pr.state!=="open"||pr.base?.repo?.full_name!==repo||pr.base.ref!=="main"||pr.head?.repo?.full_name!==repo) fail("Expected an open same-repository PR targeting main");
  if(![head,base,candidate].every(s=>typeof s==="string"&&shaPattern.test(s))||pr.base.sha!==base||pr.mergeable!==true) fail("Current PR merge candidate is unavailable or stale");
  const commit=await api(`${apiBase}/git/commits/${candidate}`);
  const parents=commit.parents?.map(p=>p.sha);
  if(commit.sha!==candidate||!parents||parents.length!==2||parents[0]!==base||parents[1]!==head||!shaPattern.test(commit.tree?.sha??"")) fail("Current merge candidate has unexpected parents or tree");
  return {base,head,candidate,tree:commit.tree.sha,draft:pr.draft};
}
function runAttempt(run,number,runId,head) {
  if(run.id!==runId||run.repository?.full_name!==repo||run.head_repository?.full_name!==repo||run.path!==".github/workflows/pages.yml"||run.event!=="pull_request"||run.head_sha!==head||run.status!=="completed"||run.conclusion!=="success"||!Number.isSafeInteger(run.run_attempt)||run.run_attempt<1) fail("Expected a successful Recipe site PR run for the current HEAD");
  if(!run.pull_requests?.some(pr=>pr.number===number&&pr.head?.sha===head&&pr.base?.ref==="main"&&pr.base?.repo?.url===`https://api.github.com/${apiBase}`&&pr.head?.repo?.url===`https://api.github.com/${apiBase}`)) fail("CI run has no exact association with this PR");
  return run.run_attempt;
}
export async function verifyPrCi(api,readLog,number,runId) {
  if(![number,runId].every(n=>Number.isSafeInteger(n)&&n>0)) fail("Use positive numeric PR and run IDs");
  const before=await livePair(api,number);
  const runPath=`${apiBase}/actions/runs/${runId}`;
  const attempt=runAttempt(await api(runPath),number,runId,before.head);
  const data=await api(`${runPath}/attempts/${attempt}/jobs?per_page=100`);
  if(!Array.isArray(data.jobs)||data.total_count!==data.jobs.length) fail("Incomplete CI job list");
  const builds=data.jobs.filter(j=>j.name==="build");
  if(builds.length!==1) fail("Expected exactly one Recipe site build job");
  const job=builds[0];
  if(!Number.isSafeInteger(job.id)||job.id<1||job.run_id!==runId||job.run_attempt!==attempt||job.head_sha!==before.head||job.status!=="completed"||job.conclusion!=="success"||!job.steps?.some(s=>s.name==="Verify the tested revision"&&s.status==="completed"&&s.conclusion==="success")) fail("Expected successful build and revision selection in the selected attempt");
  const evidence=parseBuildEvidence(await readLog(job.id));
  if(evidence.base!==before.base||evidence.head!==before.head||evidence.tree!==before.tree) fail("CI tested base, HEAD or tree differs from the current merge candidate");
  // A fresh locally-created test merge can have a different commit SHA but the same ordered parents and tree.
  const after=await livePair(api,number);
  if(JSON.stringify(after)!==JSON.stringify(before)||runAttempt(await api(runPath),number,runId,after.head)!==attempt) fail("PR, main or CI attempt changed during verification");
  return {pr:number,run:runId,attempt,job:job.id,...after,tested:evidence.tested,scope:"CI combination evidence only; not review, merge or release authorization"};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    if (args.length !== 2 || !args.every(x => /^[1-9][0-9]*$/.test(x))) fail("Usage: node .github/scripts/verify-pr-ci.mjs PR RUN");
    const get = path => execFileSync("gh", ["api", "--method", "GET", path], {
      encoding: "utf8", timeout: 90000, maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"],
    });
    const result = await verifyPrCi(path => JSON.parse(get(path)),
      id => get(apiBase + "/actions/jobs/" + id + "/logs"), Number(args[0]), Number(args[1]));
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    // Do not dump subprocess errors, response bodies or credentials.
    console.error("CI evidence preflight blocked:", error?.status !== undefined ? "GitHub API read failed" : error.message);
    process.exitCode = 1;
  }
}
