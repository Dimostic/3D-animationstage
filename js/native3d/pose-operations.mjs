import {validateJoints} from './pose-data.mjs';
const epsilon=1e-6;
export function poseKey(node,time){const at=Number(time);return node?.poseKeys?.find(k=>k.time===at)||node?.poseKeys?.find(k=>Math.abs(k.time-at)<epsilon);}
export function putPoseKey(node,time,joints,duration,{replace=false,from=null}={}){
 if(node?.kind!=='character')throw Error('Choose a native character');
 if(!Number.isFinite(time)||time<0||time>duration)throw Error('Keep the pose key inside the scene');
 validateJoints(joints);
 const existing=poseKey(node,time),source=from===null?null:poseKey(node,from);
 if(from!==null&&!source)throw Error('This pose key no longer exists');
 if(existing&&existing!==source&&!replace)throw Error('There is already a pose key here. Move it first or choose another time.');
 const keys=(node.poseKeys||[]).filter(k=>k!==source&&k!==existing);
 if(keys.length>=1000)throw Error('Use at most 1000 pose keys per character');
 keys.push({time,joints:structuredClone(joints)});keys.sort((a,b)=>a.time-b.time);node.poseKeys=keys;
 return poseKey(node,time);
}
export function movePoseKey(node,from,to,duration){const key=poseKey(node,from);if(!key)throw Error('This pose key no longer exists');return putPoseKey(node,to,key.joints,duration,{from});}
export function deletePoseKey(node,time){const key=poseKey(node,time);if(!key)throw Error('This pose key no longer exists');node.poseKeys=node.poseKeys.filter(k=>k!==key);}
