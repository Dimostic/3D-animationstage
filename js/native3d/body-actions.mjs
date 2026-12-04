import {Vector3,Matrix4,Quaternion} from 'three';
import {bodyLandmarks,propContactPoint,usesHeldHand,hipSurface} from './body-targets.mjs';
import {headSignFrame} from './hand-signs.mjs';
export const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10);};
const hold=p=>smooth(p/.28)*smooth((1-p)/.28);
const definitions=[
 ['squat','Squat and rise','Fitness','squat',true,4],
 ['squat-hold','Squat with a hold','Fitness','squat-hold',true,6],
 ['jump','Jump and land','Fitness','jump',true,3],
 ['star-jump','Star jump','Fitness','star-jump',true,3],
 ['jumping-jacks','Jumping jacks','Fitness','jacks',true,6],
 ['bow','Bow from the waist','Body & waist','bow',true,4],
 ['deep-bow','Deep bow and rise','Body & waist','deep-bow',true,5],
 ['bend-forward','Bend forward and return','Body & waist','bend',true,5],
 ['kick-right','Kick forward: right leg','Fitness','kick-right',true,3],
 ['kick-left','Kick forward: left leg','Fitness','kick-left',true,3],
 ['lunge-right','Lunge: right leg forward','Fitness','lunge-right',true,5],
 ['lunge-left','Lunge: left leg forward','Fitness','lunge-left',true,5],
 ['kneel','Kneel and rise','Resting','kneel',true,6],
 ['sit-floor','Sit on the floor and rise','Resting','floor-sit',true,7],
 ['lie-back','Lie on back and rise','Resting','lie-back',true,8],
 ['lie-front','Lie face down and rise','Resting','lie-front',true,8],
 ['sleep-side','Sleep on side and rise','Resting','sleep-side',true,10],
 ['sleep-back','Sleep on back and rise','Resting','sleep-back',true,10],
 ['waist-twist-left','Turn waist to the left','Body & waist','twist-left',true,4],
 ['waist-twist-right','Turn waist to the right','Body & waist','twist-right',true,4],
 ['side-stretch-left','Side stretch: left','Fitness','stretch-left',true,5],
 ['side-stretch-right','Side stretch: right','Fitness','stretch-right',true,5],
 ['dance-sway','Gentle dance: knees and waist','Fitness','dance',true,6],
 ['thinking-right','Thinking: right hand at chin','Everyday actions','thinking-right',false,5],
 ['thinking-left','Thinking: left hand at chin','Everyday actions','thinking-left',false,5],
 ['phone-call-right','Phone call: right ear','Everyday actions','phone-right',false,6],
 ['phone-call-left','Phone call: left ear','Everyday actions','phone-left',false,6],
 ['phone-ready-right','Raise hand towards right ear','Everyday actions','phone-ready-right',false,4],
 ['phone-ready-left','Raise hand towards left ear','Everyday actions','phone-ready-left',false,4],
 ['hands-on-shoulders','Hands on own shoulders','Everyday actions','shoulders',false,5],
 ['hands-on-hips','Hands on hips','Everyday actions','hips',false,5],
 ['fold-arms','Fold arms across chest','Everyday actions','fold',false,5],
 ['handshake-right','Handshake gesture: right hand','Social gestures','handshake-right',false,5],
 ['handshake-left','Handshake gesture: left hand','Social gestures','handshake-left',false,5],
 ['read-book','Read a book: pose','Everyday actions','read',false,6],
 ['drink-right','Drink: right hand','Everyday actions','drink-right',false,5],
 ['drink-left','Drink: left hand','Everyday actions','drink-left',false,5],
 ['eat-right','Eat: right hand','Everyday actions','eat-right',false,5],
 ['write-right','Write: right hand','Everyday actions','write-right',false,6],
 ['write-left','Write: left hand','Everyday actions','write-left',false,6],
 ['clap','Clap gesture','Social gestures','clap',false,5],
 ...['right','left','both'].flatMap(hand=>[
  ['thumbs-up-'+hand,'Thumbs up: '+(hand==='both'?'both hands':hand+' hand'),'Hand gestures','thumb-up-'+hand,false,4],
  ['thumbs-down-'+hand,'Thumbs down: '+(hand==='both'?'both hands':hand+' hand'),'Hand gestures','thumb-down-'+hand,false,4]
 ]),
 ['prayer','Prayer: palms together','Hand gestures','prayer',false,5],
 ['hands-on-head','Hands on top of head','Hand gestures','head-hands',false,5],
 ...['right','left'].flatMap(hand=>[
  ['peace-'+hand,'Peace / V sign: '+hand+' hand','Hand gestures','peace-'+hand,false,4],
  ['raised-fist-'+hand,'Raised fist: '+hand+' hand','Hand gestures','fist-'+hand,false,4],
  ['salute-'+hand,'Salute: '+hand+' hand','Hand gestures','salute-'+hand,false,4]
 ])
];
export const bodyActions=definitions.map(([id,name,category,profile,fullBody,duration])=>({id,name,category,profile,fullBody,head:true,minDuration:fullBody?(['lie-back','lie-front','sleep-side','sleep-back','floor-sit','kneel'].includes(profile)?4:1.5):1,defaults:{duration},hint:(fullBody?'Legs, waist and body movement with floor support. Unlink a chair first. ':'An upper-body pose; works standing or seated. ')+(profile.startsWith('handshake')?'Single-character gesture: position a partner manually; no automatic hand-to-hand contact. ':profile.startsWith('phone')||['read','drink-right','drink-left','eat-right','write-right','write-left'].includes(profile)?'Pose only: attach your chosen prop separately. ':'')+'Eases in, holds/moves, then returns to neutral. Extend Duration for a longer hold.'}));
const catalog=new Map(bodyActions.map(a=>[a.id,a]));
export const bodyActionDefinition=id=>catalog.get(id);
export function bodyActionSample(id,p){
 const d=catalog.get(id);if(!d)return null;const w=hold(p),joints={},sample={weight:w,joints,rotation:[0,0,0],lift:0,wholeFloor:false,sleep:0};
 const joint=(name,x=0,y=0,z=0)=>joints[name]=[x,y,z];
 const leg=(side,hip,knee,foot,roll=0)=>{joint('upperleg01_'+side,hip,0,roll);joint('lowerleg01_'+side,knee);joint('foot_'+side,foot);};
 const h=d.profile;let arms=null;
 if(h==='squat'||h==='squat-hold'){const v=h==='squat'?Math.sin(Math.PI*smooth(p))**2:w;leg('L',-54*v,108*v,-54*v);leg('R',-54*v,108*v,-54*v);joint('spine05',16*v);arms={profile:'balance',weight:v};}
 else if(['jump','star-jump','jacks'].includes(h)){
  const q=h==='jacks'?(p*2)%1:p,air=smooth((q-.22)/.18)*(1-smooth((q-.60)/.18)),crouch=(smooth(q/.13)*(1-smooth((q-.13)/.16))+smooth((q-.74)/.12)*(1-smooth((q-.86)/.14)))*.65,open=h==='jump'?0:Math.sin(Math.PI*air/2)*w;
  sample.lift=.30*air;for(const side of ['L','R'])leg(side,-30*crouch,60*crouch,-30*crouch,(side==='L'?-1:1)*16*open);joint('spine05',6*crouch);arms={profile:h==='jump'?'jump-arms':'star-arms',weight:h==='jump'?air:open};
 }
 else if(['bow','deep-bow','bend'].includes(h)){joint('spine05',(h==='bow'?32:h==='deep-bow'?58:48)*w);joint('head',-8*w);arms={profile:'low',weight:w};}
 else if(h.startsWith('kick')){const v=hold(p),side=h.endsWith('left')?'L':'R',t=smooth((p-.12)/.25)*(1-smooth((p-.62)/.23));leg(side,-68*t,30*t*(1-smooth((p-.3)/.15)),-6*t);joint('spine05',-7*v);arms={profile:'balance',weight:w};}
 else if(h.startsWith('lunge')){const side=h.endsWith('left')?'L':'R',other=side==='L'?'R':'L';leg(side,-65*w,100*w,-35*w);leg(other,18*w,25*w,-43*w);joint('spine05',8*w);arms={profile:'balance',weight:w};}
 else if(h==='kneel'||h==='floor-sit'){for(const side of ['L','R'])leg(side,(h==='kneel'?-18:-100)*w,(h==='kneel'?125:140)*w,-25*w);joint('spine05',h==='kneel'?5*w:15*w);sample.wholeFloor=true;sample.anchorFeet=h==='kneel';arms={profile:'low',weight:w};}
 else if(['lie-back','lie-front','sleep-side','sleep-back'].includes(h)){
  const edge=Math.min(p,1-p),settle=smooth((edge-.12)/.22),prepare=smooth(edge/.12)*(1-smooth((edge-.18)/.16)),curl=h==='sleep-side'?settle:0;
  sample.rotation=h==='sleep-side'?[0,0,90*settle]:[(h==='lie-front'?90:-90)*settle,0,0];
  for(const side of ['L','R'])leg(side,-55*curl-50*prepare,105*curl+100*prepare,-25*curl-40*prepare);joint('spine05',12*curl+12*prepare);joint('head',5*curl);sample.wholeFloor=true;sample.sleep=h.startsWith('sleep')?settle:0;arms={profile:h==='sleep-side'?'sleep-hands':'low',weight:w};
 }
 else if(h.startsWith('twist'))joint('spine05',0,(h.endsWith('left')?25:-25)*w);
 else if(h.startsWith('stretch')){joint('spine05',0,0,(h.endsWith('left')?-18:18)*w);arms={profile:'stretch',weight:w};}
 else if(h==='dance'){const beat=Math.sin(p*Math.PI*4)*w;for(const side of ['L','R'])leg(side,-10*w,20*w,-10*w);joint('spine05',0,8*beat,5*beat);arms={profile:'dance',weight:w};}
 else arms={profile:h,weight:w};
 sample.arms=arms;return sample;
}

