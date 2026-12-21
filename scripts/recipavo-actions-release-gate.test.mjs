import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rename,symlink,rm,copyFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {tmpdir} from 'node:os';
import {REPOSITORY,ENVIRONMENT,PROJECT,CONFIRMATION,assertDispatch,assertEnvironment,
  assertCiRuns,assertCloudflareProject,githubPreflight,cloudflarePreflight,
  FEEDBACK_PREVIEW_PROJECT,assertFeedbackPreviewProject,feedbackReleaseConfig,readLiveRevision,verifyArtifact,verifyPagesFunctions,bookReleaseConfig,assertBookRuntime,verifyBookLive} from './recipavo-actions-release-gate.mjs';

import publicSecurityHeaders from './recipavo-public-security-headers.json' with { type: 'json' };

const sha='a'.repeat(40);
const dispatch={repository:REPOSITORY,ref:'refs/heads/main',workflowSha:sha,inputSha:sha,confirmation:CONFIRMATION};
const environment={name:ENVIRONMENT,can_admins_bypass:false,
  deployment_branch_policy:{protected_branches:false,custom_branch_policies:true},
  protection_rules:[{type:'required_reviewers',reviewers:[{type:'User',reviewer:{id:1}}]}]};
const branchPolicies={total_count:1,branch_policies:[{id:1,name:'main'}]};
const runs={workflow_runs:[{head_sha:sha,head_branch:'main',status:'completed',conclusion:'success',event:'push',id:123}]};
const cf={success:true,result:{name:PROJECT,production_branch:'production',source:null,
  deployment_configs:{production:{env_vars:{},d1_databases:{},r2_buckets:{RECIPE_IMAGES:{}}}}}};
const response=(body,status=200)=>({ok:status>=200&&status<300,status,json:async()=>body});

test('SHA, main-only dispatch, and explicit confirmation are mandatory',()=>{
  assert.doesNotThrow(()=>assertDispatch(dispatch));
  for (const change of [
    {inputSha:'abc'},{inputSha:'A'.repeat(40)},{workflowSha:'b'.repeat(40)},
    {repository:'other/repo'},{ref:'refs/heads/staging'},{confirmation:'DO_NOT_RELEASE'},
  ]) assert.throws(()=>assertDispatch({...dispatch,...change}),/HOLD:/);
});
test('GitHub environment requires a reviewer, a main-only restriction and no admin bypass',()=>{
  assert.deepEqual(assertEnvironment(environment,branchPolicies),
    {reviewerRequired:true,branch:'main',adminBypass:false});
  const variations=[
    c=>c.protection_rules=[],
    c=>c.protection_rules=[{type:'wait_timer',wait_timer:10}],
    c=>c.protection_rules[0].reviewers=[],
    c=>c.protection_rules[0].reviewers=[{type:'User',reviewer:{login:'owner'}}],
    c=>c.can_admins_bypass=true,
    c=>delete c.can_admins_bypass,
    c=>c.deployment_branch_policy=null,
    c=>c.deployment_branch_policy.custom_branch_policies=false,
    c=>c.name='production',
  ];
  for(const modify of variations){
    const config=structuredClone(environment);modify(config);
    assert.throws(()=>assertEnvironment(config,branchPolicies),/HOLD:/);
  }
  for(const policies of [
    {total_count:0,branch_policies:[]},
    {total_count:1,branch_policies:[{name:'main*'}]},
    {total_count:2,branch_policies:[{name:'main'},{name:'release/*'}]},
  ])assert.throws(()=>assertEnvironment(environment,policies),/HOLD:/);
});
test('latest CI must be successful and match exact SHA and main',()=>{
  assert.equal(assertCiRuns(runs,sha),123);
  for(const change of [{head_sha:'b'.repeat(40)},{head_branch:'branch'},{event:'pull_request'},
      {status:'in_progress'},{conclusion:'failure'}]) {
    assert.throws(()=>assertCiRuns({workflow_runs:[{...runs.workflow_runs[0],...change}]},sha),/HOLD:/);
  }
  assert.throws(()=>assertCiRuns({workflow_runs:[]},sha),/HOLD:/);
  assert.throws(()=>assertCiRuns({workflow_runs:[
    {...runs.workflow_runs[0],id:1},{...runs.workflow_runs[0],id:2,status:'in_progress',conclusion:null}
  ]},sha),/HOLD:/);
});
test('Cloudflare config is read-only, Direct Upload, production and feedback OFF',()=>{
  assert.deepEqual(assertCloudflareProject(cf),
    {project:PROJECT,productionBranch:'production',feedbackDisabled:true});
  for(const change of [
    x=>x.result.name='wrong',x=>x.result.production_branch='main',
    x=>x.result.source={type:'github'},x=>delete x.result.deployment_configs,
    x=>x.result.deployment_configs.production.env_vars.FEEDBACK_ENABLED={type:'secret_text'},
    x=>x.result.deployment_configs.production.d1_databases.FEEDBACK_DB={id:'db'},
  ]) {const payload=structuredClone(cf);change(payload);
    assert.throws(()=>assertCloudflareProject(payload),/HOLD:/);}
});
test('Feedback activation requires explicit mode, exact approval and valid inputs',()=>{
  const databaseId='11111111-1111-1111-1111-111111111111';
  const valid={RELEASE_FEEDBACK_MODE:'on',FEEDBACK_APPROVED_SHA:sha,
    FEEDBACK_PUBLIC_SITE_KEY:'public_key_123',FEEDBACK_PRODUCTION_DB_ID:databaseId,
    FEEDBACK_PREVIEW_DB_ID:'22222222-2222-2222-2222-222222222222'};
  assert.deepEqual(feedbackReleaseConfig({sha,env:{...valid,RELEASE_FEEDBACK_MODE:'off'}}),{mode:'off'});
  assert.deepEqual(feedbackReleaseConfig({sha,env:{}}),{mode:'off'});
  assert.deepEqual(feedbackReleaseConfig({sha,env:valid}),{mode:'on',databaseId,previewId:valid.FEEDBACK_PREVIEW_DB_ID});
  for (const change of [
    {RELEASE_FEEDBACK_MODE:''},{RELEASE_FEEDBACK_MODE:'true'},{FEEDBACK_APPROVED_SHA:'b'.repeat(40)},
    {FEEDBACK_PUBLIC_SITE_KEY:'bad key'},{FEEDBACK_PRODUCTION_DB_ID:'not-a-uuid'},
    {FEEDBACK_PREVIEW_DB_ID:''},{FEEDBACK_PREVIEW_DB_ID:databaseId}
  ]) assert.throws(()=>feedbackReleaseConfig({sha,env:{...valid,...change}}),/HOLD:/);
});

