import {Vector3,Quaternion,Matrix4} from 'three';
const rad=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const smoothContact=u=>{const t=clamp(u,0,1);return t*t*t*(10+t*(-15+6*t));};
// Artist-readable movement families. Elbow guides are in body space. A rear
// head reach must abduct beside the shoulder before the forearm moves rearward.
export function bodyContactMechanics(target,hand,phase=1){
 const side=hand==='left'?1:-1,rear=target==='back-head',top=target==='scalp',head=rear||top||/eye|ear|forehead/.test(target),low=/waist|abdomen|knee|ankle/.test(target);
 return {target,family:rear?'around-side':top?'overhead':head?'face-side':low?'low-front':'front-rest',side,phase,
  guide:new Vector3(side*(rear?3:top?1:head?.85:.55),rear?-.2:top?.08:head?-.45:-1,rear?-1.5:top?0:head?.2:target.endsWith('waist')?-.25:.35),
  collar:(rear?8:top?9:head?5:0)*smoothContact(phase),girdle:(rear?18:top?13:head?8:0)*smoothContact(phase),
  wristLimit:40*rad,maxElevation:(rear?145:top?155:head?130:low?125:85)*rad,maxPlaneAngle:(rear?120:110)*rad,
  finger:new Vector3(rear?-side*.8:target==='neck'?-side:/chest|abdomen/.test(target)?-side*.45:0,rear?.6:target==='neck'?.15:/knee|ankle|waist/.test(target)?-1:1,target.endsWith('waist')?.4:0)};
}
function frame(normal,direction){const z=normal.clone().normalize(),y=direction.clone().addScaledVector(z,-direction.dot(z));if(y.lengthSq()<1e-8)y.set(0,0,1).addScaledVector(z,-z.z);y.normalize();return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(y.clone().cross(z).normalize(),y,z));}
export function contactOrientation(entry,hand,contact,mechanics,phase,tilt=0,feature='palm'){
 const outward=contact.outward,worldFinger=mechanics.finger.clone().applyQuaternion(['around-side','overhead','face-side'].includes(mechanics.family)?entry.actor.socket('face').rotation:/knee|ankle/.test(contact.target||'')?entry.actor.bodyFrame().rotation:entry.actor.socket(hand+'Shoulder').rotation),tangent=worldFinger.addScaledVector(outward,-worldFinger.dot(outward)).normalize();
 if(tangent.lengthSq()<1e-8)tangent.set(0,0,-1).applyQuaternion(contact.rotation);
 const direction=tangent.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(outward,Math.sin(tilt)),normal=outward.clone().multiplyScalar(-Math.cos(tilt)).addScaledVector(tangent,Math.sin(tilt));
 if(feature==='back')normal.negate();if(feature==='fingertip'||feature==='knuckles'){direction.copy(outward).negate();normal.set(mechanics.side,0,0).applyQuaternion(contact.rotation);if(Math.abs(normal.dot(direction))>.9)normal.set(0,-1,0).applyQuaternion(contact.rotation);}
 const start=entry.actor.grip(hand).rotation,goal=frame(normal,direction),q=start.clone().slerp(goal,smoothContact(clamp(mechanics.family==='around-side'?(phase-.35)/.65:(phase-.1)/.8,0,1)));
 return {normal:new Vector3(0,0,1).applyQuaternion(q),direction:new Vector3(0,1,0).applyQuaternion(q)};
}
export function bodyContactJointQuality(entry,hand,mechanics,pose){
 const inverse=entry.actor.socket(hand+'Shoulder').rotation.clone().invert(),a=new Vector3().fromArray(pose.points.shoulder),b=new Vector3().fromArray(pose.points.elbow).sub(a).applyQuaternion(inverse),scale=entry.root.getWorldScale(new Vector3()).x,elevation=Math.acos(clamp(-b.clone().normalize().y,-1,1));
 const outside=mechanics.side*b.x/scale,forward=b.z/scale,rear=mechanics.family==='around-side',head=rear||mechanics.family==='overhead'||mechanics.family==='face-side';
 const upper=b.clone().normalize(),lower=new Vector3().fromArray(pose.points.wrist).sub(new Vector3().fromArray(pose.points.elbow)).applyQuaternion(inverse).normalize(),bend=lower.clone().addScaledVector(upper,-lower.dot(upper)).normalize(),reference=new Vector3(0,0,1).addScaledVector(upper,-upper.z);if(reference.lengthSq()<.01)reference.set(0,1,0).addScaledVector(upper,-upper.y);reference.normalize();const shoulderRoll=Math.atan2(upper.dot(reference.clone().cross(bend)),reference.dot(bend));
 const flex=Math.acos(clamp(upper.dot(lower),-1,1));let invalid=flex>145*rad+.001||elevation>mechanics.maxElevation||flex>25*rad&&Math.abs(shoulderRoll)>mechanics.maxPlaneAngle||pose.wristAngle>mechanics.wristLimit+.01;
 if(mechanics.phase>.5&&head&&(outside<.04||rear&&forward>.045))invalid=true;
 if(mechanics.phase>.7&&!head&&(pose.points.elbow[1]-pose.points.shoulder[1])/scale>-.055)invalid=true;
 const alignment=entry.actor.grip(hand).normal.dot(pose.requestedNormal||entry.actor.grip(hand).normal),cost=Math.max(0,elevation-mechanics.maxElevation+.15)**2*5+Math.max(0,Math.abs(shoulderRoll)-80*rad)**2*5;

 return {invalid,cost,points:pose.points,elbowFlexion:flex,elevation,outside,forward,wrist:pose.wristAngle,bendPlaneAngle:shoulderRoll,bindRoll:pose.humeralTwist,alignment};
}