export function applyBodyAction(entry,id,p,heldHand=null,context={}){
 const d=catalog.get(id),s=bodyActionSample(id,p);if(!d||!s||s.weight<1e-8)return;
 const {actor,root}=entry;if(d.fullBody&&!context.onlyHand)actor.poseBody(s);
 const a=s.arms;if(!a||a.weight<1e-8)return;
 const rotation=d.profile.startsWith('sleep')?actor.bodyFrame().rotation:root.getWorldQuaternion(actor.group.quaternion.clone()),scale=root.getWorldScale(new Vector3()).x,world=v=>new Vector3(...v).multiplyScalar(scale).applyQuaternion(rotation),profile=a.profile,beat=Math.sin(p*Math.PI*4);
 if(!context.onlyHand){const pitch=profile==='read'||profile.startsWith('write')?12:profile.startsWith('drink')?-5:profile.startsWith('thinking')?5:0;actor.bone('head').rotation.x+=pitch*Math.PI/180*a.weight;root.updateMatrixWorld(true);}
 const landmarks=bodyLandmarks(entry),shoulders=actor.socket('leftShoulder').point.add(actor.socket('rightShoulder').point).multiplyScalar(.5);
 for(const hand of ['right','left']){
  if(context.onlyHand&&context.onlyHand!==hand)continue;
  if(hand===heldHand&&!context.prop)continue;
  const side=hand==='left'?1:-1,suffix=hand==='left'?'left':'right',single=/(right|left)$/.test(profile);if(single&&!profile.endsWith(suffix))continue;
  let target,normal=[0,1,0],offset=[side*.06,-.32,.25],shape='open',fingerDirection=[0,0,1],contact=null,signNormal=null,signDirection=null;
  if(profile.startsWith('thinking')){target=landmarks.chin.clone().add(landmarks.delta([side*.008,0,.008]));normal=[-side*.7,0,-.7];fingerDirection=[0,1,0];shape='soft-fist';}
  else if(profile.startsWith('phone')){target=landmarks[hand+'Ear'].clone().add(landmarks.delta([side*(profile.includes('ready')?.04:.025),0,.018]));normal=[-side,0,0];shape='soft-fist';fingerDirection=[0,1,0];}
  else if(profile==='shoulders'){target=actor.socket((hand==='left'?'right':'left')+'Shoulder',[0,-.04,.075]).point;normal=[0,0,-1];fingerDirection=[-side*.4,.9,0];shape='rest';}
  else if(profile==='hips'){target=hipSurface(entry,actor.bone('upperleg01_'+(hand==='left'?'L':'R')).getWorldPosition(new Vector3()).add(world([side*.04,.18,.02])),side);normal=[-side,0,0];fingerDirection=[0,-1,0];shape='rest';}
  else if(profile==='fold'){target=shoulders.clone().add(world([-side*.15,-.20,.18+(hand==='left'?.055:0)]));normal=[0,0,-1];fingerDirection=[-side,0,0];shape='rest';}
  else if(profile.startsWith('handshake')){offset=[side*.025,-.22+beat*.014,.36];normal=[-side,0,0];shape='soft-fist';}
  else if(profile==='read'){target=shoulders.clone().add(world([side*.065,-.23,.30]));normal=[0,1,0];}
  else if(profile.startsWith('drink')||profile.startsWith('eat')){target=landmarks.mouth.clone().add(landmarks.delta([0,0,context.prop?.003:profile.startsWith('eat')?.004:.008]));normal=[-side,0,0];fingerDirection=[0,1,0];shape=profile.startsWith('drink')?'soft-fist':'point';}
  else if(profile.startsWith('write')){offset=[side*.03+beat*.012,-.37,.35];normal=[0,-1,0];shape='point';}
  else if(profile==='clap'){const gap=.0015+.085*(1-Math.cos(p*Math.PI*8))*.5;target=shoulders.clone().add(world([side*gap,-.15,.32]));normal=[-side,0,0];fingerDirection=[0,1,0];}
  else if(profile.startsWith('thumb-')){offset=[side*.10,-.19,.34];normal=[(profile.startsWith('thumb-down')?side:-side),0,0];fingerDirection=[0,0,1];shape='sign-thumb';}
  else if(profile==='prayer'){target=shoulders.clone().add(world([side*.001,-.15,.31]));normal=[-side,0,0];fingerDirection=[0,1,0];shape='sign-flat';contact='palm';}
  else if(profile==='head-hands'){const frame=headSignFrame(entry,side);target=frame.point;signNormal=frame.normal;signDirection=frame.direction;shape='sign-cup';contact='palm';}
  else if(profile.startsWith('peace')){offset=[side*.08,.02,.31];normal=[0,0,1];fingerDirection=[0,1,0];shape='sign-peace';}
  else if(profile.startsWith('fist')){offset=[side*.08,.10,.25];normal=[-side,0,0];fingerDirection=[0,1,0];shape='sign-fist';}
  else if(profile.startsWith('salute')){target=actor.bone('eye_'+(hand==='left'?'L':'R')).getWorldPosition(new Vector3()).add(landmarks.delta([side*.035,.028,.024]));normal=[0,-1,0];fingerDirection=[-side,.08,.08];shape='sign-flat';contact='fingertips';}
  else if(profile==='balance'){offset=[side*.04,-.18,.37];normal=[0,-1,0];}
  else if(profile==='jump-arms'){offset=[side*.03,.05,.27];normal=[0,0,1];}
  else if(profile==='star-arms'||profile==='stretch'){offset=[side*.12,.27,.13];normal=[0,0,1];}
  else if(profile==='dance'){offset=[side*.09,-.21+side*beat*.025,.28];}
  else if(profile==='sleep-hands'){target=landmarks.chin.clone().add(landmarks.delta([side*.015,.02,.025+(hand==='left'?.025:0)]));normal=[0,0,-1];shape='rest';fingerDirection=[0,1,0];}
  else if(profile==='low'){continue;}
  target??=actor.socket(hand+'Shoulder').point.add(world(offset));
  const overHead=profile==='head-hands'||profile.startsWith('salute');
  const pole=world(overHead?[side*.9,.2,.1]:profile==='hips'?[side*1,-.2,-.35]:profile==='clap'||profile==='prayer'?[side*.2,-1,.15]:profile.startsWith('phone')?[side*.7,-.8,.25]:[side*.65,-.7,.45]);
  const control=actor.socket(hand+'Shoulder').point.add(world(overHead?[side*.24,.05,.34]:[side*.12,-.28,.38]));
  if(d.category==='Hand gestures'){
   const actual=actor.handSign(hand,{target,normal:signNormal||world(normal).normalize(),direction:signDirection||world(fingerDirection).normalize(),pole,control,shape,contact,weight:a.weight,wristLimit:Math.PI*(contact?.48:.28)});
   (entry.bodyTargets??=[]).push({hand,feature:contact==='fingertips'?'fingertips':'palm',target:target.toArray(),actual:actual.toArray(),error:actual.distanceTo(target)/scale,weight:a.weight});continue;
  }
  const eating=profile.startsWith('eat');if(!context.prop){actor.prepareContactHands(eating?'precision':'palm',eating?.015:.05,[hand],a.weight);if(!eating)actor.gestureHand(hand,shape,a.weight,beat);}
  const sideId=hand==='left'?'L':'R',wrist=actor.bone('wrist_'+sideId);let point=null,feature='palm',palmNormal=world(normal).normalize(),direction=world(fingerDirection).normalize();
  if(context.prop){point=wrist.worldToLocal(propContactPoint(context.prop,profile));feature=profile.startsWith('drink')?'prop rim':'prop contact';const grip=actor.grip(hand);palmNormal=grip.normal.clone();direction=new Vector3(0,1,0).applyQuaternion(grip.rotation);
   // Prepared bottles tip toward the lips instead of requiring a cramped,
   // vertical cup reach. Keep arbitrary user attachments' grip orientation.
   if(profile.startsWith('drink')&&context.prop.node.contactTags?.some(t=>t.id==='grip'&&t.name==='Grip - near side')){const axis=new Vector3(0,1,0).transformDirection(context.prop.root.matrixWorld),tilt=new Quaternion().setFromUnitVectors(axis,world([0,.65,-.76]).normalize());palmNormal.applyQuaternion(tilt);direction.applyQuaternion(tilt);}
  }
  else if(eating){const tip=actor.bone('finger2-3_'+sideId),thumb=actor.bone('finger1-3_'+sideId);point=wrist.worldToLocal(tip.localToWorld(tip.position.clone().multiplyScalar(.6)).add(thumb.localToWorld(thumb.position.clone().multiplyScalar(.6))).multiplyScalar(.5));feature='pinch fingertips';}
  else if(profile.startsWith('drink')||profile.startsWith('thinking')){point=wrist.worldToLocal(actor.bone('finger2-1_'+sideId).getWorldPosition(new Vector3()));feature='index knuckle';}
  actor.reachHand(hand,target,palmNormal,'palm',.05,{bounded:true,prepared:true,weight:a.weight,fingerDirection:direction,point,motion:context.prop?null:{control,pole,wristLimit:Math.PI*(profile==='prayer'||profile==='head-hands'?.42:.28)}});
  const actual=point?wrist.localToWorld(point.clone()):actor.grip(hand).point;
  (entry.bodyTargets??=[]).push({hand,feature,target:target.toArray(),actual:actual.toArray(),error:actual.distanceTo(target)/scale,weight:a.weight});
 }
 if(s.wholeFloor)actor.groundBody(true);
}