test('Feedback activation pins Cloudflare bindings and keeps preview D1 separate',()=>{
  const databaseId='11111111-1111-1111-1111-111111111111';
  const previewId='22222222-2222-2222-2222-222222222222';
  const payload=structuredClone(cf);
  const configs=payload.result.deployment_configs;
  const production=configs.production;
  const plain=value=>({type:'plain_text',value});
  production.d1_databases.FEEDBACK_DB={id:databaseId};
  production.env_vars.FEEDBACK_ENABLED=plain('false');
  assert.equal(assertCloudflareProject(payload).feedbackDisabled,true);
  production.env_vars.FEEDBACK_ENABLED=plain('true');
  production.env_vars.FEEDBACK_ALLOWED_ORIGIN=plain('https://www.recipavo.com');
  production.env_vars.TURNSTILE_SECRET={type:'secret_text'};
  assert.throws(()=>assertCloudflareProject(payload),/OFF release/);
  assert.equal(assertCloudflareProject(payload,{mode:'on',databaseId}).feedbackDisabled,false);
  for (const mutate of [
    c=>delete c.production.env_vars.FEEDBACK_ENABLED,
    c=>c.production.env_vars.FEEDBACK_ALLOWED_ORIGIN=plain('https://preview.pages.dev'),
    c=>c.production.env_vars.TURNSTILE_SECRET=plain('invalid'),
    c=>c.production.d1_databases.FEEDBACK_DB={id:previewId},
  ]) {
    const copy=structuredClone(payload);
    mutate(copy.result.deployment_configs);
    assert.throws(()=>assertCloudflareProject(copy,{mode:'on',databaseId}),/HOLD:/);
  }
});

test('Activation reads and pins the separately named Pages preview project',async()=>{
  const databaseId='11111111-1111-1111-1111-111111111111';
  const previewId='22222222-2222-2222-2222-222222222222';
  const production=structuredClone(cf);
  const cfg=production.result.deployment_configs.production;
  cfg.env_vars={FEEDBACK_ENABLED:{type:'plain_text',value:'true'},
    FEEDBACK_ALLOWED_ORIGIN:{type:'plain_text',value:'https://www.recipavo.com'},
    TURNSTILE_SECRET:{type:'secret_text'}};
  cfg.d1_databases={FEEDBACK_DB:{id:databaseId}};
  const preview={success:true,result:{name:FEEDBACK_PREVIEW_PROJECT,production_branch:'preview',source:null,
    domains:[FEEDBACK_PREVIEW_PROJECT+'.pages.dev'],deployment_configs:{
      preview:{d1_databases:{FEEDBACK_DB:{id:previewId}}},production:{}
    }}};
  for(const mutate of [
    p=>p.name=PROJECT, p=>p.production_branch='production', p=>p.domains.push('www.recipavo.com'),
    p=>delete p.deployment_configs.preview, p=>p.deployment_configs.preview.d1_databases.FEEDBACK_DB.id=databaseId,
    p=>p.deployment_configs.production.env_vars={FEEDBACK_ENABLED:{type:'plain_text',value:'true'}},
    p=>p.deployment_configs.production.d1_databases={FEEDBACK_DB:{id:databaseId}}
  ]) {
    const copy=structuredClone(preview);mutate(copy.result);
    assert.throws(()=>assertFeedbackPreviewProject(copy,{databaseId,previewId}),/HOLD:/);
  }
  const env={CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_API_TOKEN:'mock',
    RELEASE_FEEDBACK_MODE:'on',FEEDBACK_APPROVED_SHA:sha,FEEDBACK_PUBLIC_SITE_KEY:'public_key_123',
    FEEDBACK_PRODUCTION_DB_ID:databaseId,FEEDBACK_PREVIEW_DB_ID:previewId};
  const projects=[];
  const fetcher=async url=>{
    const name=url.split('/').at(-1);projects.push(name);
    return response(name===PROJECT ? production : preview);
  };
  assert.equal((await cloudflarePreflight({sha,env,fetcher})).feedbackDisabled,false);
  assert.deepEqual(projects,[PROJECT,FEEDBACK_PREVIEW_PROJECT]);
  await assert.rejects(()=>cloudflarePreflight({sha,env,fetcher:async url=>
    url.endsWith('/'+PROJECT) ? response(production) : response({},403)}),/HOLD:/);
});

