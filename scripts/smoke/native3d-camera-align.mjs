import assert from 'node:assert/strict';
import {cameraLessonProject} from '../../js/native3d/camera-studio-data.mjs';
import {createNode} from '../../js/native3d/project.mjs';
import {addTravel} from '../../js/native3d/travel.mjs';

export async function checkCameraAlign(page){
 const original=await page.evaluate(()=>JSON.stringify(Native3D.project));
 await page.click('#layout-reset');
 const project=cameraLessonProject();
 await page.evaluate(async p=>Native3D.install(p,{reset:true}),project);
 async function align(time){
  const before=await page.evaluate(time=>{const w=Native3D.world;w.seek(time);w.setCameraView(true);return JSON.stringify(Native3D.project);},time);
  await page.click('#align-camera-view');
  const result=await page.evaluate(()=>{const w=Native3D.world;return {project:JSON.stringify(Native3D.project),positionError:w.camera.position.distanceTo(w.shot.position),directionError:1-Math.abs(w.camera.quaternion.dot(w.shot.quaternion)),targetError:w.orbit.target.distanceTo(w.sceneCameraTarget),fov:w.camera.fov,shotFov:w.shot.fov,free:!w.cameraView&&w.orbit.enabled,playing:w.playing};});
  assert.equal(result.project,before);assert.ok(result.positionError<1e-8);assert.ok(result.directionError<1e-8);assert.ok(result.targetError<1e-8);assert.equal(result.fov,result.shotFov);assert.equal(result.free,true);assert.equal(result.playing,false);assert.equal(await page.locator('#camera-view').getAttribute('aria-pressed'),'false');
 }
 // Base camera, cut and mid-move camera, followed by independent zoom and re-alignment.
 for(const time of [0,3.5,9.5])await align(time);
 await page.locator('#viewport').hover();await page.mouse.wheel(0,-300);await page.waitForFunction(()=>Native3D.world.camera.position.distanceTo(Native3D.world.shot.position)>.01);
 await align(3.5);
 const start=await page.evaluate(()=>Native3D.world.camera.position.toArray());await page.evaluate(()=>Native3D.world.seek(4.5));assert.deepEqual(await page.evaluate(()=>Native3D.world.camera.position.toArray()),start);
 // Preview drafts are used when active, without saving the draft.
 await page.evaluate(()=>{const w=Native3D.world;w.cameraDraft={position:[3,2,5],target:[0,1,0],fov:32};});await align(4.5);
 await page.evaluate(()=>{Native3D.world.cameraDraft=null;});
 // Follow-camera alignment uses the moving character's actual target.
 const follow=cameraLessonProject();follow.cameraShots=[];follow.nodes=[createNode('character',{id:'follow-actor',preset:'amaka',solid:false})];
 const {clip}=addTravel(follow,'follow-actor',{start:0,duration:8,gait:'walk',position:[3,0,3],rotation:[0,0,0]});clip.travel.camera={view:'front',distance:4,height:1.6,targetHeight:1.1,blend:.3};
 await page.evaluate(async p=>Native3D.install(p,{reset:true}),follow);await align(4);assert.ok(await page.evaluate(()=>!!Native3D.world.activeTravelCamera));
 await page.evaluate(async p=>Native3D.install(JSON.parse(p),{reset:true}),original);
 console.log('PASS camera alignment: saved/animated/draft/follow framing, free zoom, repeat alignment and unchanged project');
}
