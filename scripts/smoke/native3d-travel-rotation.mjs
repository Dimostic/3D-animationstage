import assert from 'node:assert/strict';
import {Euler,Vector3} from 'three';
import {createProject,createNode,sampleTransform,validateProject} from '../../js/native3d/project.mjs';
import {sampleTravel} from '../../js/native3d/motion-path.mjs';
import {retimeTravel} from '../../js/native3d/travel.mjs';

// Regression from the reported waypoint walk: an upright XYZ Euler flip at
// the end key must not turn a character onto its side between the keys.
export async function checkTravelRotation(page){
 const p=createProject(),n=createNode('character',{id:'rotation-walker',preset:'amaka'});p.duration=10;p.nodes=[createNode('plane'),n];
 const c={id:'rotation-route',name:'natural',start:0,duration:8,travel:{from:[.524,.0017,-.814],to:[-2.259,0,1.248],waypoints:[[4.22,.00085,-2.262],[4.417,.000425,1.696],[2.034,.0002125,3.772]],faceDirection:true,turnSmooth:.3}};
 n.rotation=[-2*Math.PI,-4.287,-2*Math.PI];n.actionClips=[c];n.keys=[{time:0,position:[...c.travel.from],rotation:[0,1.944,0],scale:[1,1,1],travelRefs:[{id:c.id,edge:'start'}]},{time:8,position:[...c.travel.to],rotation:[-Math.PI,-2.102,-Math.PI],scale:[1,1,1],travelRefs:[{id:c.id,edge:'end'}]},{time:10,position:[.557,.0017,-.603],rotation:[0,1.996,0],scale:[1,1,1]}];validateProject(p);
 const source=JSON.stringify(p);for(let i=0;i<=400;i++){const time=i/40,t=sampleTransform(n,time),up=new Vector3(0,1,0).applyEuler(new Euler(...t.rotation));assert.ok(up.y>1-1e-9,'Upright at '+time);if(time<=8){const route=sampleTravel(c.travel,time/8,8),forward=new Vector3(0,0,1).applyEuler(new Euler(...t.rotation));assert.ok(forward.dot(new Vector3(Math.sin(route.yaw),0,Math.cos(route.yaw)))>1-1e-9);assert.deepEqual(t.position,route.position);}}assert.equal(JSON.stringify(p),source,'Sampling must not rewrite saved keys');
 const edited=structuredClone(n);retimeTravel(edited,edited.actionClips[0]);for(const k of edited.keys.filter(k=>k.travelRefs))assert.deepEqual([k.rotation[0],k.rotation[2]],[0,0]);
 const tilt=createNode('box');tilt.keys=[{time:0,position:[0,0,0],rotation:[.2,0,.1],scale:[1,1,1]},{time:2,position:[0,0,0],rotation:[.6,.2,.3],scale:[1,1,1]}];assert.ok(Math.abs(sampleTransform(tilt,1).rotation[0]-.4)<1e-8,'Deliberate tilt is preserved');
 const original=await page.evaluate(()=>JSON.stringify(Native3D.project));try{await page.evaluate(async p=>Native3D.install(p,{reset:true}),p);const samples=await page.evaluate(()=>{const w=Native3D.world,result=[],inspect=time=>{const root=w.entries.get('rotation-walker').root,up=root.position.clone().set(0,1,0).applyQuaternion(root.quaternion);result.push({time,up:up.y,y:root.position.y});};for(const t of [0,1,2,3,4,5,6,7,8,9,10,9,4,0]){w.seek(t);inspect(t);}const canvas=document.createElement('canvas');canvas.width=160;canvas.height=90;const session=w.movieSession({width:160,height:90,quality:'draft',camera:'scene'});try{for(const t of [2,4,7,9]){session.render(t,canvas,false);inspect(t);}}finally{session.restore();}return result;});for(const s of samples){assert.ok(s.up>1-1e-9,'Live/movie upright at '+s.time);assert.ok(s.y>=-1e-8);}
 }finally{await page.evaluate(async p=>Native3D.install(JSON.parse(p),{reset:true}),original);}
 console.log('PASS travel rotation: reported Euler flip, upright route headings, post-walk return, 401 samples, reverse seeks, preserved keys/tilts, retiming and movie frames');
}
