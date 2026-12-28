const { locale, entryPath, copy, openDialog } = require("./recipe-book-qa-locale.cjs");
// Repeatable, self-cleaning Playwright acceptance test for 100+ private recipes.
// Only synthetic local accounts. No DB reset or editor grants.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const {recordRuntimeRecovery,writeRuntimeReport}=require("./recipe-book-runtime-report.cjs");
const {observePreviewBuild}=require("./recipe-book-qa-preview.cjs");
const {createFixtureAdmin}=require("./recipe-book-qa-fixtures.cjs");
let fixtures;
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const { chromium } = require(process.env.RECIPAVO_PLAYWRIGHT_CORE || "playwright-core");
const base = "http://127.0.0.1:4173";
const api = "http://127.0.0.1:58521";
const mail = "http://127.0.0.1:58524";
const expected = process.env.RECIPAVO_QA_HEAD;
const head = execFileSync("git", ["rev-parse","HEAD"], {encoding:"utf8"}).trim();
assert.ok(expected && head === expected, "Expected exact RECIPAVO_QA_HEAD");
const pub = process.env.BOOK_TEST_PUBLISHABLE;
assert.ok(pub, "BOOK_TEST_PUBLISHABLE required (local publishable key)");
const service = process.env.BOOK_TEST_SERVICE;
assert.ok(service?.startsWith("sb_secret_"), "Local service key required for owned projection fixtures");
const prefix = "qa-page-"+randomUUID();
const created = [];
let token, ownerId, browser;
const report = {head, test:"recipe-book-browser-pagination",locale, startedAt:new Date().toISOString(),
  recipes:"BLOCKED", proposals:"BLOCKED", projection:"BLOCKED", editorial:"BLOCKED", cleanup:"NOT_RUN", error:null};
async function rpc(name,body,{key=pub,session=token}={}) {
  const response = await fetch(api+"/rest/v1/rpc/recipe_book_"+name,{
    method:"POST",headers:{apikey:key,...(session?{Authorization:"Bearer "+session}:{}),"Content-Type":"application/json"},
    body:JSON.stringify(body)
  });
  const result = await response.json().catch(()=>null);
  if (!response.ok) throw Error(name+" HTTP "+response.status+" "+(result?.code||""));
  return result;
}
const write = (action,target,revision,value)=>({action,target,expected_revision:revision,value,
  request_id:randomUUID(),rights_version:null});
