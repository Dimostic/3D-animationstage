import {Vector3} from 'three';
import {bodyActionDefinition} from './body-actions.mjs';
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const envelope=p=>smooth(p/.32)*smooth((1-p)/.32);
// Authored native 3D targets in metres, relative to each actual shoulder.
// Adapted intent/timing, not SVG angles or view-specific 2D layer ordering.
const definitions=[
 ['explain-right','Explain with right hand','Communication','present','right'],
 ['explain-left','Explain with left hand','Communication','present','left'],
 ['explain-both','Explain with both hands','Communication','present','both'],
 ['explain-alternate','Explain with alternating hands','Communication','present','alternate'],
 ['speaking-beats','Measured speaking beats','Communication','beats','right'],
 ['introduce-self','Introduce yourself','Communication','self','right'],
 ['reassure','Gentle reassurance','Communication','reassure','right'],
 ['decline','Politely decline','Communication','stop','both'],
 ['weigh-options','Weigh two options','Communication','options','alternate'],
 ['welcome','Warm welcome','Communication','welcome','both'],
 ['request-turn','Request a turn to speak','Communication','raise','right'],
 ['thank-you','Thank you','Communication','self','right'],
 ['invite-response','Invite a response','Communication','invite','right'],
 ['clarify','Clarify with both hands','Communication','beats','both'],
 ['small-greeting','Small greeting','Communication','greeting','right'],
 ['acknowledge-response','Acknowledge and respond','Communication','invite','right'],
 ['listen-agree','Listen and agree','Head & attention','none','none','agree'],
 ['shake-head','Shake head: no','Head & attention','none','none','no'],
 ['look-around','Look around','Head & attention','none','none','look'],
 ['look-left','Look left','Head & attention','none','none','left'],
 ['look-right','Look right','Head & attention','none','none','right'],
 ['look-up','Look up','Head & attention','none','none','up'],
 ['look-down','Look down','Head & attention','none','none','down'],
 ['head-curious','Curious head tilt','Head & attention','none','none','curious'],
 ['point-forward-right','Point forward: right','Gestures','point','right'],
 ['point-forward-left','Point forward: left','Gestures','point','left'],
 ['point-side-right','Point to right side','Gestures','side','right'],
 ['point-side-left','Point to left side','Gestures','side','left'],
 ['point-up-right','Point up: right','Gestures','point-up','right'],
 ['point-up-left','Point up: left','Gestures','point-up','left'],
 ['beckon-right','Beckon: come here','Gestures','beckon','right'],
 ['stop-right','Stop: right palm','Gestures','stop','right'],
 ['stop-left','Stop: left palm','Gestures','stop','left'],
 ['raise-both','Raise both hands','Character poses','raise','both'],
 ['open-palms','Open palms','Character poses','options','both'],
 ['present-right','Present to the right','Character poses','present','right'],
 ['present-left','Present to the left','Character poses','present','left'],
 ['celebrate-arms','Celebrate with raised arms','Reactions','celebrate','both'],
 ['uncertain','Unsure: open palms','Reactions','options','both','curious'],
 ['surprised','Surprised: palms raised','Reactions','stop','both'],
 ['calm-down','Calm down: lowering palms','Communication','calm','both'],
 ['bow-greeting','Small bow of greeting','Head & attention','none','none','bow']
];
export const characterGestures=definitions.map(([id,name,category,profile,hands,head])=>({id,name,category,profile,hands,head,defaults:{duration:hands==='alternate'?6:4},hint:'Native 3D '+name.toLowerCase()+'. Stationary upper-body movement; eases back to neutral. Also works on a linked seated character. No automatic speech or prop attachment.'}));
const catalog=new Map(characterGestures.map(g=>[g.id,g]));
export const gestureDefinition=id=>catalog.get(id);
export const gestureWeight=(id,p)=>catalog.has(id)?envelope(p):0;
export const actionLabel=id=>catalog.get(id)?.name||bodyActionDefinition(id)?.name||id;
export function gestureChannels(id,p){
 const d=catalog.get(id);if(!d)return {};const w=envelope(p),head=d.head||(['thank-you','acknowledge-response'].includes(id)?'agree':null),pitch=head==='agree'?Math.sin(p*Math.PI*4)*7:head==='up'?-12:head==='down'?14:head==='bow'?16:0,yaw=head==='no'?Math.sin(p*Math.PI*5)*17:head==='look'?Math.sin(p*Math.PI*2)*24:head==='left'?25:head==='right'?-25:0;
 return {realistic3DHeadPitch:pitch*w,realistic3DHeadYaw:yaw*w,realistic3DHeadRoll:head==='curious'?8*w:0};
}
export function gestureSample(id,p){
 const d=catalog.get(id);if(!d||d.hands==='none')return [];const result=[];
 for(const hand of d.hands==='both'||d.hands==='alternate'?['right','left']:[d.hands]){
  const phase=d.hands==='alternate'?(p-(hand==='left'?.5:0))*2:p,w=envelope(phase);if(w<=.00001)continue;
  const beat=Math.sin(phase*Math.PI*4),out=hand==='left'?1:-1;let offset=[out*.10,-.27,.30],normal=[0,1,0],shape='open';
  switch(d.profile){
   case 'beats':offset=[out*.08,-.23+beat*.035,.30+beat*.025];break;
   case 'present':offset=[out*(.10+beat*.018),-.20+beat*.015,.32+beat*.018];normal=[-out,0,0];break;
   case 'self':offset=[-out*.06,-.18,.23];normal=[0,0,-1];break;
   case 'reassure':offset=[out*.05,-.23,.34+beat*.025];normal=[0,0,1];break;
   case 'stop':offset=[out*.04,-.03,.32];normal=[0,0,1];break;
   case 'options':offset=[out*.13,-.20+beat*.025,.28];break;
   case 'welcome':offset=[out*.22,-.20,.27];break;
   case 'raise':offset=[out*.03,.27,.20];normal=[0,0,1];break;
   case 'invite':offset=[out*.12,-.21,.34];break;
   case 'greeting':offset=[out*.06,.07,.25];normal=[0,0,1];break;
   case 'point':offset=[out*.02,-.10,.43];normal=[0,1,0];shape='point';break;
   case 'side':offset=[out*.39,-.12,.16];normal=[0,1,0];shape='point';break;
   case 'point-up':offset=[out*.03,.30,.17];normal=[0,0,1];shape='point';break;
   case 'beckon':offset=[out*.04,-.12,.32+beat*.04];normal=[0,1,0];shape='beckon';break;
   case 'celebrate':offset=[out*.13,.24+beat*.025,.18];normal=[0,0,1];break;
   case 'calm':offset=[out*.08,-.18+beat*.045,.32];normal=[0,-1,0];break;
  }
  const fingerDirection=d.profile==='present'?[0,.45,.9]:d.profile==='side'?[out,0,0]:Math.abs(normal[2])>.5?[0,1,0]:[0,0,1];result.push({hand,offset,normal,shape,fingerDirection,weight:w,beat});
 }return result;
}
export function applyCharacterGesture(entry,action,p,heldHand=null){
 const {actor,root}=entry;if(!catalog.has(action))return;const rotation=root.getWorldQuaternion(actor.group.quaternion.clone()),scale=root.getWorldScale(new Vector3()).x;
 for(const frame of gestureSample(action,p)){
  if(frame.hand===heldHand)continue;const shoulder=actor.socket(frame.hand+'Shoulder').point,target=shoulder.add(new Vector3(...frame.offset).multiplyScalar(scale).applyQuaternion(rotation)),normal=new Vector3(...frame.normal).applyQuaternion(rotation);
  actor.prepareContactHands('palm',.05,[frame.hand],frame.weight);actor.reachHand(frame.hand,target,normal,'palm',.05,{bounded:true,prepared:true,weight:frame.weight,fingerDirection:new Vector3(...frame.fingerDirection).applyQuaternion(rotation)});actor.gestureHand(frame.hand,frame.shape,frame.weight,frame.beat);
  const actual=actor.grip(frame.hand).point;(entry.bodyTargets??=[]).push({hand:frame.hand,feature:'palm',target:target.toArray(),actual:actual.toArray(),error:actual.distanceTo(target)/scale,weight:frame.weight});
 }
}

