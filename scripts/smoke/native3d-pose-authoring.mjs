import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createProject,createNode,validateProject} from '../../js/native3d/project.mjs';
import {putPoseKey,movePoseKey,deletePoseKey} from '../../js/native3d/pose-operations.mjs';
import {copyTimelineClip,pasteTimelineClip} from '../../js/native3d/timeline-clipboard.mjs';
import {openWorkspaceTool,closeWorkspaceTools} from './workspace-tools.mjs';
export async function checkPoseAuthoring(page){
 validateProject(JSON.parse(fs.readFileSync('assets/studio3d/tutorials/pose-practice.stage3d','utf8')));
 const data=createNode('character',{preset:'amaka'});putPoseKey(data,1,{head:[0,.2,0]},10);putPoseKey(data,3,{},10);
 const saved=JSON.stringify(data);assert.throws(()=>movePoseKey(data,1,3,10),/already/);assert.equal(JSON.stringify(data),saved);assert.throws(()=>movePoseKey(data,1,NaN,10));assert.throws(()=>putPoseKey(data,4,{head:[5,0,0]},10));movePoseKey(data,1,2,10);assert.equal(data.poseKeys[0].time,2);deletePoseKey(data,2);assert.deepEqual(data.poseKeys,[{time:3,joints:{}}]);
 const precise=createNode('character',{preset:'amaka',poseKeys:[{time:1,joints:{}},{time:1.0000001,joints:{head:[.1,0,0]}}]});deletePoseKey(precise,1.0000001);assert.deepEqual(precise.poseKeys,[{time:1,joints:{}}],'Exact keys in older files remain independently addressable');
 const clipScene=createProject();clipScene.nodes=[data,createNode('character',{id:'destination',preset:'tunde'})];const clipboard=copyTimelineClip(clipScene,{kind:'pose',actorId:data.id,id:'3'});pasteTimelineClip(clipScene,clipboard,2,'destination');assert.deepEqual(clipScene.nodes[1].poseKeys,[{time:2,joints:{}}]);assert.throws(()=>pasteTimelineClip(clipScene,clipboard,2,'destination'),/already/);assert.throws(()=>pasteTimelineClip(clipScene,clipboard,12,'destination'),/inside/);
 const original=await page.evaluate(()=>JSON.stringify(Native3D.project)),results=[];
 const p=createProject();p.nodes=[createNode('group',{id:'pose-parent',position:[.3,0,-.4],rotation:[0,.6,0],scale:[1.1,1.1,1.1]}),createNode('character',{id:'manual-actor',preset:'amaka',parent:'pose-parent',name:'Manual actor'}),createNode('light',{position:[-3,4,3]})];
 const q=s=>page.locator('#pose-studio '+s),ready=()=>page.waitForFunction(()=>document.querySelector('#loading').hidden);
 const open=async()=>{await openWorkspaceTool(page,'pose-studio');await q('[data-ps-pose]').evaluate(el=>el.closest('details').open=true);await q('[data-ps-target-begin]').evaluate(el=>el.closest('details').open=true);};
 try{
  for(const rig of ['amaka','tunde'])for(const seated of [true,false]){
   const scene=structuredClone(p);scene.nodes[1].preset=rig;if(seated){scene.nodes.push(createNode('chair',{id:'manual-chair',position:[.3,0,-.4],rotation:[0,.6,0],scale:[1.1,1.1,1.1]}));scene.nodes[1].seat={chairId:'manual-chair',start:0,sitDuration:.2,standAt:null,standDuration:.5};}await page.evaluate(async p=>{await Native3D.install(p,{reset:true});Native3D.select('manual-actor');Native3D.world.seek(1);},scene);await open();
   for(const part of ['left-hand','right-hand','left-foot','right-foot']){
    await q('[data-ps-target-part]').selectOption(part);await q('[data-ps-target-begin]').click();
    const start=await page.evaluate(()=>{const w=Native3D.world,c=w.helpers.children.find(h=>h.controls&&h.controls!==w.gizmo).controls;return c.object.position.toArray();});
    // Shift toward the body and slightly forward, inside the existing reach.
    await q('[data-pose-target-axis="1"]').fill(String(start[1]+.025));await q('[data-pose-target-axis="2"]').fill(String(start[2]+.025));
    const measured=await page.evaluate(part=>{const w=Native3D.world,e=w.entries.get('manual-actor'),side=part.startsWith('left')?'L':'R',v=e.root.position.clone(),point=part.endsWith('hand')?e.actor.manualPalmPoint(side==='L'?'left':'right'):e.actor.bone('foot_'+side).getWorldPosition(v),wanted=[...document.querySelectorAll('[data-pose-target-axis]')].map(f=>Number(f.value));return {gap:point.distanceTo(v.clone().fromArray(wanted)),joints:w.poseDraft.joints,stored:e.node.poseKeys||[],label:document.querySelector('[data-ps-target-gap]').textContent};},part);
    assert.ok(measured.gap<.015,rig+' '+part+' actual target gap '+JSON.stringify(measured));assert.equal(measured.stored.length,0);assert.ok(Object.keys(measured.joints).length>=3&&Object.keys(measured.joints).length<=6);results.push({rig,seated,part,gap:measured.gap});
    // Actual viewport translation callback; solve from a fixed base, not incrementally.
    const handle=await page.evaluate(()=>{const w=Native3D.world,c=w.helpers.children.find(h=>h.controls&&h.controls!==w.gizmo).controls;c.dispatchEvent({type:'dragging-changed',value:true});c.object.position.y+=.005;c.dispatchEvent({type:'objectChange'});c.dispatchEvent({type:'dragging-changed',value:false});return {mode:c.getMode(),draft:w.poseDraft.joints};});assert.equal(handle.mode,'translate');assert.ok(Object.values(handle.draft).flat().every(Number.isFinite));
    await q('[data-pose-target-axis="1"]').fill(String(start[1]+8));assert.match(await q('[data-ps-target-gap]').innerText(),/limit reached/);assert.ok(await page.evaluate(()=>Object.values(Native3D.world.poseDraft.joints).flat().every(v=>Number.isFinite(v)&&Math.abs(v)<=Math.PI)));
    await q('[data-ps-cancel]').click();assert.equal(await page.evaluate(()=>Native3D.world.poseDraft),null);
   }
  }
  await q('[data-ps-target-part]').selectOption('right-hand');await q('[data-ps-target-begin]').click();const y=Number(await q('[data-pose-target-axis="1"]').inputValue());await q('[data-pose-target-axis="1"]').fill(String(y+.04));await q('[data-ps-key]').click();await ready();
  await page.evaluate(()=>Native3D.world.seek(3));await q('[data-ps-neutral]').click();await ready();
  assert.equal(await page.locator('[data-pose-time]').count(),2);
  await closeWorkspaceTools(page);
  await page.locator('[data-pose-time="1"]').click();assert.equal(await page.evaluate(()=>Native3D.world.time),1);assert.equal(await page.locator('[data-tl=split]').isDisabled(),true);
  await page.locator('.clip-editor input[name=time]').fill('2');await page.locator('.clip-editor button[type=submit]').click();await ready();assert.equal(await page.locator('[data-pose-time="2"]').count(),1);
  // A conflicting retime is rejected without destroying either key.
  await page.locator('.clip-editor input[name=time]').fill('3');await page.locator('.clip-editor button[type=submit]').click();await ready();assert.equal(await page.locator('[data-pose-time="2"]').count(),1);assert.match(await page.locator('#status').innerText(),/already/);
  await page.locator('[data-pose-key-copy-timeline]').click();await page.evaluate(()=>Native3D.world.seek(4));await page.locator('[data-pose-key-paste-timeline]').click();await ready();assert.equal(await page.locator('[data-pose-time="4"]').count(),1);
  await page.locator('[data-pose-time="4"]').press('ArrowRight');await ready();assert.equal(await page.locator('[data-pose-time="4.1"]').count(),1);
  await page.locator('[data-pose-time="4.1"]').press('Delete');await ready();assert.equal(await page.locator('[data-pose-time]').count(),2);await page.click('#undo');await ready();assert.equal(await page.locator('[data-pose-time]').count(),3);
  const diamond=page.locator('[data-pose-time="4.1"]');await diamond.scrollIntoViewIfNeeded();const box=await diamond.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2+40,box.y+box.height/2,{steps:5});await page.mouse.up();await ready();assert.equal(await page.locator('[data-pose-time="4.6"]').count(),1,'Pointer drag retimes the saved key: '+await page.evaluate(()=>JSON.stringify({keys:Native3D.project.nodes.find(n=>n.id==='manual-actor').poseKeys,status:document.querySelector('#status').textContent,box:document.querySelector('[data-pose-time="4.1"]')?.getBoundingClientRect().toJSON()})));
  await page.evaluate(async()=>{const p=structuredClone(Native3D.project);p.nodes.find(n=>n.id==='manual-actor').locked=true;await Native3D.install(p,{reset:true});Native3D.select('manual-actor');});await page.locator('[data-pose-time="2"]').click();assert.equal(await page.locator('[data-pose-key-delete-timeline]').isDisabled(),true);assert.equal(await page.locator('[data-pose-key-edit-timeline]').isDisabled(),true);
  await page.evaluate(async()=>{const p=structuredClone(Native3D.project);delete p.nodes.find(n=>n.id==='manual-actor').locked;await Native3D.install(p,{reset:true});Native3D.select('manual-actor');});
  await page.locator('[data-pose-time="2"]').dblclick();assert.equal(await page.evaluate(()=>!!Native3D.world.poseDraft),true);await q('[data-ps-cancel]').click();
  const consistency=await page.evaluate(async()=>{const w=Native3D.world;w.seek(2);const b=w.entries.get('manual-actor').actor.bone('wrist_R'),reference=b.getWorldPosition(b.position.clone());w.seek(5);w.seek(2);const reverse=reference.distanceTo(b.getWorldPosition(b.position.clone()));const save=JSON.stringify(Native3D.project);await Native3D.install(Native3D.validateProject(JSON.parse(save)),{reset:true});Native3D.world.seek(2);const restored=Native3D.world.entries.get('manual-actor').actor.bone('wrist_R');const roundtrip=reference.distanceTo(restored.getWorldPosition(restored.position.clone()));const session=Native3D.world.movieSession({width:320,height:180,camera:'editor',quality:'draft'});let movie;try{session.render(2,document.createElement('canvas'),false);movie=reference.distanceTo(restored.getWorldPosition(restored.position.clone()));}finally{session.restore();}return {reverse,roundtrip,movie};});for(const [name,value]of Object.entries(consistency))assert.ok(value<1e-6,name+' target pose consistency');
  await page.screenshot({path:'tmp/pose-authoring.png'});
  console.log('PASS Pose authoring: actual hand/foot target reach on both rigs under rotated/scaled parenting, viewport handles, bounded corrections, isolated drafts, visible key tracks, retime/conflicts, copy/paste, keyboard/delete/Undo, edit-on-stage, reverse seeking, project roundtrip and movie agreement',results);
 }finally{await page.evaluate(async value=>Native3D.install(JSON.parse(value),{reset:true}),original);}
}
