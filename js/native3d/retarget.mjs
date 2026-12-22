import {Vector3,Quaternion,AnimationClip,QuaternionKeyframeTrack} from 'three';
import {validateCharacterProfile,profileIssues,characterRoles} from './character-profile.mjs';

export const retargetPresets=[{id:'idle',name:'Gentle idle',duration:2},{id:'walk',name:'Walk cycle',duration:2},{id:'wave',name:'Simple wave',duration:3}];
const v=a=>new Vector3().fromArray(a),smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function bonesOf(root){const list=[];root.traverse(o=>{if(o.isBone)list.push(o);});return list;}
export function retargetCalibration(root,profile){
 validateCharacterProfile(profile);const problems=profileIssues({...profile,restReviewed:true,motionReviewed:true});if(problems.length)throw Error('Finish skeleton mapping first: '+problems[0]);
 const bones=bonesOf(root);if(bones.length!==profile.bones.length||bones.some((b,i)=>b.name!==profile.bones[i].name))throw Error('The loaded skeleton differs from the setup profile');
 const rest=bones.map(b=>({position:b.position.clone(),quaternion:b.quaternion.clone(),scale:b.scale.clone()}));
 root.updateMatrixWorld(true);const roles=Object.fromEntries(characterRoles.filter(r=>profile.roles[r.id]!=null).map(r=>[r.id,bones[profile.roles[r.id]]])),pos=b=>b.getWorldPosition(new Vector3()),up=pos(roles.head).sub(pos(roles.hips)).normalize();
 if(up.dot(new Vector3(0,1,0))<.9)throw Error('This milestone needs an upright Y-up source rest pose. Correct source orientation before retargeting.');
 const lateral=pos(roles.leftUpperLeg).sub(pos(roles.rightUpperLeg)).setY(0).normalize(),inferred=Math.atan2(-lateral.z,lateral.x),yaw=profile.calibration?.forwardYaw??inferred,forward=new Vector3(Math.sin(yaw),0,Math.cos(yaw)),side=new Vector3().crossVectors(new Vector3(0,1,0),forward).normalize();
 const legs={},arms={};
 for(const s of ['left','right']){
  const thigh=roles[s+'UpperLeg'],shin=roles[s+'LowerLeg'],foot=roles[s+'Foot'],a=pos(thigh),b=pos(shin),c=pos(foot),l1=a.distanceTo(b),l2=b.distanceTo(c);
  if(l1<.001||l2<.001||Math.max(l1,l2)/Math.min(l1,l2)>3)throw Error('Check '+s+' thigh/shin mapping and source proportions');
  legs[s]={thigh,shin,foot,l1,l2,anchor:c,footQ:foot.getWorldQuaternion(new Quaternion())};
  const upper=roles[s+'UpperArm'],lower=roles[s+'LowerArm'],hand=roles[s+'Hand'],u=pos(upper),e=pos(lower),h=pos(hand),length1=u.distanceTo(e),length2=e.distanceTo(h);
  if(length1<.001||length2<.001||Math.max(length1,length2)/Math.min(length1,length2)>3)throw Error('Check '+s+' upper-arm/forearm mapping');
  arms[s]={upper,lower,hand,l1:length1,l2:length2};
 }
 // Infer the source's own left direction; reversed role assignments must be reviewed.
 if(pos(roles.leftUpperLeg).sub(pos(roles.rightUpperLeg)).dot(side)<0)throw Error('Left/right roles disagree with Forward direction. Adjust the forward calibration or bone mapping.');
 const footProbes={left:[],right:[]};root.traverse(mesh=>{if(!mesh.isSkinnedMesh)return;const indices=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight;if(!indices||!weights)return;for(const s of ['left','right']){const accepted=new Set();legs[s].foot.traverse(b=>{if(b.isBone)accepted.add(b);});const candidates=[];for(let i=0;i<indices.count;i++){let weight=0;for(let j=0;j<4;j++)if(accepted.has(mesh.skeleton.bones[indices.getComponent(i,j)]))weight+=weights.getComponent(i,j);if(weight>.65)candidates.push(i);}const step=Math.max(1,Math.ceil(candidates.length/96));for(let i=0;i<candidates.length;i+=step)footProbes[s].push({mesh,index:candidates[i]});}});
 const footMin=s=>{let min=Infinity;for(const p of footProbes[s])min=Math.min(min,p.mesh.getVertexPosition(p.index,new Vector3()).applyMatrix4(p.mesh.matrixWorld).y);return min;},soleRest={left:footMin('left'),right:footMin('right')},floor=Math.min(soleRest.left,soleRest.right);
 if(Number.isFinite(floor))for(const s of ['left','right'])if(Number.isFinite(soleRest[s]))legs[s].anchor.y-=soleRest[s]-floor;
 const reset=()=>{bones.forEach((b,i)=>{b.position.copy(rest[i].position);b.quaternion.copy(rest[i].quaternion);b.scale.copy(rest[i].scale);});root.updateMatrixWorld(true);};
 function aim(bone,child,direction){
  const current=pos(child).sub(pos(bone));if(current.lengthSq()<1e-12||direction.lengthSq()<1e-12)throw Error('A mapped limb has zero length');
  const world=new Quaternion().setFromUnitVectors(current.normalize(),direction.clone().normalize()).multiply(bone.getWorldQuaternion(new Quaternion())),parent=bone.parent.getWorldQuaternion(new Quaternion()).invert();
  bone.quaternion.copy(parent.multiply(world));bone.updateWorldMatrix(false,true);
 }
 function leg(s,target){const l=legs[s];l.target=target.clone();const a=pos(l.thigh),dir=target.clone().sub(a),distance=Math.max(Math.abs(l.l1-l.l2)+1e-7,Math.min(dir.length(),l.l1+l.l2-1e-7));dir.normalize();const bend=forward.clone().addScaledVector(dir,-forward.dot(dir)).normalize(),along=(l.l1*l.l1-l.l2*l.l2+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,l.l1*l.l1-along*along)),knee=a.clone().addScaledVector(dir,along).addScaledVector(bend,height),end=a.clone().addScaledVector(dir,distance);aim(l.thigh,l.shin,knee.sub(a));aim(l.shin,l.foot,end.sub(pos(l.shin)));l.foot.quaternion.copy(l.foot.parent.getWorldQuaternion(new Quaternion()).invert().multiply(l.footQ));l.foot.updateWorldMatrix(false,true);}
 function roll(bone,child,role){const angle=profile.calibration?.rolls?.[role]||0;if(!angle)return;const direction=(child?pos(child).sub(pos(bone)):pos(bone).sub(pos(bone.parent))).normalize().applyQuaternion(bone.getWorldQuaternion(new Quaternion()).invert());bone.quaternion.multiply(new Quaternion().setFromAxisAngle(direction,angle));bone.updateWorldMatrix(false,true);}
 function pose(name,time,duration){
  reset();const phase=time/duration;
  for(const s of ['left','right']){
   const a=arms[s],sign=s==='left'?1:-1,down=new Vector3(0,-1,0),neutralUpper=down.clone().addScaledVector(side,sign*.12).addScaledVector(forward,.08).normalize(),neutralLower=down.clone().addScaledVector(forward,.22).normalize();
   let upper=neutralUpper,lower=neutralLower;
   if(name==='wave'&&s==='right'){
    const weight=smooth(phase/.22)*smooth((1-phase)/.22),out=side.clone().multiplyScalar(sign*.85).addScaledVector(down,.25).addScaledVector(forward,.2).normalize(),raised=new Vector3(0,1,0).addScaledVector(side,sign*(.12+.22*Math.sin(time*7))).addScaledVector(forward,.25).normalize();upper=neutralUpper.clone().lerp(out,weight).normalize();lower=neutralLower.clone().lerp(raised,weight).normalize();
   }else if(name==='walk'){
    const swing=Math.sin(time*Math.PI*2+(s==='left'?0:Math.PI))*.22;upper=neutralUpper.clone().addScaledVector(forward,swing).normalize();
   }
   const shoulder=roles[s+'Shoulder'];if(shoulder)roll(shoulder,a.upper,s+'Shoulder');aim(a.upper,a.lower,upper);roll(a.upper,a.lower,s+'UpperArm');aim(a.lower,a.hand,lower);roll(a.lower,a.hand,s+'LowerArm');roll(a.hand,null,s+'Hand');
  }
  if(name!=='walk')for(const s of ['left','right'])leg(s,legs[s].anchor.clone());
  if(name==='walk')for(const [index,s]of ['left','right'].entries()){
   const l=legs[s],phase=(time+index*.5)%1,stride=Math.min(l.l1,l.l2)*.3,stance=phase<.62,progress=stance?phase/.62:(phase-.62)/.38,z=stance?stride*(.5-progress):stride*(-.5+smooth(progress)),lift=stance?0:Math.sin(progress*Math.PI)*Math.min(l.l1,l.l2)*.16;
   leg(s,l.anchor.clone().addScaledVector(forward,z).add(new Vector3(0,lift,0)));
  }

  if(name==='idle'){const spine=roles.chest||roles.spine;spine.quaternion.multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),Math.sin(time*Math.PI)*.012));}
  root.updateMatrixWorld(true);
  if(Number.isFinite(floor))for(let pass=0;pass<2;pass++)for(const s of ['left','right']){const min=footMin(s);if(min<floor-1e-6&&legs[s].target){const target=legs[s].target.clone();target.y+=floor-min+1e-5;leg(s,target);root.updateMatrixWorld(true);}}
 }
 return {bones,roles,rest,legs,arms,reset,pose,footMin,floor};
}
export function bakeRetarget(root,profile,preset,{name='Stage3D '+preset,duration=retargetPresets.find(p=>p.id===preset)?.duration}={}){
 if(!retargetPresets.some(p=>p.id===preset)||!Number.isFinite(duration)||duration<.1||duration>30)throw Error('Choose Idle, Walk or Wave and a source duration up to 30 seconds');
 const rig=retargetCalibration(root,profile),steps=Math.ceil(duration*30),times=Array.from({length:steps+1},(_,i)=>i*duration/steps),values=rig.bones.map(()=>[]);let maxLengthError=0,minAnkle=Infinity,minSole=Infinity;
 try{
  for(const t of times){rig.pose(preset,t,duration);rig.bones.forEach((b,i)=>values[i].push(...b.quaternion.toArray()));for(const l of Object.values(rig.legs)){const a=l.thigh.getWorldPosition(new Vector3()),b=l.shin.getWorldPosition(new Vector3()),c=l.foot.getWorldPosition(new Vector3());maxLengthError=Math.max(maxLengthError,Math.abs(a.distanceTo(b)-l.l1),Math.abs(b.distanceTo(c)-l.l2));minAnkle=Math.min(minAnkle,c.y-l.anchor.y);}if(Number.isFinite(rig.floor))for(const s of ['left','right'])minSole=Math.min(minSole,rig.footMin(s)-rig.floor);}
  if(maxLengthError>1e-4||minAnkle<-.005||minSole<-.005)throw Error('Movement check failed: limb length or floor contact needs source calibration');
  const clip=new AnimationClip(name,duration,rig.bones.map((b,i)=>new QuaternionKeyframeTrack(b.uuid+'.quaternion',times,values[i])));
  return {clip,report:{samples:times.length,maxLengthError,minAnkle,minSole:Number.isFinite(minSole)?minSole:null,preset,notes:['Walk is an in-place cycle; use transform keys for scene travel.','These checks do not certify clothing clearance, grasping, arbitrary rigs or whole-body balance.']}};
 }finally{rig.reset();}
}

