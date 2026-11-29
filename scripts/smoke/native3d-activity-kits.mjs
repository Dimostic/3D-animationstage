import assert from 'node:assert/strict';
import {createProject,createNode,validateProject} from '../../js/native3d/project.mjs';
import {activityKits,kitCompatible} from '../../js/native3d/activity-kits.mjs';
import {openWorkspaceTool} from './workspace-tools.mjs';
export async function checkActivityKits(page){
 assert.equal(kitCompatible({kind:'model',clip:-1,contactTags:[{id:'grip',name:'Grip - near side'},{id:'fit',name:'Bottom centre'}]},activityKits.find(k=>k.id==='push-chair')),false);
 const original=await page.evaluate(()=>JSON.stringify(Native3D.project));
 try{
  for(const preset of ['amaka','tunde'])for(const kit of activityKits){
   const p=createProject();p.nodes=[createNode('character',{id:'kit-actor',preset})];
   await page.evaluate(async p=>{await Native3D.install(p,{reset:true});Native3D.select('kit-actor');},p);
   await openWorkspaceTool(page,'activity-kits');await page.selectOption('#activity-kits [name=kit]',kit.id);await page.locator('#activity-kits [name=start]').evaluate(el=>el.closest('details').open=true);await page.fill('#activity-kits [name=start]','0');
   await page.locator('#activity-kits button[type=submit]').click();await page.waitForFunction(()=>!document.querySelector('#activity-kits button[type=submit]').disabled);
   const message=await page.locator('[data-kit-status]').innerText();assert.match(message,/applied\./,preset+' '+kit.id+': '+message);
   const project=await page.evaluate(()=>Native3D.project);validateProject(project);assert.equal(project.nodes.filter(n=>n.interactions?.length).length,1);assert.equal(project.nodes[0].actionClips[0].interactionName,kit.name);
   const frames=await page.evaluate(()=>{const w=Native3D.world;return [0,1,2.5,4,5,2.5].flatMap(t=>{w.seek(t);return w.interactionChecks.filter(c=>(c.weight??1)>.95).map(c=>c.error);});});assert.ok(frames.every(e=>e<.04),kit.id+' reachable');
   await page.click('#undo');await page.waitForFunction(()=>document.querySelector('#loading').hidden);assert.equal(await page.evaluate(()=>Native3D.project.nodes.length),1);
  }

  const existing=createProject();existing.nodes=[createNode('character',{id:'kit-actor',preset:'tunde',outfit:1}),createNode('chair',{id:'existing-chair',position:[0,0,.75]})];
  await page.evaluate(async p=>{await Native3D.install(p,{reset:true});Native3D.select('existing-chair');},existing);await openWorkspaceTool(page,'animation-presets');assert.equal(await page.locator('#animation-presets .preset-advanced').evaluate(el=>el.open),false);await page.click('[data-preset-id=kit-push-chair]');await page.locator('#animation-presets [name=duration]').fill('5');await page.locator('#animation-presets button[type=submit]').click();await page.waitForFunction(()=>document.querySelector('[data-workspace-tool=activity-kits]').hidden===false);assert.equal(await page.inputValue('#activity-kits [name=kit]'),'push-chair');await page.selectOption('#activity-kits [name=object]','existing-chair');await page.fill('#activity-kits [name=start]','0');
  const source=await page.evaluate(()=>JSON.stringify(Native3D.project)),popupWait=page.waitForEvent('popup');await page.click('[data-kit-preview]');const popup=await popupWait;await popup.waitForFunction(()=>window.Native3D?.project.nodes.some(n=>n.interactions?.length));assert.equal(await page.evaluate(()=>JSON.stringify(Native3D.project)),source,'Preview must not edit the source');await popup.close();await page.waitForFunction(()=>!document.querySelector('#activity-kits button[type=submit]').disabled);
  await page.locator('#activity-kits button[type=submit]').click();await page.waitForFunction(()=>!document.querySelector('#activity-kits button[type=submit]').disabled);assert.match(await page.locator('[data-kit-status]').innerText(),/applied\./);assert.equal(await page.evaluate(()=>Native3D.project.nodes.length),2,'Existing chair must be reused');assert.deepEqual(await page.evaluate(()=>Native3D.project.nodes.find(n=>n.id==='existing-chair').position),[0,0,.75]);
  await page.locator('[data-workspace-tool=activity-kits] .tool-window-body').evaluate(el=>el.scrollTop=0);await page.screenshot({path:'tmp/native3d-activity-kits.png'});
  const protectedScene=createProject();protectedScene.nodes=[createNode('character',{id:'kit-actor',preset:'amaka',locked:true})];await page.evaluate(async p=>Native3D.install(p,{reset:true}),protectedScene);await page.selectOption('#activity-kits [name=kit]','pull-bag');await page.locator('#activity-kits button[type=submit]').click();await page.waitForFunction(()=>!document.querySelector('#activity-kits button[type=submit]').disabled);assert.match(await page.locator('[data-kit-status]').innerText(),/Unlock/);assert.equal(await page.evaluate(()=>Native3D.project.nodes.length),1,'Rejected activity must not add its prop');

 }finally{await page.evaluate(async p=>Native3D.install(JSON.parse(p),{reset:true}),original);}
 console.log('PASS simple activity kits: both native rigs, six checked activities, matching props, contacts/reverse seeks, labelled timeline, portable project and atomic Undo');
}
