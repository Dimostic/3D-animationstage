import {waitNativePreview} from './workspace-tools.mjs';
import assert from 'node:assert/strict';
import {createProject,createNode,cameraAt,validateProject} from '../../js/native3d/project.mjs';
import {setSceneDuration} from '../../js/native3d/scene-duration.mjs';
import {openWorkspaceTool} from './workspace-tools.mjs';

export async function checkPlaybackClarity(page){
 const p=createProject();p.nodes=[createNode('plane'),createNode('character',{id:'subject',preset:'amaka',solid:false})];
 const close={position:[0,1.65,2],target:[0,1.5,0],fov:35};p.cameraShots=[{id:'zoom',name:'Zoom in',start:0,duration:1,transition:'smooth',easing:'linear',moveDuration:1,...close,motion:{from:structuredClone(p.camera),to:close,range:[0,1]}}];
 for(const t of [1,1.001,5,10])assert.deepEqual(cameraAt(p,t).position,close.position);
 assert.deepEqual(cameraAt({...p,cameraAfterShot:'base'},5).position,p.camera.position);
 const gapped=structuredClone(p);gapped.cameraShots.push({id:'later',name:'Later',start:5,duration:1,transition:'smooth',position:[3,3,4],target:[0,1,0],fov:45});assert.deepEqual(cameraAt(gapped,5).position,close.position);
 assert.throws(()=>validateProject({...p,cameraAfterShot:'bad'}),/after shots/);
 const blocked=structuredClone(p);blocked.nodes[1].actionClips=[{id:'wave',name:'wave',start:0,duration:10}];const unchanged=JSON.stringify(blocked);assert.throws(()=>setSceneDuration(blocked,2),/wave.*10.00/);assert.equal(JSON.stringify(blocked),unchanged);
 const original=await page.evaluate(()=>JSON.stringify(Native3D.project));
 await page.click('#layout-reset');await page.evaluate(async p=>Native3D.install(p,{reset:true}),p);
 const ready=()=>page.waitForFunction(()=>document.querySelector('#loading').hidden);
 await page.fill('#duration','2');await page.press('#duration','Enter');await page.waitForFunction(()=>Native3D.project.duration===2);await ready();assert.equal(await page.locator('#time').getAttribute('max'),'2');assert.match(await page.locator('#scene-duration-status').textContent(),/Scene length: 2 s/);assert.equal(await page.locator('.animation-tracks').evaluate(el=>el.style.width),'300px');
 await page.click('#undo');await ready();assert.equal(await page.evaluate(()=>Native3D.project.duration),10);await page.click('#redo');await ready();assert.equal(await page.evaluate(()=>Native3D.project.duration),2);
 await page.evaluate(async p=>Native3D.install(p,{reset:true}),blocked);await page.fill('#duration','2');await page.press('#duration','Enter');await page.waitForFunction(()=>document.querySelector('#duration').getAttribute('aria-invalid')==='true');assert.match(await page.locator('#scene-duration-status').innerText(),/wave.*10.00/);assert.equal(await page.inputValue('#duration'),'2');assert.equal(await page.evaluate(()=>Native3D.project.duration),10);
 await page.evaluate(async p=>Native3D.install(p,{reset:true}),p);
 await page.click('#play');await page.waitForFunction(()=>Native3D.world.playing&&Native3D.world.cameraView&&Native3D.world.time>.1);await page.evaluate(()=>Native3D.world.stop());assert.equal(await page.locator('#camera-view').getAttribute('aria-pressed'),'true');
 for(const t of [1,5,10]){await page.evaluate(t=>Native3D.world.seek(t),t);assert.deepEqual(await page.evaluate(()=>Native3D.world.shot.position.toArray()),close.position);}
 await page.selectOption('#playback-view','editor');await page.evaluate(()=>Native3D.world.seek(0));await page.click('#play');await page.waitForFunction(()=>Native3D.world.playing);assert.equal(await page.evaluate(()=>Native3D.world.cameraView),false);await page.evaluate(()=>Native3D.world.stop());
 await page.selectOption('#playback-view','auto');await openWorkspaceTool(page,'camera-studio');await page.locator('#camera-after-shot').selectOption('base');await ready();await page.evaluate(()=>Native3D.world.seek(5));assert.deepEqual(await page.evaluate(()=>Native3D.world.shot.position.toArray()),p.camera.position);await page.click('#undo');await ready();assert.equal(await page.inputValue('#camera-after-shot'),'hold');
 // Camera policy survives a file round trip, preview snapshot and actual movie sampling.
 await page.evaluate(async()=>Native3D.install(JSON.parse(JSON.stringify(Native3D.project)),{reset:true}));
 const movie=await page.evaluate(()=>{const w=Native3D.world,c=document.createElement('canvas');c.width=160;c.height=90;const s=w.movieSession({camera:'scene',width:160,height:90,quality:'draft'});try{s.render(5,c,false);return w.shot.position.toArray();}finally{s.restore();}});assert.deepEqual(movie,close.position);
 const [popup]=await Promise.all([page.waitForEvent('popup'),page.click('#preview-window')]);await waitNativePreview(popup,()=>window.Native3D?.project?.cameraShots.length===1&&Native3D.world.cameraView);await popup.evaluate(()=>Native3D.world.seek(9));assert.deepEqual(await popup.evaluate(()=>Native3D.world.shot.position.toArray()),close.position);await popup.close();
 await page.evaluate(async json=>Native3D.install(JSON.parse(json),{reset:true}),original);
 console.log('PASS playback clarity: 10-to-2 scene length/ruler/Undo, named shortening errors, camera playback choice, 1-second zoom held for 10 seconds, policy save/Undo, preview and movie');
}
