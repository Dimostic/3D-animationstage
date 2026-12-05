import {Vector3,Quaternion,Matrix4,MathUtils} from 'three';
const rad=MathUtils.degToRad;
// A coordinated, stable pose avoids a claw-like half curl and syllable-driven
// finger pumping. Thumb flexion stays small so it remains outside the fingers.
export function conversationFingerAngle(finger,joint,beat=0,pose='closed'){
 if(pose==='flat')return finger===0?[10,8,4][joint]:[2,3,2][joint];
 if(pose==='cup')return finger===0?[15,18,10][joint]:[10,20,12][joint];
 if(pose==='thumb'&&finger===0)return [0,3,3][joint];
 if(pose==='peace'&&(finger===1||finger===2))return [2,3,2][joint];
 if(pose==='open')return finger===0?[8,6,3][joint]:[6+finger,10+finger,5][joint];
 return finger===0?[30,20,10][joint]:[62,82,50][joint]+Math.max(0,finger-2)*1.5;
}
export function poseConversationHand(arm,kind,strength,openness=0){
 const fingers=arm.fingers.flat(),original=fingers.map(b=>b.quaternion.clone());
 if(arm.conversationHandBuild!==arm.bindBuild){arm.conversationHandBuild=arm.bindBuild;arm.conversationHands=new Map();}
 const cache=arm.conversationHands??=new Map();let target=cache.get(kind);
 if(kind==='cycle'){
  for(const pose of ['closed','open'])if(!cache.has(pose))poseConversationHand(arm,pose,1);
  target=cache.get('closed').map((q,i)=>q.clone().slerp(cache.get('open')[i],MathUtils.clamp(openness,0,1)));
 }else if(!target){
  for(let f=0;f<5;f++)for(let j=0;j<3;j++){
   const b=arm.fingers[f][j],axis=new Vector3().crossVectors(arm.fingers[f][j+1]?.position||b.position,arm.palm).normalize();
   b.quaternion.setFromAxisAngle(axis,rad(conversationFingerAngle(f,j,0,kind)));
  }
  if(kind==='flat'||kind==='cup')for(let f=1;f<5;f++){const bone=arm.fingers[f][0],from=arm.fingers[f][1].position.clone().normalize();bone.quaternion.setFromUnitVectors(from,arm.hand);}
  if(kind==='thumb'){
   arm.wrist.updateWorldMatrix(true,true);const index=arm.wrist.worldToLocal(arm.index.getWorldPosition(new Vector3())),pinky=arm.wrist.worldToLocal(arm.pinky.getWorldPosition(new Vector3()));
   const radial=index.sub(pinky).addScaledVector(arm.hand,-index.dot(arm.hand)).normalize();
   arm.fingers[0][0].quaternion.setFromUnitVectors(arm.fingers[0][1].position.clone().normalize(),radial);
  }
  if(kind==='closed'||kind==='peace'){
   arm.wrist.updateWorldMatrix(true,true);
   // Oppose the thumb across the OUTSIDE of the curled index, using its CMC
   // joint. Curling all thumb joints about the finger hinge makes a hooked
   // thumb which sticks out sideways instead of closing the hand.
   const thumb=arm.fingers[0][0],normal=arm.palm.clone().applyQuaternion(arm.wrist.getWorldQuaternion(new Quaternion()));
   const point=arm.fingers[kind==='peace'?3:1][1].getWorldPosition(new Vector3()).addScaledVector(normal,.18*arm.wrist.getWorldScale(new Vector3()).x);
   const direction=point.sub(thumb.getWorldPosition(new Vector3())).applyQuaternion(thumb.parent.getWorldQuaternion(new Quaternion()).invert()).normalize();
   const aim=new Quaternion().setFromUnitVectors(arm.fingers[0][1].position.clone().normalize(),direction),angle=aim.angleTo(new Quaternion());
   thumb.quaternion.identity().slerp(aim,Math.min(1,rad(65)/Math.max(angle,1e-8)));
  }
  target=fingers.map(b=>b.quaternion.clone());cache.set(kind,target);
 }
 for(let i=0;i<fingers.length;i++)fingers[i].quaternion.copy(original[i]).slerp(target[i],MathUtils.clamp(strength,0,1));
 arm.wrist.updateWorldMatrix(true,true);
}
function basis(a,b){const x=a.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize(),z=x.clone().cross(y).normalize();return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));}

// Free-space acting is FK: a shoulder swing and a single elbow hinge define
// the arc. Wrist comfort wins over an exact palm-facing target. Contact actions
// retain their separate IK solver and never call this function.
export function poseConversationArm(arm,pose,weight){
 weight=MathUtils.clamp(weight,0,1);if(weight<1e-8)return;
 const {shoulder,elbow,wrist,twist}=arm,side=arm.side==='L'?1:-1;
 const bones=[shoulder,elbow,wrist,...(twist?[twist]:[])],original=bones.map(b=>b.quaternion.clone());
 const abduct=rad(pose.abduction),pitch=rad(pose.pitch),flex=rad(pose.flexion),U=pose.upperDirection?new Vector3(...pose.upperDirection).normalize():new Vector3(side*Math.sin(abduct)*Math.cos(pitch),-Math.cos(abduct)*Math.cos(pitch),Math.sin(pitch));
 const bendBase=pose.bend?new Vector3(...pose.bend):new Vector3(side*(.04-(pose.inward??0)),0,1),bend=bendBase.clone().addScaledVector(U,-bendBase.dot(U)).normalize(),L=U.clone().multiplyScalar(Math.cos(flex)).addScaledVector(bend,Math.sin(flex));
 const upper=arm.upper.clone().normalize(),lower=arm.lower.clone().normalize(),hinge=lower.clone().cross(new Vector3(0,0,1)).normalize(),bind=Math.atan2(hinge.dot(upper.clone().cross(lower)),upper.dot(lower));
 elbow.quaternion.setFromAxisAngle(hinge,flex-bind);
 shoulder.quaternion.copy(basis(U,L).multiply(basis(upper,lower.clone().applyQuaternion(elbow.quaternion)).invert()));
 // Align the metacarpal direction with the forearm before adding a very small
 // expressive wrist bend. Pronation belongs to the forearm twist bone.
 wrist.quaternion.setFromUnitVectors(arm.hand,lower);
 const parent=shoulder.quaternion.clone().multiply(elbow.quaternion),palm=arm.palm.clone().applyQuaternion(wrist.quaternion).applyQuaternion(parent),desired=new Vector3(-side,.25,pose.palmForward??.15);
 palm.addScaledVector(L,-palm.dot(L)).normalize();desired.addScaledVector(L,-desired.dot(L)).normalize();
 const roll=MathUtils.clamp(Math.atan2(L.dot(palm.clone().cross(desired)),palm.dot(desired)),-rad(55),rad(55));
 if(twist)twist.quaternion.setFromAxisAngle(lower,roll);
 const wristAxis=arm.hand.clone().cross(arm.palm).normalize();wrist.quaternion.multiply(new Quaternion().setFromAxisAngle(wristAxis,rad(MathUtils.clamp(pose.wristFlex??0,-10,10))));
 for(let i=0;i<bones.length;i++){const target=bones[i].quaternion.clone();bones[i].quaternion.copy(original[i]).slerp(target,weight);}
 shoulder.updateWorldMatrix(true,true);
}
