import assert from 'node:assert/strict';
import {createProject,createNode,validateProject,sampleTransform} from '../../js/native3d/project.mjs';
import {samplePose} from '../../js/native3d/pose-data.mjs';
import {putPoseKey,movePoseKey,deletePoseKey} from '../../js/native3d/pose-operations.mjs';
import {saveContactMotion,retimeContactMotion,removeContactMotion,ungroupContactMotion} from '../../js/native3d/body-contact-motions.mjs';
const clone=x=>structuredClone(x),close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9);
function fixture(rootMotion=true){const p=createProject();p.nodes=[createNode('character',{id:'a',preset:'amaka'})];const keys=[0,.5,1,1.5].map(time=>({time,joints:{head:[time===.5||time===1?.3:0,0,0]},easing:'linear',...(rootMotion?{transform:{position:[0,time===.5||time===1?-.2:0,0],rotation:[0,0,0],scale:[1,1,1]}}:{})}));return {p,plan:{actorId:'a',start:0,end:1.5,options:{reach:.5,hold:.5,return:.5},ready:true,rootMotion,keys}};}
for(const root of [true,false]){
 const {p,plan}=fixture(root),n=p.nodes[0],before=clone(n);const c=saveContactMotion(p,plan,'Touch chest');validateProject(p);assert.equal(n.contactMotions.length,1);assert.equal(n.poseKeys.length,4);assert.ok(n.poseKeys.every(k=>k.contactMotionId===c.id&&k.easing==='linear'));
 const original=clone(n);retimeContactMotion(p,'a',c.id,{start:2,duration:3});validateProject(p);assert.deepEqual(n.poseKeys.map(k=>k.time),[2,3,4,5]);
 for(const t of [0,.17,.5,.89,1.3,1.5]){close(samplePose(n.poseKeys,2+2*t).head[0],samplePose(original.poseKeys,t).head[0]);if(root)sampleTransform(n,2+2*t).position.forEach((v,i)=>close(v,sampleTransform(original,t).position[i]));}
 assert.equal(n.keys.filter(k=>k.contactMotionLead).length,root?1:0);
 const key=n.poseKeys[1];putPoseKey(n,key.time,{head:[.4,0,0]},p.duration,{replace:true});assert.equal(n.poseKeys[1].contactMotionId,c.id);
 for(const fn of [()=>movePoseKey(n,3,3.1,p.duration),()=>deletePoseKey(n,3),()=>putPoseKey(n,3.2,{},p.duration)])assert.throws(fn,/contact|Ungroup/);
 putPoseKey(n,7,{head:[0,0,0]},p.duration);const snapshot=JSON.stringify(p);assert.throws(()=>retimeContactMotion(p,'a',c.id,{start:6,duration:2}),/key|interval/);assert.equal(JSON.stringify(p),snapshot);
 assert.throws(()=>retimeContactMotion(p,'a',c.id,{start:9,duration:3}),/Extend/);assert.equal(JSON.stringify(p),snapshot);
 retimeContactMotion(p,'a',c.id,{start:9,duration:3,extendScene:true});assert.equal(p.duration,12);validateProject(p);
 retimeContactMotion(p,'a',c.id,{start:0,duration:1.5});assert.equal(n.keys.filter(k=>k.contactMotionLead).length,0);validateProject(p);
 const round=validateProject(JSON.parse(JSON.stringify(p)));assert.equal(round.nodes[0].contactMotions[0].id,c.id);
 const ungrouped=clone(p),samples=[0,.1,.5,1.1,1.5].map(t=>[samplePose(n.poseKeys,t),sampleTransform(n,t)]);ungroupContactMotion(ungrouped,'a',c.id);validateProject(ungrouped);assert.equal(ungrouped.nodes[0].contactMotions,undefined);assert.ok(ungrouped.nodes[0].poseKeys.every(k=>!k.contactMotionId));samples.forEach((s,i)=>assert.deepEqual([samplePose(ungrouped.nodes[0].poseKeys,[0,.1,.5,1.1,1.5][i]),sampleTransform(ungrouped.nodes[0],[0,.1,.5,1.1,1.5][i])],s));
 removeContactMotion(p,'a',c.id);validateProject(p);assert.deepEqual(n.keys,before.keys);assert.deepEqual(n.poseKeys,[{time:7,joints:{head:[0,0,0]}}]);assert.equal(n.contactMotions,undefined);
}
const {p,plan}=fixture(),c=saveContactMotion(p,plan,'Knee');p.nodes.push(createNode('group',{id:'locked',locked:true}));p.nodes[0].parent='locked';const locked=JSON.stringify(p);for(const fn of [()=>retimeContactMotion(p,'a',c.id,{start:2}),()=>removeContactMotion(p,'a',c.id),()=>ungroupContactMotion(p,'a',c.id)])assert.throws(fn,/Unlock/);assert.equal(JSON.stringify(p),locked);
p.nodes[1].locked=false;for(const damage of [n=>n.keys.pop(),n=>n.poseKeys[0].contactMotionId='missing',n=>n.contactMotions[0].phases=[.8,.1],n=>n.poseKeys.push({time:.25,joints:{}})]){const broken=clone(p);damage(broken.nodes[0]);assert.throws(()=>validateProject(broken));}
const high=fixture(false);high.p.nodes[0].keys=[{time:4,position:[1,0,0],rotation:[0,0,0],scale:[1,1,1]}];const hc=saveContactMotion(high.p,high.plan,'High');retimeContactMotion(high.p,'a',hc.id,{start:3,duration:2});validateProject(high.p);assert.equal(high.p.nodes[0].keys[0].time,4,'A high contact must not own unrelated transform keys');
const legacy=createProject();legacy.version=25;assert.equal(validateProject(legacy).version,26);legacy.version=27;assert.throws(()=>validateProject(legacy));
console.log('PASS Contact clips: grouped retiming with unchanged pose/root curves, holding keys, conflict atomicity, ownership/edit guards, ungroup preservation, deletion, parent locks and v25 compatibility');
