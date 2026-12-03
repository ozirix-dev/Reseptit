// Normal request through Wrangler Pages dev, plus isolated workerd fault cases.
// Requires prebuilt site/dist and local-only Supabase test credentials.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {createRecordedRuntimeProposal,recordRuntimeRecovery,writeRuntimeReport}=require("./recipe-book-runtime-report.cjs");
const path=require("node:path");
const {spawn,execFileSync}=require("node:child_process");
const {randomUUID}=require("node:crypto");
const net=require("node:net");
const head=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();
assert.equal(head,process.env.RECIPAVO_QA_HEAD);
const api="http://127.0.0.1:58521", origin="http://127.0.0.1:4173";
const runtime="http://127.0.0.1:4174";
const site=path.resolve("site"),dist=path.join(site,"dist");
const corpusPath=path.join(dist,"data","recipe-book-corpus.json");
assert.ok(fs.existsSync(corpusPath),"Missing prebuilt site/dist corpus (build first)");
const corpus=JSON.parse(fs.readFileSync(corpusPath,"utf8"));
assert.match(corpus.revision,/^[a-f0-9]{40}$/);
assert.equal(corpus.revision,head,"Prebuilt corpus must match exact test HEAD");
const publishable=process.env.BOOK_TEST_PUBLISHABLE,service=process.env.BOOK_TEST_SERVICE;
const jwt=process.env.BOOK_TEST_SERVICE_ROLE_JWT;
assert.ok(publishable?.startsWith("sb_publishable_")&&service?.startsWith("sb_secret_"));
assert.ok(jwt?.split(".").length===3,"Local service_role JWT required");
const claims=JSON.parse(Buffer.from(jwt.split(".")[1],"base64url").toString("utf8"));
assert.equal(claims.role,"service_role");
const vars=path.join(site,".dev.vars");
const alternateVars=path.join(site,".dev.vars.preview");
const fixture="qa-pages-"+randomUUID()+"@example.test";
let worker,recipe,token,userId,otherRecipe,otherToken,otherUserId,proposal,otherProposal;
const createdUsers=[];
const cleanupFailures=[];
const fixtureEmails=new Set();
let createdVars=null;
let workerLog="";
const redact=text=>String(text).replace(/sb_(?:secret|publishable)_[A-Za-z0-9_-]+/g,"[REDACTED_KEY]").replace(/Bearer\s+[A-Za-z0-9._-]+/gi,"Bearer [REDACTED]");
const report={failClosedCases:{requestValidation:"NOT_RUN",bindings:"NOT_RUN",releaseRevision:"NOT_RUN",corpus:"NOT_RUN",supabaseOutage:"NOT_RUN"},faultWorkerCleanup:"NOT_STARTED",test:"pages-supabase-runtime",head,startedAt:new Date().toISOString(),
  runtime:"BLOCKED",auth:"BLOCKED",isolation:"BLOCKED",noStore:"BLOCKED",failClosed:"BLOCKED",
  cleanup:"NOT_RUN",error:null};
