import {Quaternion,Vector3} from 'three';
import {editableBone,validateJoints} from './pose-data.mjs';
// Sample existing scene entries without rebuilding geometry or starting a renderer.
export function withPoseSample(world,project,time,read){
 const saved={project:world.project,time:world.time,sampling:world.animationSampling,nodes:[...world.entries.values()].map(e=>[e,e.node]),eye:world.camera.position.clone(),rotation:world.camera.quaternion.clone(),target:world.orbit.target.clone(),fov:world.camera.fov};
 try{world.animationSampling=true;world.project=project;const nodes=new Map(project.nodes.map(n=>[n.id,n]));for(const [e]of saved.nodes)e.node=nodes.get(e.node.id)||e.node;world.seek(time,true);return read();}
 finally{world.project=saved.project;for(const [e,n]of saved.nodes)e.node=n;try{world.seek(saved.time,true);}finally{world.animationSampling=saved.sampling;world.camera.position.copy(saved.eye);world.camera.quaternion.copy(saved.rotation);world.camera.fov=saved.fov;world.camera.updateProjectionMatrix();world.orbit.target.copy(saved.target);world.request();}}
}
export function readJointRotations(entry){const joints={};entry.actor.group.traverse(b=>{if(b.isBone&&editableBone(b.name))joints[b.name]=b.quaternion.clone();});return joints;}
export function readPoseReviewFrame(world,actorId,time){
 const e=world.entries.get(actorId),joints=Object.fromEntries([...Object.entries(readJointRotations(e))].map(([name,q])=>[name,q.toArray()])),feet={};
 for(const side of ['L','R'])feet[side]=e.actor.bone('foot_'+side).getWorldPosition(new Vector3()).toArray();
 const contacts=[...(world.footPlantChecks||[]).filter(c=>c.actorId===actorId).map(c=>({name:c.side+' foot plant',error:c.error,weight:c.weight,limited:c.limited})),...(e.bodyTargets||[]).map(c=>({name:c.hand+' '+c.feature,error:new Vector3(...c.actual).distanceTo(new Vector3(...c.target)),weight:c.weight}))];
 return {time,joints,feet,contacts};
}
export function captureAnimatedJoints(world,actorId,time){
 if(!Number.isFinite(time)||time<0||time>world.project.duration)throw Error('Choose a capture time inside the saved scene');
 const entry=world.entries.get(actorId);if(!entry?.actor)throw Error('Choose a native character');
 const visible=withPoseSample(world,world.project,time,()=>readJointRotations(entry)),neutral=structuredClone(world.project),n=neutral.nodes.find(n=>n.id===actorId);
 n.action={name:'idle',start:0,duration:1};n.actionClips=[];n.poseKeys=[];n.footPlants=[];delete n.seat;delete n.gaze;delete n.gazeTarget;neutral.speech=neutral.speech.filter(c=>c.actorId!==actorId);
 // Remove contact ownership only in the temporary neutral sample.
 for(const o of neutral.nodes){o.interactions=[];if(o.attachment?.actorId===actorId)delete o.attachment;if(o.handContact?.actorId===actorId)delete o.handContact;}
 const base=withPoseSample(world,neutral,0,()=>readJointRotations(entry)),joints={};
 for(const [name,q]of Object.entries(visible)){const delta=(base[name]||new Quaternion()).clone().invert().multiply(q);const euler=entry.actor.bone(name).rotation.clone().setFromQuaternion(delta);joints[name]=[euler.x,euler.y,euler.z];}
 validateJoints(joints);return {label:'Captured pose at '+time.toFixed(2)+' s',joints,move:1,hold:.5,easing:'smooth',captured:{preset:entry.node.preset||'amaka',time}};
}
