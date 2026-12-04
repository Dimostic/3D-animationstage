import assert from 'node:assert/strict';
import {createProject,createNode} from '../../js/native3d/project.mjs';
import {bodyActions} from '../../js/native3d/body-actions.mjs';
import {planAnimationPreset} from '../../js/native3d/animation-presets.mjs';
import {openWorkspaceTool} from './workspace-tools.mjs';
import {sampleArmClearance} from './preset-clearance.mjs';

export async function checkHandSigns(page){
 const original=await page.evaluate(()=>JSON.stringify(Native3D.project)),signs=bodyActions.filter(a=>a.category==='Hand gestures');assert.equal(signs.length,14);
 try{
  for(const preset of ['amaka','tunde'])for(const seated of [false,true]){
   let p=createProject();p.duration=110;p.nodes=[createNode('character',{id:'sign',preset,outfit:seated?1:0,solid:false}),...(seated?[createNode('chair',{id:'seat'})]:[])];if(seated)p.nodes[0].seat={chairId:'seat',start:0,sitDuration:.2,standAt:null,standDuration:.5};
   for(const [i,a]of signs.entries())p=planAnimationPreset(p,'sign',a.id,{start:1+i*7,duration:4}).project;
   await page.evaluate(async p=>Native3D.install(p,{reset:true}),p);
   const result=await page.evaluate(signs=>{const w=Native3D.world,e=w.entries.get('sign'),names=['upperarm01_R','lowerarm01_R','lowerarm02_R','wrist_R','upperarm01_L','lowerarm01_L','lowerarm02_L','wrist_L','finger3-2_L','finger1-1_L','finger3-2_R','finger1-1_R'],legNames=['upperleg01_L','lowerleg01_L','upperleg01_R','lowerleg01_R'];w.seek(.5);const legs=legNames.map(n=>e.actor.bone(n).quaternion.clone());let error=0,jump=0,jumpAt=null,leg=0,reverse=0,neutral=0,finite=true;const signsData=[];
    const rest=names.map(n=>e.actor.bone(n).quaternion.clone());
    function palmPatch(side){
     const wrist=e.actor.bone('wrist_'+side),normal=e.actor.grip(side==='L'?'left':'right').normal,origin=wrist.getWorldPosition(w.camera.position.clone()),knuckle=e.actor.bone('finger3-1_'+side).getWorldPosition(w.camera.position.clone()),along=knuckle.clone().sub(origin).normalize(),center=origin.clone().lerp(knuckle,.55),points=[];
     e.root.traverseVisible(mesh=>{if(!mesh.isSkinnedMesh||!/^Body/.test(mesh.name))return;const g=mesh.geometry;for(let v=0;v<g.attributes.position.count;v++){let palm=0,finger=0;for(let j=0;j<4;j++){const name=mesh.skeleton.bones[g.attributes.skinIndex.getComponent(v,j)]?.name||'',weight=g.attributes.skinWeight.getComponent(v,j);if(name==='wrist_'+side||name.startsWith('metacarpal')&&name.endsWith('_'+side)&&!name.startsWith('metacarpal1'))palm+=weight;if(name.startsWith('finger')||name.startsWith('metacarpal1'))finger+=weight;}if(palm<.7||finger>.2)continue;const p=mesh.getVertexPosition(v,w.camera.position.clone()).applyMatrix4(mesh.matrixWorld);if(Math.abs(p.clone().sub(center).dot(along))<.016&&p.distanceTo(center)<.045)points.push(p);}});
     const depth=Math.max(...points.map(p=>p.clone().sub(origin).dot(normal)));return points.filter(p=>p.clone().sub(origin).dot(normal)>depth-.006);
    }
    for(const [i,a]of signs.entries()){
     const start=1+i*7;let previous=null;
     for(let f=0;f<=240;f++){w.seek(start+f/60);const q=names.map(n=>e.actor.bone(n).quaternion.clone());if(previous)for(let j=0;j<q.length;j++){const angle=q[j].angleTo(previous[j]);if(angle>jump){jump=angle;jumpAt=[a.id,names[j],f/240];}}for(let j=0;j<legs.length;j++)leg=Math.max(leg,legs[j].angleTo(e.actor.bone(legNames[j]).quaternion));finite&&=q.every(q=>q.toArray().every(Number.isFinite));previous=q;}
     for(let j=0;j<rest.length;j++)neutral=Math.max(neutral,rest[j].angleTo(e.actor.bone(names[j]).quaternion));
     w.seek(start+2);error=Math.max(error,...e.bodyTargets.map(t=>t.error));const q=names.map(n=>e.actor.bone(n).quaternion.clone());
     const thumbs=['L','R'].map(s=>{const b=e.actor.bone('finger1-3_'+s),tip=b.localToWorld(b.position.clone().multiplyScalar(.65));return tip.sub(e.actor.bone('finger1-1_'+s).getWorldPosition(w.camera.position.clone())).normalize().y;});
     const left=e.actor.grip('left'),right=e.actor.grip('right'),data={id:a.id,thumbs,gap:left.point.distanceTo(right.point),opposition:left.normal.dot(right.normal),headNormals:[left.normal.toArray(),right.normal.toArray()]};
     if(a.id==='prayer'){const l=palmPatch('L'),r=palmPatch('R');data.skinGap=Math.min(...l.flatMap(p=>r.map(q=>p.distanceTo(q))));}
     if(a.id==='hands-on-head'){const head=e.actor.bone('head'),surface=e.handSignHeadPoints.map(p=>head.localToWorld(p.clone()));data.palmContact=['L','R'].map(side=>{const points=palmPatch(side),distances=points.map(p=>Math.min(...surface.map(q=>p.distanceTo(q))));return {gap:Math.min(...distances),near:distances.filter(d=>d<.02).length};});}
     if(a.id.startsWith('salute')){const side=a.id.endsWith('left')?'L':'R',tips=[2,3].map(f=>{const b=e.actor.bone('finger'+f+'-3_'+side);return b.localToWorld(b.position.clone().multiplyScalar(.65));}),target=e.bodyTargets[0].target,tip=tips[0].add(tips[1]).multiplyScalar(.5);data.browGap=tip.distanceTo(w.camera.position.clone().fromArray(target));data.gripToTip=e.actor.grip(side==='L'?'left':'right').point.distanceTo(tip);const wrist=e.actor.bone('wrist_'+side).getWorldPosition(w.camera.position.clone());data.handOutward=(side==='L'?1:-1)*(wrist.x-target[0]);}
     signsData.push(data);w.seek(0);w.seek(start+2);for(let j=0;j<q.length;j++)reverse=Math.max(reverse,q[j].angleTo(e.actor.bone(names[j]).quaternion));
    }
    return {error,jump,jumpAt,leg,reverse,neutral,finite,signsData};
   },signs);
   console.log('hand signs',preset,seated?'seated':'standing',{...result,signsData:undefined});assert.ok(result.error<.025,'Hand signs must reach their measured targets');assert.ok(result.jump<.16,'No arm/wrist flips: '+JSON.stringify(result.jumpAt));assert.ok(result.leg<1e-6&&result.neutral<1e-6&&result.reverse<1e-6);assert.equal(result.finite,true);
   for(const sign of result.signsData)if(sign.id.startsWith('thumbs-')){const hands=sign.id.endsWith('both')?[0,1]:[sign.id.endsWith('left')?0:1],direction=sign.id.startsWith('thumbs-up')?1:-1;for(const hand of hands)assert.ok(sign.thumbs[hand]*direction>.70,'Thumb must point '+(direction>0?'up':'down')+': '+sign.id);}
   const prayer=result.signsData.find(a=>a.id==='prayer');console.log('prayer skin contact',preset,prayer.skinGap);assert.ok(prayer.gap<.006&&prayer.skinGap<.012&&prayer.opposition<-.98,'Actual prayer palm skin must meet and face each other');
   const head=result.signsData.find(a=>a.id==='hands-on-head');console.log('head palm contact',preset,head.palmContact);assert.ok(head.headNormals.every((n,i)=>n[0]*(i===0?1:-1)<-.6&&n[1]<-.4),'Palms must cup the upper sides of the head');assert.ok(head.palmContact.every(c=>c.gap<.018&&c.near>=3),'Several actual palm-skin points must contact the head, not only fingers');
   for(const salute of result.signsData.filter(s=>s.id.startsWith('salute')))assert.ok(salute.browGap<.008&&salute.handOutward>.07&&salute.gripToTip>.04,'Salute fingertips must reach the brow while the public grip stays at the palm');
   assert.deepEqual(await sampleArmClearance(page,'sign',signs.map(a=>a.id)),[],'New gesture forearms must clear the body');
  }
  const p=createProject();p.nodes=[createNode('character',{id:'sign',preset:'amaka'})];await page.evaluate(async p=>{await Native3D.install(p,{reset:true});Native3D.select('sign');},p);await openWorkspaceTool(page,'animation-presets');await page.selectOption('[data-preset-category]','Hand gestures');await page.fill('[data-preset-search]','');await page.click('[data-preset-id=prayer]');assert.equal(await page.evaluate(()=>Native3D.project.nodes[0].actionClips?.length||0),0);await page.click('[data-preset-apply]');await page.waitForFunction(()=>Native3D.project.nodes[0].actionClips?.[0]?.name==='prayer');await page.click('#undo');await page.waitForFunction(()=>!Native3D.project.nodes[0].actionClips?.length);
 }finally{await page.evaluate(async json=>Native3D.install(JSON.parse(json),{reset:true}),original);}
 console.log('PASS 14 hand signs: both rigs standing/seated, thumb directions, meeting prayer palms, measured head placement, body clearance, smooth joints, neutral recovery, reverse seek, preview/Apply/Undo');
}