async function request(url,body,headers={}){
  return fetch(url,{method:"POST",headers:{"Content-Type":"application/json",...headers},
    body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
}
async function rpc(name,body,key=publishable,access=token){
  const res=await request(api+"/rest/v1/rpc/recipe_book_"+name,body,
    {apikey:key,...(access?{Authorization:"Bearer "+access}:{})});
  const data=await res.json().catch(()=>null);
  if(!res.ok)throw Error(name+" HTTP "+res.status);
  return data;
}
async function verifyPortReleased(){
  // Check only loopback port; do not terminate an unrelated listener.
  for(let attempt=0;attempt<12;attempt++){
    const occupied=await new Promise(resolve=>{
      const socket=net.connect({host:"127.0.0.1",port:4174});
      const done=value=>{socket.destroy();resolve(value);};
      socket.once("connect",()=>done(true));
      socket.once("error",error=>done(error.code!=="ECONNREFUSED"));
      socket.setTimeout(500,()=>done(true));
    });
    if(!occupied)return true;
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  return false;
}
async function createSession(email){
  fixtureEmails.add(email);
  recordRuntimeRecovery("auth-request",email);
  // The admin API is local-only; track the generated user even if OTP verification fails.
  const admin=await request(api+"/auth/v1/admin/generate_link",{type:"magiclink",email},
    {apikey:service,Authorization:"Bearer "+jwt});
  assert.equal(admin.status,200,"Local admin fixture generation");
  const link=await admin.json();
  const id=link.id??link.user?.id;
  if(id){createdUsers.push(id);recordRuntimeRecovery("auth-user",id);}
  const verify=await request(api+"/auth/v1/verify",
    {email,token:link.email_otp??link.properties?.email_otp,type:"email"},
    {apikey:publishable});
  assert.equal(verify.status,200,"Local OTP verification");
  const session=await verify.json();
  assert.ok(session.access_token&&session.user?.id);
  if(!createdUsers.includes(session.user.id)){
    createdUsers.push(session.user.id);
    recordRuntimeRecovery("auth-user",session.user.id);
  }
  return {token:session.access_token,id:session.user.id};
}
async function assertSafeFailure(response,label,expected){
  assert.equal(response.status,expected,label+" status");
  assert.match(response.headers.get("cache-control")??"",/no-store/i,label+" no-store");
  const body=await response.text();
  assert.ok(!body.includes("PRIVATE-RUNTIME-ONLY"),label+" private marker");
  assert.ok(!body.includes(service)&&!body.includes(jwt),label+" secret leak");
}
async function assertPrivateDenied(response,label){
  assert.ok([403,404].includes(response.status),label+" must deny foreign owner");
  assert.match(response.headers.get("cache-control")??"",/no-store/i,label+" no-store");
  const body=await response.text();
  assert.ok(!body.includes("PRIVATE-RUNTIME-ONLY"),label+" private content leak");
  assert.ok(!body.includes(service)&&!body.includes(jwt),label+" secret leak");
}
const write=(action,target,expected_revision,value)=>({action,target,expected_revision,value,
  request_id:randomUUID(),rights_version:action==="propose"?"recipe-proposal-v1":null});
async function waitReady(){
  // The Function intentionally returns 404 before method validation when
  // its fail-closed bindings are absent. Do not confuse that with a missing route.
  const deadline=Date.now()+12000;
  let last="no HTTP response";
  while(Date.now()<deadline){
    if(worker.exitCode!==null)throw Error("Pages dev exited "+worker.exitCode+": "+redact(workerLog.slice(-2500)));
    try{
      const response=await fetch(runtime+"/api/recipe-book-check",{
        method:"GET",signal:AbortSignal.timeout(1200)
      });
      last="GET /api/recipe-book-check HTTP "+response.status;
      if(response.status===405)return;
      if(response.status===404 && workerLog.includes("Ready on http://127.0.0.1:4174")){
        // Distinguish intentional fail-closed 404 from an unregistered route
        // by probing the expected no-auth POST contract with valid Origin.
        const probe=await request(runtime+"/api/recipe-book-check",{id:randomUUID()},{Origin:origin});
        last+="; POST without bearer HTTP "+probe.status;
        if(probe.status===401)return;
        if(probe.status===404)throw Error("Pages Function returned 404 for configured no-auth POST; check .dev.vars bindings and route (fail-closed)");
        throw Error("Pages Function unexpected no-auth POST HTTP "+probe.status);
      }
    }catch(error){
      if(/Pages Function (returned|unexpected)/.test(String(error.message)))throw error;
      last=String(error.message||error);
    }
    await new Promise(resolve=>setTimeout(resolve,200));
  }
  throw Error("Pages Function readiness timeout (12s): "+last+"; "+redact(workerLog.slice(-1200)));
}
async function check(id,authorization,from=origin){
  return request(runtime+"/api/recipe-book-check",{id},{
    Origin:from,...(authorization?{Authorization:"Bearer "+authorization}:{})
  });
}

function resolveFaultRuntime() {
  // Resolve the Miniflare bundled with the already-required Wrangler installation.
  const paths=[site];
  for(const entry of (process.env.PATH??"").split(path.delimiter).filter(Boolean)){
    const bin=entry.replace(/^"|"$/g,"");
    paths.push(path.join(bin,"node_modules","wrangler"));
    if(path.basename(bin)===".bin")paths.push(path.join(path.dirname(bin),"wrangler"));
  }
  for(const root of paths){
    let wrangler;
    try{wrangler=require.resolve("wrangler/package.json",{paths:[root]});}
    catch(error){if(error.code!=="MODULE_NOT_FOUND")throw error;continue;}
    return require(require.resolve("miniflare",{paths:[path.dirname(wrangler)]}));
  }
  throw Error("Wrangler package unavailable to the Pages fault-runtime test");
}
async function runFailClosedCases(values){
  const {Miniflare,convertV4MiniflareOptions}=resolveFaultRuntime();
  const {build}=require(path.join(site,"node_modules/esbuild"));
  const {outputFiles}=await build({
    stdin:{contents:'import { onRequest } from "./functions/api/recipe-book-check"; export default { fetch(request,env) { return onRequest({request,env}); } };',resolveDir:site},
    bundle:true,format:"esm",write:false,
  });
  const fixtures=[
    {name:"bindings",bindings:{...values,RECIPAVO_BOOK_SERVICE_KEY:""},status:404,auth:0,assets:0},
    {name:"releaseRevision",bindings:{...values,RECIPAVO_BOOK_RELEASE_SHA:(head[0]==="a"?"b":"a").repeat(40)},status:503,auth:1,assets:1},
    {name:"corpus",bindings:values,status:503,auth:1,assets:1},
    {name:"supabaseOutage",bindings:values,status:503,auth:1,assets:0},
  ];
  for(const item of fixtures){
    report.failClosedCases[item.name]="FAIL";
    let authCalls=0, assetCalls=0, unexpectedCalls=0;
    const options={
      host:"127.0.0.1",port:0,modules:true,script:outputFiles[0].text,compatibilityDate:"2026-11-21",
      bindings:item.bindings,
      serviceBindings:{ASSETS:async request=>{
        assetCalls++;
        if(new URL(request.url).pathname!=="/data/recipe-book-corpus.json"){
          unexpectedCalls++;
          return new Response(null,{status:404});
        }
        return Response.json(item.name==="corpus"?{...corpus,recipes:[]}:corpus);
      }},
      outboundService:async request=>{
        if(request.method!=="GET"||request.url!==api+"/auth/v1/user"){
          unexpectedCalls++;
          return new Response(null,{status:500});
        }
        authCalls++;
        // Fault injection at the owned worker's network boundary. Shared Supabase stays up.
        if(item.name==="supabaseOutage")return new Response(null,{status:503});
        return fetch(request.url,{
          headers:{apikey:request.headers.get("apikey"),Authorization:request.headers.get("authorization")},
          redirect:"manual",signal:AbortSignal.timeout(6000),
        });
      },
    };
    const faultWorker=new Miniflare(convertV4MiniflareOptions?convertV4MiniflareOptions(options):options);
    try{
      const response=await faultWorker.dispatchFetch(runtime+"/api/recipe-book-check",{
        method:"POST",headers:{Origin:origin,Authorization:"Bearer "+token,"Content-Type":"application/json"},
        body:JSON.stringify({id:proposal.id}),signal:AbortSignal.timeout(10000),
      });
      assert.ok(await response.clone().text()==="{}",item.name+" generic rejection");
      await assertSafeFailure(response,item.name,item.status);
      assert.equal(unexpectedCalls,0,item.name+" unexpected asset or outbound request");
      assert.equal(authCalls,item.auth,item.name+" auth request count");
      assert.equal(assetCalls,item.assets,item.name+" corpus request count");
    }finally{
      try{await faultWorker.dispose();}
      catch(error){report.faultWorkerCleanup="FAIL";throw error;}
    }
    report.failClosedCases[item.name]="PASS";
  }
  report.faultWorkerCleanup="PASS";
}
(async()=>{
  try{
    assert.ok(!fs.existsSync(vars)&&!fs.existsSync(alternateVars),
      "Existing .dev.vars or .dev.vars.preview; refuse to overwrite local credentials");
    assert.ok(await verifyPortReleased(),"Port 4174 already occupied; refuse to touch another process");
    const values={
      RECIPAVO_BOOK_ENABLED:"true",RECIPAVO_BOOK_ALLOWED_ORIGIN:origin,
      RECIPAVO_BOOK_LOCAL_SUPABASE_URL:api,RECIPAVO_BOOK_SERVICE_KEY:service,
      RECIPAVO_BOOK_PUBLISHABLE_KEY:publishable,RECIPAVO_BOOK_RELEASE_SHA:corpus.revision
    };
    // Exclusive create: never overwrite an existing local credentials file.
    // Keep identity so a file replaced during the test cannot be deleted by cleanup.
    recordRuntimeRecovery("vars-request","site/.dev.vars");
    const fd=fs.openSync(vars,"wx",0o600);
    try {
      createdVars={dev:fs.fstatSync(fd).dev,ino:fs.fstatSync(fd).ino};
      recordRuntimeRecovery("vars-file","site/.dev.vars:"+createdVars.dev+":"+createdVars.ino);
      fs.writeFileSync(fd,Object.entries(values).map(([k,v])=>k+"="+v).join("\n")+"\n");
    }finally{fs.closeSync(fd);}
    const npx="npx";
    worker=spawn(npx,["--no-install","wrangler","pages","dev","dist",
      "--port","4174","--ip","127.0.0.1"],
      {cwd:site,stdio:["ignore","pipe","pipe"],shell:process.platform==="win32",windowsHide:true,env:{...process.env,NO_COLOR:"1"}});
    if(worker.pid)recordRuntimeRecovery("wrangler",worker.pid+":4174");
    for(const stream of [worker.stdout,worker.stderr])stream?.on("data",chunk=>{
      workerLog=(workerLog+chunk.toString()).slice(-8000);
    });
    worker.on("error",error=>{workerLog=(workerLog+"\\n"+error.message).slice(-8000);});
    await waitReady();
    report.runtime="PASS";
    const session=await createSession(fixture);
    token=session.token;userId=session.id;
    const second=await createSession("qa-pages-"+randomUUID()+"@example.test");
    otherToken=second.token;otherUserId=second.id;
    assert.notEqual(userId,otherUserId,"Distinct real Auth users required");
    report.auth="PASS";
    const content={title:"qa-runtime-"+randomUUID(),ingredients:[{item:"porkkana",amount:null,unit:""}],
      instructions:["Kypsennä."],servings:null,sourceUrl:null,notes:"PRIVATE-RUNTIME-ONLY"};
    recipe=await rpc("write",write("create",null,null,content));
    recordRuntimeRecovery("recipe",recipe.id);
    proposal=await createRecordedRuntimeProposal(() => rpc("write",write("propose",recipe.id,recipe.revision,null)));
    const missing=await check(proposal.id,null);
    assert.equal(missing.status,401);
    assert.match(missing.headers.get("cache-control")??"",/no-store/i);
    assert.ok(!(await missing.text()).includes("PRIVATE-RUNTIME-ONLY"));
    const wrongOrigin=await check(proposal.id,token,"https://invalid.example");
    assert.equal(wrongOrigin.status,403);
    assert.match(wrongOrigin.headers.get("cache-control")??"",/no-store/i);
    assert.ok(!(await wrongOrigin.text()).includes("PRIVATE-RUNTIME-ONLY"));
    // Request-validation fail-closed cases do not require changing shared bindings.
    await assertSafeFailure(await check(proposal.id,"invalid"),"invalid bearer",401);
    await assertSafeFailure(await check("not-a-uuid",token),"invalid proposal id",400);
    await assertSafeFailure(await request(runtime+"/api/recipe-book-check",
      {id:proposal.id,unexpected:true},{Origin:origin,Authorization:"Bearer "+token}),
      "extra request field",400);
    report.requestFailClosed="PASS";
    report.failClosedCases.requestValidation="PASS";
    const otherContent={...content,title:"qa-foreign-"+randomUUID()};
    otherRecipe=await rpc("write",write("create",null,null,otherContent),publishable,otherToken);
    recordRuntimeRecovery("recipe",otherRecipe.id);
    otherProposal=await createRecordedRuntimeProposal(() =>
      rpc("write",write("propose",otherRecipe.id,otherRecipe.revision,null),publishable,otherToken));
    await assertPrivateDenied(await check(otherProposal.id,token),"A reads B");
    await assertPrivateDenied(await check(proposal.id,otherToken),"B reads A");
    report.isolation="PASS";
    const valid=await check(proposal.id,token);
    assert.equal(valid.status,200,"Real Pages classification should succeed");
    assert.match(valid.headers.get("cache-control")??"",/private.*no-store/i);
    const validBody=JSON.stringify(await valid.json());
    assert.ok(!validBody.includes("PRIVATE-RUNTIME-ONLY"));
    assert.ok(!validBody.includes(service)&&!validBody.includes(jwt),"Success response leaked credentials");
    report.noStore="PASS";
    await runFailClosedCases(values);
    assert.ok(Object.values(report.failClosedCases).every(value=>value==="PASS"));
    report.failClosed="PASS";
  }catch(error){report.error=String(error?.message||error);
    if(report.runtime==="PASS"&&report.auth==="PASS"&&report.isolation==="PASS"&&report.noStore==="PASS")
      report.failClosed="FAIL";
  }finally{
    for(const [owned,access,label] of [[otherRecipe,otherToken,"otherRecipe"],[recipe,token,"recipe"]]){
      if(!owned||!access){if(owned&&!access)cleanupFailures.push(label+": missing owner token");continue;}
      try{await rpc("write",write("delete",owned.id,owned.revision,null),publishable,access);}
      catch(error){cleanupFailures.push(label+": "+redact(error?.message||error));}
    }
    // Verify both recipe and proposal cascade deletion while the owner token still exists.
    for(const [owned,submission,access,label] of [[recipe,proposal,token,"owner"],[otherRecipe,otherProposal,otherToken,"foreign"]]){
      if(!owned||!submission||!access){cleanupFailures.push(label+": incomplete fixture; cascade not verified");continue;}
      try{
        const after=await rpc("read",{recipe_id:null},publishable,access);
        assert.ok(Array.isArray(after?.recipes)&&Array.isArray(after?.proposals),label+" read-back shape");
        assert.ok(!after.recipes.some(row=>row.id===owned.id),label+" recipe still exists");
        assert.ok(!after.proposals.some(row=>row.id===submission.id),label+" proposal still exists");
      }catch(error){cleanupFailures.push(label+" cascade: "+redact(error?.message||error));}
    }
    report.proposalCleanup=Boolean(recipe&&proposal&&otherRecipe&&otherProposal)&&
      !cleanupFailures.some(x=>x.includes("cascade")||x.includes("incomplete fixture")||x.includes("Recipe"))?"PASS":"FAIL";
    // Delete only the synthetic Auth accounts created by this run.
    for(const id of [...new Set(createdUsers)].reverse()){
      try{
        const res=await fetch(api+"/auth/v1/admin/users/"+encodeURIComponent(id),{
          method:"DELETE",headers:{apikey:service,Authorization:"Bearer "+jwt},
          signal:AbortSignal.timeout(8000)});
        if(!res.ok)throw Error("Auth delete HTTP "+res.status);
        const confirm=await fetch(api+"/auth/v1/admin/users/"+encodeURIComponent(id),{
          headers:{apikey:service,Authorization:"Bearer "+jwt},
          signal:AbortSignal.timeout(8000)});
        if(confirm.status!==404)throw Error("Auth deletion not confirmed HTTP "+confirm.status);
      }catch(error){cleanupFailures.push("auth: "+redact(error?.message||error));}
    }
    report.authCleanup=new Set(createdUsers).size===2&&!cleanupFailures.some(x=>x.startsWith("auth:"))?"PASS":
      createdUsers.length===0?"NOT_CREATED":"FAIL";
    // A generated Auth user can exist even if generate_link returned without an id.
    // In that case do not report cleanup as complete.
    if(fixtureEmails.size!==new Set(createdUsers).size){
      report.authCleanup="FAIL";
      cleanupFailures.push("Auth fixture count differs from tracked user IDs");
    }
    report.cleanup=cleanupFailures.length?"FAIL":"BLOCKED";
    if(cleanupFailures.length)report.cleanupError=cleanupFailures.join("; ");
    // Stop only this run's child, and wait for its exit rather than sleeping.
    try {
      if(worker?.pid){
        if(worker.exitCode===null && worker.signalCode===null){
          await new Promise((resolve,reject)=>{
            let settled=false;
            const finish=(error)=>{
              if(settled)return;
              settled=true;clearTimeout(timeout);
              worker.removeListener("exit",onExit);worker.removeListener("error",onError);
              error?reject(error):resolve();
            };
            const onExit=()=>finish();
            const onError=(error)=>finish(error);
            const timeout=setTimeout(()=>finish(Error("Owned Wrangler exit timeout")),6000);
            worker.once("exit",onExit);worker.once("error",onError);
            try {
              if(process.platform==="win32"){
                execFileSync("taskkill",["/PID",String(worker.pid),"/T","/F"],{stdio:"ignore",timeout:5000});
              }else if(!worker.kill("SIGTERM"))finish(Error("Could not signal owned Wrangler"));
              if(worker.exitCode!==null || worker.signalCode!==null)finish();
            }catch(error){finish(error);}
          });
        }
        report.workerCleanup="PASS";
      }else report.workerCleanup="NOT_STARTED";
    }catch(error){
      report.workerCleanup="FAIL";report.cleanup="FAIL";
      report.workerCleanupError=redact(error?.message||error);
    }
    try{
      report.portCleanup=worker?.pid?(await verifyPortReleased()?"PASS":"FAIL"):"NOT_STARTED";
      if(report.portCleanup==="FAIL"){report.cleanup="FAIL";cleanupFailures.push("Wrangler port 4174 still occupied");}
    }catch(error){report.portCleanup="FAIL";report.cleanup="FAIL";cleanupFailures.push("port: "+redact(error?.message||error));}
    try {
      if(createdVars){
        const current=fs.lstatSync(vars);
        assert.ok(current.isFile()&&!current.isSymbolicLink()&&current.dev===createdVars.dev&&current.ino===createdVars.ino,
          "Owned .dev.vars was replaced; refuse to delete");
        fs.unlinkSync(vars);
        report.varsCleanup="PASS";
      }else report.varsCleanup="NOT_CREATED";
    }catch(error){
      report.varsCleanup="FAIL";report.cleanup="FAIL";
      report.varsCleanupError=redact(error?.message||error);
    }
    if(report.faultWorkerCleanup==="FAIL")cleanupFailures.push("fault worker cleanup failed");
    if(cleanupFailures.length){report.cleanup="FAIL";report.cleanupError=cleanupFailures.join("; ");}
    else if(report.authCleanup==="PASS"&&report.proposalCleanup==="PASS"&&
      report.workerCleanup==="PASS"&&report.portCleanup==="PASS"&&report.varsCleanup==="PASS"){
      report.cleanup="PASS";
    }else if(report.cleanup!=="FAIL")report.cleanup="BLOCKED";
    if(report.error)report.runtimeDiagnostic=redact(workerLog.slice(-4000));

    report.finishedAt=new Date().toISOString();
    const file=writeRuntimeReport(report,"pages-runtime");
    console.log(JSON.stringify({...report,report:file},null,2));
    if(["runtime","auth","isolation","noStore","failClosed","cleanup"].some(k=>report[k]!=="PASS") || report.workerCleanup==="FAIL" || report.varsCleanup==="FAIL" || report.portCleanup==="FAIL")
      process.exitCode=1;
  }
})();
