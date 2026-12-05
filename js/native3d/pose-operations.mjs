import {contactMotionAt} from './body-contact-motions.mjs';
import {validatePoseStrength} from './pose-layer-settings.mjs';
import {validateJoints} from './pose-data.mjs';
const epsilon=1e-6;
export function poseKey(node,time){const at=Number(time);return node?.poseKeys?.find(k=>k.time===at)||node?.poseKeys?.find(k=>Math.abs(k.time-at)<epsilon);}
export function putPoseKey(node,time,joints,duration,{replace=false,from=null,strength,easing}={}){
 if(node?.kind!=='character')throw Error('Choose a native character');
 if(!Number.isFinite(time)||time<0||time>duration)throw Error('Keep the pose key inside the scene');
 validateJoints(joints);
 const existing=poseKey(node,time),source=from===null?null:poseKey(node,from);
 if(from!==null&&!source)throw Error('This pose key no longer exists');
 if(existing&&existing!==source&&!replace)throw Error('There is already a pose key here. Move it first or choose another time.');
 if(source?.contactMotionId&&time!==source.time)throw Error('Move the whole body contact clip, or Ungroup before retiming individual keys');
 const owner=existing?.contactMotionId;if(!owner&&contactMotionAt(node,time))throw Error('Edit an existing contact key, or Ungroup before adding independent pose keys');
 const influence=strength===undefined?(source||existing)?.strength:strength;if(influence!==undefined)validatePoseStrength(influence);
 const interpolation=easing??(source||existing)?.easing;if(interpolation!==undefined&&!['smooth','linear'].includes(interpolation))throw Error('Pose interpolation must be smooth or linear');
 const keys=(node.poseKeys||[]).filter(k=>k!==source&&k!==existing);
 if(keys.length>=1000)throw Error('Use at most 1000 pose keys per character');
 keys.push({time,joints:structuredClone(joints),...(influence===undefined?{}:{strength:influence}),...(interpolation===undefined?{}:{easing:interpolation}),...(owner?{contactMotionId:owner}:{})});keys.sort((a,b)=>a.time-b.time);node.poseKeys=keys;
 return poseKey(node,time);
}
export function movePoseKey(node,from,to,duration){const key=poseKey(node,from);if(!key)throw Error('This pose key no longer exists');return putPoseKey(node,to,key.joints,duration,{from});}
export function deletePoseKey(node,time){const key=poseKey(node,time);if(!key)throw Error('This pose key no longer exists');if(key.contactMotionId)throw Error('Delete the whole body contact clip, or Ungroup before deleting individual keys');node.poseKeys=node.poseKeys.filter(k=>k!==key);}
