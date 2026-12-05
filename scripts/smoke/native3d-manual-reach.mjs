import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createProject,createNode,validateProject} from '../../js/native3d/project.mjs';
import {poseJointLimit} from '../../js/native3d/pose-data.mjs';
import {openWorkspaceTool} from './workspace-tools.mjs';

export async function checkManualReach(page){
 fs.mkdirSync('tmp',{recursive:true});
 const legacy=createProject();legacy.version=22;validateProject(legacy);legacy.version=23;validateProject(legacy);legacy.version=24;validateProject(legacy);legacy.version=25;validateProject(legacy);assert.equal(createProject().version,26);
 const original=await page.evaluate(()=>JSON.stringify(Native3D.project)),results=[];
 const q=s=>page.locator('#pose-studio '+s);
 try{
  for(const rig of ['amaka','tunde'])for(const outfit of [0,1])for(const side of ['left','right']){
   const p=createProject();p.ambient=1.5;p.nodes=[createNode('group',{id:'reach-parent',position:[.3,0,-.4],rotation:[0,.6,0],scale:[1.1,1.1,1.1]}),createNode('character',{id:'reach',preset:rig,outfit,parent:'reach-parent'}),createNode('light',{position:[-3,4,5]})];
   await page.evaluate(async p=>{await Native3D.install(p,{reset:true});Native3D.select('reach');Native3D.world.frameSelection();},p);
   await openWorkspaceTool(page,'pose-studio');await q('[data-ps-pose]').evaluate(el=>el.closest('details').open=true);await q('[data-ps-target-begin]').evaluate(el=>el.closest('details').open=true);
   await q('[data-ps-target-part]').selectOption(side+'-hand');await q('[data-ps-target-begin]').click();
   const data=await page.evaluate(side=>{
    const w=Native3D.world,e=w.entries.get('reach'),V=w.camera.position.clone(),fields=[...document.querySelectorAll('[data-pose-target-axis]')],start=fields.map(f=>Number(f.value)),ear=e.actor.socket(side+'Ear'),target=ear.point.clone().addScaledVector(ear.normal,.012),suffix=side==='left'?'L':'R',shoulder=e.actor.bone('upperarm01_'+suffix),elbow=e.actor.bone('lowerarm01_'+suffix),wrist=e.actor.bone('wrist_'+suffix),initial=new Map();
    e.root.traverse(b=>{if(b.isBone)initial.set(b.name,b.quaternion.clone());});
    const links=['upperarm02_','lowerarm01_','lowerarm02_','wrist_'].map(n=>e.actor.bone(n+suffix)),lengths=links.map(b=>b.getWorldPosition(V.clone()).distanceTo(b.parent.getWorldPosition(V.clone())));
    // Independently test probes against actual deformed skin triangles. The
    // runtime guard uses elliptical bands, not this ray/triangle parity test.
    const meshes=[];e.root.traverseVisible(m=>{
     if(!m.isSkinnedMesh||!/^Body|^Outfit/.test(m.name))return;
     const g=m.geometry,skin=g.attributes.skinIndex,weights=g.attributes.skinWeight,tri=[];m.skeleton.update();
     const trunk=i=>{let body=0,arm=0;for(let j=0;j<4;j++){const n=m.skeleton.bones[skin.getComponent(i,j)]?.name||'',weight=weights.getComponent(i,j);if(/spine|pelvis/.test(n))body+=weight;if(/arm|wrist|finger|metacarpal|clavicle|scapula/.test(n))arm+=weight;}return body>.5&&arm<.15;};
     for(let i=0;i<(g.index?g.index.count:g.attributes.position.count);i+=3){const ids=[0,1,2].map(j=>g.index?g.index.getX(i+j):i+j);if(ids.every(trunk))tri.push(ids);}
     meshes.push({mesh:m,tri,verts:Array.from({length:g.attributes.position.count},(_,i)=>m.getVertexPosition(i,V.clone()).applyMatrix4(m.matrixWorld))});
    });
    function inside(p,{tri,verts}){const zs=[];for(const [i,j,k]of tri){const a=verts[i],b=verts[j],c=verts[k],den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<1e-10)continue;const u=((b.y-c.y)*(p.x-c.x)+(c.x-b.x)*(p.y-c.y))/den,v=((c.y-a.y)*(p.x-c.x)+(a.x-c.x)*(p.y-c.y))/den;if(u<0||v<0||u+v>1)continue;const z=u*a.z+v*b.z+(1-u-v)*c.z;if(Math.abs(z-p.z)<.004)return false;if(z>p.z+.004&&!zs.some(t=>Math.abs(t-z)<1e-5))zs.push(z);}return zs.length%2===1;}
    const rows=[];let previous=null,maxStep=0,maxHingeError=0,maxLengthError=0,maxOtherChange=0,skinHits=[];
    const neutralQuery=e.actor.manualArmPose(side,target,{pole:V.clone().set(side==='left'?1:-1,-.6,.5).applyQuaternion(e.actor.bodyFrame().rotation)}),hinge=V.clone().fromArray(neutralQuery.hinge);
    // The read-only native query must leave every joint untouched.
    let queryChange=0;e.root.traverse(b=>{if(b.isBone&&initial.has(b.name))queryChange=Math.max(queryChange,b.quaternion.angleTo(initial.get(b.name)));});
    const handle=w.helpers.children.find(h=>h.controls&&h.controls!==w.gizmo).controls;handle.dispatchEvent({type:'dragging-changed',value:true});
    for(let i=0;i<=60;i++){
     const t=i/60;fields.forEach((f,j)=>f.value=start[j]+(target.getComponent(j)-start[j])*t);handle.object.position.fromArray(fields.map(f=>Number(f.value)));handle.dispatchEvent({type:'objectChange'});
     const current=[shoulder,elbow,wrist].map(b=>b.quaternion.clone());if(previous)current.forEach((v,j)=>maxStep=Math.max(maxStep,v.angleTo(previous[j])));previous=current;
     const eq=elbow.quaternion,axis=V.clone().set(eq.x,eq.y,eq.z);maxHingeError=Math.max(maxHingeError,axis.clone().cross(hinge).length());
     const a=shoulder.getWorldPosition(V.clone()),b=elbow.getWorldPosition(V.clone()),c=wrist.getWorldPosition(V.clone());maxLengthError=Math.max(maxLengthError,...links.map((b,i)=>Math.abs(b.getWorldPosition(V.clone()).distanceTo(b.parent.getWorldPosition(V.clone()))-lengths[i])));
     e.root.traverse(b=>{if(b.isBone&&initial.has(b.name)&&!new RegExp('^(upperarm|lowerarm|wrist|clavicle|shoulder).*_'+suffix+'$').test(b.name))maxOtherChange=Math.max(maxOtherChange,b.quaternion.angleTo(initial.get(b.name)));});
     if(i%5===0){for(const m of meshes){m.mesh.skeleton.update();m.verts=Array.from({length:m.mesh.geometry.attributes.position.count},(_,i)=>m.mesh.getVertexPosition(i,V.clone()).applyMatrix4(m.mesh.matrixWorld));}}if(i%5===0)for(const f of [.5,.75,1]){const probe=b.clone().lerp(c,f);if(meshes.some(m=>inside(probe,m)))skinHits.push({i,f,point:probe.toArray(),local:e.root.worldToLocal(probe.clone()).toArray()});}
     rows.push({gap:e.actor.manualPalmPoint(side).distanceTo(V.clone().fromArray(fields.map(f=>Number(f.value)))),status:document.querySelector('[data-ps-target-gap]').textContent});
    }
    handle.dispatchEvent({type:'dragging-changed',value:false});return {maxStep,maxHingeError,maxLengthError,maxOtherChange,queryChange,skinHits,gap:rows.at(-1).gap,rows,joints:w.poseDraft.joints};
   },side);
   const label=rig+'/'+outfit+'/'+side;fs.writeFileSync('tmp/manual-reach-last.json',JSON.stringify({label,...data},null,2));
   assert.ok(data.gap<.015,label+' ear reach: '+data.gap);assert.ok(data.maxStep<.65,label+' discontinuous turn: '+data.maxStep);assert.ok(data.maxHingeError<1e-6,label+' elbow left hinge');assert.ok(data.maxLengthError<1e-6,label+' changed bone lengths');assert.ok(data.maxOtherChange<1e-6,label+' changed unrelated joints/fingers');assert.ok(data.queryChange<1e-6,label+' query changed pose');assert.deepEqual(data.skinHits,[],label+' forearm inside actual torso skin');
   for(const [name,values]of Object.entries(data.joints))assert.ok(values.every(v=>Number.isFinite(v)&&Math.abs(v)<=poseJointLimit(name)+1e-8));
   // Impossible chest targets retain the previous safe arm, with visible advice.
   const block=await page.evaluate(()=>{const w=Native3D.world,e=w.entries.get('reach'),p=e.actor.bone('spine02').getWorldPosition(w.camera.position.clone()),f=[...document.querySelectorAll('[data-pose-target-axis]')],before=JSON.stringify(w.poseDraft.joints);f.forEach((el,i)=>el.value=p.getComponent(i));f[2].dispatchEvent(new Event('input',{bubbles:true}));return {before,after:JSON.stringify(w.poseDraft.joints),status:document.querySelector('[data-ps-target-gap]').textContent};});
   assert.match(block.status,/Body blocks/);assert.equal(block.after,block.before,label+' blocked target lost safe pose');
   await q('[data-ps-touch-ear]').click();const quickEar=await page.evaluate(side=>{const e=Native3D.world.entries.get('reach'),fields=[...document.querySelectorAll('[data-pose-target-axis]')],target=e.root.position.clone().fromArray(fields.map(f=>Number(f.value)));return {gap:e.actor.manualPalmPoint(side).distanceTo(target),status:document.querySelector('[data-ps-target-gap]').textContent};},side);assert.ok(quickEar.gap<.015,label+' ear shortcut '+JSON.stringify(quickEar));
   await q('[data-ps-swivel]').evaluate(el=>{el.closest('details').open=true;for(let i=1;i<=5;i++){el.value=String(i*3);el.dispatchEvent(new Event('input',{bubbles:true}));}});
   const oriented=await page.evaluate(side=>{const e=Native3D.world.entries.get('reach'),ear=e.actor.socket(side+'Ear'),V=ear.point.clone(),pose=e.actor.manualArmPose(side,ear.point,{pole:V.set(side==='left'?1:-1,-.6,.5).applyQuaternion(e.actor.bodyFrame().rotation),keepOrientation:true});return {flex:pose.flex,roll:pose.roll,wristAngle:pose.wristAngle,values:Object.values(pose.rotations).flat()};},side);
   assert.ok(oriented.flex>=5*Math.PI/180-1e-6&&oriented.flex<=145*Math.PI/180+1e-6);assert.ok(Math.abs(oriented.roll)<=1.4+1e-6);assert.ok(oriented.wristAngle<=Math.PI*.36+1e-6);assert.ok(oriented.values.every(Number.isFinite));
   await q('[data-ps-keep-hand]').check();await q('[data-ps-keep-hand]').uncheck();
   const armCorrections=await page.evaluate(()=>Object.fromEntries(Object.entries(Native3D.world.poseDraft.joints).filter(([n])=>/arm|wrist|clavicle|shoulder/.test(n))));
   for(const foot of ['left','right']){
    await q('[data-ps-target-part]').selectOption(foot+'-foot');await q('[data-ps-target-begin]').click();
    const leg=await page.evaluate(foot=>{const w=Native3D.world,e=w.entries.get('reach'),s=foot==='left'?'L':'R',f=[...document.querySelectorAll('[data-pose-target-axis]')],V=w.camera.position.clone(),hip=e.actor.bone('upperleg01_'+s),knee=e.actor.bone('lowerleg01_'+s),ankle=e.actor.bone('foot_'+s),before=ankle.getWorldQuaternion(ankle.quaternion.clone()),target=ankle.getWorldPosition(V.clone()).add(V.clone().set(0,.18,.16).applyQuaternion(e.actor.bodyFrame().rotation));f.forEach((el,i)=>el.value=target.getComponent(i));f[2].dispatchEvent(new Event('input',{bubbles:true}));const a=hip.getWorldPosition(V.clone()),b=knee.getWorldPosition(V.clone()),c=ankle.getWorldPosition(V.clone()),u=b.clone().sub(a).normalize(),v=c.clone().sub(b).normalize(),axis=c.clone().sub(a).normalize(),bend=b.clone().sub(a);bend.addScaledVector(axis,-bend.dot(axis));return {gap:c.distanceTo(target),flex:Math.acos(Math.max(-1,Math.min(1,u.dot(v)))),forward:bend.dot(V.clone().set(0,0,1).applyQuaternion(e.actor.bodyFrame().rotation)),orientation:before.angleTo(ankle.getWorldQuaternion(ankle.quaternion.clone())),arms:Object.fromEntries(Object.entries(w.poseDraft.joints).filter(([n])=>/arm|wrist|clavicle|shoulder/.test(n)))};},foot);
    assert.ok(leg.gap<.015,label+' raised foot reach '+leg.gap);assert.ok(leg.flex<=145*Math.PI/180+1e-6);assert.ok(leg.forward>0,label+' knee bent backwards');assert.ok(leg.orientation<1e-6,label+' foot orientation changed');assert.deepEqual(leg.arms,armCorrections,label+' switching limbs discarded arm edits');assert.ok(await q('[data-ps-touch-ear]').isDisabled());
   }
   await q('[data-ps-key]').click();await page.waitForFunction(()=>document.querySelector('#loading').hidden);
   const roundtrip=await page.evaluate(async()=>{const w=Native3D.world,e=w.entries.get('reach'),names=['upperarm01_L','lowerarm01_L','wrist_L','upperarm01_R','lowerarm01_R','wrist_R'],reference=names.map(n=>e.actor.bone(n).quaternion.toArray()),saved=JSON.stringify(Native3D.project);await Native3D.install(Native3D.validateProject(JSON.parse(saved)),{reset:true});Native3D.world.seek(7);Native3D.world.seek(0);return {project:Native3D.project,rotations:names.map(n=>Native3D.world.entries.get('reach').actor.bone(n).quaternion.toArray()),reference};});
   validateProject(roundtrip.project);roundtrip.rotations.flat().forEach((v,i)=>assert.ok(Math.abs(v-roundtrip.reference.flat()[i])<1e-6,label+' saved/reverse pose changed'));
   console.log('CHECK manual reach '+label);results.push({rig,outfit,side,gapMillimetres:data.gap*1000,maxStepDegrees:data.maxStep*180/Math.PI});
  }
  console.log('PASS Manual limb reach: both rigs/outfits/arms, parent transforms, ear trajectory continuity, anatomical elbow hinge, fixed bone lengths, untouched fingers/body, independent torso skin clearance, blocked-target recovery, direct ear shortcut and saved/reverse poses, orientation/swivel controls and forward-hinging feet',results);
 }finally{await page.evaluate(async p=>Native3D.install(JSON.parse(p),{reset:true}),original);}
}
