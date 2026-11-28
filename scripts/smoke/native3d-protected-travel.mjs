import assert from 'node:assert/strict';
import {createProject,createNode,sampleTransform} from '../../js/native3d/project.mjs';
import {addTravel} from '../../js/native3d/travel.mjs';
import {collisionRoute} from '../../js/native3d/collision-route.mjs';
import {splitClip} from '../../js/native3d/clip-operations.mjs';

export async function checkProtectedTravel(page){
 const original=await page.evaluate(()=>JSON.stringify(Native3D.project));
 try{
  // The direct start-to-current chord hits this wall; the authored L route does not.
  const p=createProject();p.duration=4;p.collisionProtection=true;const box=createNode('character',{id:'route-box',preset:'amaka',position:[-2,0,-2]});p.nodes=[box,createNode('plane'),createNode('box',{id:'route-wall',shape:{width:.2,height:3,depth:2}})];const {clip}=addTravel(p,box.id,{start:0,duration:4,gait:'walk',position:[2,0,2],rotation:[0,0,0]});clip.travel.waypoints=[[2,0,-2]];
  const inspect=async project=>{await page.evaluate(async p=>Native3D.install(p,{reset:true}),project);return page.evaluate(()=>{const w=Native3D.world,result=[];for(const time of [1,2,3,4,3,1]){w.seek(time);result.push({time,position:w.entries.get('route-box').root.position.toArray(),overlaps:w.placement.overlaps('route-box')});}return result;});};
  for(const s of await inspect(p)){const expected=sampleTransform(box,s.time).position;for(const i of [0,2])assert.ok(Math.abs(s.position[i]-expected[i])<1e-4,'Protected path '+s.time);assert.deepEqual(s.overlaps,[]);}
  const split=structuredClone(p);splitClip(split,{kind:'action',actorId:box.id,id:clip.id},1);assert.ok(collisionRoute(split.nodes[0],3,sampleTransform(split.nodes[0],3).position).some(v=>Math.abs(v[0]-2)<1e-6&&Math.abs(v[2]+2)<1e-6),'Split source retains its corner');
  for(const preset of ['amaka','tunde']){const scene=createProject(),actor=createNode('character',{id:'floor-walker',preset,position:[0,.0017,0]});scene.duration=4;scene.collisionProtection=true;scene.nodes=[createNode('plane'),actor];addTravel(scene,actor.id,{start:0,duration:4,gait:'natural',position:[4,0,0],rotation:[0,Math.PI/2,0]});await page.evaluate(async p=>Native3D.install(p,{reset:true}),scene);const before=await page.evaluate(()=>JSON.stringify(Native3D.project));const samples=await page.evaluate(()=>{const w=Native3D.world,out=[],inspect=time=>{out.push({time,position:w.entries.get('floor-walker').root.position.toArray(),overlaps:w.placement.overlaps('floor-walker')});};for(const time of [.2,.5,1,2,3,4,2,.5]){w.seek(time);inspect(time);}const canvas=document.createElement('canvas');canvas.width=160;canvas.height=90;const session=w.movieSession({width:160,height:90,camera:'scene',quality:'draft'});try{session.render(2,canvas,false);inspect(2);}finally{session.restore();}return out;});for(const s of samples){assert.ok(Math.abs(s.position[0]-s.time)<1e-4,preset+' must advance along floor at '+s.time);assert.ok(Math.abs(s.position[2])<1e-4);assert.deepEqual(s.overlaps,[]);}assert.equal(await page.evaluate(()=>JSON.stringify(Native3D.project)),before);}
 }finally{await page.evaluate(async p=>Native3D.install(JSON.parse(p),{reset:true}),original);}
 console.log('PASS protected travel: floor contact preserves walking, actual waypoint sweeps, split corners, both rigs, reverse seeks, movie frames and unchanged authored data');
}
