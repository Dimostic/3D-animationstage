import {Vector3,Quaternion,Euler,Matrix4} from 'three';
import {poseJointLimit} from './pose-data.mjs';
import {reachBodyEnvelope,reachBodyPenalty} from './pose-reach-clearance.mjs';
const limit=Math.PI/2;
export const poseParts={'left-hand':'Left hand','right-hand':'Right hand','left-foot':'Left foot','right-foot':'Right foot'};
function chain(entry,part){
 if(!Object.hasOwn(poseParts,part))throw Error('Choose a hand or foot');
 const side=part.startsWith('left')?'L':'R',hand=part.endsWith('hand');
 const bones=(hand?['upperarm01_','lowerarm01_','wrist_']:['upperleg01_','lowerleg01_','foot_']).map(n=>entry.actor.bone(n+side));
 if(bones.some(b=>!b))throw Error('This character does not expose the required limb joints');
 return {bones,hand,side};
}
export function poseTargetPoint(entry,part){const {bones,hand}=chain(entry,part);entry.root.updateWorldMatrix(true,true);return hand?entry.actor.manualPalmPoint(part.startsWith('left')?'left':'right').clone():bones[2].getWorldPosition(new Vector3());}
export const poseReachContext=entry=>({envelope:reachBodyEnvelope(entry)});
const point=bone=>bone.getWorldPosition(new Vector3());
export function poseReachState(entry,part,joints){const {bones,hand,side}=chain(entry,part);if(!hand)return {joints:structuredClone(joints)};const twist=entry.actor.bone('lowerarm02_'+side),target=poseTargetPoint(entry,part).toArray();return {joints:structuredClone(joints),rotations:Object.fromEntries([...bones,...(twist?[twist]:[])].map(b=>[b.name,b.quaternion.toArray()])),target,swivel:0,points:{shoulder:point(bones[0]).toArray(),elbow:point(bones[1]).toArray(),wrist:point(bones[2]).toArray(),hand:target}};}
function manualHand(entry,part,target,joints,options){
 const hand=part.startsWith('left')?'left':'right',side=hand==='left'?1:-1,{bones}=chain(entry,part),start=poseTargetPoint(entry,part),S=point(bones[0]),E=point(bones[1]),W=point(bones[2]),length=S.distanceTo(E)+E.distanceTo(W),axis=target.clone().sub(S).normalize(),restAxis=W.clone().sub(S).normalize(),restPole=E.clone().sub(S);restPole.addScaledVector(restAxis,-restPole.dot(restAxis));
 const rotation=entry.actor.bodyFrame().rotation,preferred=new Vector3(side*.8,-.65,.5).normalize().applyQuaternion(rotation),amount=Math.min(1,start.distanceTo(target)/Math.max(.01,length*.35)),mix=amount*amount*(3-2*amount);if(restPole.lengthSq()<1e-8)restPole.copy(preferred);restPole.normalize().lerp(preferred,mix).normalize();
 if(options.contact?.pole)restPole.copy(options.contact.pole);
 const swivel=(options.swivel||0)*Math.PI/180,previous=options.previous?.rotations;
 restPole.applyAxisAngle(axis,swivel);
 if(options.previous?.points&&!options.contact?.mechanics){
  const oldAxis=new Vector3().fromArray(options.previous.points.hand).sub(S).normalize(),oldPole=new Vector3().fromArray(options.previous.points.elbow).sub(S);oldPole.addScaledVector(oldAxis,-oldPole.dot(oldAxis));
  if(oldPole.lengthSq()>1e-8){const transported=oldPole.normalize().applyQuaternion(new Quaternion().setFromUnitVectors(oldAxis,axis)),delta=target.distanceTo(new Vector3().fromArray(options.previous.target||options.previous.points.hand)),desired=restPole.clone().addScaledVector(axis,-restPole.dot(axis)).normalize();restPole.copy(transported).applyAxisAngle(axis,swivel-(options.previous.swivel||0)).lerp(desired,Math.min(.3,delta/length*2));}
 }
 const delta=options.targetStep??(options.previous?.target?target.distanceTo(new Vector3().fromArray(options.previous.target)):Infinity),maxTurn=Math.min(Math.PI,.12+delta/length*3);let best=null,posedEnvelope=null,quality=null;
 for(const extra of options.contact?.mechanics?[0,-.25,.25,-.5,.5,-.8,.8,-1.1,1.1]:[0,-.35,.35,-.7,.7,-1.05,1.05,-1.4,1.4,-1.8,1.8,-2.2,2.2,-2.65,2.65,Math.PI]){
  const pole=restPole.clone().applyAxisAngle(axis,extra),pose=entry.actor.manualArmPose(hand,target,{pole,keepOrientation:options.keepOrientation===true,previous,maxTurn,contact:options.contact,inspect:(points,answer)=>{quality=options.contact?.quality?.(answer)||null;if(options.contact?.mechanics&&quality)return quality.limbDepth||0;posedEnvelope??=reachBodyEnvelope(entry);return reachBodyPenalty(entry,posedEnvelope,points,options.contact);}}),penalty=pose.inspection;
  let continuity=0;if(previous)for(const [name,q]of Object.entries(pose.rotations))if(previous[name])continuity+=new Quaternion(...previous[name]).angleTo(new Quaternion(...q));
  const score=(quality?.invalid?100000:0)+(quality?.handDepth||0)*50000+(quality?.cost||0)+pose.error*100+(penalty>.003?10000:0)+penalty*2000+continuity*.5+Math.abs(extra)*.003+Math.max(0,Math.abs(pose.shoulderTwist)-Math.PI/4)**2*15;
  if(!best||score<best.score)best={...pose,score,penalty,quality};
  if(extra===0&&previous&&penalty===0&&pose.error<.015&&Math.abs(pose.shoulderTwist)<Math.PI/4&&!quality?.invalid&&(quality?.handDepth||0)<=.002)break;
 }
 const result=structuredClone(joints);
 for(const [name,values]of Object.entries(best.rotations)){
  const bone=entry.actor.bone(name),base=bone.quaternion.clone().multiply(new Quaternion().setFromEuler(new Euler(...(joints[name]||[0,0,0]))).invert()),correction=base.invert().multiply(new Quaternion(...values)),r=new Euler().setFromQuaternion(correction);
  if(name.startsWith('lowerarm02')&&!joints[name]&&correction.angleTo(new Quaternion())<1e-7)continue;
  result[name]=[r.x,r.y,r.z];
 }
 const blocked=best.penalty>.003||best.quality?.invalid===true||(best.quality?.handDepth||0)>.002;
 return {joints:blocked?structuredClone(options.previous?.joints||joints):result,rotations:best.rotations,points:best.points,target:target.toArray(),swivel,flex:best.flex,roll:best.roll,wristAngle:best.wristAngle,limited:blocked||best.error>.015,unreachable:best.error>.015,blocked,clearance:best.penalty,quality:best.quality};
}
function limbOffset(parent,child){const v=new Vector3();for(let b=child;b&&b!==parent;b=b.parent)v.add(b.position);return v;}
function basis(a,b){const x=a.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize(),z=x.clone().cross(y).normalize();return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));}
// Anatomical two-segment reach: elbow/knee hinge, controlled bend plane and
// fixed bone lengths. Manual hands align with the forearm by default.
// Return additive rotations only: no runtime dependency or hidden constraint.
export function solvePoseTarget(entry,part,target,joints={},orientationOverride=null,options={}){
 if(!target?.isVector3||!target.toArray().every(Number.isFinite))throw Error('Enter finite target coordinates');
 const scale=entry.root.getWorldScale(new Vector3());if(Math.min(scale.x,scale.y,scale.z)<=0||Math.max(scale.x,scale.y,scale.z)-Math.min(scale.x,scale.y,scale.z)>1e-5)throw Error('Use uniform character and parent scale for hand/foot target editing');
 if(part.endsWith('hand'))return manualHand(entry,part,target,joints,options);
 const {bones,hand,side}=chain(entry,part),before=bones.map(b=>b.quaternion.clone());
 const bases=bones.map((b,i)=>before[i].clone().multiply(new Quaternion().setFromEuler(new Euler(...(joints[b.name]||[0,0,0]))).invert()));
 entry.root.updateWorldMatrix(true,true);
 const positions=bones.map(b=>b.getWorldPosition(new Vector3())),[a,b,c]=positions;
 const offset=poseTargetPoint(entry,part).sub(c),goal=target.clone().sub(offset),l1=a.distanceTo(b),l2=b.distanceTo(c),orientation=orientationOverride||options.footOrientation||bones[2].getWorldQuaternion(new Quaternion());
 const axis=goal.clone().sub(a),distance=axis.length();if(distance<1e-9)axis.copy(c).sub(a);axis.normalize();
 if(Math.min(l1,l2)<1e-6)throw Error('This limb has unsupported bone lengths');
 const minimum=orientationOverride?Math.abs(l1-l2)+1e-5:Math.sqrt(l1*l1+l2*l2+2*l1*l2*Math.cos(145*Math.PI/180)),d=Math.max(minimum,Math.min(l1+l2-1e-5,distance));
 const oldAxis=c.clone().sub(a).normalize(),pole=b.clone().sub(a).addScaledVector(oldAxis,-b.clone().sub(a).dot(oldAxis));
 pole.addScaledVector(axis,-pole.dot(axis));
 if(pole.lengthSq()<1e-8){pole.set(hand?(side==='L'?1:-1):0,0,hand?0:1).applyQuaternion(entry.root.getWorldQuaternion(new Quaternion()));pole.addScaledVector(axis,-pole.dot(axis));}
 if(pole.lengthSq()<1e-8){pole.set(0,1,0);pole.addScaledVector(axis,-pole.dot(axis));}pole.normalize();
 if(!orientationOverride){pole.set(0,0,1).applyQuaternion(entry.actor.bodyFrame().rotation).applyAxisAngle(axis,(options.swivel||0)*Math.PI/180);pole.addScaledVector(axis,-pole.dot(axis));if(pole.lengthSq()<1e-8)pole.set(side==='L'?1:-1,0,0).applyQuaternion(entry.actor.bodyFrame().rotation).addScaledVector(axis,-pole.dot(axis));pole.normalize();}
 const x=(l1*l1-l2*l2+d*d)/(2*d),y=Math.sqrt(Math.max(0,l1*l1-x*x)),elbow=a.clone().addScaledVector(axis,x).addScaledVector(pole,y),end=a.clone().addScaledVector(axis,d);
 const turn=(bone,from,to)=>{const q=new Quaternion().setFromUnitVectors(from.normalize(),to.normalize()),world=bone.getWorldQuaternion(new Quaternion());bone.quaternion.copy(bone.parent.getWorldQuaternion(new Quaternion()).invert().multiply(q.multiply(world)));bone.updateWorldMatrix(false,true);};
 try{
  if(orientationOverride){turn(bones[0],b.clone().sub(a),elbow.clone().sub(a));const origin=bones[1].getWorldPosition(new Vector3());turn(bones[1],bones[2].getWorldPosition(new Vector3()).sub(origin),end.clone().sub(origin));}
  else{const upper=limbOffset(bones[0],bones[1]).normalize(),lower=limbOffset(bones[1],bones[2]).normalize(),hinge=lower.clone().cross(new Vector3(0,0,-1)).normalize(),bind=Math.atan2(hinge.dot(upper.clone().cross(lower)),upper.dot(lower)),flex=Math.acos(Math.max(-1,Math.min(1,(d*d-l1*l1-l2*l2)/(2*l1*l2)))),inverse=bones[0].parent.getWorldQuaternion(new Quaternion()).invert();bones[1].quaternion.setFromAxisAngle(hinge,flex-bind);bones[0].quaternion.copy(basis(elbow.clone().sub(a).applyQuaternion(inverse),end.clone().sub(elbow).applyQuaternion(inverse)).multiply(basis(upper,lower.clone().applyQuaternion(bones[1].quaternion)).invert()));bones[0].updateWorldMatrix(false,true);}
  bones[2].quaternion.copy(bones[2].parent.getWorldQuaternion(new Quaternion()).invert().multiply(orientation));entry.root.updateWorldMatrix(true,true);
  const result=structuredClone(joints);let limited=false;
  bones.forEach((bone,i)=>{const r=new Euler().setFromQuaternion(bases[i].clone().invert().multiply(bone.quaternion)),bound=orientationOverride?limit:poseJointLimit(bone.name);result[bone.name]=[r.x,r.y,r.z].map(v=>{if(Math.abs(v)>bound+1e-6)limited=true;return Math.max(-bound,Math.min(bound,v));});});
  return {joints:result,limited,unreachable:Math.abs(d-distance)>.001};
 }finally{bones.forEach((bone,i)=>bone.quaternion.copy(before[i]));entry.root.updateWorldMatrix(true,true);}
}