// Speech drives small, slow target-space reaches in front of the body. Mouth
// visemes never drive arm angles, and held/authored hands retain ownership.
export function applySpeechGesture(entry,voice,heldHand=null){
 if(!voice)return;const {actor,root}=entry,rotation=root.getWorldQuaternion(actor.group.quaternion.clone()),scale=root.getWorldScale(new Vector3()).x;
 for(const hand of ['left','right']){
  if(hand===heldHand)continue;const weight=Math.max(0,Math.min(1,((hand==='left'?voice.handA:voice.handB)||0)*1.8));if(weight<1e-7)continue;
  const side=hand==='left'?1:-1,world=a=>new Vector3(...a).multiplyScalar(scale).applyQuaternion(rotation),shoulder=actor.socket(hand+'Shoulder').point,target=shoulder.clone().add(world([side*.07,-.19,.34]));
  actor.prepareContactHands('palm',.05,[hand],weight);actor.gestureHand(hand,'rest',weight);
  actor.reachHand(hand,target,new Vector3(-side,0,.3).applyQuaternion(rotation).normalize(),'palm',.05,{bounded:true,prepared:true,weight,fingerDirection:new Vector3(0,.4,.9).applyQuaternion(rotation),motion:{control:shoulder.clone().add(world([side*.13,-.26,.34])),pole:new Vector3(side*.6,-.8,.4).applyQuaternion(rotation),wristLimit:Math.PI*.25}});
 }
}
