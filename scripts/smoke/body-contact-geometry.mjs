import assert from 'node:assert/strict';
import {Bone,BoxGeometry,BufferAttribute,Group,MeshBasicMaterial,Skeleton,SkinnedMesh,Vector3} from 'three';
import {bodyContactCollider,bodyContactPenetration,bodyContactDistance} from '../../js/native3d/body-contact-clearance.mjs';
// Analytic closed boxes expose sign, distance, refit and world-unit errors.
// No production ray/BVH routine supplies the expected answer.
const root=new Group(),g=new BoxGeometry(2,2,2,3,3,3),count=g.attributes.position.count;
g.setAttribute('skinIndex',new BufferAttribute(new Uint16Array(count*4),4));
const weights=new Float32Array(count*4);for(let i=0;i<count;i++)weights[i*4]=1;g.setAttribute('skinWeight',new BufferAttribute(weights,4));
const mesh=new SkinnedMesh(g,new MeshBasicMaterial()),bone=new Bone();bone.name='spine01';mesh.name='Body0';mesh.add(bone);mesh.bind(new Skeleton([bone]));root.add(mesh);
const entry={root};
for(const translation of [0,.7])for(const scale of [1,1.7]){
 root.position.set(.3,translation,-.2);root.rotation.y=.6;root.scale.setScalar(scale);root.updateMatrixWorld(true);
 for(const shift of [0,.3]){
  bone.position.x=shift;root.updateMatrixWorld(true);const collider=bodyContactCollider(entry);
  for(const p of [[.17,.23,.31],[-.52,-.18,.45],[1.25,.21,.34],[1,.21,.34]]){
   const local=new Vector3(...p).add(new Vector3(shift,0,0)),world=root.localToWorld(local),inside=p.every(v=>Math.abs(v)<1),distance=Math.min(...p.map(v=>1-Math.abs(v))),depth=inside?distance*scale:0;
   assert.ok(Math.abs(bodyContactPenetration(collider,[world.toArray()]).depth-depth)<1e-6,'Analytic penetration / refit mismatch '+JSON.stringify({translation,scale,shift,p,depth,actual:bodyContactPenetration(collider,[world.toArray()]).depth}));
   const expected=(inside?distance:Math.hypot(...p.map(v=>Math.max(0,Math.abs(v)-1))))*scale;
   assert.ok(Math.abs(bodyContactDistance(collider,[world.toArray()])-expected)<1e-6,'Analytic surface distance mismatch');
  }
 }
}
console.log('PASS Body contact geometry: analytic closed-box interior/exterior/boundary, deformed BVH refit, transformed parent and metre-scaled distances');


// Baked curves keep their sampled timing instead of easing to a stop at each
// diamond. Ordinary manual pose keys retain their existing smooth interpolation.
const {samplePose}=await import('../../js/native3d/pose-data.mjs');
const {putPoseKey,movePoseKey}=await import('../../js/native3d/pose-operations.mjs');
const {Quaternion,Euler}=await import('three');
const actor={kind:'character',poseKeys:[]},angle=j=>new Quaternion().setFromEuler(new Euler(...j.head)).angleTo(new Quaternion());
putPoseKey(actor,0,{head:[0,0,0]},3,{easing:'linear'});putPoseKey(actor,1,{head:[0,0,1]},3);
assert.ok(Math.abs(angle(samplePose(actor.poseKeys,.25))-.25)<1e-7);
movePoseKey(actor,0,.1,3);assert.equal(actor.poseKeys[0].easing,'linear');
assert.throws(()=>putPoseKey(actor,2,{},3,{easing:'unknown'}));
assert.ok(Math.abs(angle(samplePose([{time:0,joints:{head:[0,0,0]}},{time:1,joints:{head:[0,0,1]}}],.25))-.15625)<1e-7);
console.log('PASS Baked pose interpolation: constant sample timing, preserved retiming metadata, invalid mode rejection and unchanged manual smooth interpolation');

const {copyTimelineClip,pasteTimelineClip}=await import('../../js/native3d/timeline-clipboard.mjs');
actor.id='curve';const project={nodes:[actor],duration:3};
pasteTimelineClip(project,copyTimelineClip(project,{kind:'pose',actorId:'curve',id:.1}),2,'curve');
assert.equal(actor.poseKeys.at(-1).easing,'linear');
const {sampleContactArm}=await import('../../js/native3d/body-contact-fk.mjs');
const {smoothContact}=await import('../../js/native3d/body-contact-mechanics.mjs');
const controls=[0,.4,1.6,1.9].map(a=>({lowerarm01_R:[a,0,0]})),at=t=>angle({head:sampleContactArm(controls,t,'R').lowerarm01_R});
let last=0;for(let i=0;i<=1000;i++){const v=at(i/1000);assert.ok(v>=last-1e-8&&v<=1.900001,'Hinge interpolation overshoot/reversal');last=v;}
for(const fraction of [1/3,2/3]){let lo=0,hi=1;for(let n=0;n<40;n++){const mid=(lo+hi)/2;if(smoothContact(mid)<fraction)lo=mid;else hi=mid;}const t=(lo+hi)/2,eps=1e-5,left=(at(t)-at(t-eps))/eps,right=(at(t+eps)-at(t))/eps;assert.ok(Math.abs(left-right)<.005,'Hinge speed discontinuity at a guide pose');}
console.log('PASS Contact motion curves: bounded monotone elbow flexion, continuous speed through guide poses and sampled-mode timeline copy/paste');

// Cache correctness against full re-skinning, including partial bone changes.
const split=g.clone(),sIndex=split.attributes.skinIndex,second=new SkinnedMesh(split,new MeshBasicMaterial()),a=new Bone(),b=new Bone();a.name='spine01';b.name='spine02';second.name='Body1';second.add(a,b);
for(let i=0;i<count;i++)sIndex.setX(i,split.attributes.position.getX(i)>0?1:0);
second.bind(new Skeleton([a,b]));root.add(second);root.updateMatrixWorld(true);
let old=null;
for(const x of [0,.15,.150000004,-.09,.2]){
 b.position.x=x;root.updateMatrixWorld(true);const cached=bodyContactCollider(entry),fresh=bodyContactCollider(entry,{fresh:true});
 for(let n=0;n<cached.parts.length;n++)for(let t=0;t<cached.parts[n].triangles.length;t++)for(const k of ['a','b','c'])assert.ok(cached.parts[n].triangles[t][k].distanceTo(fresh.parts[n].triangles[t][k])<1e-10,'Cached deformation differs from fresh skinning');
 if(old)assert.deepEqual(old.part.triangles[0].a.toArray(),old.point,'A new collider mutated an older query snapshot');old={part:cached.parts[1],point:cached.parts[1].triangles[0].a.toArray()};
}
console.log('PASS Collision cache: partial-bone deformation equals fresh skinning and prior query geometry stays immutable');


const {createProject,createNode,validateProject}=await import('../../js/native3d/project.mjs');
const legacy=createProject();legacy.version=24;const upgraded=validateProject(legacy);assert.equal(upgraded.version,26);
const current=createProject();current.nodes=[createNode('character',{id:'portable',preset:'amaka'})];current.nodes[0].poseKeys=[{time:0,joints:{},easing:'linear'},{time:1,joints:{head:[0,0,1]}}];assert.equal(validateProject(JSON.parse(JSON.stringify(current))).nodes[0].poseKeys[0].easing,'linear');current.nodes[0].poseKeys[0].easing='unsupported';assert.throws(()=>validateProject(current),/interpolation/);
console.log('PASS v26 portability: v24 files upgrade, sampled interpolation survives JSON reopen, invalid modes are rejected');
