import {sampleArmClearance} from './preset-clearance.mjs';
import assert from 'node:assert/strict';
import {createProject,createNode,sampleTransform} from '../../js/native3d/project.mjs';
import {addTravel,removeActionClip} from '../../js/native3d/travel.mjs';
import {openWorkspaceTool} from './workspace-tools.mjs';

export async function checkPresetUsability(page){
 const original=await page.evaluate(()=>JSON.stringify(Native3D.project)),p=createProject();p.nodes=[createNode('character',{id:'review',preset:'amaka',position:[-1,0,0],solid:false})];
 const {clip}=addTravel(p,'review',{start:1,duration:3,gait:'natural',position:[2,0,1],rotation:[0,0,0]});p.nodes[0].position=[2,0,1];
 const copy=structuredClone(p);removeActionClip(copy.nodes[0],clip.id,copy.duration);assert.deepEqual(sampleTransform(copy.nodes[0],4).position,[-1,0,0]);
 try{
  await page.evaluate(async p=>{await Native3D.install(p,{reset:true});Native3D.select('review');Native3D.world.seek(4);},p);
  await page.locator('[data-clip-id="'+clip.id+'"]').click({button:'right'});await page.locator('#timeline-context-menu').getByRole('menuitem',{name:/Delete clip/}).click();
  await page.waitForFunction(()=>document.querySelector('#loading').hidden&&!Native3D.project.nodes[0].actionClips.length);
  assert.deepEqual(await page.evaluate(()=>Native3D.world.entries.get('review').root.position.toArray()),[-1,0,0]);
  await page.click('#undo');await page.waitForFunction(()=>Native3D.project.nodes[0].actionClips.length===1);await page.click('#redo');await page.waitForFunction(()=>!Native3D.project.nodes[0].actionClips.length);
  await page.evaluate(()=>Native3D.world.seek(0));await openWorkspaceTool(page,'animation-presets');
  // Other workspace checks intentionally leave category/search preferences set.
  await page.selectOption('[data-preset-category]','');await page.fill('[data-preset-search]','');
  const source=await page.evaluate(()=>JSON.stringify(Native3D.project));await page.click('[data-preset-id=hands-on-hips]');await page.waitForFunction(()=>!!Native3D.world.presetPreview);
  const preview=await page.evaluate(()=>{const w=Native3D.world;w.presetPreview.started=performance.now()-2500;w.renderPresetPreview(performance.now());return {json:JSON.stringify(Native3D.project),world:JSON.stringify(w.project),time:w.time,pose:w.entries.get('review').actor.bone('lowerarm01_R').quaternion.toArray()};});
  assert.equal(preview.json,source);assert.equal(preview.world,source);assert.equal(preview.time,0);
  await page.click('[data-preset-stop]');const restored=await page.evaluate(()=>Native3D.world.entries.get('review').actor.bone('lowerarm01_R').quaternion.toArray());assert.notDeepEqual(restored,preview.pose);assert.equal(await page.evaluate(()=>JSON.stringify(Native3D.project)),source);
  await page.click('[data-preset-id=nod]');await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>!!Native3D.world.presetPreview),false);
  await page.click('[data-preset-id=hands-on-hips]');await page.click('[data-preset-apply]');await page.waitForFunction(()=>Native3D.project.nodes[0].actionClips?.[0]?.name==='hands-on-hips');assert.equal(await page.evaluate(()=>!!Native3D.world.presetPreview),false);
  // Gaze must not erase nodding, even on repeated paused renders.
  const nod=await page.evaluate(()=>{const w=Native3D.world,e=w.entries.get('review');e.node.actionClips=[{id:'nod',name:'nod',start:0,duration:4}];e.node.gaze='sceneCamera';w.seek(.5);const a=e.actor.bone('head').quaternion.clone();w.applyGaze();const drift=a.angleTo(e.actor.bone('head').quaternion);w.seek(1.5);return {motion:a.angleTo(e.actor.bone('head').quaternion),drift};});assert.ok(nod.motion>.25);assert.ok(nod.drift<1e-6);
  // Palmar contact, rather than just two hands gesturing near each other.
  for(const preset of ['amaka','tunde']){
   const scene=createProject();scene.nodes=[createNode('character',{id:'review',preset,solid:false,actionClips:[{id:'clap',name:'clap',start:0,duration:8}]})];await page.evaluate(async p=>Native3D.install(p,{reset:true}),scene);
   const clap=await page.evaluate(()=>{const w=Native3D.world,e=w.entries.get('review');w.seek(4);const a=e.actor.grip('left'),b=e.actor.grip('right');return {gap:a.point.distanceTo(b.point),opposition:a.normal.dot(b.normal)};});assert.ok(clap.gap<.008,JSON.stringify(clap));assert.ok(clap.opposition<-.8,JSON.stringify(clap));
   const support=await page.evaluate(()=>{const w=Native3D.world,e=w.entries.get('review'),shoes=e.root.getObjectByName('Shoes'),v=w.camera.position.clone();e.node.actionClips=[];w.seek(0);const low=[];let bottom=Infinity;for(let i=0;i<shoes.geometry.attributes.position.count;i++){const y=shoes.getVertexPosition(i,v).applyMatrix4(shoes.matrixWorld).y;bottom=Math.min(bottom,y);low.push(y);}const indices=low.flatMap((y,i)=>y<bottom+.015?[i]:[]),front=()=>Math.max(...indices.map(i=>shoes.getVertexPosition(i,v).applyMatrix4(shoes.matrixWorld).z)),initial=front(),json=JSON.stringify(w.project);e.node.actionClips=[{id:'kneel',name:'kneel',start:0,duration:8}];let slip=0,finite=true;for(const t of [.4,.8,1.2,1.6,2,4,6.4,7.2,7.6]){w.seek(t);slip=Math.max(slip,Math.abs(front()-initial));e.root.traverse(b=>{if(b.isBone&&!b.matrixWorld.elements.every(Number.isFinite))finite=false;});}return {slip,finite,position:e.node.position};});assert.ok(support.slip<.035,'Kneeling toe support slides: '+JSON.stringify(support));assert.equal(support.finite,true);assert.deepEqual(support.position,[0,0,0]);
   assert.deepEqual(await sampleArmClearance(page,'review',['thinking-right','thinking-left','fold-arms','hands-on-shoulders','phone-call-right','hands-on-hips']),[],'Forearm/wrist probes must remain outside the body during approach and return');
  }
  const object=createProject();object.nodes=[createNode('box',{id:'box'})];await page.evaluate(async p=>{await Native3D.install(p,{reset:true});Native3D.select('box');},object);await openWorkspaceTool(page,'animation-presets');await page.selectOption('[data-preset-category]','');await page.click('[data-preset-id=move]');
  const objectPreview=await page.evaluate(()=>{const w=Native3D.world,json=JSON.stringify(w.project),preview=w.presetPreview;preview.started=performance.now()-(preview.end-preview.start)*500;w.renderPresetPreview(performance.now());const moved=w.entries.get('box').root.position.length();w.screenshot();return {moved,json,saved:JSON.stringify(w.project),active:!!w.presetPreview,position:w.entries.get('box').root.position.toArray()};});assert.ok(objectPreview.moved>.1);assert.equal(objectPreview.json,objectPreview.saved);assert.equal(objectPreview.active,false);assert.deepEqual(objectPreview.position,[0,0,0]);
 }finally{await page.evaluate(async json=>Native3D.install(JSON.parse(json),{reset:true}),original);}
 console.log('PASS preset usability: deleting travel restores start/Undo, click-to-preview without project/time changes, Stop/Escape restoration, explicit Apply, visible Nod with gaze clap contact, planted kneeling toes and sampled skin clearance on both rigs, plus object preview/export isolation');
}
