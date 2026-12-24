export async function openWorkspaceTool(page,id){
 await page.evaluate(id=>document.dispatchEvent(new CustomEvent('workspace-tool-open',{detail:{id}})),id);
 await page.locator('[data-workspace-tool="'+id+'"]:visible').waitFor();
}
export async function moveResizeWorkspaceTool(page,id){
 const window=page.locator('[data-workspace-tool="'+id+'"]'),before=await window.boundingBox(),handle=await window.locator('.tool-window-handle').boundingBox();
 await page.mouse.move(handle.x+25,handle.y+handle.height/2);await page.mouse.down();await page.mouse.move(handle.x-25,handle.y+handle.height/2+12,{steps:3});await page.mouse.up();
 const grip=await window.locator('.tool-window-resizer').boundingBox();await page.mouse.move(grip.x+grip.width/2,grip.y+grip.height/2);await page.mouse.down();await page.mouse.move(grip.x+grip.width/2+25,grip.y+grip.height/2-20,{steps:3});await page.mouse.up();return {before,after:await window.boundingBox()};
}
export async function closeWorkspaceTools(page){
 await page.evaluate(()=>{document.querySelector('[data-close-tools]')?.click();document.querySelectorAll('.timeline-menu-group,.timeline-view-tools,.timeline-key-actions,.timeline-tool-launchers').forEach(el=>el.open=false);});
}
export async function prepareTimelineControls(page){
 await page.evaluate(()=>document.querySelectorAll('.timeline .timeline-menu-group,.timeline .timeline-view-tools').forEach(el=>el.open=true));
}
export async function runWorkspaceCheck(page,check){
 await closeWorkspaceTools(page);
 await check(page);
 await closeWorkspaceTools(page);
}
export async function openSpeechExample(page,{keepOpen=false}={}){
 await openWorkspaceTool(page,'speech-panel');
 const old=await page.evaluate(()=>Native3D.project.speech[0]?.id||null);
 await page.click('#conversation-example');
 await page.waitForFunction(id=>document.querySelector('#loading').hidden&&Native3D.project.speech.length===2&&Native3D.project.speech[0].id!==id,old,{timeout:60000});
 if(!keepOpen)await closeWorkspaceTools(page);
}

// Native popup startup includes authenticated HTML, the bundle and model fetches.
// Match the 60-second workspace/import startup budget; retain each fixture's
// exact ready condition and emit child-window diagnostics on a real failure.
export async function waitNativePreview(page,condition,arg=null,options={}){
 try{return await page.waitForFunction(condition,arg,{timeout:60000,...options});}
 catch(error){
  const state=await page.evaluate(()=>({native:!!window.Native3D,loading:document.querySelector('#loading')?.hidden,status:document.querySelector('#status')?.textContent,error:document.querySelector('#status')?.dataset.error,project:window.Native3D?.project?.name,nodes:window.Native3D?.project?.nodes.length})).catch(()=>({closed:page.isClosed()}));
  console.log('Native preview startup diagnostics',JSON.stringify(state).replace(/\d{10}\.[a-f0-9]{64}/g,'[asset-ticket]'));
  await page.screenshot({path:'tmp/native-preview-startup-failure.png'}).catch(()=>{});throw error;
 }
}
