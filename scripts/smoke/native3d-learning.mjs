import {waitNativePreview} from './workspace-tools.mjs';
import assert from 'node:assert/strict';
import {createNode,createProject} from '../../js/native3d/project.mjs';
export async function checkLearningRuntime(page){
 const p=createProject();p.name='3D labels and timed reveals';p.camera={position:[0,1,6],target:[0,.5,0],fov:45};p.nodes=[createNode('box',{id:'label-box',name:'Box'}),createNode('sphere',{id:'label-sphere',position:[2,0,0],visible:false})];p.lesson={question:{id:'labels',type:'label',prompt:'Label the box',at:0,targets:[{nodeId:'label-box',label:'Box',answer:'Cube'}]},rules:[{id:'show',trigger:'time',at:1,action:'show',targetId:'label-sphere'},{id:'note',trigger:'click',sourceId:'label-box',action:'note',message:'A real 3D box.'}]};
 const popup=page.waitForEvent('popup');await page.evaluate(p=>document.dispatchEvent(new CustomEvent('preview-window-request',{detail:{project:p,view:'scene',label:p.name}})),p);const viewer=await popup;
 try{
  await waitNativePreview(viewer,()=>window.Native3D?.project?.name==='3D labels and timed reveals');await viewer.locator('[data-learning-bank]').selectOption('Cube');const point=await viewer.evaluate(()=>{const w=Native3D.world,root=w.entries.get('label-box').root,v=root.localToWorld(root.position.clone().set(0,.5,0)).project(w.shot),r=w.canvas.getBoundingClientRect();return {x:r.left+(v.x+1)*r.width/2,y:r.top+(1-v.y)*r.height/2};});await viewer.mouse.click(point.x,point.y);assert.match(await viewer.locator('[data-learning-target="0"]').innerText(),/Cube/);assert.match(await viewer.locator('[data-learning-note]').innerText(),/real 3D box/);await viewer.click('[data-learning-check]');assert.match(await viewer.locator('[data-learning-feedback]').innerText(),/Correct/);
  await viewer.evaluate(()=>Native3D.world.seek(2));await viewer.waitForFunction(()=>Native3D.world.entries.get('label-sphere').root.visible);await viewer.evaluate(()=>Native3D.world.seek(.5));await viewer.waitForFunction(()=>!Native3D.world.entries.get('label-sphere').root.visible);assert.equal(await viewer.evaluate(()=>Native3D.project.nodes[1].visible),false,'Transient visibility never rewrites authored state');
  const exportState=await viewer.evaluate(()=>{const w=Native3D.world;w.seek(2);const resume=w.viewerRuntime.suspend();const hidden=!w.entries.get('label-sphere').root.visible;resume();return hidden;});assert.ok(exportState);
 }finally{await viewer.close();}
 console.log('PASS learning runtime: real 3D picking/labels, object explanations, grading, timed reveal/rewind and authored visibility isolation');
}
