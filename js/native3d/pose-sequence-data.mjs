import {validateJoints} from './pose-data.mjs';
const finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function validatePoseSequence(value){
 if(!value||value.version!==1||typeof value.name!=='string'||!value.name.trim()||value.name.length>80||!Array.isArray(value.steps)||!value.steps.length||value.steps.length>40)throw Error('Name the sequence and add 1-40 poses');
 if(!Number.isInteger(value.repeat)||!finite(value.repeat,1,10)||!['initial','neutral','hold'].includes(value.finish)||!finite(value.returnSeconds,.1,30))throw Error('Choose 1-10 repeats, an ending and a return time from 0.1 to 30 seconds');
 let duration=0;
 for(const s of value.steps){if(!s||typeof s.label!=='string'||!s.label.trim()||s.label.length>80||!finite(s.move,.1,30)||!finite(s.hold,0,60)||!['smooth','linear'].includes(s.easing))throw Error('Each pose needs a name, Move 0.1-30 s, Hold 0-60 s and smooth/linear easing');validateJoints(s.joints);if(s.captured!==undefined&&(!s.captured||!['amaka','tunde'].includes(s.captured.preset)||!finite(s.captured.time,0,600)))throw Error('Invalid animated-pose source');duration+=s.move+s.hold;}
 duration=duration*value.repeat+(value.finish==='hold'?0:value.returnSeconds);if(duration>600)throw Error('Keep the complete sequence within 600 seconds');
 return structuredClone(value);
}
export function validatePoseSequences(project){
 if(project.poseSequences!==undefined){if(!Array.isArray(project.poseSequences)||project.poseSequences.length>30)throw Error('Keep at most 30 saved pose sequences');const names=new Set();for(const s of project.poseSequences){validatePoseSequence(s);if(names.has(s.name))throw Error('Saved pose sequences need unique names');names.add(s.name);}}
 for(const n of project.nodes){if(n.poseSequenceTakes===undefined)continue;if(n.kind!=='character'||!Array.isArray(n.poseSequenceTakes)||n.poseSequenceTakes.length>30)throw Error('Keep at most 30 pose-sequence edit records per native character');const ids=new Set();for(const t of n.poseSequenceTakes){if(!t||typeof t.id!=='string'||!t.id||t.id.length>160||ids.has(t.id)||!finite(t.start,0,600))throw Error('Invalid pose-sequence edit record');ids.add(t.id);validateJoints(t.initial);if(t.lead!==null){if(!t.lead||!finite(t.lead.time,0,t.start)||!finite(t.lead.strength,0,1)||!['smooth','linear'].includes(t.lead.easing))throw Error('Invalid pose-sequence starting context');validateJoints(t.lead.joints);}const built=buildPoseSequenceKeys(validatePoseSequence(t.recipe),t.start,t.initial);if(built.end>600+1e-6)throw Error('Pose-sequence edit record exceeds 600 seconds');}}
}
export const poseSequenceLead=key=>key?{time:key.time,joints:structuredClone(key.joints),strength:key.strength??1,easing:key.easing??'smooth'}:null;
// Shared by compilation and edit-integrity checks; no key IDs or editor state.
export function buildPoseSequenceKeys(recipe,start,initial){
 const keys=[{time:start,joints:structuredClone(initial),strength:1,easing:recipe.steps[0].easing}],schedule=[];let time=start;
 function append(joints,move,hold,easing,label){keys.at(-1).easing=easing;const reach=time+move,end=reach+hold;schedule.push({label,start:time,reach,end});keys.push({time:reach,joints:structuredClone(joints),strength:1,easing:'linear'});if(hold>0)keys.push({time:end,joints:structuredClone(joints),strength:1,easing:'linear'});time=end;}
 for(let repeat=0;repeat<recipe.repeat;repeat++)for(const row of recipe.steps)append(row.joints,row.move,row.hold,row.easing,row.label+(recipe.repeat>1?' '+(repeat+1)+'/'+recipe.repeat:''));
 if(recipe.finish!=='hold')append(recipe.finish==='initial'?initial:{},recipe.returnSeconds,0,'smooth',recipe.finish==='initial'?'Return to starting correction':'Return to neutral correction');
 return {keys,schedule,end:time};
}
export function inspectPoseSequenceTake(node,id){
 const take=node.poseSequenceTakes?.find(t=>t.id===id);if(!take)return {reason:'This sequence has no edit record. Keep editing its pose keys in the timeline.'};
 const built=buildPoseSequenceKeys(take.recipe,take.start,take.initial),actual=(node.poseKeys||[]).filter(k=>k.time>=take.start-1e-6&&k.time<=built.end+1e-6);
 if(JSON.stringify(actual)!==JSON.stringify(built.keys))return {take,...built,reason:'Sequence keys were edited, moved or deleted. Keep the manual keys; remove the edit record to start a new sequence.'};
 if((node.poseKeys||[]).some(k=>k.time>built.end+1e-6))return {take,...built,reason:'Edit the latest sequence first. Later pose keys protect their existing timing and interpolation.'};
 if(JSON.stringify(poseSequenceLead((node.poseKeys||[]).findLast(k=>k.time<take.start-1e-6)))!==JSON.stringify(take.lead))return {take,...built,reason:'The starting pose context changed. Keep the manual keys and remove this edit record.'};
 return {take,...built,reason:''};
}
export function packPoseSequence(sequence){return JSON.stringify({format:'animationstage3d-pose-sequence',version:1,sequence:validatePoseSequence(sequence)},null,2);}
export function readPoseSequence(text){if(typeof text!=='string'||new TextEncoder().encode(text).length>1024*1024)throw Error('Choose a pose sequence file under 1 MiB');let p;try{p=JSON.parse(text);}catch{throw Error('Choose a valid pose sequence JSON file');}if(p?.format!=='animationstage3d-pose-sequence'||p.version!==1)throw Error('Choose an Animation Stage 3D pose sequence file');return validatePoseSequence(p.sequence);}
