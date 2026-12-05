import {Vector3,Quaternion,Matrix4} from 'three';
const point=b=>b.getWorldPosition(new Vector3());
// Two-bone IK with an explicit elbow plane. Surface normals may bend the wrist,
// but cannot spin the elbow or force an unlimited wrist rotation.
function basis(a,b){const x=a.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize(),z=x.clone().cross(y).normalize();return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));}
export function solveContactArm(arm,target,normal,owner,weight=1,grasp=null,fingerDirection=null,motion=null){
 const {shoulder,elbow,wrist}=arm,twist=arm.twist||elbow,baseTwist=arm.twist?(arm.contactRestTwist||new Quaternion()).clone():null,baseShoulder=shoulder.quaternion.clone(),baseElbow=elbow.quaternion.clone(),S=point(shoulder),rest=(arm.contactRestWrist||wrist.quaternion).clone(),l1=S.distanceTo(point(elbow)),l2=point(elbow).distanceTo(point(wrist)),ownerRotation=owner.getWorldQuaternion(new Quaternion()),parentRotation=shoulder.parent.getWorldQuaternion(new Quaternion()),inverseParent=parentRotation.clone().invert();
 const localTarget=target.clone().sub(S).applyQuaternion(ownerRotation.clone().invert()),behind=Math.max(0,Math.min(1,-localTarget.z/.25)),pole=motion?.pole?motion.pole.clone():new Vector3(arm.side==='L'?.15:-.15,-1,-.05).lerp(new Vector3(arm.side==='L'?.12:-.12,-.3,-1),behind).applyQuaternion(ownerRotation);
// Optional native pose arcs keep the hand in front of the torso while the
 // elbow plane opens outward. Blend from the actual neutral joints at the ends
 // so a nearly straight arm cannot snap to its analytic IK configuration.
 if(motion){
  const w=weight,start=wrist.localToWorld(arm.nativeFrame.point.clone()),control=motion.control||start.clone().lerp(target,.5);
  target=start.multiplyScalar((1-w)**2).addScaledVector(control,2*w*(1-w)).addScaledVector(target,w*w);
  motion={...motion,blend:w};
  const initial=point(elbow).sub(S).normalize();pole.copy(initial.lerp(pole.clone().normalize(),w));weight=w*w*(3-2*w);
 }
 const upper=arm.upper.clone().normalize(),lower=arm.lower.clone().normalize(),hinge=lower.clone().cross(new Vector3(0,0,1)).normalize(),bindAngle=Math.atan2(hinge.dot(upper.clone().cross(lower)),upper.dot(lower));
 const restWorld=wrist.getWorldQuaternion(new Quaternion());let handOrientation=null,gripOrientations=null;
 if(normal&&arm.nativeFrame.style==='precision'){const Y=normal.clone().normalize(),Z=new Vector3(0,-1,0).applyQuaternion(ownerRotation);Z.addScaledVector(Y,-Z.dot(Y));if(Z.lengthSq()<.001)Z.set(0,0,1).applyQuaternion(ownerRotation).addScaledVector(Y,-new Vector3(0,0,1).applyQuaternion(ownerRotation).dot(Y));Z.normalize();const X=Y.clone().cross(Z).normalize();handOrientation=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X,Y,Z)).multiply(arm.nativeFrame.rotation.clone().invert());}
 if(normal&&arm.nativeFrame.style!=='precision'){const Z=normal.clone().normalize();let X,Y;if(grasp){X=grasp.axis.clone().normalize().multiplyScalar(arm.side==='L'?-1:1);Y=Z.clone().cross(X).normalize();X.crossVectors(Y,Z).normalize();}else{Y=fingerDirection?fingerDirection.clone():new Vector3(0,-1,0).applyQuaternion(ownerRotation);Y.addScaledVector(Z,-Y.dot(Z));if(Y.lengthSq()<.001){Y.set(0,1,0).applyQuaternion(ownerRotation);if(Math.abs(Y.dot(Z))>.9)Y.set(0,0,1).applyQuaternion(ownerRotation);Y.addScaledVector(Z,-Y.dot(Z));}Y.normalize();X=Y.clone().cross(Z).normalize();}handOrientation=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X,Y,Z)).multiply(arm.nativeFrame.rotation.clone().invert());}
 if(motion&&handOrientation)handOrientation=restWorld.clone().slerp(handOrientation,motion.blend);
 if(grasp&&handOrientation){const alternate=handOrientation.clone().premultiply(new Quaternion().setFromAxisAngle(normal,Math.PI));gripOrientations=[handOrientation,alternate];}
 let flex=0,roll=0,wristGoal=null;
 for(let pass=0;pass<28;pass++){
  const offset=arm.nativeFrame.point.clone().multiply(wrist.getWorldScale(new Vector3())).applyQuaternion(wrist.getWorldQuaternion(new Quaternion())),rawGoal=target.clone().sub(offset),goal=wristGoal?wristGoal.lerp(rawGoal,.4):(wristGoal=rawGoal),direction=goal.clone().sub(S),raw=direction.length(),minimum=Math.sqrt(l1*l1+l2*l2+2*l1*l2*Math.cos(145*Math.PI/180)),maximum=Math.sqrt(l1*l1+l2*l2+2*l1*l2*Math.cos(5*Math.PI/180)),distance=Math.max(minimum,Math.min(maximum,raw));direction.normalize();
  const bend=pole.clone().addScaledVector(direction,-pole.dot(direction));if(bend.lengthSq()<1e-8)bend.set(1,0,0).applyQuaternion(ownerRotation).addScaledVector(direction,-new Vector3(1,0,0).applyQuaternion(ownerRotation).dot(direction));bend.normalize();
  const along=(l1*l1-l2*l2+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,l1*l1-along*along)),E=S.clone().addScaledVector(direction,along).addScaledVector(bend,height),U=E.clone().sub(S).normalize().applyQuaternion(inverseParent),L=S.clone().addScaledVector(direction,distance).sub(E).normalize().applyQuaternion(inverseParent);
  if(arm.twist)arm.twist.quaternion.copy(baseTwist);flex=Math.acos(Math.max(-1,Math.min(1,(distance*distance-l1*l1-l2*l2)/(2*l1*l2))));elbow.quaternion.setFromAxisAngle(hinge,flex-bindAngle);
  shoulder.quaternion.copy(basis(U,L).multiply(basis(upper,lower.clone().applyQuaternion(elbow.quaternion)).invert()));shoulder.updateWorldMatrix(false,true);wrist.quaternion.copy(rest);wrist.updateWorldMatrix(false,true);
  if(normal&&gripOrientations){
   const axis=point(wrist).sub(point(elbow)).normalize(),parent=wrist.parent.getWorldQuaternion(new Quaternion());let best=Infinity;
   for(const orientation of gripOrientations){const delta=orientation.clone().multiply(rest.clone().invert()).multiply(parent.clone().invert()),projection=delta.x*axis.x+delta.y*axis.y+delta.z*axis.z;let turn=2*Math.atan2(projection,delta.w);turn=((turn+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;turn=Math.max(-1.4,Math.min(1.4,turn));const rotated=parent.clone().premultiply(new Quaternion().setFromAxisAngle(axis,turn)),wanted=rotated.invert().multiply(orientation),score=rest.angleTo(wanted);if(score<best){best=score;handOrientation=orientation;}}gripOrientations=null;
  }
  if(normal){
   const axis=point(wrist).sub(point(elbow)).normalize(),palm=(arm.nativeFrame.style==='precision'?arm.hand:arm.palm).clone().applyQuaternion(wrist.getWorldQuaternion(new Quaternion())),a=palm.clone().addScaledVector(axis,-palm.dot(axis)).normalize(),b=normal.clone().addScaledVector(axis,-normal.dot(axis)).normalize();if(handOrientation){const delta=handOrientation.clone().multiply(rest.clone().invert()).multiply(wrist.parent.getWorldQuaternion(new Quaternion()).invert()),projection=delta.x*axis.x+delta.y*axis.y+delta.z*axis.z;roll=2*Math.atan2(projection,delta.w);roll=((roll+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;}else roll=Math.atan2(axis.dot(a.clone().cross(b)),a.dot(b));roll=motion&&!motion.linearRoll?1.4*Math.sin(roll):Math.max(-1.4,Math.min(1.4,roll));
   const world=twist.getWorldQuaternion(new Quaternion()).premultiply(new Quaternion().setFromAxisAngle(axis,roll));twist.quaternion.copy(twist.parent.getWorldQuaternion(new Quaternion()).invert().multiply(world));twist.updateWorldMatrix(false,true);
   const current=wrist.getWorldQuaternion(new Quaternion()),actual=(arm.nativeFrame.style==='precision'?arm.hand:arm.palm).clone().applyQuaternion(current),wantedWorld=handOrientation||new Quaternion().setFromUnitVectors(actual.normalize(),normal.clone().normalize()).multiply(current),wanted=wrist.parent.getWorldQuaternion(new Quaternion()).invert().multiply(wantedWorld),angle=rest.angleTo(wanted);wrist.quaternion.copy(rest).slerp(wanted,Math.min(1,(motion?.wristLimit??Math.PI*.36)/Math.max(angle,1e-8)));wrist.updateWorldMatrix(false,true);
  }
  if(pass>3&&wrist.localToWorld(arm.nativeFrame.point.clone()).distanceTo(target)<.0005)break;
 }
 // If the requested surface orientation conflicts with the joint limits,
 // sample bounded wrist poses rather than twisting or extending the elbow.
 const forearmClash=normal&&[point(wrist),point(elbow).lerp(point(wrist),.75)].some(p=>p.distanceTo(target)<.15&&p.clone().sub(target).dot(normal)>-.025);
 if(!grasp&&arm.nativeFrame.style!=='palm'&&(wrist.localToWorld(arm.nativeFrame.point.clone()).distanceTo(target)>.015||forearmClash)){
  const size=wrist.getWorldScale(new Vector3()).x,requested=wrist.quaternion.clone(),direction=target.clone().sub(S),wanted=direction.length();direction.normalize();let bestPose=null,bestScore=Infinity;
  const candidates=[0,.25,.5,.75,1].map(t=>rest.clone().slerp(requested,t));for(const degrees of [-60,-45,-30,-15,15,30,45,60])candidates.push(rest.clone().multiply(new Quaternion().setFromAxisAngle(arm.hand.clone().cross(arm.palm).normalize(),degrees*Math.PI/180)));for(const degrees of [-30,-15,15,30])candidates.push(rest.clone().multiply(new Quaternion().setFromAxisAngle(arm.palm,degrees*Math.PI/180)));
  for(const fixedWrist of candidates){if(arm.twist)arm.twist.quaternion.copy(baseTwist);const virtual=lower.clone().multiplyScalar(l2).add(arm.nativeFrame.point.clone().multiplyScalar(size).applyQuaternion(fixedWrist)),length=virtual.length(),V=virtual.clone().normalize(),min=5*Math.PI/180-bindAngle,max=145*Math.PI/180-bindAngle,distanceAt=t=>Math.sqrt(Math.max(0,l1*l1+length*length+2*l1*length*upper.dot(V.clone().applyQuaternion(new Quaternion().setFromAxisAngle(hinge,t)))));let angle=min,best=Infinity,last=min,lastValue=distanceAt(min)-wanted;
   for(let i=0;i<=80;i++){const t=min+(max-min)*i/80,value=distanceAt(t)-wanted;if(Math.abs(value)<best){best=Math.abs(value);angle=t;}if(i&&lastValue*value<=0){let lo=last,hi=t,sign=lastValue;for(let k=0;k<20;k++){const mid=(lo+hi)/2,v=distanceAt(mid)-wanted;if(sign*v<=0)hi=mid;else{lo=mid;sign=v;}}angle=(lo+hi)/2;break;}last=t;lastValue=value;}
   elbow.quaternion.setFromAxisAngle(hinge,angle);const distance=distanceAt(angle),along=(l1*l1-length*length+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,l1*l1-along*along)),bend=pole.clone().addScaledVector(direction,-pole.dot(direction)).normalize(),E=S.clone().addScaledVector(direction,along).addScaledVector(bend,height),U=E.clone().sub(S).normalize().applyQuaternion(inverseParent),L=S.clone().addScaledVector(direction,distance).sub(E).normalize().applyQuaternion(inverseParent);shoulder.quaternion.copy(basis(U,L).multiply(basis(upper,V.clone().applyQuaternion(elbow.quaternion)).invert()));wrist.quaternion.copy(fixedWrist);shoulder.updateWorldMatrix(false,true);
   const error=wrist.localToWorld(arm.nativeFrame.point.clone()).distanceTo(target),alignment=normal?(arm.nativeFrame.style==='precision'?arm.hand:arm.palm).clone().applyQuaternion(wrist.getWorldQuaternion(new Quaternion())).dot(normal):1,wristPosition=point(wrist),elbowPosition=point(elbow),nearby=[wristPosition,...[.5,.75].map(t=>elbowPosition.clone().lerp(wristPosition,t))].filter(p=>p.distanceTo(target)<.15),planePenalty=normal?Math.max(0,...nearby.map(p=>p.clone().sub(target).dot(normal)+.025)):0,score=error*100+(1-alignment)*.05+planePenalty*5+fixedWrist.angleTo(requested)*.002;if(score<bestScore){bestScore=score;bestPose={shoulder:shoulder.quaternion.clone(),elbow:elbow.quaternion.clone(),wrist:fixedWrist.clone(),flex:angle+bindAngle};}
  }
  shoulder.quaternion.copy(bestPose.shoulder);elbow.quaternion.copy(bestPose.elbow);wrist.quaternion.copy(bestPose.wrist);shoulder.updateWorldMatrix(false,true);flex=bestPose.flex;roll=0;
 }
 wrist.updateWorldMatrix(true,true);arm.contactSolvedWrist=wrist.matrixWorld.clone();
 if(weight<1){const a=shoulder.quaternion.clone(),b=elbow.quaternion.clone(),q=wrist.quaternion.clone();if(arm.twist){const t=arm.twist.quaternion.clone();arm.twist.quaternion.copy(baseTwist).slerp(t,weight);}wrist.quaternion.copy(rest).slerp(q,weight);shoulder.quaternion.copy(baseShoulder).slerp(a,weight);elbow.quaternion.copy(baseElbow).slerp(b,weight);shoulder.updateWorldMatrix(false,true);}
 arm.contactState={flex,roll};return {error:wrist.localToWorld(arm.nativeFrame.point.clone()).distanceTo(target)};
}
export function neededContactDrop(arms,targets){
 let drop=0;
 for(const [i,arm]of arms.entries()){const shoulder=point(arm.shoulder),elbow=point(arm.elbow),wrist=point(arm.wrist),reach=(shoulder.distanceTo(elbow)+elbow.distanceTo(wrist))*.97,d=targets[i].clone().sub(shoulder),horizontal=Math.hypot(d.x,d.z),vertical=Math.sqrt(Math.max(0,reach*reach-horizontal*horizontal));if(d.y<0)drop=Math.max(drop,-d.y-vertical);}
 return Math.max(0,Math.min(.4,drop));
}
