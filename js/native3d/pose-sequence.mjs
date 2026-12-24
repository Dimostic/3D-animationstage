import {poseLayerSettings} from './pose-layer-settings.mjs';
import {clipDuration} from './speech.mjs';
import {Euler,Quaternion} from 'three';
import {validateProject,sampleAction} from './project.mjs';
import {samplePose} from './pose-data.mjs';
import {validatePoseSequence,buildPoseSequenceKeys,inspectPoseSequenceTake,poseSequenceLead} from './pose-sequence-data.mjs';
const EPS=1e-6,quaternion=r=>new Quaternion().setFromEuler(new Euler(...(r||[0,0,0])));
export function compilePoseSequence(project,actorId,recipe,{start=0,extend=false,replaceTakeId=null}={}){
 const p=validateProject(project),s=validatePoseSequence(recipe),n=p.nodes.find(n=>n.id===actorId);if(n?.kind!=='character')throw Error('Select a native character for joint-pose sequences');
 for(let at=n;at;at=p.nodes.find(o=>o.id===at.parent))if(at.locked)throw Error('Unlock the character and its group first');
 if(replaceTakeId){const check=inspectPoseSequenceTake(n,replaceTakeId);if(check.reason)throw Error(check.reason);if(Math.abs(start-check.take.start)>EPS)throw Error('Keep the original Start when editing a sequence');n.poseKeys=n.poseKeys.filter(k=>k.time<check.take.start-EPS||k.time>check.end+EPS);n.poseSequenceTakes=n.poseSequenceTakes.filter(t=>t.id!==replaceTakeId);}
 if(!Number.isFinite(start)||start<0||start>600)throw Error('Choose a start inside 0-600 seconds');
 // Append-only protects interpolation and linked keys outside the new take.
 if(n.poseKeys?.some(k=>k.time>=start-EPS))throw Error('Start after the last saved pose key; edit existing keys in the timeline');
 const duration=s.steps.reduce((sum,row)=>sum+row.move+row.hold,0)*s.repeat+(s.finish==='hold'?0:s.returnSeconds),end=start+duration;
 if(end>600+EPS||end>p.duration+EPS&&!extend)throw Error('Sequence exceeds the scene; enable Extend scene or shorten it');
 if(n.contactMotions?.some(c=>c.start<=end+EPS&&c.start+c.duration>=start-EPS)||p.nodes.some(o=>o.interactions?.some((c,i)=>{const participant=c.actorId===actorId||c.receiverId===actorId,persistent=['support','carry','lift','switch'].includes(c.mode)&&c.actorId===actorId||c.mode==='handover'&&c.receiverId===actorId,until=persistent?(o.interactions[i+1]?.start??600):c.start+c.duration;return participant&&c.start<=end+EPS&&until>=start-EPS;})||o.handContact?.actorId===actorId&&o.handContact.start<=end+EPS&&o.handContact.end>=start-EPS||o.attachment?.actorId===actorId&&o.attachment.start<=end+EPS&&(o.attachment.end??600)>=start-EPS))throw Error('A hand/body contact owns this interval; choose a free interval');
 if(s.steps.some(row=>row.captured)){const checkedEnd=s.finish==='hold'?Math.max(p.duration,end):end,times=new Set([start,checkedEnd,...(n.actionClips||[]).flatMap(c=>[Math.max(start,c.start),Math.min(checkedEnd,c.start+c.duration-1e-7)])]);if(n.seat||n.gaze&&n.gaze!=='manual'||p.speech.some(c=>c.actorId===actorId&&c.start<checkedEnd&&c.start+clipDuration(c)>start)||[...times].filter(t=>t>=start&&t<=checkedEnd).some(t=>sampleAction(n,t).name!=='idle'))throw Error('Captured poses need an idle interval without chair, speech or gaze. Hold final also needs the remaining scene to stay idle. Choose a free interval, change Finish or reuse the recipe on an idle character.');}
 if(s.steps.some(row=>row.captured)){const layer=poseLayerSettings(n.poseLayer);if(!layer.enabled||layer.strength!==1||Object.values(layer.regions).some(v=>v!==1))throw Error('Set the pose layer and body-part strengths to 100% before applying captured poses. This avoids weighting a captured correction twice.');}
 const initial=samplePose(n.poseKeys,start,{strengths:true}),lead=poseSequenceLead(n.poseKeys?.at(-1)),built=buildPoseSequenceKeys(s,start,initial),{keys,schedule}=built,warnings=new Set();let last=initial,peak=0;
 for(const row of schedule){const target=keys.find(k=>Math.abs(k.time-row.reach)<1e-9).joints,move=row.reach-row.start,easing=keys.find(k=>Math.abs(k.time-row.start)<1e-9).easing;for(const name of new Set([...Object.keys(last),...Object.keys(target)])){peak=Math.max(peak,quaternion(last[name]).angleTo(quaternion(target[name]))/move*180/Math.PI*(easing==='smooth'?1.5:1));}last=target;}
 if(keys.some((k,i)=>i&&k.time-keys[i-1].time<=EPS))throw Error('Increase very short holds so pose keys remain separate');
 if((n.poseKeys?.length||0)+keys.length>1000)throw Error('Use at most 1000 pose keys per character');
 if(peak>200)warnings.add('Fast joint rotation: increase Move times and inspect the transition.');
 if(s.steps.some(row=>Object.keys(row.joints).some(name=>/^(upperleg|lowerleg|foot|toe)/.test(name))))warnings.add('Leg corrections need floor, balance and foot-plant review.');
 if(n.poseLayer?.enabled===false||n.poseLayer?.strength===0)warnings.add('The pose-correction layer is muted; enable it to see these keys.');
 if(n.seat||n.action?.name!=='idle'||n.actionClips?.length||p.speech.some(c=>c.actorId===actorId))warnings.add('Corrections combine with existing actions, speech or chair motion. Preview the complete scene.');
 if(n.footPlants?.some(c=>c.start<=end&&c.start+c.duration>=start))warnings.add('Foot plants retain priority and can change leg corrections.');
 if(s.steps.some(row=>row.captured))warnings.add('Captured joint rotations only: root travel, body lift/tilt, face and contact locks are not captured. Review on this rig and outfit.');
 warnings.add('Timing checks do not certify anatomy, skin clearance or whole-body balance.');
 if((n.poseSequenceTakes?.length||0)>=30)throw Error('Remove an old edit record before adding another sequence');
 (n.poseSequenceTakes??=[]).push({id:replaceTakeId||crypto.randomUUID(),start,recipe:s,initial:structuredClone(initial),lead});n.poseKeys=[...(n.poseKeys||[]),...keys];p.duration=Math.max(p.duration,end);
 return {project:validateProject(p),keys,schedule,start,end,peakDegreesPerSecond:peak,warnings:[...warnings]};
}

export function removePoseSequence(project,actorId,id,{keepKeys=false}={}){
 const p=validateProject(project),n=p.nodes.find(n=>n.id===actorId);if(n?.kind!=='character')throw Error('Select a native character');for(let at=n;at;at=p.nodes.find(o=>o.id===at.parent))if(at.locked)throw Error('Unlock the character and its group first');
 const check=inspectPoseSequenceTake(n,id);if(!check.take)throw Error(check.reason);if(!keepKeys){if(check.reason)throw Error(check.reason);n.poseKeys=n.poseKeys.filter(k=>k.time<check.take.start-1e-6||k.time>check.end+1e-6);}n.poseSequenceTakes=n.poseSequenceTakes.filter(t=>t.id!==id);return validateProject(p);
}