test('GitHub API verifies fresh main, exact CI and protected environment policy',async()=>{
  const urls=[];
  const env={GITHUB_REPOSITORY:REPOSITORY,GITHUB_REF:'refs/heads/main',GITHUB_SHA:sha,
    RELEASE_CONFIRMATION:CONFIRMATION,GITHUB_TOKEN:'test-token'};
  const fetcher=async url=>{
    urls.push(url);
    if(url.includes('/git/ref/heads/main'))return response({ref:'refs/heads/main',object:{sha}});
    if(url.includes('/actions/workflows/pages.yml/runs?'))return response(runs);
    if(url.includes('/deployment-branch-policies?'))return response(branchPolicies);
    if(url.includes('/environments/'))return response(environment);
    throw Error('unexpected');
  };
  assert.deepEqual(await githubPreflight({sha,env,fetcher}),{sha,ciRun:123,reviewerRequired:true});
  assert.equal(urls.length,4);urls.length=0;
  assert.deepEqual(await githubPreflight({sha,env,fetcher,verifyEnvironment:false}),
    {sha,ciRun:123,reviewerRequired:false});
  assert.equal(urls.length,2);
  await assert.rejects(()=>githubPreflight({sha,env,fetcher:async url=>
    url.includes('/git/ref/')?response({ref:'refs/heads/main',object:{sha:'b'.repeat(40)}}):response(runs)}),
    /main changed/);
});
test('Cloudflare API must be authenticated and return project settings',async()=>{
  const env={CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),CLOUDFLARE_API_TOKEN:'test-token'};
  const fetcher=async(url,options)=>{
    assert.match(url,/pages\/projects\/recipavo-site$/);
    assert.equal(options.headers.Authorization,'Bearer test-token');
    return response(cf);
  };
  assert.deepEqual(await cloudflarePreflight({sha,env,fetcher}),
    {project:PROJECT,productionBranch:'production',feedbackDisabled:true,bookEnabled:false});
  await assert.rejects(()=>cloudflarePreflight({sha,env:{...env,CLOUDFLARE_API_TOKEN:''},fetcher}),/HOLD:/);
  await assert.rejects(()=>cloudflarePreflight({sha,env,fetcher:async()=>response({},403)}),/HOLD:/);
});
async function fixture(){
  const folder=await mkdtemp(join(tmpdir(),'recipavo-gate-'));
  await mkdir(join(folder,'assets'));
  await writeFile(join(folder,'index.html'),'<link rel="canonical" href="https://www.recipavo.com/" />');
  await writeFile(join(folder,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: https://www.recipavo.com/sitemap.xml\n');
  await writeFile(join(folder,'sitemap.xml'),'<loc>https://www.recipavo.com/</loc>');
  await writeFile(join(folder,'assets/index.js'),'console.log(1)');
  return folder;
}
test('Artifact and live SHA are bound to feedback mode',async()=>{
  const folder=await fixture();
  try {
    await verifyArtifact(folder,sha,{stamp:true,feedbackMode:'off'});
    await verifyArtifact(folder,sha,{stamp:true,feedbackMode:'off'});
    await assert.rejects(()=>verifyArtifact(folder,sha,{stamp:true,feedbackMode:'on'}),/feedback mode/);
    await assert.rejects(()=>verifyArtifact(folder,sha,{feedbackMode:'on'}),/feedback mode/);
    const fetcher=async()=>({status:200,headers:new Headers({
      'x-recipavo-commit':sha,'x-recipavo-feedback-mode':'off'
    })});
    assert.equal((await readLiveRevision({sha,feedbackMode:'off',fetcher})).alreadyLive,true);
    await assert.rejects(()=>readLiveRevision({sha,feedbackMode:'on',fetcher}),/fresh SHA/);
    assert.equal((await readLiveRevision({sha:'b'.repeat(40),feedbackMode:'on',fetcher})).alreadyLive,false);
  } finally {await rm(folder,{recursive:true,force:true});}
});

test('production artifact stamp is idempotent; wrong, duplicate, preview stamps fail',async()=>{
  const folder=await fixture();
  try{
    const result=await verifyArtifact(folder,sha,{stamp:true});
    assert.equal(result.files,5);
    assert.deepEqual(await verifyArtifact(folder,sha,{stamp:true}),result);
    const stamped=await readFile(join(folder,'_headers'),'utf8');
    await assert.rejects(()=>verifyArtifact(folder,'b'.repeat(40)),/HOLD:/);
    await writeFile(join(folder,'_headers'),stamped+`  X-Recipavo-Commit: ${sha}\n`);
    await assert.rejects(()=>verifyArtifact(folder,sha),/HOLD:/);
    await writeFile(join(folder,'_headers'),`/*\n  X-Robots-Tag: noindex, nofollow\n  X-Recipavo-Commit: ${sha}\n`);
    await assert.rejects(()=>verifyArtifact(folder,sha),/noindex/);
  }finally{await rm(folder,{recursive:true,force:true});}
});
test('production stamping installs public security headers in the global static rule', async t => {
  const dist = await mkdtemp(join(tmpdir(), 'recipavo-security-headers-'));
  t.after(() => rm(dist, { recursive: true, force: true }));
  await writeFile(join(dist, 'index.html'), '<link rel="canonical" href="https://www.recipavo.com/">');
  await writeFile(join(dist, 'robots.txt'), 'Sitemap: https://www.recipavo.com/sitemap.xml\n');
  await writeFile(join(dist, 'sitemap.xml'), '<url><loc>https://www.recipavo.com/</loc></url>');
  const headerFile = join(dist, '_headers');
  const revision = `/*\n  X-Recipavo-Commit: ${sha}\n`;
  const assets = '/assets/*\n  Cache-Control: public, max-age=3600\n';
  await writeFile(headerFile, revision + assets);

  await assert.rejects(verifyArtifact(dist, sha), /Missing public security headers/);
  await verifyArtifact(dist, sha, { stamp: true });
  const emitted = await readFile(headerFile, 'utf8');
  const global = Object.entries(publicSecurityHeaders).map(([name, value]) => `  ${name}: ${value}\n`).join('');
  assert.equal(emitted, '/*\n' + global + revision.slice(3) + assets);
  await verifyArtifact(dist, sha, { stamp: true });
  await verifyArtifact(dist, sha);
  assert.equal(await readFile(headerFile, 'utf8'), emitted);

  for (const invalid of [
    emitted + 'x-frame-options: DENY\n',
    emitted + '  ! Content-Security-Policy\n',
    emitted.replace(/; script-src [^;\r\n]+/, ''),
    emitted.replace('Strict-Transport-Security: max-age=31536000', 'Strict-Transport-Security: max-age=86400'),
    emitted.replace('Strict-Transport-Security: max-age=31536000', 'Strict-Transport-Security: max-age=0'),
    revision + assets + global,
  ]) {
    await writeFile(headerFile, invalid);
    await assert.rejects(verifyArtifact(dist, sha, { stamp: true }), /Invalid or duplicated public security header/);
    assert.equal(await readFile(headerFile, 'utf8'), invalid);
  }
});

test('Windows release preflight rejects an unstamped security policy before calling Wrangler', async t => {
  const repository = await mkdtemp(join(tmpdir(), 'recipavo-windows-release-'));
  t.after(() => rm(repository, { recursive: true, force: true }));
  const dist = join(repository, 'site', 'dist');
  await Promise.all(['.git', 'scripts', 'site/dist', 'site/functions/api']
    .map(directory => mkdir(join(repository, directory), { recursive: true })));
  await writeFile(join(repository, 'site', 'functions', 'api', 'feedback.ts'), '// Fixture');
  await writeFile(join(dist, 'index.html'), '<link rel="canonical" href="https://www.recipavo.com/">');
  await writeFile(join(dist, 'robots.txt'), 'Sitemap: https://www.recipavo.com/sitemap.xml\n');
  await writeFile(join(dist, 'sitemap.xml'), '<url><loc>https://www.recipavo.com/</loc></url>');
  for (const file of ['recipavo-actions-release-gate.mjs', 'recipavo-public-security-headers.json']) {
    await copyFile(new URL('./' + file, import.meta.url), join(repository, 'scripts', file));
  }
  const headerFile = join(dist, '_headers');
  await writeFile(headerFile, `/*\n  X-Recipavo-Commit: ${sha}\n`);

  const wrapper = join(repository, 'check-release.ps1');
  await writeFile(wrapper, [
    'param([string]$Launcher,[string]$Repo,[string]$Sha)',
    'function git {',
    '  $global:LASTEXITCODE=0',
    '  switch ($args[2]) {',
    '    remote { "https://github.com/ozirix-dev/Reseptit.git" }',
    '    rev-parse { $Sha }',
    '    ls-remote { "$Sha refs/heads/main" }',
    '    status {}',
    '    default { throw "Unexpected git call" }',
    '  }',
    '}',
    'function npx.cmd { throw "WRANGLER_REACHED_WITHOUT_NETWORK" }',
    'Remove-Item Env:RELEASE_FEEDBACK_MODE,Env:RELEASE_BOOK_MODE -ErrorAction SilentlyContinue',
    '& $Launcher -ExpectedSha $Sha -Repo $Repo',
  ].join('\n'));
  const check = () => spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-File', wrapper,
    fileURLToPath(new URL('./recipavo-pages-production.ps1', import.meta.url)), repository, sha], { encoding: 'utf8' });
  const invalid = check();
  assert.ifError(invalid.error);
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /Missing public security headers/);
  assert.doesNotMatch(invalid.stderr, /WRANGLER_REACHED_WITHOUT_NETWORK/);

  await verifyArtifact(dist, sha, { stamp: true });
  const valid = check();
  assert.ifError(valid.error);
  assert.notEqual(valid.status, 0);
  assert.match(valid.stdout, /PASS:/);
  assert.match(valid.stderr, /WRANGLER_REACHED_WITHOUT_NETWORK/);
});

