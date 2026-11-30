async page => {
 const base='http://127.0.0.1:4173';
 const localApi='http://127.0.0.1:58521';
 const mail='http://127.0.0.1:58524';
 await page.route('**/*',r=>{
  const origin=new URL(r.request().url()).origin;
  return origin===base||origin===localApi?r.continue():r.abort();
 });
 const failures=[];
 page.on('pageerror',error=>failures.push(error.message));
 await page.goto(base+'/');
 await page.getByRole('button',{name:'Oma reseptikirja',exact:true}).click();
 const modal=page.getByRole('dialog',{name:'Oma reseptikirja'});
 // Verify initial modal focus, Escape dismissal, and focus restoration.
 if(!await modal.getByRole('button',{name:'Sulje'}).evaluate(el=>el===document.activeElement))throw Error('Dialog initial focus missing');
 await page.keyboard.press('Escape');
 await modal.waitFor({state:'detached'});
 await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Oma reseptikirja',null,{timeout:3000});
 await page.getByRole('button',{name:'Oma reseptikirja',exact:true}).click();
 await modal.waitFor();
 if(!await modal.getByRole('button',{name:'Sulje'}).evaluate(el=>el===document.activeElement))throw Error('Reopened dialog focus missing');
 await page.keyboard.press('Tab');
 if(!await modal.evaluate(el=>el.contains(document.activeElement)))throw Error('Tab escaped modal');
 await page.keyboard.press('Shift+Tab');
 if(!await modal.evaluate(el=>el.contains(document.activeElement)))throw Error('Reverse Tab escaped modal');
 // CSS zoom on the root is not equivalent to native browser zoom and can strand
 // a top-layer dialog outside the viewport. Exercise the normal flow without it.
 // Native Brave 200% zoom remains a separate manual/browser-context acceptance test.
 const overflow=await modal.evaluate(el=>({width:el.scrollWidth,client:el.clientWidth}));
 if(overflow.width>overflow.client+1)throw Error('Dialog horizontal overflow at default browser zoom');
 const runId=String(Date.now());
 async function login(id) {
   const email='book-brave-'+runId+'-'+id+'@example.test';
   await modal.getByLabel('Sähköposti').fill(email);
   await modal.getByRole('button',{name:'Lähetä kertakoodi'}).click();
   await modal.getByLabel('Kertakoodi').waitFor({timeout:6000});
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
   await modal.getByLabel('Kertakoodi').fill(otp[1]??otp[0]);
   await modal.getByRole('button',{name:'Kirjaudu',exact:true}).click();
   await modal.getByRole('heading',{name:'Omat reseptit',exact:true}).waitFor({timeout:7000});
 }
 await login('a');
 // Inspect the authenticated form at default browser zoom as well as the login dialog.
 const loggedInOverflow=await modal.evaluate(el=>({width:el.scrollWidth,client:el.clientWidth}));
 if(loggedInOverflow.width>loggedInOverflow.client+1)throw Error('Authenticated form horizontal overflow at CSS 200%');
 for(const name of ['Nimi','Annosmäärä','Yksityiset muistiinpanot']) {
   const input=modal.getByLabel(name,{exact:name!=='Yksityiset muistiinpanot'});
   if(!await input.isVisible())throw Error('Authenticated form field hidden: '+name);
 }
 const title='Oma koerespti '+runId;
 await modal.getByLabel('Nimi').fill(title);
 await modal.getByLabel('Ainekset, yksi per rivi.').fill('porkkana');
 await modal.getByLabel('Valmistusvaiheet, yksi per rivi').fill('Paahda.');
 await modal.getByRole('button',{name:'Tallenna yksityisenä'}).click();
 await modal.getByRole('button',{name:title,exact:true}).waitFor({timeout:7000});
 await modal.getByRole('button',{name:title,exact:true}).click();
 await modal.getByLabel('Nimi').fill(title+' v2');
 await modal.getByRole('button',{name:'Tallenna yksityisenä'}).click();
 await modal.getByRole('button',{name:title+' v2',exact:true}).waitFor({timeout:7000});
 await modal.getByLabel('Vahvistan reseptin ja sen ehdotusten poistamisen').check();
 await modal.getByRole('button',{name:'Poista resepti'}).click();
 await modal.getByRole('button',{name:title+' v2',exact:true}).waitFor({state:'detached',timeout:7000});
 await modal.getByLabel('Nimi').fill(title+' eristys');
 const privateNote='SALAINEN-MUISTIINPANO-'+runId;
 await modal.getByLabel('Yksityiset muistiinpanot').fill(privateNote);
 await modal.getByRole('button',{name:'Tallenna yksityisenä'}).click();
 await modal.getByRole('button',{name:title+' eristys',exact:true}).waitFor({timeout:7000});
 // The preview has no Pages Function; submission must remain recoverable in 'checking'.
 // The recipe-open action is asynchronous: wait for the UI to settle before
 // confirming rights, and report which phase failed instead of a generic timeout.
 await modal.getByRole('button',{name:title+' eristys',exact:true}).click();
 const saveButton=modal.getByRole('button',{name:'Tallenna yksityisenä'});
 const suggestButton=modal.getByRole('button',{name:'Ehdota toimitukselle'});
 const rightsCheckbox=modal.getByLabel('Minulla on oikeus ehdottaa tätä versiota.');
 await page.waitForFunction(() => {
   const dialog=document.querySelector('dialog.recipe-book-dialog');
   const save=Array.from(dialog?.querySelectorAll('button')??[]).find(button=>button.textContent?.trim()==='Tallenna yksityisenä');
   return !!save && !save.disabled;
 },null,{timeout:7000}).catch(() => { throw Error('recipe-open phase: save button remained disabled'); });
 if(await modal.getByLabel('Yksityiset muistiinpanot').inputValue()!==privateNote)
   throw Error('recipe-open phase: private note not retained');
 await rightsCheckbox.check();
 if(!await rightsCheckbox.isChecked())throw Error('rights phase: checkbox did not stay checked after check()');
 // An asynchronous refresh can reset the confirmation after check().
 // Do not bypass the guard: retry the user-level check once after the UI settles.
 if(await suggestButton.isDisabled()) {
   await saveButton.waitFor({state:'visible'});
   if(!await rightsCheckbox.isChecked())await rightsCheckbox.check();
 }
 if(!await rightsCheckbox.isChecked())throw Error('rights phase: checkbox reset before proposal');
 if(await suggestButton.isDisabled())throw Error('proposal phase: button disabled despite checked rights (content mismatch or pending action)');
 await suggestButton.click();
 await modal.getByText('Päällekkäisyyttä tarkistetaan').waitFor({timeout:7000});
 const proposedOverflow=await modal.evaluate(el=>({width:el.scrollWidth,client:el.clientWidth}));
 if(proposedOverflow.width>proposedOverflow.client+1)throw Error('Proposal state horizontal overflow at CSS 200%');
 if(await modal.getByRole('heading',{name:'Toimituksen arvioitavat ehdotukset'}).count())throw Error('Non-editor unexpectedly has editorial queue');
 await modal.getByRole('button',{name:'Peru ehdotus'}).click();
 await modal.getByText('Peruttu').waitFor({timeout:7000});
 await modal.getByRole('button',{name:'Kirjaudu ulos'}).click();
 await login('b');
 if(await modal.getByRole('button',{name:title+' eristys',exact:true}).count())throw Error('Cross-account recipe disclosure');
 if(await modal.getByText('Peruttu',{exact:true}).count())throw Error('Cross-account proposal status disclosure');
 if(await modal.getByText(privateNote,{exact:true}).count())throw Error('Cross-account private note disclosure');
 // Mobile-width regression: the authenticated dialog must remain usable without horizontal clipping.
 await page.setViewportSize({width:375,height:667});
 const mobile=await modal.evaluate(el=>{
   const rect=el.getBoundingClientRect();
   const save=Array.from(el.querySelectorAll('button')).find(button=>button.textContent?.trim()==='Tallenna yksityisenä');
   return {left:rect.left,right:rect.right,viewport:innerWidth,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth,savePresent:!!save};
 });
 if(mobile.left < -1 || mobile.right > mobile.viewport+1)throw Error('Mobile dialog exceeds viewport');
 if(mobile.scrollWidth > mobile.clientWidth+1)throw Error('Mobile dialog has horizontal overflow');
 if(!mobile.savePresent)throw Error('Mobile authenticated form missing save control');
 await modal.getByRole('button',{name:'Sulje'}).click();
 await modal.waitFor({state:'detached'});
 await page.waitForFunction(() => document.activeElement?.textContent?.trim() === 'Oma reseptikirja',null,{timeout:3000});
 if(failures.length)throw Error('Browser errors: '+failures.join('; '));
 return {mailpitOtp:2,create:true,open:true,edit:true,otherAccountIsolation:true,proposalIsolation:true,privateNoteIsolation:true,delete:true,rightsConfirmation:true,proposalCreated:true,withdrawn:true,focusReturn:true,defaultZoomOverflow:true,mobile375Layout:true,mobileFocusReturn:true,nativeZoom200Verified:false};
}