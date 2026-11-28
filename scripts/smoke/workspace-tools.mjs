export async function openWorkspaceTool(page,id){
 await page.evaluate(id=>document.dispatchEvent(new CustomEvent('workspace-tool-open',{detail:{id}})),id);
 await page.locator('[data-workspace-tool="'+id+'"]:visible').waitFor();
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
