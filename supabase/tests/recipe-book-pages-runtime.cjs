// Real wrangler Pages dev runtime acceptance. No handler imports or mocked fetch.
// Requires prebuilt site/dist and local-only Supabase test credentials.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {spawn,execFileSync}=require("node:child_process");
const {randomUUID}=require("node:crypto");
const head=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();
assert.equal(head,process.env.RECIPAVO_QA_HEAD);
const api="http://127.0.0.1:58521", origin="http://127.0.0.1:4173";
const runtime="http://127.0.0.1:4174";
const site=path.resolve("site"),dist=path.join(site,"dist");
const corpusPath=path.join(dist,"data","recipe-book-corpus.json");
assert.ok(fs.existsSync(corpusPath),"Missing prebuilt site/dist corpus (build first)");
const corpus=JSON.parse(fs.readFileSync(corpusPath,"utf8"));
assert.match(corpus.revision,/^[a-f0-9]{40}$/);
const publishable=process.env.BOOK_TEST_PUBLISHABLE,service=process.env.BOOK_TEST_SERVICE;
const jwt=process.env.BOOK_TEST_SERVICE_ROLE_JWT;
assert.ok(publishable?.startsWith("sb_publishable_")&&service?.startsWith("sb_secret_"));
assert.ok(jwt?.split(".").length===3,"Local service_role JWT required");
const claims=JSON.parse(Buffer.from(jwt.split(".")[1],"base64url").toString("utf8"));
assert.equal(claims.role,"service_role");
const vars=path.join(site,".dev.vars");
const alternateVars=path.join(site,".dev.vars.preview");
const fixture="qa-pages-"+randomUUID()+"@example.test";
let worker,recipe,token,userId;
let createdVars=null;
let workerLog="";
const redact=text=>String(text).replace(/sb_(?:secret|publishable)_[A-Za-z0-9_-]+/g,"[REDACTED_KEY]").replace(/Bearer\s+[A-Za-z0-9._-]+/gi,"Bearer [REDACTED]");
const report={test:"pages-supabase-runtime",head,startedAt:new Date().toISOString(),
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
(async()=>{
  try{
    assert.ok(!fs.existsSync(vars)&&!fs.existsSync(alternateVars),
      "Existing .dev.vars or .dev.vars.preview; refuse to overwrite local credentials");
    const values={
      RECIPAVO_BOOK_ENABLED:"true",RECIPAVO_BOOK_ALLOWED_ORIGIN:origin,
      RECIPAVO_BOOK_LOCAL_SUPABASE_URL:api,RECIPAVO_BOOK_SERVICE_KEY:service,
      RECIPAVO_BOOK_PUBLISHABLE_KEY:publishable,RECIPAVO_BOOK_RELEASE_SHA:corpus.revision
    };
    // Exclusive create: never overwrite an existing local credentials file.
    // Keep identity so a file replaced during the test cannot be deleted by cleanup.
    const fd=fs.openSync(vars,"wx",0o600);
    try {
      createdVars={dev:fs.fstatSync(fd).dev,ino:fs.fstatSync(fd).ino};
      fs.writeFileSync(fd,Object.entries(values).map(([k,v])=>k+"="+v).join("\n")+"\n");
    }finally{fs.closeSync(fd);}
    const npx="npx";
    worker=spawn(npx,["--no-install","wrangler","pages","dev","dist",
      "--port","4174","--ip","127.0.0.1"],
      {cwd:site,stdio:["ignore","pipe","pipe"],shell:process.platform==="win32",windowsHide:true,env:{...process.env,NO_COLOR:"1"}});
    for(const stream of [worker.stdout,worker.stderr])stream?.on("data",chunk=>{
      workerLog=(workerLog+chunk.toString()).slice(-8000);
    });
    worker.on("error",error=>{workerLog=(workerLog+"\\n"+error.message).slice(-8000);});
    await waitReady();
    report.runtime="PASS";
    const admin=await request(api+"/auth/v1/admin/generate_link",{type:"magiclink",email:fixture},
      {apikey:service,Authorization:"Bearer "+jwt});
    assert.equal(admin.status,200,"Local admin fixture generation");
    const link=await admin.json();
    const verify=await request(api+"/auth/v1/verify",
      {email:fixture,token:link.email_otp??link.properties?.email_otp,type:"email"},
      {apikey:publishable});
    assert.equal(verify.status,200,"Local OTP verification");
    const session=await verify.json();
    token=session.access_token;userId=session.user.id;
    assert.ok(token&&userId);
    report.auth="PASS";
    const content={title:"qa-runtime-"+randomUUID(),ingredients:[{item:"porkkana",amount:null,unit:""}],
      instructions:["Kypsennä."],servings:null,sourceUrl:null,notes:"PRIVATE-RUNTIME-ONLY"};
    recipe=await rpc("write",write("create",null,null,content));
    const proposal=await rpc("write",write("propose",recipe.id,recipe.revision,null));
    const missing=await check(proposal.id,null);
    assert.equal(missing.status,401);
    const wrongOrigin=await check(proposal.id,token,"https://invalid.example");
    assert.equal(wrongOrigin.status,403);
    const wrongId=await check(randomUUID(),token);
    assert.equal(wrongId.status,404);
    report.isolation="PASS";
    const valid=await check(proposal.id,token);
    assert.equal(valid.status,200,"Real Pages classification should succeed");
    assert.match(valid.headers.get("cache-control")??"",/private.*no-store/i);
    assert.ok(!JSON.stringify(await valid.json()).includes("PRIVATE-RUNTIME-ONLY"));
    report.noStore="PASS";
    report.failClosed="PASS";
  }catch(error){report.error=String(error?.message||error);
    if(report.runtime==="PASS"&&report.auth==="PASS"&&report.isolation==="PASS"&&report.noStore==="PASS")
      report.failClosed="FAIL";
  }finally{
    if(recipe&&token){
      try{await rpc("write",write("delete",recipe.id,recipe.revision,null));report.cleanup="PASS";}
      catch(error){report.cleanup="FAIL";report.cleanupError=String(error?.message||error);}
    }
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
    if(report.error)report.runtimeDiagnostic=redact(workerLog.slice(-4000));
    report.finishedAt=new Date().toISOString();
    fs.mkdirSync("qa-results",{recursive:true});
    const file=path.resolve("qa-results","pages-runtime-"+report.finishedAt.replace(/[:.]/g,"-")+".json");
    fs.writeFileSync(file,JSON.stringify(report,null,2)+"\n");
    console.log(JSON.stringify({...report,report:file},null,2));
    if(["runtime","auth","isolation","noStore","failClosed","cleanup"].some(k=>report[k]!=="PASS") || report.workerCleanup==="FAIL" || report.varsCleanup==="FAIL")
      process.exitCode=1;
  }
})();
