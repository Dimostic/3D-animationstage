import {animationPresets,planAnimationPreset,presetReason} from './animation-presets.mjs';
import {activityKits,buildActivityKit} from './activity-kits.mjs';
import {compilePoseSequence} from './pose-sequence.mjs';
import {validatePoseSequence} from './pose-sequence-data.mjs';
import {weightPose} from './pose-data.mjs';
import {compileModelRoutine} from './model-routine.mjs';
import {planAnimateTravel,planAnimateChair} from './animate-travel.mjs';

export function sequenceDuration(recipe){return recipe.steps.reduce((s,r)=>s+r.move+r.hold,0)*recipe.repeat+(recipe.finish==='hold'?0:recipe.returnSeconds);}
export function adjustedSequence(recipe,duration,strength=1){
 const r=validatePoseSequence(recipe),scale=duration/sequenceDuration(r);
 if(!Number.isFinite(duration)||duration<.1||!Number.isFinite(strength)||strength<0||strength>1)throw Error('Use a positive duration and strength from 0 to 100 percent.');
 for(const step of r.steps){step.move*=scale;step.hold*=scale;step.joints=weightPose(step.joints,strength);}if(r.finish!=='hold')r.returnSeconds*=scale;
 return validatePoseSequence(r);
}
export function animateChoices(project,node,clips=[]){
 if(!node)return [];
 const choices=animationPresets.filter(p=>['action','transform'].includes(p.type)&&!presetReason(project,node,p)).map(p=>({key:'preset:'+p.id,name:p.name,group:p.category,kind:'preset',item:p,duration:p.defaults?.duration||Math.max(2,p.minDuration||0)}));
 if(node.kind==='character'){
  choices.push(...animationPresets.filter(p=>['travel','chair'].includes(p.type)&&!presetReason(project,node,p)).map(p=>({key:p.type+':'+p.id,name:p.name,group:'Travel and seating',kind:p.type,item:p,duration:4})));
  choices.push(...activityKits.map(k=>({key:'kit:'+k.id,name:k.name,group:'Activities with objects',kind:'kit',item:k,duration:k.duration||5})));
  choices.push(...(project.poseSequences||[]).map((r,i)=>({key:'sequence:'+i,name:r.name,group:'Saved pose sequences',kind:'sequence',item:r,duration:sequenceDuration(r)})));
 }
 if(node.kind==='model')for(const c of clips)if(c.duration>0&&clips.filter(other=>other.name===c.name).length===1)choices.push({key:'model:'+c.name,name:c.name,group:'Imported animation clips',kind:'model',item:c,duration:c.duration});
 return choices;
}
export function nextAnimateStart(project,node,choice,time=0){
 if(!node||!choice)return time;
 if(['travel','chair'].includes(choice.kind))return Math.max(time,...(node.actionClips||[]).map(c=>c.start+c.duration),...(node.keys||[]).map(k=>k.time+.1),node.seat?.standAt!=null?node.seat.standAt+node.seat.standDuration:0);
 if(choice.kind==='sequence')return Math.max(time,(node.poseKeys?.at(-1)?.time??-.1)+.1);
 const nodes=choice.kind==='kit'?project.nodes.filter(n=>n.id===node.id||n.interactions?.some(c=>c.actorId===node.id)): [node];
 return Math.max(time,...nodes.flatMap(n=>choice.kind==='model'?(n.modelClips||[]).map(c=>c.start+c.duration):choice.kind==='preset'&&choice.item.type==='transform'?(n.keys||[]).map(k=>k.time+.1):[...(n.actionClips||[]).map(c=>c.start+c.duration),...(n.interactions||[]).map(c=>c.start+c.duration)]));
}
export async function planAnimate(world,nodeId,choice,options){
 const node=world.project.nodes.find(n=>n.id===nodeId);if(!node||!choice)throw Error('Select an object or character and choose an animation.');
 for(let n=node;n;n=world.project.nodes.find(o=>o.id===n.parent))if(n.locked)throw Error('Unlock the selection and its parent group first.');
 let result;
 if(choice.kind==='preset')result=planAnimationPreset(world.project,nodeId,choice.item.id,options);
 else if(choice.kind==='sequence')result=compilePoseSequence(world.project,nodeId,adjustedSequence(choice.item,options.duration,options.strength),options);
 else if(choice.kind==='model')result=compileModelRoutine(world.project,nodeId,world.entries.get(nodeId).clips,[{animation:choice.item.name,from:0,to:choice.item.duration,duration:options.duration,repeat:1}],options);
 else if(choice.kind==='kit')result=await buildActivityKit(world,{...options,actorId:nodeId,kitId:choice.item.id});
 else if(choice.kind==='travel')result=planAnimateTravel(world,nodeId,{...options,gait:choice.item.gait});
 else if(choice.kind==='chair')result=planAnimateChair(world,nodeId,options);
 else throw Error('Choose an available animation.');
 return {...result,label:choice.name,keys:result.keys||[]};
}