test('robots release verification rejects a directory before stamping headers', async t => {
  const folder = await fixture();
  t.after(() => rm(folder, {recursive: true, force: true}));
  const robotsFile = join(folder, 'robots.txt');
  await rm(robotsFile);
  await mkdir(robotsFile);
  await assert.rejects(() => verifyArtifact(folder, sha, {stamp: true}), /robots\.txt must be a regular file/);
  await assert.rejects(() => readFile(join(folder, '_headers')), {code: 'ENOENT'});
});

test('robots release verification rejects a symbolic link without modifying its target', async t => {
  const folder = await fixture();
  const outside = await mkdtemp(join(tmpdir(), 'recipavo-robots-target-'));
  t.after(() => Promise.all([
    rm(folder, {recursive: true, force: true}),
    rm(outside, {recursive: true, force: true}),
  ]));
  const robotsFile = join(folder, 'robots.txt');
  const target = join(outside, 'robots.txt');
  const original = await readFile(robotsFile);
  await rename(robotsFile, target);
  try {
    await symlink(target, robotsFile, 'file');
  } catch (error) {
    if (process.platform === 'win32' && error.code === 'EPERM') {
      t.skip('Windows account cannot create a file symbolic link');
      return;
    }
    throw error;
  }
  await assert.rejects(() => verifyArtifact(folder, sha, {stamp: true}), /robots\.txt must be a regular file/);
  await assert.rejects(() => verifyArtifact(folder, sha), /robots\.txt must be a regular file/);
  assert.deepEqual(await readFile(target), original);
  await assert.rejects(() => readFile(join(folder, '_headers')), {code: 'ENOENT'});
});