async function login(page,modal) {
  const email=prefix+"@example.test";
  const fixtureId=await fixtures.create(email);
  await modal.getByLabel(copy.email).fill(email);
  await modal.getByRole("button",{name:copy.send}).click();
  await modal.getByLabel(copy.code).waitFor();
  let otp;
  let delivered = false;
  for(let i=0;i<40;i++) {
    const response=await page.request.get(mail+"/api/v1/messages");
    const {messages}=await response.json();
    const message=messages.find(m=>m.To?.some(a=>String(a.Address||"").toLowerCase()===email.toLowerCase()));
    if(message) {
      delivered = true;
      const raw=await (await page.request.get(mail+"/api/v1/message/"+message.ID)).json();
      const match=/\b[0-9]{6}\b/.exec(raw.Text??"") || />\s*([0-9]{6})\s*</.exec(raw.HTML??"");
      if(match){otp=match[1]||match[0];break;}
    }
    await new Promise(resolve=>setTimeout(resolve,250));
  }
  assert.ok(otp,delivered ? "Local OTP message received but code not found" : "Local OTP message not delivered to fixture address");
  const verify=page.waitForResponse(r=>r.url().startsWith(api+"/auth/v1/verify")&&r.request().method()==="POST");
  await modal.getByLabel(copy.code).fill(otp);
  await modal.getByRole("button",{name:copy.signIn,exact:true}).click();
  const result=await (await verify).json();
  assert.equal(result.user?.id,fixtureId,"Synthetic Auth identity mismatch");
  ownerId=fixtureId;
  assert.ok(result.access_token,"No access token");
  await modal.getByRole("heading",{name:copy.recipes,exact:true}).waitFor();
  return result.access_token;
}
(async()=>{
  try {
    fixtures=createFixtureAdmin();
    assert.match(process.env.BRAVE_PATH ?? "", /[\\/]brave\.exe$/i, "Local Brave required");
    browser=await chromium.launch({executablePath:process.env.BRAVE_PATH,headless:false});
    const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:"block"});
    await context.route("**/*",route=>[base,api,mail].includes(new URL(route.request().url()).origin)
      ? route.continue():route.abort());
    const page=await context.newPage();
    const assertPreviewBuild=await observePreviewBuild(page,base,head);
    await page.goto(base+entryPath);
    await assertPreviewBuild();
    const modal=await openDialog(page);
    token=await login(page,modal);
    const value={title:"",ingredients:[{item:"porkkana",amount:null,unit:""}],
      instructions:["Kypsennä."],servings:null,sourceUrl:null,notes:"Local QA only"};
    for(let i=0;i<101;i++){
      const item=await rpc("write",write("create",null,null,
        {...value,title:prefix+"-"+String(i).padStart(3,"0")}));
      created.push({id:item.id,revision:item.revision});
      recordRuntimeRecovery("recipe",item.id);
    }
    await modal.getByRole("button",{name:copy.refresh}).click();
    const more=modal.getByRole("button",{name:copy.moreRecipes});
    await more.waitFor({timeout:15000});
    const names=created.map((_,i)=>prefix+"-"+String(i).padStart(3,"0"));
    const firstCount=await modal.locator("ul li button").filter({hasText:prefix}).count();
    assert.equal(firstCount,100,"First page must have 100 recipes");
    await more.focus();
    await page.keyboard.press("Enter");
    await modal.getByRole("button",{name:names[0],exact:true}).waitFor({timeout:15000});
    const counts=await Promise.all(names.map(name=>modal.getByRole("button",{name,exact:true}).count()));
    assert.ok(counts.every(n=>n===1),"Missing or duplicated recipe across cursor pages");
    assert.equal(await more.count(),0,"Load-more should disappear after last page");
    report.recipes="PASS";
    // Exercise the same 101 owner-owned recipes as 101 proposal fixtures.
    // Proposals cascade-delete when their recipes are removed in finally.
    const proposals = [];
    for (const recipe of created) {
      const proposed = await rpc("write",{
        ...write("propose",recipe.id,recipe.revision,null),
        rights_version:"recipe-proposal-v1"
      });
      proposals.push(proposed.id);
      recordRuntimeRecovery("proposal",proposed.id);
      // Keep just the first and last open. Withdrawn rows remain in the
      // owner's history without exceeding the 20-open-proposal limit.
      if (proposals.length > 1 && proposals.length < created.length) {
        const receipt = await rpc("write",write("withdraw",proposed.id,proposed.revision,null));
        assert.equal(receipt.status,"withdrawn");
      }
    }
    // Both rows have the same submitter projection; only the internal gate differs.
    // They exercise the first and second cursor pages through the real local DB.
    for (const [index,assessment] of [[100,"owner_review_pending"],[0,"clarification_needed"]]) {
      const args={proposal_id:proposals[index],submitter:ownerId};
      const input=await rpc("check_input",args,{key:service,session:null});
      assert.equal(await rpc("check_finish_v2",{...args,queue_revision:input.queueRevision,
        assessment,visible_assessment:"review_pending",corpus_revision:head,
        public_matches:[],review_detail:{fixture:true}},{key:service,session:null}),true);
    }
    await modal.getByRole("button",{name:copy.refresh}).click();
    const proposalList=modal.getByRole("heading",{name:copy.proposals,exact:true})
      .locator("xpath=following-sibling::ul[1]");
    const proposalMore=modal.getByRole("button",{name:copy.moreProposals});
    await proposalMore.waitFor({timeout:15000});
    assert.equal(await proposalList.locator(":scope > li").count(),100,
      "First proposal page must have 100 rows");
    await proposalMore.focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(label => {
      const heading=[...document.querySelectorAll("h3")]
        .find(h=>h.textContent?.trim()===label);
      const list=heading?.nextElementSibling;
      return list?.tagName==="UL" && list.children.length===101;
    },copy.proposals,{timeout:15000});
    assert.equal(await proposalList.locator(":scope > li").count(),101);
    assert.equal(await proposalMore.count(),0,"Proposal load-more should disappear");
    const page0=await rpc("cursor_page",{kind:"proposals",after_cursor:null});
    assert.equal(page0.items.length,100);
    assert.ok(page0.nextCursor);
    const page1=await rpc("cursor_page",{kind:"proposals",after_cursor:page0.nextCursor});
    assert.equal(page1.items.length,1);
    assert.equal(new Set([...page0.items,...page1.items].map(p=>p.id)).size,101);
    assert.deepEqual(new Set([...page0.items,...page1.items].map(p=>p.id)),new Set(proposals));
    async function visibleProjection(id) {
      const row=modal.locator('[data-book-page-row="proposals"]:has(button[aria-label*="'+id+'"])');
      await row.waitFor();
      assert.equal(await row.count(),1);
      assert.ok((await row.innerText()).includes(copy.messages.review_pending));
      const text = await row.innerText();
      assert.ok(!text.includes(copy.messages.clarification_needed) && !text.includes(copy.messages.duplicate_blocked));
      const view={links:await row.getByRole("link").count(),
        retry:await row.getByRole("button",{name:copy.retryCheck+":"}).count(),
        withdraw:await row.getByRole("button",{name:copy.withdraw+":"}).count()};
      assert.deepEqual(view,{links:0,retry:0,withdraw:1});
      return view;
    }
    assert.deepEqual(await visibleProjection(proposals[0]),await visibleProjection(proposals[100]));
    await modal.getByRole("button",{name:copy.refresh}).click();
    await proposalMore.waitFor();
    await visibleProjection(proposals[100]);
    await modal.getByRole("status").filter({hasText:copy.refreshed}).waitFor();
    await proposalMore.click();
    await visibleProjection(proposals[0]);
    report.projection="PASS";
    await assertPreviewBuild();
    report.appBuild="PASS";
    report.proposals="PASS";
    report.editorial="BLOCKED_EDITOR_FIXTURE_REQUIRED";
  }catch(e){report.error=String(e.message||e);if(report.recipes!=="PASS")report.recipes="FAIL";else if(report.proposals!=="PASS")report.proposals="FAIL";}
  finally {
    if(token){
      const failures=[];
      for(const item of created.reverse()){
        try{await rpc("write",write("delete",item.id,item.revision,null));}
        catch(e){failures.push({id:item.id,error:String(e.message||e)});}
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
    const file=writeRuntimeReport(report,"pagination");
    console.log(JSON.stringify({...report,report:file},null,2));
    if(report.recipes!=="PASS"||report.proposals!=="PASS"||report.projection!=="PASS"||report.cleanup!=="PASS")process.exitCode=1;
  }
})();
