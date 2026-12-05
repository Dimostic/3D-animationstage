import assert from 'node:assert/strict';
import {Euler,Quaternion} from 'three';
import {createNode,createProject,validateProject,sampleTransform} from '../../js/native3d/project.mjs';
import {samplePose} from '../../js/native3d/pose-data.mjs';
import {saveContactMotion,retimeContactMotion,contactPhaseLengths} from '../../js/native3d/body-contact-motions.mjs';
const clone=x=>structuredClone(x),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
for(const rootMotion of [true,false]){
 const p=createProject(),n=createNode('character',{id:'a',preset:'amaka'});p.nodes=[n];
 const keys=Array.from({length:13},(_,i)=>{const time=i/8,v=time<.5?time*2:time<=1?1:(1.5-time)*2;return {time,joints:{head:[v*.3,0,0]},easing:'linear',...(rootMotion?{transform:{position:[0,-v*.2,0],rotation:[0,0,0],scale:[1,1,1]}}:{})};});
 const c=saveContactMotion(p,{actorId:n.id,start:0,end:1.5,options:{reach:.5,hold:.5,return:.5},ready:true,keys,rootMotion},'Phase fixture'),original=clone(n);
 const rounded=clone(p),rn=rounded.nodes[0];for(const track of [rn.poseKeys,rn.keys])for(const key of track)if(Math.abs(key.time-.5)<1e-8)key.time+=4e-7;
 retimeContactMotion(rounded,n.id,c.id,{duration:300,extendScene:true});retimeContactMotion(rounded,n.id,c.id,{phaseLengths:[1,2,1]});validateProject(rounded);
 function compare(t,old){const a=samplePose(n.poseKeys,t),b=samplePose(original.poseKeys,old);assert.ok(new Quaternion().setFromEuler(new Euler(...a.head)).angleTo(new Quaternion().setFromEuler(new Euler(...b.head)))<1e-7);if(rootMotion)sampleTransform(n,t).position.forEach((v,i)=>near(v,sampleTransform(original,old).position[i]));}
 retimeContactMotion(p,n.id,c.id,{start:2,phaseLengths:[1,2,.25]});validateProject(p);contactPhaseLengths(n.contactMotions[0]).forEach((v,i)=>near(v,[1,2,.25][i]));
 for(const a of [0,.13,.48,.81,1]){compare(2+a,.5*a);compare(3+2*a,.5+.5*a);compare(5+.25*a,1+.5*a);}
 const round=validateProject(JSON.parse(JSON.stringify(p)));assert.deepEqual(round.nodes[0].contactMotions,n.contactMotions);
 retimeContactMotion(p,n.id,c.id,{phaseLengths:[1,0,.25]});validateProject(p);assert.equal(n.poseKeys.length,9);assert.equal(n.contactMotions[0].phases[0],n.contactMotions[0].phases[1]);for(const a of [.2,.7,1]){compare(2+a,.5*a);compare(3+.25*a,1+.5*a);}
 retimeContactMotion(p,n.id,c.id,{phaseLengths:[1,2,.25]});validateProject(p);assert.equal(n.poseKeys.length,10);compare(4,.75);compare(5.125,1.25);
 const snapshot=JSON.stringify(p);for(const lengths of [[0,1,1],[1,-1,1],[1,NaN,1],[1,1,Infinity],[.01,0,.01],[300,2,300],[]]){assert.throws(()=>retimeContactMotion(p,n.id,c.id,{phaseLengths:lengths}));assert.equal(JSON.stringify(p),snapshot);}
 assert.throws(()=>retimeContactMotion(p,n.id,c.id,{start:9,phaseLengths:[1,2,1]}),/Extend/);assert.equal(JSON.stringify(p),snapshot);
 retimeContactMotion(p,n.id,c.id,{start:9,phaseLengths:[1,2,1],extendScene:true});assert.equal(p.duration,13);validateProject(p);
 n.poseKeys.push({time:8,joints:{}});n.poseKeys.sort((a,b)=>a.time-b.time);const conflict=JSON.stringify(p);assert.throws(()=>retimeContactMotion(p,n.id,c.id,{start:7,phaseLengths:[1,1,1]}),/key/);assert.equal(JSON.stringify(p),conflict);
 p.nodes.push(createNode('group',{id:'parent',locked:true}));n.parent='parent';const locked=JSON.stringify(p);assert.throws(()=>retimeContactMotion(p,n.id,c.id,{phaseLengths:[1,2,1]}),/Unlock/);assert.equal(JSON.stringify(p),locked);p.nodes[1].locked=false;
 if(rootMotion){const root=n.keys.find(k=>Math.abs(k.time-12)<1e-8);root.position[0]=.1;const rootEdit=JSON.stringify(p);assert.throws(()=>retimeContactMotion(p,n.id,c.id,{phaseLengths:[1,0,1]}),/different poses or positions/);assert.equal(JSON.stringify(p),rootEdit);root.position[0]=0;}
 const held=n.poseKeys.find(k=>Math.abs(k.time-12)<1e-8);held.strength=.5;const strengthEdit=JSON.stringify(p);assert.throws(()=>retimeContactMotion(p,n.id,c.id,{phaseLengths:[1,0,1]}),/different poses/);assert.equal(JSON.stringify(p),strengthEdit);delete held.strength;
 // Removing a hold with artist-authored changes must not silently erase them.
 const release=n.poseKeys.find(k=>Math.abs(k.time-12)<1e-8);release.joints.head[0]+=.1;const edited=JSON.stringify(p);assert.throws(()=>retimeContactMotion(p,n.id,c.id,{phaseLengths:[1,0,1]}),/different poses/);assert.equal(JSON.stringify(p),edited);
 // Missing boundary snapshots are refused atomically rather than inventing a curve.
 n.poseKeys=n.poseKeys.filter(k=>Math.abs(k.time-10)>1e-8);const missing=JSON.stringify(p);assert.throws(()=>retimeContactMotion(p,n.id,c.id,{phaseLengths:[1,1,1]}),/boundary/);assert.equal(JSON.stringify(p),missing);
}
console.log('PASS Contact phase timing: high/low normalized curves, independent lengths, zero hold removal/recreation, ownership, roundtrip, scene extension, conflicts, locks and nonconstant/missing-boundary refusal');
