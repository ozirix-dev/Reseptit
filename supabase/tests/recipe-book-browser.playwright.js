const { entryPath, copy, title: triggerTitle, openDialog } = require("./recipe-book-qa-locale.cjs");
const { randomUUID } = require("node:crypto");
module.exports = async (page, fixtures, beforeMobile) => {
 const base='http://127.0.0.1:4173';
 const localApi='http://127.0.0.1:58521';
 const mail='http://127.0.0.1:58524';
 await page.route('**/*',r=>{
  const origin=new URL(r.request().url()).origin;
  return origin===base||origin===localApi?r.continue():r.abort();
 });
 const failures=[];
 page.on('pageerror',error=>failures.push(error.message));
 await page.goto(base+entryPath);
 const modal=await openDialog(page);
 // Verify initial modal focus, Escape dismissal, and focus restoration.
 if(!await modal.getByRole('button',{name:copy.close}).evaluate(el=>el===document.activeElement))throw Error('Dialog initial focus missing');
 await page.keyboard.press('Escape');
 await modal.waitFor({state:'detached'});
 await page.waitForFunction(title => document.activeElement?.textContent?.trim() === title,triggerTitle,{timeout:3000});
 await openDialog(page);
 await modal.waitFor();
 if(!await modal.getByRole('button',{name:copy.close}).evaluate(el=>el===document.activeElement))throw Error('Reopened dialog focus missing');
 await page.keyboard.press('Tab');
 if(!await modal.evaluate(el=>el.contains(document.activeElement)))throw Error('Tab escaped modal');
 await page.keyboard.press('Shift+Tab');
 if(!await modal.evaluate(el=>el.contains(document.activeElement)))throw Error('Reverse Tab escaped modal');
 // CSS zoom on the root is not equivalent to native browser zoom and can strand
 // a top-layer dialog outside the viewport. Exercise the normal flow without it.
 // Native Brave 200% zoom remains a separate manual/browser-context acceptance test.
 const overflow=await modal.evaluate(el=>({width:el.scrollWidth,client:el.clientWidth}));
 if(overflow.width>overflow.client+1)throw Error('Dialog horizontal overflow at default browser zoom');
 const runId=randomUUID();
 async function login(id) {
   const email='qa-brave-'+runId+'-'+id+'@example.test';
   const userId=await fixtures.create(email);
   await modal.getByLabel(copy.email).fill(email);
   await modal.getByRole('button',{name:copy.send}).click();
   await modal.getByLabel(copy.code).waitFor({timeout:6000});
   let message;
   for(let i=0;i<30;i++){
     const response=await page.request.get(mail+'/api/v1/messages');
     const {messages}=await response.json();
     message=messages.find(m=>m.To?.some(address=>address.Address===email));
     if(message)break;
     await new Promise(resolve=>setTimeout(resolve,250));
   }
   if(!message)throw Error('Mailpit did not receive the local fixture message');
   const raw=await (await page.request.get(mail+'/api/v1/message/'+message.ID)).json();
   const otp=/\b[0-9]{6}\b/.exec(raw.Text??'') ?? />\s*([0-9]{6})\s*</.exec(raw.HTML??'');
   if(!otp)throw Error('Email did not include a six-character OTP template');
   await modal.getByLabel(copy.code).fill(otp[1]??otp[0]);
   const verified=page.waitForResponse(response=>response.url()===localApi+'/auth/v1/verify' &&
     response.request().method()==='POST',{timeout:10000});
   await modal.getByRole('button',{name:copy.signIn,exact:true}).click();
   const session=await verified;
   if(!session.ok() || (await session.json()).user?.id!==userId)throw Error('Synthetic Auth identity mismatch');
   await modal.getByRole('heading',{name:copy.recipes,exact:true}).waitFor({timeout:7000});
 }
 await login('a');
 // Inspect the authenticated form at default browser zoom as well as the login dialog.
 const loggedInOverflow=await modal.evaluate(el=>({width:el.scrollWidth,client:el.clientWidth}));
 if(loggedInOverflow.width>loggedInOverflow.client+1)throw Error('Authenticated form horizontal overflow at native zoom');
 for(const name of [copy.name,copy.servings,copy.notes]) {
   const input=modal.getByLabel(name,{exact:true});
   if(!await input.isVisible())throw Error('Authenticated form field hidden: '+name);
 }
 const title='QA '+runId;
 await modal.getByLabel(copy.name).fill(title);
 await modal.getByLabel(copy.ingredients).fill('porkkana');
 await modal.getByLabel(copy.steps).fill('Paahda.');
 await modal.getByRole('button',{name:copy.save}).click();
 await modal.getByRole('button',{name:title,exact:true}).waitFor({timeout:7000});
 await modal.getByRole('button',{name:title,exact:true}).click();
 await modal.getByLabel(copy.name).fill(title+' v2');
 await modal.getByRole('button',{name:copy.save}).click();
 await modal.getByRole('button',{name:title+' v2',exact:true}).waitFor({timeout:7000});
 await modal.getByLabel(copy.confirmDelete).check();
 await modal.getByRole('button',{name:copy.remove}).click();
 await modal.getByRole('button',{name:title+' v2',exact:true}).waitFor({state:'detached',timeout:7000});
 await modal.getByLabel(copy.name).fill(title+' eristys');
 const privateNote='SALAINEN-MUISTIINPANO-'+runId;
 await modal.getByRole('textbox',{name:copy.notes,exact:true}).fill(privateNote);
 await modal.getByRole('button',{name:copy.save}).click();
 await modal.getByRole('button',{name:title+' eristys',exact:true}).waitFor({timeout:7000});
 // The preview has no Pages Function; proposal remains recoverable in 'checking'.
 // Wait for the actual read RPC response. Merely checking an enabled save button
 // can observe the previous recipe before the asynchronous open has completed.
 const recipeRead=page.waitForResponse(response =>
   response.url().includes('/rest/v1/rpc/recipe_book_read') && response.request().method()==='POST' &&
   response.request().postData()?.includes('recipe_id'),{timeout:10000});
 await modal.getByRole('button',{name:title+' eristys',exact:true}).click();
 const openedResponse=await recipeRead;
 if(!openedResponse.ok())throw Error('recipe-open phase: read RPC returned '+openedResponse.status());
 const privateNotes=modal.getByRole('textbox',{name:copy.notes,exact:true});
 await page.waitForFunction(expected => {
   const el=document.querySelector('dialog.recipe-book-dialog textarea[maxlength="6000"]');
   return el?.value===expected;
 },privateNote,{timeout:7000}).catch(() => { throw Error('recipe-open phase: private note not loaded'); });
 if(await privateNotes.inputValue()!==privateNote)throw Error('recipe-open phase: private note mismatch');
 const rightsCheckbox=modal.getByLabel(copy.rights);
 const suggestButton=modal.getByRole('button',{name:copy.submit});
 await rightsCheckbox.check();
 if(!await rightsCheckbox.isChecked())throw Error('rights phase: confirmation not checked');
 if(await suggestButton.isDisabled())throw Error('proposal phase: button disabled after completed recipe-open RPC and rights check');
 await suggestButton.click();
 await modal.locator('[data-book-page-row="proposals"]').filter({hasText:copy.messages.checking}).waitFor({timeout:7000});
 const proposedOverflow=await modal.evaluate(el=>({width:el.scrollWidth,client:el.clientWidth}));
 if(proposedOverflow.width>proposedOverflow.client+1)throw Error('Proposal state horizontal overflow at native zoom');
 if(await modal.getByRole('heading',{name:copy.editorial}).count())throw Error('Non-editor unexpectedly has editorial queue');
 await modal.getByRole('button',{name:copy.withdraw+':'}).click();
 await modal.locator('[data-book-page-row="proposals"]').filter({hasText:copy.messages.withdrawn}).waitFor({timeout:7000});
 await modal.getByRole('button',{name:copy.logout}).click();
 await login('b');
 await modal.getByText(copy.empty,{exact:true}).waitFor({timeout:7000});
 if(await modal.getByRole('button',{name:title+' eristys',exact:true}).count())throw Error('Cross-account recipe disclosure');
 if(await modal.locator('[data-book-page-row="proposals"]').count())throw Error('Cross-account proposal status disclosure');
 if(await privateNotes.inputValue() || await modal.getByText(privateNote,{exact:true}).count())throw Error('Cross-account private note disclosure');
 // Mobile-width regression: the authenticated dialog must remain usable without horizontal clipping.
 await beforeMobile();
 await page.setViewportSize({width:375,height:667});
 const mobile=await modal.evaluate((el,label)=>{
   const rect=el.getBoundingClientRect();
   const save=Array.from(el.querySelectorAll('button')).find(button=>button.textContent?.trim()===label);
   return {left:rect.left,right:rect.right,viewport:innerWidth,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,savePresent:!!save};
 },copy.save);
 if(mobile.left < -1 || mobile.right > mobile.viewport+1)throw Error('Mobile dialog exceeds viewport');
 if(mobile.scrollWidth > mobile.clientWidth+1)throw Error('Mobile dialog has horizontal overflow');
 if(!mobile.savePresent)throw Error('Mobile authenticated form missing save control');
 await modal.getByRole('button',{name:copy.close}).click();
 await modal.waitFor({state:'detached'});
 await page.waitForFunction(title => document.activeElement?.textContent?.trim() === title,triggerTitle,{timeout:3000});
 if(failures.length)throw Error('Browser errors: '+failures.join('; '));
 return {mailpitOtp:2,create:true,open:true,edit:true,otherAccountIsolation:true,proposalIsolation:true,privateNoteIsolation:true,delete:true,rightsConfirmation:true,proposalCreated:true,withdrawn:true,focusReturn:true,defaultZoomOverflow:true,mobile375Layout:true,mobileFocusReturn:true};
}
