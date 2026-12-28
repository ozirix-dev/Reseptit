const { locale, entryPath, copy, openDialog } = require("./recipe-book-qa-locale.cjs");
// Local-only, self-cleaning editorial browser fixture. Never use against production.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {recordRuntimeRecovery,writeRuntimeReport}=require("./recipe-book-runtime-report.cjs");
const {observePreviewBuild}=require("./recipe-book-qa-preview.cjs");
const {createFixtureAdmin}=require("./recipe-book-qa-fixtures.cjs");
let fixtures;
const path=require("node:path");
const {randomUUID}=require("node:crypto");
const {execFileSync}=require("node:child_process");
const {chromium}=require(process.env.RECIPAVO_PLAYWRIGHT_CORE||"playwright-core");
const base="http://127.0.0.1:4173", api="http://127.0.0.1:58521", mail="http://127.0.0.1:58524";
const head=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();
assert.equal(head,process.env.RECIPAVO_QA_HEAD,"HEAD mismatch");
const pub=process.env.BOOK_TEST_PUBLISHABLE, service=process.env.BOOK_TEST_SERVICE;
assert.ok(pub&&service,"Local Supabase keys missing");
const prefix="qa-editor-"+randomUUID();
const created=[];
let browser,editorId,granted=false;
const report={test:"recipe-book-editorial-browser",locale,head,startedAt:new Date().toISOString(),
  editorial:"BLOCKED",decisions:"BLOCKED",cleanup:"NOT_RUN",editorGrantCleanup:"NOT_NEEDED",error:null};
