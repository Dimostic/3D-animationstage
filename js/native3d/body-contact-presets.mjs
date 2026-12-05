import {Vector3,Quaternion,Euler} from 'three';
import {sampleWeightedPose,samplePose,validateJoints} from './pose-data.mjs';
import {solvePoseTarget} from './pose-targets.mjs';
import {bodyContactFrame,naturalContactFeature} from './body-contact-targets.mjs';
import {sampleTransform,attachmentActive} from './project.mjs';
import {poseLayerSettings} from './pose-layer-settings.mjs';
import {bodyContactCollider,bodyContactPenetration,bodyContactHandSamples,bodyContactDistance,bodyContactArmPenetration} from './body-contact-clearance.mjs';
import {sampleContactArm} from './body-contact-fk.mjs';
import {bodyContactMechanics,contactOrientation,bodyContactJointQuality,smoothContact} from './body-contact-mechanics.mjs';
const rad=Math.PI/180;
function blend(a,b,t){const out={};for(const n of new Set([...Object.keys(a),...Object.keys(b)])){const q=new Quaternion().setFromEuler(new Euler(...(a[n]||[0,0,0]))).slerp(new Quaternion().setFromEuler(new Euler(...(b[n]||[0,0,0]))),t),r=new Euler().setFromQuaternion(q);out[n]=[r.x,r.y,r.z];}return out;}
function add(joints,name,r){const q=new Quaternion().setFromEuler(new Euler(...(joints[name]||[0,0,0]))).multiply(new Quaternion().setFromEuler(new Euler(...r))),e=new Euler().setFromQuaternion(q);joints[name]=[e.x,e.y,e.z];}
export function bodyContactOptions(options,duration){
 const o={limb:'right-hand',target:'forehead',feature:'auto',autoBend:true,start:0,reach:1,hold:1,return:1,...options};
 if(!['left-hand','right-hand','left-foot','right-foot'].includes(o.limb))throw Error('Choose a hand or foot');
 const foot=o.limb.endsWith('foot');if(o.feature==='auto')o.feature=naturalContactFeature(o.target,foot);if(!(foot?['sole','toes']:['palm','fingertip','back','knuckles']).includes(o.feature))throw Error('Choose a contact surface for this limb');
 if(typeof o.autoBend!=='boolean'||![o.start,o.reach,o.hold,o.return].every(Number.isFinite)||o.start<0||o.reach<.2||o.reach>10||o.hold<0||o.hold>30||o.return<.2||o.return>10||o.start>duration)throw Error('Use a start inside the scene, reach/return of 0.2–10 seconds and hold of 0–30 seconds');return o;
}
function apply(w,e,time,joints){w.poseDraft={actorId:e.node.id,joints};w.seek(time);}
function feet(entry){return ['L','R'].map(s=>{const b=entry.actor.bone('foot_'+s);return {part:(s==='L'?'left':'right')+'-foot',point:b.getWorldPosition(new Vector3()),rotation:b.getWorldQuaternion(new Quaternion())};});}
function supportFeet(w,e,time,joints,anchors){for(const a of anchors){const result=solvePoseTarget(e,a.part,a.point,joints,null,{footOrientation:a.rotation});joints=result.joints;apply(w,e,time,joints);}return joints;}
function safeRest(w,e,time,o,base){
 const hand=o.limb.startsWith('left')?'left':'right';w.bodyContactRootDraft=null;apply(w,e,time,base);const collider=bodyContactCollider(e),depth=bodyContactPenetration(collider,bodyContactHandSamples(e,hand)).depth;if(depth<.002)return base;
 const outward=new Vector3(hand==='left'?1:-1,0,.15).normalize().applyQuaternion(e.actor.bodyFrame().rotation),target=e.actor.manualPalmPoint(hand).addScaledVector(outward,Math.min(.05,depth+.012));
 const result=solvePoseTarget(e,hand+'-hand',target,base);if(result.blocked)return base;apply(w,e,time,result.joints);return bodyContactPenetration(collider,bodyContactHandSamples(e,hand)).depth<depth?result.joints:base;
}
function handPose(w,e,time,o,joints,frame,phase,fit=null){
 const hand=o.limb.startsWith('left')?'left':'right',mechanics=bodyContactMechanics(o.target,hand,phase),rotation=e.actor.bodyFrame().rotation,pole=mechanics.guide.clone().applyQuaternion(rotation);if(o.feature==='fingertip')mechanics.wristLimit=55*rad;let collider=null,best=null;
 for(const degrees of fit?.tilt!==undefined?[fit.tilt]:[0,12,24,36,48]){
  let padding=fit?.padding||0;
  for(let attempt=0;attempt<4;attempt++){
   const goal={...frame,target:o.target,point:frame.point.clone().addScaledVector(frame.outward,padding*frame.scale)},orientation=contactOrientation(e,hand,goal,mechanics,phase,degrees*rad,o.feature);
   const wanted=goal.point,result=solvePoseTarget(e,o.limb,wanted,joints,null,{previous:fit?.last,targetStep:Infinity,contact:{feature:o.feature,shape:o.feature==='fingertip'?'point':o.feature==='knuckles'?'soft-fist':o.target==='scalp'?'sign-cup':'sign-flat',strength:smoothContact(phase),...orientation,outward:frame.outward,pole,mechanics,quality:pose=>{
    collider??=bodyContactCollider(e);const contact=bodyContactPenetration(collider,bodyContactHandSamples(e,hand)),q=bodyContactJointQuality(e,hand,mechanics,pose);if(phase>.9&&!fit?.allowGap&&['palm','back'].includes(o.feature)&&q.alignment<Math.cos(35*rad))q.invalid=true;if(phase>.999&&!fit?.allowGap&&contact.depth<=.002&&!q.invalid){q.touchGap=bodyContactDistance(collider,bodyContactHandSamples(e,hand,o.feature==='fingertip'?'index':'palm'));if(q.touchGap>.01*frame.scale)q.invalid=true;}return {...q,handDepth:contact.depth,handHits:contact.hits,limbDepth:bodyContactArmPenetration(collider,pose.points)};
   }}}),gap=new Vector3().fromArray(result.points.hand).distanceTo(wanted),depth=result.quality?.handDepth||0,score=(result.blocked?1000:0)+gap*100+depth*1000+padding+degrees*.0001;
   const candidate={...result,gap,padding,tilt:degrees,score,target:wanted.toArray()};if(!best||score<best.score)best=candidate;
   if(!result.blocked&&gap<.018){if(fit)fit.last={...result,joints:structuredClone(result.joints)};return candidate;}
   if(depth>.0015&&padding+(depth+.002)/frame.scale<=.045){padding+=(depth+.002)/frame.scale;continue;}
   break;
  }
 }
 return best;
}
function prepareBody(w,e,time,o,phase=1,baseOverride=null){
 const posture=smoothContact(phase);
 let joints=structuredClone(baseOverride||sampleWeightedPose(e.node,time)),foot=o.limb.endsWith('foot'),side=o.limb.startsWith('left')?'L':'R';
 w.bodyContactRootDraft=null;apply(w,e,time,joints);const transform=sampleTransform(e.node,time),anchors=feet(e);
 if(o.autoBend&&!foot&&!e.node.seat&&/knee|ankle/.test(o.target)){
  const ankle=o.target.endsWith('ankle'),offset=new Vector3(0,ankle?-.32:-.2,ankle?-.25:-.12).multiplyScalar(e.root.getWorldScale(new Vector3()).x).applyQuaternion(e.actor.bodyFrame().rotation),parent=e.root.parent,position=e.root.getWorldPosition(new Vector3()).add(offset.multiplyScalar(posture));transform.position=parent.worldToLocal(position).toArray();w.bodyContactRootDraft={actorId:e.node.id,position:transform.position};
  add(joints,'spine05',[(ankle?85:65)*rad*posture,(o.target.startsWith('left')&&side==='R'?.25:o.target.startsWith('right')&&side==='L'?-.25:0)*posture,0]);add(joints,'spine03',[8*rad*posture,0,0]);add(joints,'head',[-10*rad*posture,0,0]);
  apply(w,e,time,joints);joints=supportFeet(w,e,time,joints,anchors);
  const other=side==='L'?'right':'left',shoulder=e.actor.bone('upperarm01_'+(side==='L'?'R':'L')).getWorldPosition(new Vector3()),down=new Vector3(other==='left'?.035:-.035,-.45,.025).multiplyScalar(e.root.getWorldScale(new Vector3()).x).applyQuaternion(e.actor.bodyFrame().rotation),relaxed=solvePoseTarget(e,other+'-hand',shoulder.add(down),joints);if(!relaxed.blocked)joints=blend(joints,relaxed.joints,posture);
 }
 if(o.autoBend&&!foot&&o.target.endsWith('waist')&&(o.target.startsWith('left')?side==='R':side==='L')){add(joints,'spine02',[0,(side==='R'?1:-1)*30*rad*posture,0]);add(joints,'spine03',[12*rad*posture,0,(side==='R'?-1:1)*20*rad*posture]);}
 apply(w,e,time,joints);const frame=bodyContactFrame(e,o.target,o.limb);return {joints,frame,transform,anchors,foot,side};
}
function peakPose(w,e,time,o,phase=1,baseOverride=null,fit=null){
 let {joints,frame,transform,anchors,foot,side}=prepareBody(w,e,time,o,phase,baseOverride);let result,gap;
 if(!foot){
  result=handPose(w,e,time,o,joints,frame,phase,fit);gap=result.gap;
 }else{
  const ankle=e.actor.bone('foot_'+side),rotation=ankle.getWorldQuaternion(new Quaternion()).multiply(new Quaternion().setFromAxisAngle(new Vector3(0,0,1),(side==='L'?-1:1)*20*rad)),localOffset=new Vector3(0,-.04,o.feature==='toes'?.16:.065).multiplyScalar(frame.scale),offset=localOffset.clone().applyQuaternion(rotation),wanted=frame.point.clone().sub(offset);
  result=solvePoseTarget(e,o.limb,wanted,joints,null,{footOrientation:rotation});apply(w,e,time,result.joints);gap=ankle.getWorldPosition(new Vector3()).add(offset).distanceTo(frame.point);
 }
 validateJoints(result.joints);return {joints:result.joints,gap,blocked:result.blocked===true,target:frame.point.toArray(),quality:result.quality,padding:result.padding,tilt:result.tilt,transform,anchors};
}
const armOnly=(joints,side)=>Object.fromEntries(Object.entries(joints).filter(([name])=>/^(clavicle|shoulder|upperarm|lowerarm|wrist|finger)/.test(name)&&name.endsWith('_'+side)));
function freeArmPose(w,e,time,o,phase,base,stage,endpointFit=null){
 const prepared=prepareBody(w,e,time,o,phase,base),hand=o.limb.startsWith('left')?'left':'right',side=hand==='left'?1:-1,mechanics=bodyContactMechanics(o.target,hand,phase),head=['around-side','overhead','face-side'].includes(mechanics.family),rear=mechanics.family==='around-side';
 if(head){prepared.joints['clavicle_'+prepared.side]=[0,0,side*(stage===1?3:6)*rad];prepared.joints['shoulder01_'+prepared.side]=[0,0,side*(stage===1?5:14)*rad];apply(w,e,time,prepared.joints);}
 if(stage===2&&endpointFit){const frame={...prepared.frame,point:prepared.frame.point.clone().add(contactSettleOffset(e,prepared.frame,mechanics))},result=handPose(w,e,time,o,prepared.joints,frame,1,{tilt:endpointFit.tilt,padding:endpointFit.padding,last:null,allowGap:true});if(!result.blocked)return result.joints;}
 const pose=stage===1?{abduction:head?48:18,pitch:head?8:12,flexion:head?70:65,bend:[0,0,1]}:{abduction:rear?95:head?75:25,pitch:rear?-18:15,flexion:rear?110:105,bend:rear?[0,1,0]:[-side*.35,.4,1]};
 if(/knee|ankle/.test(o.target)){const inverse=e.actor.bone('upperarm01_'+prepared.side).parent.getWorldQuaternion(new Quaternion()).invert(),rotation=e.actor.bodyFrame().rotation;pose.upperDirection=new Vector3(side*.15,-.98,.1).normalize().applyQuaternion(rotation).applyQuaternion(inverse).toArray();pose.bend=new Vector3(0,0,1).applyQuaternion(rotation).applyQuaternion(inverse).toArray();pose.flexion=stage===1?30:50;}
 const rotations=e.actor.contactReadyArm(hand,pose),joints=structuredClone(prepared.joints);
 for(const [name,values]of Object.entries(rotations)){const bone=e.actor.bone(name),baseQ=bone.quaternion.clone().multiply(new Quaternion().setFromEuler(new Euler(...(joints[name]||[0,0,0]))).invert()),r=new Euler().setFromQuaternion(baseQ.invert().multiply(new Quaternion(...values)));joints[name]=[r.x,r.y,r.z];}
 return joints;
}
function contactSettleOffset(e,frame,mechanics){
 if(mechanics.family==='around-side')return new Vector3(mechanics.side*.12,0,0).multiplyScalar(frame.scale).applyQuaternion(e.actor.bodyFrame().rotation).addScaledVector(frame.outward,.12*frame.scale);
 if(mechanics.target.endsWith('eye'))return frame.outward.clone().multiplyScalar(.17*frame.scale).add(new Vector3(mechanics.side*.025,0,0).multiplyScalar(frame.scale).applyQuaternion(e.actor.bodyFrame().rotation));
 return frame.outward.clone().multiplyScalar(.12*frame.scale).add(new Vector3(mechanics.side*.025,0,0).multiplyScalar(frame.scale).applyQuaternion(e.actor.bodyFrame().rotation));
}
function clearMovingHand(w,e,time,o,joints,phase){
 const hand=o.limb.startsWith('left')?'left':'right',side=hand==='left'?'L':'R';
 for(let pass=0;pass<3;pass++){
  const collider=bodyContactCollider(e),skin=bodyContactPenetration(collider,bodyContactHandSamples(e,hand));if(skin.depth<=.0018)break;
  const point=e.actor.bodyContactPoint(hand,o.feature),target=point.clone().add(new Vector3(...skin.escape)),frame=e.actor.grip(hand),mechanics=bodyContactMechanics(o.target,hand,phase);if(o.feature==='fingertip')mechanics.wristLimit=55*rad;
  mechanics.collar=e.actor.bone('clavicle_'+side).rotation.z*(hand==='left'?1:-1)/rad;mechanics.girdle=e.actor.bone('shoulder01_'+side).rotation.z*(hand==='left'?1:-1)/rad;
  const S=e.actor.bone('upperarm01_'+side).getWorldPosition(new Vector3()),E=e.actor.bone('lowerarm01_'+side).getWorldPosition(new Vector3()),previous={joints:structuredClone(joints),target:point.toArray(),rotations:Object.fromEntries(Object.keys(armOnly(joints,side)).map(n=>[n,e.actor.bone(n).quaternion.toArray()]))},result=solvePoseTarget(e,o.limb,target,joints,null,{previous,targetStep:Infinity,contact:{feature:o.feature,shape:'sign-flat',strength:0,normal:frame.normal,direction:new Vector3(0,1,0).applyQuaternion(frame.rotation),pole:E.sub(S),mechanics,quality:pose=>{const q=bodyContactJointQuality(e,hand,mechanics,pose),contact=bodyContactPenetration(collider,bodyContactHandSamples(e,hand));return {...q,handDepth:contact.depth,limbDepth:bodyContactArmPenetration(collider,pose.points)};}}});
  if(result.blocked)break;const next=result.joints;apply(w,e,time,next);if(bodyContactPenetration(collider,bodyContactHandSamples(e,hand)).depth>=skin.depth){apply(w,e,time,joints);break;}joints=next;
 }return joints;
}
function actualQuality(e,o,phase){
 const hand=o.limb.startsWith('left')?'left':'right',side=hand==='left'?'L':'R',v=new Vector3(),bone=n=>e.actor.bone(n+'_'+side),wrist=bone('wrist'),base=e.poseBase?.get(wrist)||wrist.quaternion,points={shoulder:bone('upperarm01').getWorldPosition(v.clone()).toArray(),elbow:bone('lowerarm01').getWorldPosition(v.clone()).toArray(),wrist:wrist.getWorldPosition(v.clone()).toArray()},mechanics=bodyContactMechanics(o.target,hand,phase);if(o.feature==='fingertip')mechanics.wristLimit=55*rad;
 const q=bodyContactJointQuality(e,hand,mechanics,{points,wristAngle:base.angleTo(wrist.quaternion)}),collider=bodyContactCollider(e),handSkin=bodyContactPenetration(collider,bodyContactHandSamples(e,hand));if(phase>.999){q.touchGap=bodyContactDistance(collider,bodyContactHandSamples(e,hand,o.feature==='fingertip'?'index':'palm'));if(q.touchGap>.01*e.root.getWorldScale(new Vector3()).x)q.invalid=true;}return {...q,handDepth:handSkin.depth,handHits:handSkin.hits,limbDepth:bodyContactArmPenetration(collider,points)};
}
export async function buildBodyContactPlan(w,actorId,options,{movement=false,signal,onProgress}={}){
 const o=bodyContactOptions(options,w.project.duration),e=w.entries.get(actorId);if(!e?.actor)throw Error('Choose a native character');if(w.editLocked(actorId))throw Error('Unlock the character first');
 const end=movement?o.start+o.reach+o.hold+o.return:o.start;if(end>w.project.duration+1e-6)throw Error('The movement exceeds the scene. Shorten its timing or extend scene length.');
 const foot=o.limb.endsWith('foot'),side=o.limb.startsWith('left')?'left':'right';
 const layer=poseLayerSettings(e.node.poseLayer),regions=[side+(foot?'Leg':'Arm')];if(o.autoBend&&!foot&&/waist|knee|ankle/.test(o.target))regions.push('body','head','leftArm','rightArm','leftLeg','rightLeg');if(!layer.enabled||layer.strength!==1||regions.some(n=>layer.regions[n]!==1))throw Error('Enable saved pose corrections and set overall/affected body-part strength to 100% before creating body contacts.');
 if(w.project.nodes.some(n=>n.attachment?.actorId===actorId&&(n.attachment.hand===side||n.attachment.hand==='both')&&(attachmentActive(n,o.start)||attachmentActive(n,end))))throw Error('Release the object held by this hand before creating a body contact.');
 if(foot&&(e.node.footPlants||[]).some(c=>c.enabled&&c.feet[side]&&c.start<end+1e-6&&c.start+c.duration>o.start))throw Error('Disable the selected foot’s planted hold before creating a foot contact.');
 if(w.project.nodes.some(n=>(n.interactions||[]).some(c=>c.actorId===actorId&&(c.hand===side||c.hand==='both')&&c.start<=end&&c.start+c.duration>=o.start)))throw Error('Move this preset outside the hand’s object interaction, or finish that interaction first.');
 const rootMotion=o.autoBend&&!foot&&!e.node.seat&&/knee|ankle/.test(o.target);
 if(rootMotion&&w.project.nodes.some(n=>n.attachment?.actorId===actorId&&(attachmentActive(n,o.start)||attachmentActive(n,end))||(n.interactions||[]).some(c=>c.actorId===actorId&&c.start<=end&&c.start+c.duration>=o.start)))throw Error('Finish held-object and object-interaction actions before automatic low reaching.');
 if(rootMotion&&(e.node.keys.length||e.node.rest||e.node.actionClips?.length))throw Error('Automatic low reaching needs a stationary character without transform keys or action clips. Use a free character or switch off body bending.');
 const saved={project:w.project,time:w.time,draft:w.poseDraft,rootDraft:w.bodyContactRootDraft,editing:w.poseEditing},times=movement?[o.start,o.start+o.reach,o.start+o.reach+o.hold,end]:[o.start],keys=[];let maxGap=0,blocked=false,peak=null;const diagnostics=[];
 if(movement){for(let t=o.start+1/16;t<end;t+=1/16)times.push(t);for(const [start,length]of [[o.start,o.reach],[o.start+o.reach+o.hold,o.return]])for(let i=1;i<24;i++)times.push(start+length*i/24);}
 const token=Symbol('body-contact-build');w.bodyContactBuildToken=token;let active=true;
 const cleanup=()=>{if(!active)return;active=false;if(w.bodyContactBuildToken!==token)return;w.bodyContactBuildToken=null;if(w.project===saved.project){w.poseDraft=saved.draft;w.bodyContactRootDraft=saved.rootDraft;w.poseEditing=saved.editing;w.seek(saved.time);}};
 signal?.addEventListener('abort',cleanup,{once:true});
 try{
  if(signal?.aborted||w.project!==saved.project)throw Error('Body contact preview cancelled');
  w.poseEditing=true;let fit=null,controls=null;
  if(movement&&!foot){const contactTime=o.start+o.reach,base=safeRest(w,e,contactTime,o,sampleWeightedPose(e.node,contactTime)),template=peakPose(w,e,contactTime,o,1,base);fit={tilt:template.tilt,padding:template.padding,last:null,endpoint:template};blocked||=template.blocked;diagnostics.push({time:contactTime,phase:1,stage:'contact',gap:template.gap,blocked:template.blocked,quality:template.quality});controls=[base,freeArmPose(w,e,contactTime,o,1/3,base,1),freeArmPose(w,e,contactTime,o,2/3,base,2,template),template.joints];
   // Dialogue-ready poses can turn the forearm away from a low contact.
   // Pre-orient its roll toward the endpoint instead of winding and reversing.
   if(o.target.endsWith('ankle')){const roll='lowerarm02_'+(side==='left'?'L':'R');for(const i of [1,2])controls[i][roll]=blend(base,template.joints,i/3)[roll]||[0,0,0];}}
  for(const [i,time]of [...new Set(times.map(t=>Math.round(t*1e6)/1e6))].sort((a,b)=>a-b).entries()){
   if(signal?.aborted||w.project!==saved.project)throw Error('Body contact preview cancelled');
   let base=sampleWeightedPose(e.node,time);if(!foot)base=safeRest(w,e,time,o,base);const progress=!movement?1:time<o.start+o.reach?(time-o.start)/o.reach:time<=o.start+o.reach+o.hold?1:(end-time)/o.return,t=Math.max(0,Math.min(1,progress)),weight=t*t*(3-2*t);
   let joints=base,transform=sampleTransform(e.node,time);
   if(weight>1e-7){
    if(!foot&&movement){const prepared=prepareBody(w,e,time,o,t,base);joints={...prepared.joints,...sampleContactArm(controls,t,o.limb.startsWith('left')?'L':'R',o.target==='back-head'?'around-side':o.target==='scalp'?'overhead':'front')};transform=prepared.transform;apply(w,e,time,joints);if(rootMotion)joints=supportFeet(w,e,time,joints,prepared.anchors);if(o.target.endsWith('ankle')&&smoothContact(t)>.9){const contact=handPose(w,e,time,o,joints,bodyContactFrame(e,o.target,o.limb),1,{tilt:fit.tilt,padding:fit.padding,last:null});if(!contact.blocked){joints=blend(joints,contact.joints,smoothContact((smoothContact(t)-.9)/.1));apply(w,e,time,joints);}}joints=clearMovingHand(w,e,time,o,joints,t);const quality=actualQuality(e,o,t),bad=quality.invalid||quality.handDepth>.002||quality.limbDepth>.003;blocked||=bad;maxGap=Math.max(maxGap,fit.endpoint.gap);diagnostics.push({time,phase:t,gap:fit.endpoint.gap,blocked:bad,quality});peak=fit.endpoint;}
    else{const pose=peakPose(w,e,time,o,foot?1:t,base,fit);diagnostics.push({time,phase:t,gap:pose.gap,blocked:pose.blocked,quality:pose.quality,padding:pose.padding,tilt:pose.tilt});maxGap=Math.max(maxGap,pose.gap);blocked||=pose.blocked;peak=pose;joints=!foot||weight===1?pose.joints:blend(base,pose.joints,weight);if(rootMotion){transform.position=pose.transform.position;w.bodyContactRootDraft={actorId,position:transform.position};apply(w,e,time,joints);joints=supportFeet(w,e,time,joints,pose.anchors);}}
   }
   if(!foot&&weight<=1e-7){const quality=actualQuality(e,o,t),bad=quality.invalid||quality.handDepth>.002||quality.limbDepth>.003;blocked||=bad;diagnostics.push({time,phase:t,blocked:bad,quality});}
   keys.push({time,joints,...(movement?{easing:'linear'}:{}),...(rootMotion?{transform}: {})});if(i%4===3)await new Promise(resolve=>setTimeout(resolve,0));
  }
  // Validate the actual saved interpolation. Insert small surface-clearance
  // corrections where needed, then re-check their neighbouring intervals.
  if(movement&&!foot)onProgress?.('checking');
  if(movement&&!foot)for(let pass=0;pass<5;pass++){
   const intervals=[...keys];let refined=false;
   for(let i=1;i<intervals.length;i++){
    if(signal?.aborted||w.project!==saved.project)throw Error('Body contact preview cancelled');
    const time=(intervals[i-1].time+intervals[i].time)/2,phase=time<o.start+o.reach?(time-o.start)/o.reach:time<=o.start+o.reach+o.hold?1:(end-time)/o.return,transform=rootMotion?sampleTransform({...e.node,keys:keys.map(k=>({time:k.time,...k.transform}))},time):null;
    w.bodyContactRootDraft=rootMotion?{actorId,position:transform.position}:null;
    let joints=samplePose(keys,time);apply(w,e,time,joints);let quality=actualQuality(e,o,phase),bad=quality.invalid||quality.handDepth>.002||quality.limbDepth>.003;
    if(bad&&pass<4&&!quality.invalid&&quality.limbDepth<=.003&&quality.handDepth<.015&&keys.length<1000){
     joints=clearMovingHand(w,e,time,o,joints,phase);quality=actualQuality(e,o,phase);bad=quality.invalid||quality.handDepth>.002||quality.limbDepth>.003;
     if(!bad){keys.push({time,joints,...(movement?{easing:'linear'}:{}),...(rootMotion?{transform}:{})});keys.sort((a,b)=>a.time-b.time);refined=true;}
    }
    if(bad){blocked=true;diagnostics.push({time,phase,betweenKeys:true,blocked:true,quality});}if(i%8===0){if(signal?.aborted||w.project!==saved.project)throw Error('Body contact preview cancelled');await new Promise(resolve=>setTimeout(resolve,0));}
   }
   if(!refined)break;
  }
  const ready=!blocked&&maxGap<(foot?.035:.018),issues=[];
  if(diagnostics.some(d=>d.quality?.handDepth>.002))issues.push('The palm or fingers would pass through the body.');
  if(diagnostics.some(d=>d.quality?.limbDepth>.003))issues.push('The arm would pass through the body.');
  if(diagnostics.some(d=>d.quality?.invalid))issues.push('The reach exceeds a comfortable joint position or does not make proper surface contact.');
  if(!ready&&!issues.length)issues.push('This contact needs a different hand surface or manual adjustment.');
  return {actorId,options:o,start:o.start,end,keys,rootMotion,pose:peak?.joints||keys[0].joints,maxGap,blocked,diagnostics,issues,ready};
 }finally{signal?.removeEventListener('abort',cleanup);cleanup();}
}
