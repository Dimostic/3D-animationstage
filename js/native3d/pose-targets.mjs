import {Vector3,Quaternion,Euler} from 'three';
const limit=Math.PI/2;
export const poseParts={'left-hand':'Left hand','right-hand':'Right hand','left-foot':'Left foot','right-foot':'Right foot'};
function chain(entry,part){
 if(!Object.hasOwn(poseParts,part))throw Error('Choose a hand or foot');
 const side=part.startsWith('left')?'L':'R',hand=part.endsWith('hand');
 const bones=(hand?['upperarm01_','lowerarm01_','wrist_']:['upperleg01_','lowerleg01_','foot_']).map(n=>entry.actor.bone(n+side));
 if(bones.some(b=>!b))throw Error('This character does not expose the required limb joints');
 return {bones,hand,side};
}
export function poseTargetPoint(entry,part){const {bones,hand}=chain(entry,part);entry.root.updateWorldMatrix(true,true);return hand?entry.actor.grip(part.startsWith('left')?'left':'right').point.clone():bones[2].getWorldPosition(new Vector3());}
// Analytic two-segment reach. Bone lengths and the effector's world orientation
// stay unchanged. The original bend plane is retained, avoiding CCD branch flips.
// Return additive rotations only: no runtime dependency or hidden constraint.
export function solvePoseTarget(entry,part,target,joints={},orientationOverride=null){
 if(!target?.isVector3||!target.toArray().every(Number.isFinite))throw Error('Enter finite target coordinates');
 const scale=entry.root.getWorldScale(new Vector3());if(Math.min(scale.x,scale.y,scale.z)<=0||Math.max(scale.x,scale.y,scale.z)-Math.min(scale.x,scale.y,scale.z)>1e-5)throw Error('Use uniform character and parent scale for hand/foot target editing');
 const {bones,hand,side}=chain(entry,part),before=bones.map(b=>b.quaternion.clone());
 const bases=bones.map((b,i)=>before[i].clone().multiply(new Quaternion().setFromEuler(new Euler(...(joints[b.name]||[0,0,0]))).invert()));
 entry.root.updateWorldMatrix(true,true);
 const positions=bones.map(b=>b.getWorldPosition(new Vector3())),[a,b,c]=positions;
 const offset=poseTargetPoint(entry,part).sub(c),goal=target.clone().sub(offset),l1=a.distanceTo(b),l2=b.distanceTo(c),orientation=orientationOverride||bones[2].getWorldQuaternion(new Quaternion());
 const axis=goal.clone().sub(a),distance=axis.length();if(distance<1e-9)axis.copy(c).sub(a);axis.normalize();
 if(Math.min(l1,l2)<1e-6)throw Error('This limb has unsupported bone lengths');
 const d=Math.max(Math.abs(l1-l2)+1e-5,Math.min(l1+l2-1e-5,distance));
 const oldAxis=c.clone().sub(a).normalize(),pole=b.clone().sub(a).addScaledVector(oldAxis,-b.clone().sub(a).dot(oldAxis));
 pole.addScaledVector(axis,-pole.dot(axis));
 if(pole.lengthSq()<1e-8){pole.set(hand?(side==='L'?1:-1):0,0,hand?0:1).applyQuaternion(entry.root.getWorldQuaternion(new Quaternion()));pole.addScaledVector(axis,-pole.dot(axis));}
 if(pole.lengthSq()<1e-8){pole.set(0,1,0);pole.addScaledVector(axis,-pole.dot(axis));}pole.normalize();
 const x=(l1*l1-l2*l2+d*d)/(2*d),y=Math.sqrt(Math.max(0,l1*l1-x*x)),elbow=a.clone().addScaledVector(axis,x).addScaledVector(pole,y),end=a.clone().addScaledVector(axis,d);
 const turn=(bone,from,to)=>{const q=new Quaternion().setFromUnitVectors(from.normalize(),to.normalize()),world=bone.getWorldQuaternion(new Quaternion());bone.quaternion.copy(bone.parent.getWorldQuaternion(new Quaternion()).invert().multiply(q.multiply(world)));bone.updateWorldMatrix(false,true);};
 try{
  turn(bones[0],b.clone().sub(a),elbow.clone().sub(a));
  const origin=bones[1].getWorldPosition(new Vector3());turn(bones[1],bones[2].getWorldPosition(new Vector3()).sub(origin),end.clone().sub(origin));
  bones[2].quaternion.copy(bones[2].parent.getWorldQuaternion(new Quaternion()).invert().multiply(orientation));entry.root.updateWorldMatrix(true,true);
  const result=structuredClone(joints);let limited=false;
  bones.forEach((bone,i)=>{const r=new Euler().setFromQuaternion(bases[i].clone().invert().multiply(bone.quaternion));result[bone.name]=[r.x,r.y,r.z].map(v=>{if(Math.abs(v)>limit+1e-6)limited=true;return Math.max(-limit,Math.min(limit,v));});});
  return {joints:result,limited,unreachable:Math.abs(d-distance)>.001};
 }finally{bones.forEach((bone,i)=>bone.quaternion.copy(before[i]));entry.root.updateWorldMatrix(true,true);}
}
