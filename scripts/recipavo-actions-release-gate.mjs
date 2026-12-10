/** [Chat 1] Fail-closed gates for manually approved Recipavo production releases. */
import { readFile, writeFile, readdir, lstat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import publicSecurityHeaders from './recipavo-public-security-headers.json' with { type: 'json' };

export const REPOSITORY = 'ozirix-dev/Reseptit';
export const ENVIRONMENT = 'recipavo-production';
export const PROJECT = 'recipavo-site';
export const FEEDBACK_PREVIEW_PROJECT = 'recipavo-feedback-preview';
export const CONFIRMATION = 'RELEASE recipavo-site production';
const shaPattern = /^[a-f0-9]{40}$/;
const shaHeader = /^\s*X-Recipavo-Commit:[ \t]*([a-f0-9]{40})\s*$/gim;

export function must(condition,message) {
  if (!condition) throw new Error('HOLD: ' + message);
}
export function assertSha(sha) {
  must(typeof sha === 'string' && shaPattern.test(sha), 'A full lowercase 40-character Git SHA is required');
  return sha;
}
export function assertDispatch({repository,ref,workflowSha,inputSha,confirmation}) {
  assertSha(inputSha);
  must(repository === REPOSITORY, 'Incorrect GitHub repository');
  must(ref === 'refs/heads/main', 'Workflow must be dispatched on main');
  must(workflowSha === inputSha, 'Dispatch commit differs from approved SHA');
  must(confirmation === CONFIRMATION, 'Explicit release confirmation missing');
}
export function assertEnvironment(config, branchPolicies) {
  must(config && config.name === ENVIRONMENT, 'Expected existing GitHub production environment');
  const rules = config.protection_rules;
  must(Array.isArray(rules), 'Production protection rules unavailable');
  const reviewerRules = rules.filter(rule => rule.type === 'required_reviewers');
  must(reviewerRules.length === 1 && Array.isArray(reviewerRules[0].reviewers) &&
       reviewerRules[0].reviewers.some(({type, reviewer}) =>
         (type === 'User' || type === 'Team') && Number.isInteger(reviewer?.id) && reviewer.id > 0),
    'Production environment must enforce approval by a configured GitHub reviewer');
  must(config.can_admins_bypass === false,
    'Administrators must not be allowed to bypass production protection rules');
  must(config.deployment_branch_policy?.custom_branch_policies === true &&
       config.deployment_branch_policy?.protected_branches === false,
    'Production environment must restrict deployment to a selected branch');
  must(branchPolicies?.total_count === 1 && Array.isArray(branchPolicies.branch_policies) &&
       branchPolicies.branch_policies.length === 1 &&
       branchPolicies.branch_policies[0]?.name === 'main',
    'Only the exact main branch may deploy to production');
  return {reviewerRequired:true,branch:'main',adminBypass:false};
}
export function assertCiRuns(payload,inputSha) {
  const runs = payload?.workflow_runs;
  must(Array.isArray(runs), 'GitHub Recipe site CI runs are unavailable');
  const candidates = runs.filter(run =>
    run.head_sha === inputSha && run.head_branch === 'main' &&
    (run.event === 'push' || run.event === 'workflow_dispatch')
  ).sort((a,b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  must(candidates.length > 0, 'No Recipe site main CI for this exact SHA');
  const latest = candidates[0];
  must(latest.status === 'completed' && latest.conclusion === 'success',
    'Latest Recipe site main CI for this SHA must complete successfully');
  return latest.id;
}
export function feedbackReleaseConfig({sha, env}) {
  const mode = env.RELEASE_FEEDBACK_MODE ?? 'off';
  must(mode === 'off' || mode === 'on', 'Invalid feedback release mode');
  if (mode === 'off') return {mode};
  assertSha(sha);
  must(env.FEEDBACK_APPROVED_SHA === sha, 'Feedback approval must match this exact release SHA');
  must(/^[A-Za-z0-9_-]{10,100}$/.test(env.FEEDBACK_PUBLIC_SITE_KEY ?? ''),
    'Approved Turnstile public site key is missing or invalid');
  const databaseId = env.FEEDBACK_PRODUCTION_DB_ID;
  must(isDatabaseId(databaseId), 'Approved feedback production D1 ID is missing or invalid');
  const previewId = env.FEEDBACK_PREVIEW_DB_ID;
  must(isDatabaseId(previewId) && previewId !== databaseId,
    'Approved preview feedback D1 ID must be valid and separate from production');
  return {mode,databaseId,previewId};
}
const bookOrigin = 'https://www.recipavo.com';
const bookCorpus = 'data/recipe-book-corpus.json';
const bookTrigger = /class=["'][^"']*\brecipe-book-trigger\b/;

export function bookReleaseConfig({sha, env}) {
  assertSha(sha);
  const mode = env.RELEASE_BOOK_MODE ?? 'off';
  must(mode === 'off' || mode === 'on', 'Invalid recipe book release mode');
  if (mode === 'off') return {mode,sha};
  must(env.BOOK_APPROVED_RELEASE === `on:${sha}`,
    'Recipe book activation must be approved for this exact mode and SHA');
  const publicKey = env.BOOK_PUBLIC_KEY;
  must(/^sb_publishable_[A-Za-z0-9_-]+$/.test(publicKey ?? ''),
    'Approved recipe book publishable key is missing or invalid');
  return {mode,sha,publicKey};
}

export function assertBookRuntime(vars, book) {
  const plain = (key, value) => vars[key]?.type === 'plain_text' && vars[key].value === value;
  must(!Object.hasOwn(vars,'RECIPAVO_BOOK_LOCAL_SUPABASE_URL'),
    'Recipe book local API is forbidden in production');
  if (book.mode === 'off') {
    must(!Object.hasOwn(vars,'RECIPAVO_BOOK_ENABLED') || plain('RECIPAVO_BOOK_ENABLED','false'),
      'Recipe book runtime must be OFF for an OFF release');
    return;
  }
  must(plain('RECIPAVO_BOOK_ENABLED','true') && plain('RECIPAVO_BOOK_ALLOWED_ORIGIN',bookOrigin),
    'Recipe book runtime must be ON for the canonical origin');
  must(plain('RECIPAVO_BOOK_RELEASE_SHA',book.sha), 'Recipe book runtime SHA differs from the release');
  must(plain('RECIPAVO_BOOK_PUBLISHABLE_KEY',book.publicKey), 'Recipe book runtime publishable key differs from approval');
  must(vars.RECIPAVO_BOOK_SERVICE_KEY?.type === 'secret_text', 'Recipe book service binding must be a secret');
}

const isDatabaseId = id => typeof id === 'string' &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);

export function assertCloudflareProject(payload, feedback={mode:'off'}) {
  must(payload?.success === true && payload.result && typeof payload.result === 'object',
    'Cloudflare project settings could not be authenticated');
  const project = payload.result;
  must(project.name === PROJECT, 'Cloudflare project mismatch');
  must(project.production_branch === 'production', 'Cloudflare production_branch is not production');
  must(project.source == null, 'Cloudflare project is not Direct Upload');
  const production = project.deployment_configs?.production;
  must(production && typeof production === 'object', 'Cloudflare production configuration missing');
  const vars = production.env_vars ?? {};
  must(vars && typeof vars === 'object' && !Array.isArray(vars), 'Invalid Cloudflare production variables');
  const d1 = production.d1_databases ?? {};
  must(d1 && typeof d1 === 'object' && !Array.isArray(d1), 'Invalid production D1 bindings');
  const plain = (key, value) => vars[key]?.type === 'plain_text' && vars[key].value === value;
  if (feedback.mode === 'off') {
    must(!Object.hasOwn(vars,'FEEDBACK_ENABLED') || plain('FEEDBACK_ENABLED','false'),
      'FEEDBACK_ENABLED must be absent or explicitly false for an OFF release');
    must(Object.keys(d1).length === 0 ||
         (Object.keys(d1).length===1 && plain('FEEDBACK_ENABLED','false') && isDatabaseId(d1.FEEDBACK_DB?.id)),
      'A staged feedback D1 binding requires an explicit server-side OFF setting');
  } else {
    must(feedback.mode === 'on' && isDatabaseId(feedback.databaseId), 'Feedback activation proof missing');
    must(plain('FEEDBACK_ENABLED','true') && plain('FEEDBACK_ALLOWED_ORIGIN','https://www.recipavo.com'),
      'Production feedback must be explicitly enabled for the canonical origin');
    must(vars.TURNSTILE_SECRET?.type === 'secret_text', 'Production Turnstile binding must be a secret');
    must(d1.FEEDBACK_DB?.id === feedback.databaseId, 'Production feedback D1 binding does not match approval');
  }
  return {project:PROJECT,productionBranch:'production',feedbackDisabled:feedback.mode==='off'};
}
export function assertFeedbackPreviewProject(payload,{databaseId,previewId}) {
  must(isDatabaseId(previewId) && isDatabaseId(databaseId) && previewId !== databaseId,
    'Feedback preview and production must use different approved databases');
  const project=payload?.result;
  must(payload?.success===true && project?.name===FEEDBACK_PREVIEW_PROJECT &&
       project.production_branch==='preview' && project.source==null,
    'Expected the isolated Direct Upload feedback preview project');
  must(Array.isArray(project.domains) &&
       project.domains.length===1 && project.domains[0]===FEEDBACK_PREVIEW_PROJECT+'.pages.dev',
    'Isolated preview project must have only its Pages domain');
  const preview=project.deployment_configs?.preview;
  must(preview?.d1_databases?.FEEDBACK_DB?.id===previewId,
    'Feedback preview branch binding does not match the approved preview D1');
  const defaults=project.deployment_configs?.production;
  must(defaults?.d1_databases?.FEEDBACK_DB?.id!==databaseId,
    'Default branch of the preview project must not bind the production feedback database');
  must(defaults?.env_vars?.FEEDBACK_ENABLED===undefined ||
       (defaults.env_vars.FEEDBACK_ENABLED.type==='plain_text' && defaults.env_vars.FEEDBACK_ENABLED.value==='false'),
    'Default branch of the preview project must keep feedback OFF');
}
async function apiJson(fetcher,url,headers) {
  let response;
  try { response = await fetcher(url, {headers,redirect:'error',signal:AbortSignal.timeout(20000)}); }
  catch {throw new Error('HOLD: Read-only API request failed');}
  must(response.ok, `Read-only API request returned HTTP ${response.status}`);
  try {return await response.json();}
  catch {throw new Error('HOLD: Read-only API response is not JSON');}
}
export async function githubPreflight({sha,env,fetcher=fetch,verifyEnvironment=true}) {
  assertDispatch({repository:env.GITHUB_REPOSITORY,ref:env.GITHUB_REF,
    workflowSha:env.GITHUB_SHA,inputSha:sha,confirmation:env.RELEASE_CONFIRMATION});
  must(typeof env.GITHUB_TOKEN === 'string' && env.GITHUB_TOKEN.length > 0, 'GitHub Actions read token unavailable');
  const request = p => apiJson(fetcher,
    `${env.GITHUB_API_URL || 'https://api.github.com'}/repos/${REPOSITORY}${p}`, {
      Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept:'application/vnd.github+json',
      'X-GitHub-Api-Version':'2022-11-28'});
  const main = await request('/git/ref/heads/main');
  must(main?.ref === 'refs/heads/main' && main?.object?.sha === sha,
    'GitHub main changed; select the new exact SHA and rerun CI');
  const params = new URLSearchParams({branch:'main',head_sha:sha,per_page:'100'});
  const ciRun = assertCiRuns(await request(`/actions/workflows/pages.yml/runs?${params}`),sha);
  if (verifyEnvironment) {
    const [config, branches] = await Promise.all([
      request(`/environments/${ENVIRONMENT}`),
      request(`/environments/${ENVIRONMENT}/deployment-branch-policies?per_page=100`)
    ]);
    assertEnvironment(config, branches);
  }
  return {sha,ciRun,reviewerRequired:verifyEnvironment};
}
export async function cloudflarePreflight({sha,env,fetcher=fetch,verifyDeployment=false}) {
  const feedback=feedbackReleaseConfig({sha,env});
  const id=env.CLOUDFLARE_ACCOUNT_ID, token=env.CLOUDFLARE_API_TOKEN;
  must(typeof id === 'string' && /^[a-f0-9]{32}$/i.test(id), 'Cloudflare account ID missing/invalid');
  must(typeof token === 'string' && token.length > 0, 'Cloudflare Pages token missing');
  const endpoint = 'https://api.cloudflare.com/client/v4/accounts/' + id + '/pages/projects/';
  const headers = {Authorization:'Bearer '+token,Accept:'application/json'};
  const book=bookReleaseConfig({sha,env});
  const payload=await apiJson(fetcher,endpoint+PROJECT,headers);
  const result=assertCloudflareProject(payload,feedback);
  assertBookRuntime(payload.result.deployment_configs.production.env_vars ?? {},book);
  if (verifyDeployment) {
    const deployed = payload.result.canonical_deployment;
    const commit = deployed?.deployment_trigger?.metadata;
    must(deployed?.project_name===PROJECT && deployed.environment==='production' &&
      deployed.latest_stage?.name==='deploy' && deployed.latest_stage.status==='success' &&
      commit?.branch==='production' && commit.commit_hash===sha,
    'Cloudflare canonical production deployment does not match the exact release');
    const vars = deployed.env_vars;
    must(vars && typeof vars==='object' && !Array.isArray(vars),
      'Cloudflare canonical deployment runtime bindings are unavailable');
    assertBookRuntime(vars,book);
  }
  if (feedback.mode==='on') {
    assertFeedbackPreviewProject(await apiJson(fetcher,endpoint+FEEDBACK_PREVIEW_PROJECT,headers),feedback);
  }
  return {...result,bookEnabled:book.mode==='on'};
}
export async function readLiveRevision({sha,feedbackMode,bookMode,fetcher=fetch}) {
  assertSha(sha);
  let response;
  try { response = await fetcher('https://www.recipavo.com/',{
    redirect:'manual',signal:AbortSignal.timeout(20000)}); }
  catch {throw new Error('HOLD: Live Recipavo site could not be checked');}
  must(response.status === 200, 'Production root did not return HTTP 200');
  const liveSha=response.headers.get('x-recipavo-commit');
  assertSha(liveSha);
  if (liveSha===sha && feedbackMode!==undefined) {
    must(response.headers.get('x-recipavo-feedback-mode')===feedbackMode,
      'Live SHA already exists with a different or unknown feedback mode; select a fresh SHA');
  }
  if (liveSha===sha && bookMode!==undefined) {
    must(response.headers.get('x-recipavo-book-mode')===bookMode,
      'Live SHA already exists with a different or unknown recipe book mode; select a fresh SHA');
  }
  return {sha,liveSha,alreadyLive:liveSha===sha};
}
/** Fail before upload if Wrangler would not discover the required Pages Function. */
export async function verifyPagesFunctions(siteRoot) {
  const site=path.resolve(siteRoot);
  const functions=path.join(site,'functions');
  const api=path.join(functions,'api');
  for(const folder of [functions,api]) {
    let state;
    try { state=await lstat(folder); }
    catch { throw new Error('HOLD: Missing Pages Functions directory: '+path.relative(site,folder)); }
    must(state.isDirectory() && !state.isSymbolicLink(),
      'Pages Functions directory is not a real directory');
  }
  async function readFunction(name) {
    const entry=path.join(api,name);
    let state;
    try { state=await lstat(entry); }
    catch { throw new Error('HOLD: Missing Pages Function: functions/api/'+name); }
    must(state.isFile() && !state.isSymbolicLink(), 'Pages Function source is not a regular file: '+name);
    return readFile(entry,'utf8');
  }
  const source=await readFunction('feedback.ts');
  const book=await readFunction('recipe-book-check.ts');
  let parser;
  try { parser=await import('../site/scripts/verify-pages-function-exports.mjs'); }
  catch { throw new Error('HOLD: Locked Pages Function parser unavailable; install site dependencies'); }
  const feedbackAst=parser.parsePagesFunction('feedback.ts',source);
  const bookAst=parser.parsePagesFunction('recipe-book-check.ts',book);
  must(parser.isMethodNotAllowedGet(parser.exportedPagesHandler(feedbackAst,'onRequestGet',false)),
    'Pages feedback GET must remain a 405 method_not_allowed function');
  // The marker is supplementary; source checks do not prove runtime behavior.
  must(parser.exportedPagesHandler(feedbackAst,'onRequestPost',true) &&
       /FEEDBACK_ENABLED/.test(source),
    'Pages feedback POST feature gate is missing');
  must(parser.exportedPagesHandler(bookAst,'onRequest',true),
    'Pages recipe book onRequest handler is missing');
  return {functionsRoot:'site/functions',feedbackRoute:'GET 405; POST guarded',bookRoute:'onRequest'};
}

export async function verifyBookLive({sha,mode,fetcher=fetch}) {
  must(mode==='on' || mode==='off','Invalid recipe book verification mode');
  const [home,func,corpus] = await Promise.all(['/', '/api/recipe-book-check', '/'+bookCorpus].map(
    pathname=>fetcher(bookOrigin+pathname,{redirect:'manual',signal:AbortSignal.timeout(20000)})));
  must(home.status===200 && home.headers.get('x-recipavo-commit')===sha &&
    home.headers.get('x-recipavo-book-mode')===mode,'Recipe book public home SHA or mode mismatch');
  must(bookTrigger.test(await home.text())===(mode==='on'),'Recipe book public trigger disagrees with release mode');
  must(func.status===(mode==='on' ? 405 : 404) &&
    /application\/json/i.test(func.headers.get('content-type') ?? '') &&
    /(?:^|,)\s*private\b/i.test(func.headers.get('cache-control') ?? '') &&
    /(?:^|,)\s*no-store\b/i.test(func.headers.get('cache-control') ?? ''),
  'Recipe book Function runtime or cache policy disagrees with release mode');
  must(corpus.headers.get('x-recipavo-commit')===sha,'Recipe book corpus response did not come from the release');
  if (mode==='off') must(corpus.status===404,'Recipe book corpus must be absent in an OFF release');
  else {
    must(corpus.status===200,'Recipe book corpus missing in an ON release');
    verifyBookCorpus(await corpus.text(),sha);
  }
  return {sha,bookMode:mode};
}

function verifyBookCorpus(contents,sha) {
  let corpus;
  try { corpus=JSON.parse(contents); } catch { throw new Error('HOLD: Recipe book corpus is not JSON'); }
  must(corpus?.schemaVersion===1 && corpus.revision===sha && Array.isArray(corpus.recipes) &&
    corpus.recipes.length>0, 'Recipe book corpus must match the release SHA and contain public recipes');
}

function preparePublicSecurityHeaders(headers, stamp) {
  const expected = new Map(Object.entries(publicSecurityHeaders).map(([name, value]) => [name.toLowerCase(), value]));
  const found = new Set();
  let rule;
  for (const line of headers.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (/^(?:\/|[^\s]+:\/\/)/.test(trimmed)) {
      rule = trimmed;
      continue;
    }
    const header = /^(?<detach>!\s+)?(?<name>[\w-]+)(?::(?<value>.*))?$/.exec(trimmed)?.groups;
    const name = header?.name.toLowerCase();
    if (!expected.has(name)) continue;
    must(!header.detach && !found.has(name) && rule === '/*' &&
      header.value?.trim() === expected.get(name),
    `Invalid or duplicated public security header: ${header.name}`);
    found.add(name);
  }
  const missing = Object.entries(publicSecurityHeaders).filter(([name]) => !found.has(name.toLowerCase()));
  if (missing.length === 0) return headers;
  must(stamp, `Missing public security headers: ${missing.map(([name]) => name).join(', ')}`);
  must(headers.split(/\r?\n/).filter(line => /^\/\*[ \t]*$/.test(line)).length === 1,
    'Expected one global /* headers section for public security headers');
  const newline = headers.includes('\r\n') ? '\r\n' : '\n';
  return headers.replace(/^\/\*[ \t]*(?=\r?$)/m, ruleLine =>
    [ruleLine, ...missing.map(([name, value]) => `  ${name}: ${value}`)].join(newline));
}

export async function verifyArtifact(dist,sha,{stamp=false,feedbackMode,bookMode}={}) {
  assertSha(sha);
  const robotsFile = path.join(dist, 'robots.txt');
  must((await lstat(robotsFile)).isFile(),'Production robots.txt must be a regular file');
  const headersFile=path.join(dist,'_headers');
  let headers;
  try {headers=await readFile(headersFile,'utf8');}
  catch(error) {
    if (!stamp || error?.code !== 'ENOENT') throw new Error('HOLD: Missing or unreadable release _headers');
    headers='/*\n';
  }
  must(!/^\s*X-Robots-Tag:\s*noindex\b/im.test(headers),
    'Preview noindex HTTP header in production artifact');
  const securedHeaders = preparePublicSecurityHeaders(headers, stamp);
  const matches=[...securedHeaders.matchAll(shaHeader)].map(m=>m[1]);
  if(stamp && matches.length===0) {
    must(!/X-Recipavo-Commit\s*:/i.test(securedHeaders),'Malformed existing release SHA header');
    must(/^\/\*[ \t]*$/m.test(securedHeaders),'Expected global /* headers section');
    headers=securedHeaders.replace(/^\/\*[ \t]*$/m,`/*\n  X-Recipavo-Commit: ${sha}`);
    await writeFile(headersFile,headers,'utf8');
  } else {
    must(matches.length===1 && matches[0]===sha,'Release SHA header missing, duplicated or wrong');
    if (securedHeaders !== headers) await writeFile(headersFile, securedHeaders, 'utf8');
    headers = securedHeaders;
  }
  if (feedbackMode!==undefined) {
    must(feedbackMode==='off'||feedbackMode==='on','Invalid artifact feedback mode');
    const feedbackHeaders=[...headers.matchAll(/^\s*X-Recipavo-Feedback-Mode:[ \t]*([^\r\n]*)$/gim)];
    if (stamp && feedbackHeaders.length===0) {
      must(/^\/\*\s*$/m.test(headers),'Expected global /* headers section');
      headers=headers.replace(/^\/\*\s*$/m,`/*\n  X-Recipavo-Feedback-Mode: ${feedbackMode}`);
      await writeFile(headersFile,headers,'utf8');
    } else must(feedbackHeaders.length===1 && feedbackHeaders[0][1].trim()===feedbackMode,
      'Artifact feedback mode missing, duplicated or wrong');
  }
  if (bookMode!==undefined) {
    must(bookMode==='off' || bookMode==='on','Invalid artifact recipe book mode');
    const bookHeaders=[...headers.matchAll(/^\s*X-Recipavo-Book-Mode:[ \t]*([^\r\n]*)$/gim)];
    if (stamp && bookHeaders.length===0) {
      must(/^\/\*\s*$/m.test(headers),'Expected global /* headers section');
      headers=headers.replace(/^\/\*\s*$/m,`/*\n  X-Recipavo-Book-Mode: ${bookMode}`);
      await writeFile(headersFile,headers,'utf8');
    } else must(bookHeaders.length===1 && bookHeaders[0][1].trim()===bookMode,
      'Artifact recipe book mode missing, duplicated or wrong');
    const existing = await lstat(path.join(dist,bookCorpus)).catch(error=>{
      if (error?.code!=='ENOENT') throw error;
      return null;
    });
    if (bookMode==='off') must(existing===null,'Recipe book OFF artifact contains a corpus');
    else {
      must(existing?.isFile(),'Recipe book ON artifact lacks a regular corpus file');
      verifyBookCorpus(await readFile(path.join(dist,bookCorpus),'utf8'),sha);
    }
  }
  const revisionText=await readFile(headersFile,'utf8');
  const revisions=[...revisionText.matchAll(shaHeader)].map(m=>m[1]);
  must(revisions.length===1 && revisions[0]===sha,'Artifact revision stamp mismatch');
  const [html,robots,sitemap]=await Promise.all([
    readFile(path.join(dist,'index.html'),'utf8'),
    readFile(robotsFile,'utf8'),
    readFile(path.join(dist,'sitemap.xml'),'utf8'),
  ]);
  if (bookMode!==undefined) must(bookTrigger.test(html)===(bookMode==='on'),'Recipe book artifact trigger disagrees with release mode');
  must(html.includes('https://www.recipavo.com/'),'Production origin not present in homepage');
  must(!/<meta\b[^>]*(?:name=["']robots["'][^>]*content=["']noindex|content=["']noindex[^>]*name=["']robots)/i.test(html),
    'Preview noindex meta tag in homepage');
  must(/^Sitemap:\s+https:\/\/www\.recipavo\.com\/sitemap\.xml\s*$/m.test(robots),
    'Production robots sitemap URL missing');
  const releaseCommentPrefix = '# Recipavo release:';
  const releaseComment = releaseCommentPrefix + ' ' + sha;
  const releaseComments = robots.split(/\r?\n/).filter(line => line.startsWith(releaseCommentPrefix));
  if (stamp && releaseComments.length === 0) {
    // Keep the content validator tied to the release even when crawler directives are unchanged.
    const newline = robots.includes('\r\n') ? '\r\n' : '\n';
    const separator = robots.endsWith('\n') ? '' : newline;
    await writeFile(robotsFile, robots + separator + releaseComment + newline, 'utf8');
  } else {
    must(releaseComments.length === 1 && releaseComments[0] === releaseComment,
      'Production robots release comment missing, duplicated or wrong');
  }
  must(sitemap.includes('<loc>https://www.recipavo.com/'),'Production sitemap origin missing');
  let count=0;
  async function walk(folder) {
    for (const entry of await readdir(folder,{withFileTypes:true})) {
      const name=path.join(folder,entry.name);
      if(entry.isDirectory()) await walk(name);
      else {
        const stat=await lstat(name);
        must(stat.isFile(),'Non-file artifact entry is not permitted');
        must(stat.size<=25*1024*1024,'Pages asset exceeds 25 MiB');
        count++;
        must(count<=20000,'Pages artifact exceeds 20000 files');
      }
    }
  }
  await walk(dist);
  must(count>0,'Empty release artifact');
  return {sha,files:count,productionOrigin:true,noIndex:false};
}
async function main() {
  const [mode,sha,location]=process.argv.slice(2);
  must(['github','github-recheck','cloudflare','stamp','artifact','functions','live','live-verify','book-live-verify','book-deployment-verify'].includes(mode),'Unknown release gate mode');
  let result;
  const bookMode=process.env.RELEASE_BOOK_MODE;
  if(mode==='github'||mode==='github-recheck') result=await githubPreflight({
    sha,env:process.env,verifyEnvironment:true});
  else if(mode==='cloudflare') {
    result=await cloudflarePreflight({sha,env:process.env});
    if(process.env.GITHUB_OUTPUT) await writeFile(process.env.GITHUB_OUTPUT,
      `enabled=${!result.feedbackDisabled}\nbook_enabled=${result.bookEnabled}\n`,{flag:'a'});
  }
  else if(mode==='functions') result=await verifyPagesFunctions(path.resolve(sha||'site'));
  else if(mode==='book-deployment-verify') result=await cloudflarePreflight({sha,env:process.env,verifyDeployment:true});
  else if(mode==='book-live-verify') result=await verifyBookLive({sha,mode:bookMode});
  else if(mode==='live'||mode==='live-verify') {
    result=await readLiveRevision({sha,feedbackMode:process.env.RELEASE_FEEDBACK_MODE,bookMode});
    if (mode==='live-verify') must(result.alreadyLive,'Production feedback mode could not be verified for the exact SHA');
    if(mode==='live' && process.env.GITHUB_OUTPUT) await writeFile(process.env.GITHUB_OUTPUT,
      `already_live=${result.alreadyLive}\nprevious_live_sha=${result.liveSha}\n`,{flag:'a'});
  } else result=await verifyArtifact(path.resolve(location||'site/dist'),sha,{stamp:mode==='stamp',feedbackMode:process.env.RELEASE_FEEDBACK_MODE,bookMode});
  console.log('PASS: '+JSON.stringify(result));
}
if(process.argv[1] && fileURLToPath(import.meta.url)===path.resolve(process.argv[1])) {
  main().catch(error=>{
    console.error(error instanceof Error && error.message.startsWith('HOLD:') ?
      error.message : 'HOLD: Release check failed without revealing secrets');
    process.exitCode=1;
  });
}