const write=(action,target,expected_revision,value)=>({
  action,target,expected_revision,value,request_id:randomUUID(),
  rights_version:action==="propose"?"recipe-proposal-v1":null
});
async function rpc(name,body,token,key=pub){
  const res=await fetch(api+"/rest/v1/rpc/recipe_book_"+name,{
    method:"POST",headers:{apikey:key,"Content-Type":"application/json",
      ...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(body)
  });
  const result=await res.json().catch(()=>null);
  if(!res.ok)throw Error(name+" HTTP "+res.status+" "+(result?.code||""));
  return result;
}
let database;
function db(sql){
  if(!database){
    const config=require("node:fs").readFileSync(path.join(process.env.SUPABASE_WORKDIR || ".", "supabase/config.jsonc"),"utf8");
    const project=config.match(/^\s*"project_id"\s*:\s*"([a-z0-9-]+)"/m)?.[1];
    assert.ok(project,"Local Supabase project identifier unavailable");
    const container="supabase_db_"+project;
    const metadata=JSON.parse(execFileSync("docker",["inspect","--format",
      "{{json .NetworkSettings.Ports}}",container],{encoding:"utf8",timeout:10000}));
    const label=execFileSync("docker",["inspect","--format",
      '{{index .Config.Labels "com.supabase.cli.project"}}',container],{encoding:"utf8",timeout:10000}).trim();
    assert.equal(label,project,"Local Supabase container project differs");
    assert.ok(metadata?.["5432/tcp"]?.some(binding=>binding.HostPort==="58522"),"Local Supabase DB port differs");
    database=container;
  }
  return execFileSync("docker",["exec",database,"psql","-X","-v","ON_ERROR_STOP=1",
    "-At","-U","postgres","-d","postgres","-c",sql],{encoding:"utf8",timeout:12000}).trim();
}
function grantEditor(id){
  assert.match(id,/^[a-f0-9-]{36}$/i);
  assert.equal(db("select count(*) from recipe_book.editorial_users where user_id='"+id+"'"),"0",
    "Editor fixture already has editorial rights; refuse to modify");
  recordRuntimeRecovery("editor-role",id);
  db("insert into recipe_book.editorial_users(user_id) values ('"+id+"')");
  granted=true;
}
function revokeEditor(id){
  assert.match(id,/^[a-f0-9-]{36}$/i);
  db("delete from recipe_book.editorial_users where user_id='"+id+"'");
  assert.equal(db("select count(*) from recipe_book.editorial_users where user_id='"+id+"'"),"0","Owned test role still exists");
  granted=false;
}
async function login(page,dialog,role){
  const email=prefix+"-"+role+"@example.test";
  const fixtureId=await fixtures.create(email);
  await dialog.getByLabel(copy.email).fill(email);
  await dialog.getByRole("button",{name:copy.send}).click();
  await dialog.getByLabel(copy.code).waitFor();
  let otp;
  for(let i=0;i<40;i++){
    const response=await page.request.get(mail+"/api/v1/messages");
    const {messages}=await response.json();
    const m=messages.find(x=>x.To?.some(a=>String(a.Address).toLowerCase()===email));
    if(m){
      const raw=await (await page.request.get(mail+"/api/v1/message/"+m.ID)).json();
      const match=/\b[0-9]{6}\b/.exec(raw.Text??"")||/>\s*([0-9]{6})\s*</.exec(raw.HTML??"");
      if(match){otp=match[1]||match[0];break;}
    }
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  assert.ok(otp,"Local OTP unavailable for "+role);
  const verify=page.waitForResponse(r=>r.url().startsWith(api+"/auth/v1/verify")&&r.request().method()==="POST");
  await dialog.getByLabel(copy.code).fill(otp);
  await dialog.getByRole("button",{name:copy.signIn,exact:true}).click();
  const session=await (await verify).json();
  assert.equal(session.user?.id,fixtureId,"Synthetic Auth identity mismatch");
  assert.ok(session.access_token&&session.user?.id);
  await dialog.getByRole("heading",{name:copy.recipes,exact:true}).waitFor();
  return session;
}
(async()=>{
  try{
    fixtures=createFixtureAdmin();
    assert.match(process.env.BRAVE_PATH ?? "", /[\\/]brave\.exe$/i, "Local Brave required");
    browser=await chromium.launch({executablePath:process.env.BRAVE_PATH,headless:false});
    async function openBook(role) {
      // Keep each owner signed in in an isolated context for status checks and cleanup.
      const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:"block"});
      await context.route("**/*",route=>[base,api,mail].includes(new URL(route.request().url()).origin)
        ?route.continue():route.abort());
      const page=await context.newPage();
      const assertPreviewBuild=await observePreviewBuild(page,base,head);
      await page.goto(base+entryPath);
      await assertPreviewBuild();
      const dialog=await openDialog(page);
      const session=await login(page,dialog,role);
      return {page,dialog,session,assertPreviewBuild};
    }
    const value={title:"",ingredients:[{item:"porkkana",amount:null,unit:""}],
      instructions:["Kypsennä."],servings:null,sourceUrl:null,notes:prefix+"-PRIVATE"};
    const proposals=[];
    // The global queue crosses the 100-row cursor with at most 20 open per owner.
    let owner;
    for(let i=0;i<101;i++){
      if(i%20===0)owner=(await openBook("owner-"+Math.floor(i/20))).session;
      const ownerToken=owner.access_token;
      const recipe=await rpc("write",write("create",null,null,
        {...value,title:prefix+"-"+String(i).padStart(3,"0")}),ownerToken);
      created.push({recipe,ownerToken});
      recordRuntimeRecovery("recipe",recipe.id);
      const proposal=await rpc("write",write("propose",recipe.id,recipe.revision,null),ownerToken);
      proposals.push({id:proposal.id,ownerToken});
      recordRuntimeRecovery("proposal",proposal.id);
      const args={proposal_id:proposal.id,submitter:owner.user.id};
      const input=await rpc("check_input",args,null,service);
      assert.equal("notes" in input.snapshot,false,"Private notes in editorial snapshot");
      assert.equal(await rpc("check_finish_v2",{...args,queue_revision:input.queueRevision,
        assessment:"owner_review_pending",visible_assessment:"review_pending",corpus_revision:head,
        public_matches:[],review_detail:{fixture:true}},null,service),true);
    }
    const {page,dialog,session:editor,assertPreviewBuild}=await openBook("editor");
    editorId=editor.user.id;
    grantEditor(editorId);
    await dialog.getByRole("button",{name:copy.refresh}).click();
    const heading=dialog.getByRole("heading",{name:copy.editorial});
    await heading.waitFor({timeout:15000});
    const rows=dialog.locator("article");
    await rows.first().waitFor();
    assert.equal(await rows.count(),100,"First editorial page should contain 100 rows");
    const more=dialog.getByRole("button",{name:copy.moreEditorial});
    await more.focus();
    await page.keyboard.press("Enter");
    await rows.nth(100).waitFor({timeout:15000});
    assert.equal(await rows.count(),101);
    assert.equal(await more.count(),0);
    const titles=await rows.locator("h4").allTextContents();
    assert.equal(new Set(titles).size,101,"Duplicate editorial rows");
    assert.ok(titles.every(t=>t.startsWith(prefix)),"Unexpected editorial fixture");
    assert.ok(!(await dialog.innerText()).includes(prefix+"-PRIVATE"),"Private notes leaked");
    report.editorial="PASS";
    const decisions=[
      ["approved_for_preparation",copy.approve],
      ["changes_requested",copy.changes],
      ["rejected",copy.reject]
    ];
    for(let i=0;i<decisions.length;i++){
      const [decision,label]=decisions[i];
      const fixtureIndex=98+i;
      const title=prefix+"-"+String(fixtureIndex).padStart(3,"0");
      const article=dialog.locator("article").filter({has:page.getByRole("heading",{name:title,exact:true})});
      await article.getByRole("button",{name:label,exact:true}).click();
      await article.waitFor({state:"detached",timeout:15000});
      const own=await rpc("read",{},proposals[fixtureIndex].ownerToken);
      assert.equal(own.proposals.find(p=>p.id===proposals[fixtureIndex].id)?.status,decision,
        "Owner status did not update for "+decision);
    }
    // A revoked editor's existing session must immediately lose both UI and API access.
    revokeEditor(editorId);
    report.editorGrantCleanup="PASS";
    await assert.rejects(rpc("cursor_page",{kind:"editorial",after_cursor:null},editor.access_token),
      /cursor_page HTTP 403 42501/);
    await assert.rejects(rpc("page",{kind:"editorial",page_offset:0},editor.access_token),
      /page HTTP 403 42501/);
    await assert.rejects(rpc("editorial",{},editor.access_token), /editorial HTTP 403 42501/);
    await assert.rejects(rpc("editorial",{proposal_id:proposals[0].id,
      expected_revision:created[0].recipe.revision,decision:"rejected"},editor.access_token),
      /editorial HTTP 403 42501/);
    await dialog.getByRole("button",{name:copy.refresh,exact:true}).click();
    await heading.waitFor({state:"detached",timeout:10000});
    assert.equal(await rows.count(),0);
    await dialog.getByRole("heading",{name:copy.recipes,exact:true}).waitFor();
    report.revokedSession="PASS";
    await assertPreviewBuild();
    report.appBuild="PASS";
    report.decisions="PASS";
  }catch(error){
    report.error=String(error?.message||error);
    if(report.editorial!=="PASS")report.editorial="FAIL";
    else report.decisions="FAIL";
  }finally{
    // Revoke role before deleting recipes. Failure is a hard FAIL, never silently PASS.
    if(granted&&editorId){
      try{revokeEditor(editorId);report.editorGrantCleanup="PASS";}
      catch(error){report.editorGrantCleanup="FAIL";report.editorGrantError=String(error?.message||error);}
    }
    if(created.length){
      const failures=[];
      for(const {recipe:item,ownerToken} of created.reverse()){
        try{await rpc("write",write("delete",item.id,item.revision,null),ownerToken);}
        catch(error){failures.push({id:item.id,error:String(error?.message||error)});}
      }
      report.cleanup=failures.length?"FAIL":"PASS";
      if(failures.length)report.cleanupFailures=failures;
    }
    if(browser){
      try{await browser.close();}
      catch{report.cleanup="FAIL";}
    }
    report.authCleanup=fixtures ? await fixtures.cleanup() : "NOT_CREATED";
    if(report.authCleanup!=="PASS")report.cleanup="FAIL";
    report.finishedAt=new Date().toISOString();
    const file=writeRuntimeReport(report,"editorial");
    console.log(JSON.stringify({...report,report:file},null,2));
    if(report.editorial!=="PASS"||report.decisions!=="PASS"||
       report.cleanup!=="PASS"||report.editorGrantCleanup!=="PASS")process.exitCode=1;
  }
})();