export function validateModelClips(node,project){
 if(node.retargetSource!==undefined&&(node.kind!=='model'||project.assets[node.retargetSource]?.type!=='glb'))throw Error('Missing original retarget source');
 if(node.modelClips===undefined)return;
 if(node.kind!=='model'||!Array.isArray(node.modelClips)||node.modelClips.length>100)throw Error('Only imported models have model-animation clips');
 let end=0;const ids=new Set();for(const c of node.modelClips){if(!c||typeof c.id!=='string'||!c.id||ids.has(c.id)||typeof c.name!=='string'||c.name.length>160||typeof c.animation!=='string'||!c.animation||c.animation.length>160||![c.start,c.duration].every(Number.isFinite)||!Array.isArray(c.range)||c.range.length!==2||!c.range.every(Number.isFinite)||c.start<end-1e-6||c.duration<.1||c.start+c.duration>project.duration+1e-6||c.range[0]<0||c.range[1]<=c.range[0]||c.range[1]>600)throw Error('Model animation clips need unique IDs, valid source ranges and non-overlapping times');end=c.start+c.duration;ids.add(c.id);}
}
export function modelClipTime(c,time){return c.range[0]+Math.max(0,Math.min(1,(time-c.start)/c.duration))*(c.range[1]-c.range[0]);}
