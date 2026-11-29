import assert from 'node:assert/strict';
import {createProject,createNode} from '../../js/native3d/project.mjs';
import {planContactSequence} from '../../js/native3d/contact-sequence.mjs';
export async function checkTableContact(page){
 const saved=await page.evaluate(()=>JSON.stringify(Native3D.project));
 try{for(const preset of ['amaka','tunde']){
  const p=createProject(),tag=(id,x)=>({id,name:id,position:[x,.77,-.34],normal:[0,1,0],rotation:[0,0,0]});p.nodes=[createNode('character',{id:'actor',preset}),createNode('table',{id:'table',position:[0,0,.64],contactTags:[tag('left',.2),tag('right',-.2)]})];
  const r=planContactSequence(p,{mode:'push',actorId:'actor',objectId:'table',gripTag:'left',secondTag:'right',hand:'both',gripStyle:'palm',start:0,duration:5,delta:[0,0,1],stanceDistance:.3,keepFacing:true},{from:{position:[0,0,.64],rotation:[0,0,0],scale:[1,1,1]},bounds:{min:[-.75,0,-.425],max:[.75,.77,.425]},normal:[0,1,0]});await page.evaluate(async p=>Native3D.install(p,{reset:true}),r.project);const report=await page.evaluate(r=>Native3D.world.checkInteraction(r),r);assert.deepEqual(report.errors,[],preset+' table reach');
  const metrics=await page.evaluate(()=>{const w=Native3D.world,e=w.entries.get('actor');let drop=0,gap=0,legAngle=0;for(let i=0;i<=100;i++){w.seek(i/20);drop=Math.max(drop,-e.actor.bodyFrame().point.y);e.root.traverse(b=>{if(b.isBone&&/lowerleg01/.test(b.name))legAngle=Math.max(legAngle,2*Math.acos(Math.min(1,Math.abs(b.quaternion.w))));});for(const c of w.interactionChecks)if((c.weight??1)>.95)gap=Math.max(gap,c.error);}return {drop,gap,legAngle};});assert.ok(metrics.drop<.025,'Table push must not squat');assert.ok(metrics.gap<.04,'Table remains reachable');assert.ok(metrics.legAngle<1.2,'Table push uses short walking steps rather than a crouched leg solve');
 }}finally{await page.evaluate(async p=>Native3D.install(JSON.parse(p),{reset:true}),saved);}
 console.log('PASS table contact: standing waist reach, no squat, hands and surface clearance on both rigs');
}
