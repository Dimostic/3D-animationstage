import {Vector3,Quaternion,Matrix4} from 'three';
const point=b=>b.getWorldPosition(new Vector3());
function basis(a,b){const x=a.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize(),z=x.clone().cross(y).normalize();return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));}
export function limitManualArmStep(arm,previous,maxTurn){
 const hinge=arm.lower.clone().cross(new Vector3(0,0,1)).normalize(),upper=arm.upper.clone().normalize(),lower=arm.lower.clone().normalize(),bind=Math.atan2(hinge.dot(upper.clone().cross(lower)),upper.dot(lower));
 for(const bone of [arm.shoulder,arm.elbow,arm.wrist]){
  const prior=previous?.[bone.name];if(!prior)continue;
  const q=new Quaternion(...prior);if(bone===arm.shoulder&&previous[arm.upperTwist?.name])q.multiply(new Quaternion(...previous[arm.upperTwist.name]));if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);
  // Older authored poses need not lie exactly on the anatomical hinge.
  // Project the previous elbow before interpolating so no sideways bend leaks in.
  if(bone===arm.elbow){const turn=2*Math.atan2(new Vector3(q.x,q.y,q.z).dot(hinge),q.w);q.setFromAxisAngle(hinge,Math.max(5*Math.PI/180-bind,Math.min(145*Math.PI/180-bind,turn)));}
  if(bone===arm.wrist){const rest=arm.contactRestWrist||bone.quaternion,angle=rest.angleTo(q);if(angle>Math.PI*.36)q.copy(rest).slerp(new Quaternion(...prior),Math.PI*.36/angle);}
  const angle=q.angleTo(bone.quaternion);if(angle>maxTurn)bone.quaternion.copy(q.slerp(bone.quaternion.clone(),maxTurn/angle));
 }
 const q=arm.elbow.quaternion;arm.contactState.flex=2*Math.atan2(new Vector3(q.x,q.y,q.z).dot(hinge),q.w)+bind;
 return hinge;
}
// Share humeral roll with the rig's distal upper-arm twist bone. Concentrating
// the full roll at the shoulder collapses the sleeve/skin around the socket.
export function distributeManualArmTwist(arm){
 const bone=arm.upperTwist;if(!bone)return;
 const q=arm.shoulder.quaternion,axis=arm.upper.clone().normalize(),projection=new Vector3(q.x,q.y,q.z).dot(axis);let angle=2*Math.atan2(projection,q.w);angle=Math.atan2(Math.sin(angle),Math.cos(angle));
 bone.quaternion.setFromAxisAngle(axis,angle*.7);q.multiply(bone.quaternion.clone().invert());arm.shoulder.updateWorldMatrix(false,true);
}
// Solve the palm directly, rather than iterating a wrist target whose offset
// changes every pass. The latter is unstable for tightly folded, near-body arms.
function solvePalm(arm,target,pole,avoidDirection,wristPose=null){
 const {shoulder,elbow,wrist}=arm,S=point(shoulder),l1=S.distanceTo(point(elbow)),l2=point(elbow).distanceTo(point(wrist)),upper=arm.upper.clone().normalize(),lower=arm.lower.clone().normalize(),hinge=lower.clone().cross(new Vector3(0,0,1)).normalize(),bind=Math.atan2(hinge.dot(upper.clone().cross(lower)),upper.dot(lower)),rest=(wristPose||arm.contactRestWrist||wrist.quaternion).clone();
 if(arm.twist)arm.twist.quaternion.copy(arm.contactRestTwist||new Quaternion());
 const virtual=lower.multiplyScalar(l2).add(arm.nativeFrame.point.clone().multiply(wrist.getWorldScale(new Vector3())).applyQuaternion(rest)),length=virtual.length(),V=virtual.clone().normalize(),direction=target.clone().sub(S),wanted=direction.length();
 if(wanted<1e-7)direction.copy(point(wrist).sub(S));direction.normalize();
 const min=5*Math.PI/180-bind,max=145*Math.PI/180-bind,distanceAt=t=>Math.sqrt(Math.max(0,l1*l1+length*length+2*l1*length*upper.dot(V.clone().applyQuaternion(new Quaternion().setFromAxisAngle(hinge,t)))));
 let angle=min,best=Infinity,last=min,lastValue=distanceAt(min)-wanted;
 for(let i=0;i<=80;i++){
  const t=min+(max-min)*i/80,value=distanceAt(t)-wanted;
  if(Math.abs(value)<best){best=Math.abs(value);angle=t;}
  if(i&&lastValue*value<=0){let lo=last,hi=t,sign=lastValue;for(let k=0;k<24;k++){const mid=(lo+hi)/2,v=distanceAt(mid)-wanted;if(sign*v<=0)hi=mid;else{lo=mid;sign=v;}}angle=(lo+hi)/2;break;}
  last=t;lastValue=value;
 }
 // A hand cannot fold inside the limb's minimum reach sphere. Guide
 // that impossible region around the shoulder on the outside/front, rather
 // than reversing the arm as the requested point passes the shoulder centre.
 const minimum=Math.min(distanceAt(min),distanceAt(max));
 if(wanted<minimum&&avoidDirection)direction.copy(target).sub(S).addScaledVector(avoidDirection,Math.sqrt(Math.max(0,minimum*minimum-wanted*wanted))).normalize();
 elbow.quaternion.setFromAxisAngle(hinge,angle);
 const distance=Math.max(1e-7,distanceAt(angle)),along=(l1*l1-length*length+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,l1*l1-along*along)),bend=pole.clone().addScaledVector(direction,-pole.dot(direction));
 if(bend.lengthSq()<1e-8){bend.set(0,0,1).applyQuaternion(shoulder.parent.getWorldQuaternion(new Quaternion()));bend.addScaledVector(direction,-bend.dot(direction));}bend.normalize();
 const E=S.clone().addScaledVector(direction,along).addScaledVector(bend,height),inverse=shoulder.parent.getWorldQuaternion(new Quaternion()).invert(),U=E.clone().sub(S).normalize().applyQuaternion(inverse),L=S.clone().addScaledVector(direction,distance).sub(E).normalize().applyQuaternion(inverse);
 shoulder.quaternion.copy(basis(U,L).multiply(basis(upper,V.clone().applyQuaternion(elbow.quaternion)).invert()));wrist.quaternion.copy(rest);shoulder.updateWorldMatrix(false,true);
 arm.contactState={flex:angle+bind,roll:0};
 return {error:wrist.localToWorld(arm.nativeFrame.point.clone()).distanceTo(target)};
}
export function solveManualArm(arm,target,pole,avoidDirection){
 const rest=(arm.contactRestWrist||arm.wrist.quaternion).clone(),first=solvePalm(arm,target,pole,avoidDirection,rest);if(first.error<.015)return first;
 // A straight wrist can make an otherwise ordinary ear/face contact fall
 // inside the chain's minimum reach. Allow bounded wrist flex before asking
 // for extra elbow/shoulder rotation; leave easy reaches at the rest wrist.
 const bones=[arm.shoulder,arm.elbow,...(arm.twist?[arm.twist]:[]),arm.wrist];let best={result:first,score:first.error*100,joints:bones.map(b=>b.quaternion.clone()),state:{...arm.contactState}};
 for(const axis of [arm.hand.clone().cross(arm.palm).normalize(),arm.palm])for(const degrees of [-60,-40,-20,20,40,60]){
  const pose=rest.clone().multiply(new Quaternion().setFromAxisAngle(axis,degrees*Math.PI/180)),result=solvePalm(arm,target,pole,avoidDirection,pose),score=result.error*100+Math.abs(degrees)*.0001;
  if(score<best.score)best={result,score,joints:bones.map(b=>b.quaternion.clone()),state:{...arm.contactState}};
 }
 bones.forEach((b,i)=>b.quaternion.copy(best.joints[i]));arm.contactState=best.state;arm.shoulder.updateWorldMatrix(false,true);return best.result;
}