test('robots release stamp preserves directives and changes the content ETag', async t => {
  const folder = await fixture();
  t.after(() => rm(folder, {recursive: true, force: true}));
  const robotsFile = join(folder, 'robots.txt');
  const sitemapFile = join(folder, 'sitemap.xml');
  const originalRobots = await readFile(robotsFile, 'utf8');
  const originalSitemap = await readFile(sitemapFile, 'utf8');
  const previous = 'b'.repeat(40);
  let release = {body: originalRobots, sha: previous};
  // Model a static origin that validates ETags against the bytes it serves.
  const server = createServer((request, response) => {
    const etag = '"' + createHash('sha256').update(release.body).digest('hex') + '"';
    const unchanged = request.headers['if-none-match']?.replace(/^W\//, '') === etag;
    response.writeHead(unchanged ? 304 : 200, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Connection': 'close',
      ETag: etag,
      'X-Recipavo-Commit': release.sha,
    });
    response.end(unchanged ? undefined : release.body);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const url = `http://127.0.0.1:${server.address().port}/robots.txt`;
  const before = await fetch(url);
  assert.equal(await before.text(), originalRobots);
  const oldEtag = before.headers.get('etag');
  assert.ok(oldEtag);
  const conditional = {headers: {'If-None-Match': 'W/' + oldEtag}};
  assert.equal((await fetch(url, conditional)).status, 304);

  await verifyArtifact(folder, sha, {stamp: true});
  await verifyArtifact(folder, sha, {stamp: true});
  await verifyArtifact(folder, sha);
  release = {body: await readFile(robotsFile, 'utf8'), sha};
  assert.equal(release.body, originalRobots + '# Recipavo release: ' + sha + '\n');
  assert.equal(await readFile(sitemapFile, 'utf8'), originalSitemap);

  const after = await fetch(url, conditional);
  assert.equal(after.status, 200);
  assert.notEqual(after.headers.get('etag'), oldEtag);
  assert.equal(after.headers.get('x-recipavo-commit'), sha);
  assert.equal(await after.text(), release.body);

  await writeFile(robotsFile, originalRobots);
  await assert.rejects(() => verifyArtifact(folder, sha), /robots release comment/);
  await writeFile(robotsFile, originalRobots + '# Recipavo release: ' + previous + '\n');
  await assert.rejects(() => verifyArtifact(folder, sha, {stamp: true}), /robots release comment/);
});
test('preview HTML or unstamped artifact never passes',async()=>{
  const folder=await fixture();
  try{
    await assert.rejects(()=>verifyArtifact(folder,sha),/HOLD:/);
    await writeFile(join(folder,'index.html'),'<meta name="robots" content="noindex"><link href="https://www.recipavo.com/">');
    await assert.rejects(()=>verifyArtifact(folder,sha,{stamp:true}),/noindex/);
  }finally{await rm(folder,{recursive:true,force:true});}
});
test('Pages Function source must be present and retain guarded GET and POST before upload',async()=>{
  const root=await mkdtemp(join(tmpdir(),'recipavo-functions-'));
  try {
    const api=join(root,'functions','api');
    await mkdir(api,{recursive:true});
    const route=join(api,'feedback.ts');
    const guarded='export function onRequestGet() { return json(405, { error: "method_not_allowed" }); }\n'+
      'export async function onRequestPost() { if (env.FEEDBACK_ENABLED !== "true") return; }\n';
    await writeFile(route,guarded);
    await writeFile(join(api,'recipe-book-check.ts'),'export async function onRequest() {}');
    assert.deepEqual(await verifyPagesFunctions(root),
      {functionsRoot:'site/functions',feedbackRoute:'GET 405; POST guarded',bookRoute:'onRequest'});
    await writeFile(route,guarded.replace('json(405','json(200'));
    await assert.rejects(()=>verifyPagesFunctions(root),/GET must remain/);
    await writeFile(route,guarded.replace('FEEDBACK_ENABLED','other_variable'));
    await assert.rejects(()=>verifyPagesFunctions(root),/POST feature gate/);
    await rm(route);
    await assert.rejects(()=>verifyPagesFunctions(root),/Missing Pages Function/);
  } finally { await rm(root,{recursive:true,force:true}); }
});
test('Pages Functions predeploy guard rejects a missing, invalid or handlerless recipe book route',async()=>{
  const root=await mkdtemp(join(tmpdir(),'recipavo-book-function-'));
  try {
    const api=join(root,'functions','api');
    await mkdir(api,{recursive:true});
    await writeFile(join(api,'feedback.ts'),
      'export function onRequestGet() { return json(405, { error: "method_not_allowed" }); }\n'+
      'export async function onRequestPost() { if (env.FEEDBACK_ENABLED !== "true") return; }\n');
    const book=join(api,'recipe-book-check.ts');
    await assert.rejects(()=>verifyPagesFunctions(root),/Missing Pages Function: functions\/api\/recipe-book-check\.ts/);
    await mkdir(book);
    await assert.rejects(()=>verifyPagesFunctions(root),/not a regular file: recipe-book-check\.ts/);
    await rm(book,{recursive:true});
    await writeFile(book,'/*\nexport async function onRequest() {}\n*/\nasync function onRequest() {}');
    await assert.rejects(()=>verifyPagesFunctions(root),/recipe book onRequest handler is missing/);
  } finally { await rm(root,{recursive:true,force:true}); }
});


test('Pages Function export checks reject text, type-only, nested and non-async handlers without evaluating source',async()=>{
  const root=await mkdtemp(join(tmpdir(),'recipavo-ast-function-'));
  try {
    const api=join(root,'functions','api');
    await mkdir(api,{recursive:true});
    const feedback=join(api,'feedback.ts');
    const book=join(api,'recipe-book-check.ts');
    const get='export function onRequestGet(): Response { return json(405, { error: "method_not_allowed" }); }';
    const post='export async function onRequestPost() { if (env.FEEDBACK_ENABLED !== "true") return; }';
    const good=get+'\n'+post;
    await writeFile(feedback,good);
    const valid=[
      'export async function onRequest(ctx: {request: Request}): Promise<Response> { return new Response(); }',
      '/* banner */\nexport /* comment */ async function onRequest() {}',
      'throw new Error("this module must not execute");\nimport { missing } from "./not-present";\nexport async function onRequest() {}',
    ];
    for(const text of valid) {
      await writeFile(book,text);
      assert.equal((await verifyPagesFunctions(root)).bookRoute,'onRequest');
    }
    const invalid=[
      'export const sample = `\nexport async function onRequest() {}\n`;',
      '/* export async function onRequest() {} */',
      'async function onRequest() {}',
      'export type onRequest = () => Promise<Response>;',
      'export declare function onRequest(): Promise<Response>;',
      'namespace N { export async function onRequest() {} }',
      'export async function* onRequest() {}',
      'export function onRequest() {}',
      'export default async function onRequest() {}',
      'export { onRequest } from "./other";',
      'export const onRequest = "not a function";',
      'export async function onRequest() {',
    ];
    for(const text of invalid) {
      await writeFile(book,text);
      await assert.rejects(()=>verifyPagesFunctions(root),/HOLD: Pages (recipe book onRequest handler is missing|Function TypeScript syntax)/,text);
    }
    await writeFile(book,valid[0]);
    for(const text of [
      'const fake = `'+get+'`;\n'+post,
      get.replace('json(405','json(200')+'\nconst fake = `'+get+'`;\n'+post,
      'export function onRequestGet() { return `json(405, { error: "method_not_allowed" })`; }\n'+post,
      get+'\nconst fake = `'+post+'`;',
    ]) {
      await writeFile(feedback,text);
      await assert.rejects(()=>verifyPagesFunctions(root),/HOLD: Pages feedback (GET|POST)/,text);
    }
  } finally { await rm(root,{recursive:true,force:true}); }
});

test('The actual checked-in Pages routes satisfy the static export contract',async()=>{
  assert.deepEqual(await verifyPagesFunctions(fileURLToPath(new URL('../site',import.meta.url))),
    {functionsRoot:'site/functions',feedbackRoute:'GET 405; POST guarded',bookRoute:'onRequest'});
});

test('Pages Functions predeploy guard rejects missing source directory',async()=>{
  const root=await mkdtemp(join(tmpdir(),'recipavo-no-functions-'));
  try { await assert.rejects(()=>verifyPagesFunctions(root),/Missing Pages Functions directory/); }
  finally { await rm(root,{recursive:true,force:true}); }
});
test('live revision is checked, never assumed',async()=>{
  const fetcher=async()=>({status:200,headers:new Headers({'x-recipavo-commit':sha})});
  assert.deepEqual(await readLiveRevision({sha,fetcher}),{sha,liveSha:sha,alreadyLive:true});
  await assert.rejects(()=>readLiveRevision({sha,fetcher:async()=>({status:404,headers:new Headers()})}),/HOLD:/);
});
test('release workflow can only be launched manually, with a protected environment',async()=>{
  const text=(await readFile(new URL('../.github/workflows/recipavo-production-manual.yml',import.meta.url),'utf8')).replaceAll('\r\n','\n');
  assert.match(text,/^on:\n  workflow_dispatch:/m);
  assert.doesNotMatch(text,/^  (?:push|pull_request|schedule|repository_dispatch):/m);
  assert.match(text,/^    needs: gate$/m);
  assert.match(text,/^      name: recipavo-production$/m);
  assert.match(text,/^  group: recipavo-production-release$/m);
  assert.match(text,/^  cancel-in-progress: false$/m);
  assert.match(text,/--project-name recipavo-site --branch production --commit-hash/);
  assert.match(text,/github-recheck/);
  assert.match(text,/feedback_mode:\n[\s\S]*?default: 'off'/);
  assert.match(text,/FEEDBACK_APPROVED_SHA: \$\{\{ vars\.RECIPAVO_FEEDBACK_APPROVED_SHA \}\}/);
  assert.match(text,/VITE_RECIPAVO_FEEDBACK_ENABLED: \$\{\{ steps\.feedback\.outputs\.enabled \}\}/);
  assert.ok(text.indexOf('id: feedback') < text.indexOf('npm run build:production'));
  assert.equal(text.split('cloudflare "$RELEASE_SHA"').length - 1,2);
  assert.match(text,/--yes wrangler@4\.165\.0 pages deploy/);
  assert.match(text,/recipavo-actions-release-gate\.mjs functions site/);
  assert.match(text,/CF_BEACON_TOKEN: \$\{\{ vars\.RECIPAVO_CF_BEACON_TOKEN \}\}/);
  assert.ok(text.indexOf('export VITE_RECIPAVO_CF_BEACON_TOKEN') < text.indexOf('npm run build:production'));
});

test('Recipe book activation requires explicit ON authorization for the exact SHA and locked runtime',async()=>{
  const publicKey='sb_publishable_fixture';
  const env={RELEASE_BOOK_MODE:'on',BOOK_APPROVED_RELEASE:'on:'+sha,BOOK_PUBLIC_KEY:publicKey,
    CLOUDFLARE_ACCOUNT_ID:'b'.repeat(32),CLOUDFLARE_API_TOKEN:'fixture'};
  assert.deepEqual(bookReleaseConfig({sha,env:{}}),{mode:'off',sha});
  assert.throws(()=>bookReleaseConfig({sha,env:{...env,RELEASE_BOOK_MODE:'true'}}),/Invalid recipe book release mode/);
  assert.throws(()=>bookReleaseConfig({sha:'b'.repeat(40),env}),/exact mode and SHA/);
  assert.throws(()=>bookReleaseConfig({sha,env:{...env,BOOK_APPROVED_RELEASE:'off:'+sha}}),/exact mode and SHA/);
  assert.throws(()=>bookReleaseConfig({sha,env:{...env,BOOK_PUBLIC_KEY:'sb_secret_fixture'}}),/publishable key/);
  const staged=structuredClone(cf);
  const plain=value=>({type:'plain_text',value});
  const options=staged.result.deployment_configs.production;
  options.env_vars={
    RECIPAVO_BOOK_ENABLED:plain('true'),
    RECIPAVO_BOOK_ALLOWED_ORIGIN:plain('https://www.recipavo.com'),
    RECIPAVO_BOOK_RELEASE_SHA:plain(sha),
    RECIPAVO_BOOK_PUBLISHABLE_KEY:plain(publicKey),
    RECIPAVO_BOOK_SERVICE_KEY:{type:'secret_text'}
  };
  const fetcher=async(url,init)=>{
    assert.match(url,/\/pages\/projects\/recipavo-site$/);
    assert.equal(init.method,undefined,'never write to Cloudflare');
    return response(staged);
  };
  assert.equal((await cloudflarePreflight({sha,env,fetcher})).bookEnabled,true);
  await assert.rejects(()=>cloudflarePreflight({sha,env:{...env,RELEASE_BOOK_MODE:'off'},fetcher}),/runtime must be OFF/);
  for(const [key,value] of [
    ['RECIPAVO_BOOK_RELEASE_SHA',plain('b'.repeat(40))],
    ['RECIPAVO_BOOK_ALLOWED_ORIGIN',plain('https://other.invalid')],
    ['RECIPAVO_BOOK_PUBLISHABLE_KEY',plain('sb_publishable_wrong')],
    ['RECIPAVO_BOOK_SERVICE_KEY',plain('secret')],
    ['RECIPAVO_BOOK_LOCAL_SUPABASE_URL',plain('http://127.0.0.1:58521')]
  ]) {
    const bad=structuredClone(staged);
    bad.result.deployment_configs.production.env_vars[key]=value;
    assert.throws(()=>assertBookRuntime(bad.result.deployment_configs.production.env_vars,bookReleaseConfig({sha,env})),/HOLD:/);
  }
  options.env_vars.RECIPAVO_BOOK_ENABLED=plain('false');
  assert.equal((await cloudflarePreflight({sha,env:{...env,RELEASE_BOOK_MODE:'off'},fetcher})).bookEnabled,false);
});

test('Recipe book artifact and live same-SHA retry reject a different or unknown mode',async()=>{
  const folder=await fixture();
  try{
    await verifyArtifact(folder,sha,{stamp:true,feedbackMode:'off',bookMode:'off'});
    await verifyArtifact(folder,sha,{stamp:true,feedbackMode:'off',bookMode:'off'});
    await verifyArtifact(folder,sha,{feedbackMode:'off',bookMode:'off'});
    await assert.rejects(()=>verifyArtifact(folder,sha,{stamp:true,bookMode:'on'}),/mode missing, duplicated or wrong/);
    const fetcher=async()=>new Response('',{headers:{
      'x-recipavo-commit':sha,'x-recipavo-book-mode':'off'
    }});
    assert.equal((await readLiveRevision({sha,bookMode:'off',fetcher})).alreadyLive,true);
    await assert.rejects(()=>readLiveRevision({sha,bookMode:'on',fetcher}),/fresh SHA/);
    await assert.rejects(()=>readLiveRevision({sha,bookMode:'off',fetcher:async()=>new Response('',{headers:{'x-recipavo-commit':sha}})}),/unknown recipe book mode/);
  }finally{await rm(folder,{recursive:true,force:true});}
});

test('Dry activation and OFF recovery verify the correct public artifact and API without an upload',async()=>{
  const previous='b'.repeat(40);
  const enabled=await fixture();
  const disabled=await fixture();
  const bookHTML='<link href="https://www.recipavo.com/"><button class="recipe-book-trigger">Oma reseptikirja</button>';
  const publicHTML='<link href="https://www.recipavo.com/"><main>Kermainen lohipata</main>';
  const corpus=JSON.stringify({schemaVersion:1,revision:sha,recipes:[{recipeId:'fixture'}]});
  try {
    await writeFile(join(enabled,'index.html'),bookHTML);
    await mkdir(join(enabled,'data'));
    await assert.rejects(()=>verifyArtifact(enabled,sha,{stamp:true,bookMode:'on'}),/lacks a regular corpus/);
    await writeFile(join(enabled,'data/recipe-book-corpus.json'),corpus.replace(sha,previous));
    await assert.rejects(()=>verifyArtifact(enabled,sha,{bookMode:'on'}),/must match the release SHA/);
    await writeFile(join(enabled,'data/recipe-book-corpus.json'),corpus);
    await verifyArtifact(enabled,sha,{stamp:true,bookMode:'on'});
    await verifyArtifact(enabled,sha,{bookMode:'on'});
    await writeFile(join(disabled,'index.html'),publicHTML);
    await verifyArtifact(disabled,previous,{stamp:true,bookMode:'off'});
    await mkdir(join(disabled,'data'));
    await writeFile(join(disabled,'data/recipe-book-corpus.json'),corpus);
    await assert.rejects(()=>verifyArtifact(disabled,previous,{bookMode:'off'}),/OFF artifact contains a corpus/);
    await rm(join(disabled,'data/recipe-book-corpus.json'));

    const calls=[];
    const published=(revision,mode,{status,artifactCorpus,showTrigger}={})=>async(url,init)=>{
      assert.equal(init.method,undefined,'only GET requests');
      assert.equal(init.redirect,'manual');
      const path=new URL(url).pathname;
      calls.push(path);
      const html=new Headers({'x-recipavo-commit':revision,'x-recipavo-book-mode':mode});
      if(path==='/') return new Response((showTrigger ?? mode==='on')?bookHTML:publicHTML,{headers:html});
      if(path==='/api/recipe-book-check') return new Response('{}',{
        status:status ?? (mode==='on'?405:404),headers:{'cache-control':'private, no-store','content-type':'application/json'}
      });
      return new Response(artifactCorpus ?? (mode==='on'?corpus:'missing'),{status:mode==='on'?200:404,headers:html});
    };
    assert.deepEqual(await verifyBookLive({sha,mode:'on',fetcher:published(sha,'on')}),{sha,bookMode:'on'});
    await assert.rejects(()=>verifyBookLive({sha,mode:'on',fetcher:published(sha,'on',{status:404})}),/runtime or cache policy/);
    await assert.rejects(()=>verifyBookLive({sha,mode:'on',fetcher:published(sha,'on',{artifactCorpus:corpus.replace(sha,previous)})}),/must match the release SHA/);
    await assert.rejects(()=>verifyBookLive({sha,mode:'off',fetcher:published(previous,'off')}),/home SHA or mode mismatch/);
    await assert.rejects(()=>verifyBookLive({sha:previous,mode:'off',fetcher:published(previous,'off',{showTrigger:true})}),/public trigger disagrees/);
    assert.deepEqual(await verifyBookLive({sha:previous,mode:'off',fetcher:published(previous,'off')}),{sha:previous,bookMode:'off'});
    assert.deepEqual(new Set(calls),new Set(['/','/api/recipe-book-check','/data/recipe-book-corpus.json']));
  }finally{
    await rm(enabled,{recursive:true,force:true});
    await rm(disabled,{recursive:true,force:true});
  }
});

test('Recipe book flags and postflight are only wired through the protected SHA workflow',async()=>{
  const text=(await readFile(new URL('../.github/workflows/recipavo-production-manual.yml',import.meta.url),'utf8')).replaceAll('\r\n','\n');
  assert.match(text,/book_mode:\n[\s\S]*?default: 'off'/);
  assert.match(text,/BOOK_APPROVED_RELEASE: \$\{\{ vars\.RECIPAVO_BOOK_APPROVED_RELEASE \}\}/);
  assert.match(text,/VITE_RECIPAVO_BOOK_ENABLED: \$\{\{ steps\.feedback\.outputs\.book_enabled \}\}/);
  assert.match(text,/export RECIPAVO_BOOK_RELEASE_SHA="\$RELEASE_SHA"/);
  assert.match(text,/book-live-verify "\$RELEASE_SHA"/);
  assert.match(text,/book-deployment-verify "\$RELEASE_SHA"/);
  assert.doesNotMatch(text,/VITE_RECIPAVO_BOOK_SERVICE_KEY/);
});


test('Canonical production deployment must itself bind recipe book mode and SHA',async()=>{
  const publicKey='sb_publishable_fixture';
  const env={RELEASE_BOOK_MODE:'on',BOOK_APPROVED_RELEASE:'on:'+sha,BOOK_PUBLIC_KEY:publicKey,
    CLOUDFLARE_ACCOUNT_ID:'b'.repeat(32),CLOUDFLARE_API_TOKEN:'fixture'};
  const plain=value=>({type:'plain_text',value});
  const bindings={
    RECIPAVO_BOOK_ENABLED:plain('true'),
    RECIPAVO_BOOK_ALLOWED_ORIGIN:plain('https://www.recipavo.com'),
    RECIPAVO_BOOK_RELEASE_SHA:plain(sha),
    RECIPAVO_BOOK_PUBLISHABLE_KEY:plain(publicKey),
    RECIPAVO_BOOK_SERVICE_KEY:{type:'secret_text'}
  };
  const makeProject=()=>{
    const project=structuredClone(cf);
    project.result.deployment_configs.production.env_vars=structuredClone(bindings);
    project.result.canonical_deployment={
      project_name:PROJECT, environment:'production',latest_stage:{name:'deploy',status:'success'},
      deployment_trigger:{metadata:{branch:'production',commit_hash:sha}},env_vars:structuredClone(bindings)
    };
    return project;
  };
  const check=(project,cfg=env)=>cloudflarePreflight({sha,env:cfg,verifyDeployment:true,fetcher:async(url,init)=>{
    assert.match(url,/\/pages\/projects\/recipavo-site$/);
    assert.equal(init.method,undefined);
    return response(project);
  }});
  assert.equal((await check(makeProject())).bookEnabled,true);
  for(const [mutate,message] of [
    [d=>{d.env_vars.RECIPAVO_BOOK_RELEASE_SHA=plain('f'.repeat(40));},/runtime SHA/],
    [d=>{d.env_vars.RECIPAVO_BOOK_ENABLED=plain('false');},/runtime must be ON/],
    [d=>{delete d.env_vars;},/bindings are unavailable/],
    [d=>{d.deployment_trigger.metadata.commit_hash='f'.repeat(40);},/canonical production deployment/],
    [d=>{d.environment='preview';},/canonical production deployment/],
    [d=>{d.latest_stage.status='failure';},/canonical production deployment/]
  ]){
    const project=makeProject();
    mutate(project.result.canonical_deployment);
    await assert.rejects(()=>check(project),message);
  }
  const off=makeProject();
  off.result.deployment_configs.production.env_vars={};
  await assert.rejects(()=>check(off,{...env,RELEASE_BOOK_MODE:'off'}),/runtime must be OFF/);
  off.result.canonical_deployment.env_vars={};
  assert.equal((await check(off,{...env,RELEASE_BOOK_MODE:'off'})).bookEnabled,false);
});
