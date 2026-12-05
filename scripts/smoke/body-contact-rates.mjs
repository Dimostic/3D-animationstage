import {Quaternion,Euler} from 'three';
import {samplePose} from '../../js/native3d/pose-data.mjs';
export function bakedJointTurn(keys,hz=60){
 let prior=null,turn=0;const end=keys.at(-1)?.time||0;
 for(let i=0;i<=Math.ceil(end*hz);i++){
  const joints=samplePose(keys,Math.min(end,i/hz));
  if(prior)for(const name of new Set([...Object.keys(joints),...Object.keys(prior)])){
   if(name.startsWith('finger'))continue;
   const a=new Quaternion().setFromEuler(new Euler(...(joints[name]||[0,0,0]))),b=new Quaternion().setFromEuler(new Euler(...(prior[name]||[0,0,0])));turn=Math.max(turn,a.angleTo(b)*180/Math.PI);
  }
  prior=joints;
 }
 return turn;
}