// Completed carries and ordinary attachments retain grip/finger ownership, but
// may follow a later explicit use-object action. No saved attachment is changed.
export function applyHeldBodyActions(w){
 const bindings=[];
 for(const actor of w.entries.values()){
  if(!actor.actor)continue;const sample=actor.actionSample,d=bodyActionDefinition(sample?.name);if(!d)continue;
  const candidates=[];for(const [id,a]of w.activeAttachments||[])if(a.actorId===actor.node.id)candidates.push({prop:w.entries.get(id),hand:a.hand});
  for(const prop of w.entries.values()){const c=(prop.node.interactions||[]).filter(c=>c.start<=w.time).at(-1);if(!c||w.time<c.start+c.duration)continue;const own=['support','carry','lift'].includes(c.mode)&&c.actorId===actor.node.id,receive=['handover','switch'].includes(c.mode)&&(c.mode==='switch'?c.actorId:c.receiverId)===actor.node.id;if(own||receive)candidates.push({prop,hand:receive?c.receiverHand:c.hand});}
  for(const {prop,hand}of candidates){if(!prop||!prop.root.visible||!actor.root.visible||!usesHeldHand(d.profile,hand))continue;prop.root.updateWorldMatrix(true,false);const grip=actor.actor.grip(hand),before=new Matrix4().compose(grip.point,grip.rotation,new Vector3(1,1,1)),relative=before.invert().multiply(prop.root.matrixWorld);
   applyBodyAction(actor,sample.name,sample.progress,hand,{onlyHand:hand,prop});bindings.push({actor,prop,hand,relative});
  }
 }
 refreshBodyProps(bindings);return bindings;
}
export function refreshBodyProps(bindings=[]){for(const {actor,prop,hand,relative}of bindings){const grip=actor.actor.grip(hand),matrix=new Matrix4().compose(grip.point,grip.rotation,new Vector3(1,1,1)).multiply(relative);prop.root.parent.updateWorldMatrix(true,false);matrix.premultiply(prop.root.parent.matrixWorld.clone().invert());matrix.decompose(prop.root.position,prop.root.quaternion,prop.root.scale);prop.root.updateWorldMatrix(false,true);}}
