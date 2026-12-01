// Isolated negative acceptance tests for the real Pages Function implementation.
// Does not start or stop local Supabase, Wrangler, or a browser.
// Run from repository root: node --test supabase/tests/recipe-book-fail-closed.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');

const root=path.resolve(__dirname,'../..');
const entry=path.join(root,'site/functions/api/recipe-book-check.ts');
const release='a'.repeat(40);
const origin='http://127.0.0.1:4173';
const api='http://127.0.0.1:58521';
const proposal=randomUUID();
const user=randomUUID();
const key='sb_secret_synthetic_test_only';
const publicKey='sb_publishable_synthetic_test_only';
const token='synthetic.jwt.token.with.more_than_twenty_characters';

let handler;
async function loadHandler(){
  if(handler)return handler;
  if(!fs.existsSync(entry))throw Error('Missing source: '+entry);
  let esbuild;
  try {esbuild=require(path.join(root,'site/node_modules/esbuild'));}
  catch {try{esbuild=require('esbuild');}catch{throw Error('esbuild missing; install existing project dependencies before running isolated test');}}
  const result=await esbuild.build({entryPoints:[entry],bundle:true,platform:'node',format:'cjs',write:false,logLevel:'silent',target:'node22'});
  const module={exports:{}};
  new Function('module','exports','require',result.outputFiles[0].text)(module,module.exports,require);
  assert.equal(typeof module.exports.onRequest,'function','Real Pages handler export');
  handler=module.exports.onRequest;
  return handler;
}
function env(overrides={}){
  return {
    RECIPAVO_BOOK_ENABLED:'true',RECIPAVO_BOOK_ALLOWED_ORIGIN:origin,
    RECIPAVO_BOOK_SERVICE_KEY:key,RECIPAVO_BOOK_PUBLISHABLE_KEY:publicKey,
    RECIPAVO_BOOK_RELEASE_SHA:release,RECIPAVO_BOOK_LOCAL_SUPABASE_URL:api,
    ASSETS:{fetch:async()=>Response.json({schemaVersion:1,revision:release,recipes:[validRecipe()]})},
    ...overrides,
  };
}
function validRecipe(){return {recipeId:'synthetic-fi',title:'Synthetic public',locale:'fi',servings:1,ingredients:[],instructions:[],sourcePath:'/fi/synthetic-fi/'};}
function request(){return new Request('http://127.0.0.1:4174/api/recipe-book-check',{
  method:'POST',headers:{Origin:origin,Authorization:'Bearer '+token,'Content-Type':'application/json'},
  body:JSON.stringify({id:proposal})
});}
async function verify(label,options){
  const onRequest=await loadHandler();
  const original=globalThis.fetch;
  const calls=[];
  const assetCalls=[];
  const bindings=env(options.overrides);
  if(bindings.ASSETS){
    const source=bindings.ASSETS;
    bindings.ASSETS={fetch:async input=>{assetCalls.push(String(input.url||input));return source.fetch(input);}};
  }
  globalThis.fetch=async (input,init={})=>{
    calls.push({url:String(input),method:init.method||'GET'});
    if(options.outage)throw Error('synthetic isolated Supabase outage');
    if(String(input).endsWith('/auth/v1/user'))return Response.json({id:user,is_anonymous:false});
    throw Error('Unexpected external request: '+String(input));
  };
  try{
    const response=await onRequest({request:request(),env:bindings});
    assert.equal(response.status,options.status,label+' status');
    assert.match(response.headers.get('cache-control')||'',/private.*no-store/i,label+' cache policy');
    const body=await response.text();
    assert.ok(!body.includes(key)&&!body.includes(publicKey)&&!body.includes(token),label+' secrets');
    assert.ok(!body.includes('PRIVATE-RUNTIME-ONLY'),label+' private data');
    assert.ok(!calls.some(call=>/recipe_book_check_(finish|input)/.test(call.url)),label+' no check RPC');
    if(options.expectedAssets!==undefined)assert.equal(assetCalls.length,options.expectedAssets,label+' corpus fetch count');
    if(options.noNetwork)assert.equal(calls.length,0,label+' must fail before network');
  }finally{globalThis.fetch=original;}
}
// All tests execute serially: the real handler uses global fetch, replaced only within each case.
test('missing or malformed service/feature/endpoint bindings fail closed',async()=>{
  for(const [name,overrides] of [
    ['missing service',{RECIPAVO_BOOK_SERVICE_KEY:undefined}],
    ['bad service',{RECIPAVO_BOOK_SERVICE_KEY:'bad'}],
    ['disabled',{RECIPAVO_BOOK_ENABLED:'false'}],
    ['missing feature flag',{RECIPAVO_BOOK_ENABLED:undefined}],
    ['missing publishable key',{RECIPAVO_BOOK_PUBLISHABLE_KEY:undefined}],
    ['malformed publishable key',{RECIPAVO_BOOK_PUBLISHABLE_KEY:'invalid'}],
    ['missing local endpoint origin binding',{RECIPAVO_BOOK_ALLOWED_ORIGIN:undefined}],
    ['wrong endpoint',{RECIPAVO_BOOK_LOCAL_SUPABASE_URL:'http://127.0.0.1:59999'}],
  ])await verify(name,{overrides,status:404,noNetwork:true,expectedAssets:0});
});
test('wrong release SHA rejects before any check_finish mutation',async()=>{
  await verify('release mismatch',{overrides:{RECIPAVO_BOOK_RELEASE_SHA:'b'.repeat(40)},status:503,expectedAssets:1});
});
test('missing or invalid public corpus fails closed',async()=>{
  for(const [name,response] of [
    ['missing corpus',new Response('',{status:404})],
    ['wrong schema',Response.json({schemaVersion:2,revision:release,recipes:[validRecipe()]})],
    ['invalid recipe route',Response.json({schemaVersion:1,revision:release,recipes:[{...validRecipe(),sourcePath:'../unsafe'}]})],
    ['malformed corpus',Response.json({schemaVersion:1,revision:release,recipes:[]})],
  ])await verify(name,{overrides:{ASSETS:{fetch:async()=>response.clone()}},status:503,expectedAssets:1});
});
test('missing ASSETS binding fails closed',async()=>{
  await verify('missing assets',{overrides:{ASSETS:undefined},status:503,expectedAssets:0});
});
test('isolated Supabase network outage fails closed',async()=>{
  await verify('auth network outage',{outage:true,status:503,expectedAssets:0});
});
