import {conversationFrame} from './conversation-motion.mjs';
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
export const gestureWeight=(id,p)=>!catalog.has(id)?0:['present','beats'].includes(catalog.get(id).profile)?Math.max(0,...gestureSample(id,p).map(f=>f.weight)):envelope(p);
export const actionLabel=id=>catalog.get(id)?.name||bodyActionDefinition(id)?.name||id;
export function gestureChannels(id,p){
 const d=catalog.get(id);if(!d)return {};const w=envelope(p),head=d.head||(['thank-you','acknowledge-response'].includes(id)?'agree':null),pitch=head==='agree'?Math.sin(p*Math.PI*4)*7:head==='up'?-12:head==='down'?14:head==='bow'?16:0,yaw=head==='no'?Math.sin(p*Math.PI*5)*17:head==='look'?Math.sin(p*Math.PI*2)*24:head==='left'?25:head==='right'?-25:0;
 return {realistic3DHeadPitch:pitch*w,realistic3DHeadYaw:yaw*w,realistic3DHeadRoll:head==='curious'?8*w:0};
}
export function gestureSample(id,p){
 const d=catalog.get(id);if(!d||d.hands==='none')return [];const result=[];
 if(['present','beats'].includes(d.profile)){const hands=['both','alternate'].includes(d.hands)?['right','left']:[d.hands];return hands.map(hand=>conversationFrame(p,hand,{alternate:d.hands==='alternate',lead:d.hands==='left'?'left':'right'})).filter(f=>f.weight>1e-7);}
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
 const {actor,root}=entry;if(!catalog.has(action))return;const frames=gestureSample(action,p);if(frames.some(f=>f.shape==='conversation')){const chest=actor.bone('spine01'),w=Math.max(0,...frames.map(f=>f.weight));chest.rotation.y+=Math.sin(p*Math.PI*2)*.018*w;chest.rotation.z+=Math.sin(p*Math.PI)*.006*w;root.updateMatrixWorld(true);}
 const rotation=root.getWorldQuaternion(actor.group.quaternion.clone()),scale=root.getWorldScale(new Vector3()).x;
 for(const frame of frames){
  if(frame.hand===heldHand)continue;if(frame.fk){actor.conversationArm(frame.hand,frame.fk,frame.weight);actor.gestureHand(frame.hand,'conversation-open',frame.weight,0);continue;}const shoulder=actor.socket(frame.hand+'Shoulder').point,target=shoulder.add(new Vector3(...frame.offset).multiplyScalar(scale).applyQuaternion(rotation)),normal=new Vector3(...frame.normal).applyQuaternion(rotation);
  actor.prepareContactHands('palm',.05,[frame.hand],frame.weight);actor.gestureHand(frame.hand,frame.shape,frame.weight,frame.beat);actor.reachHand(frame.hand,target,normal,'palm',.05,{bounded:true,prepared:true,weight:frame.weight,fingerDirection:new Vector3(...frame.fingerDirection).applyQuaternion(rotation),...(frame.pole?{motion:{pole:new Vector3(...frame.pole).applyQuaternion(rotation),control:actor.socket(frame.hand+'Shoulder').point.add(new Vector3(...frame.control).multiplyScalar(scale).applyQuaternion(rotation)),wristLimit:Math.PI*.30}}:{})});
  const actual=actor.grip(frame.hand).point;(entry.bodyTargets??=[]).push({hand:frame.hand,feature:'palm',target:target.toArray(),actual:actual.toArray(),error:actual.distanceTo(target)/scale,weight:frame.weight});
 }
}

// Speech drives grouped shoulder/elbow arcs, independently of jaw opening.
// Finger articulation is a separate layer; held/authored hands retain ownership.
function handBesideThigh(entry,hand){
 if((entry.actionSample?.sitting||0)>.05)return false;
 const side=hand==='left'?'L':'R',point=name=>entry.actor.bone(name+'_'+side).getWorldPosition(new Vector3()),hip=point('upperleg01'),knee=point('lowerleg01'),wrist=point('wrist'),elbow=point('lowerarm01');
 const leg=knee.clone().sub(hip),length=leg.length(),down=leg.clone().normalize(),along=wrist.clone().sub(hip).dot(down),forearm=wrist.clone().sub(elbow).normalize();
 // The wrist joint can be slightly above the hip while its fingers hang
 // beside the thigh, so include that small anatomical margin.
 return along>-length*.15&&along<length&&forearm.dot(down)>.85&&wrist.distanceTo(hip.addScaledVector(down,along))<length*.5;
}
export function applySpeechGesture(entry,voice,heldHand=null){
 if(!voice)return;const {actor}=entry;
 for(const frame of voice.gestureRhythm||[]){
  if(frame.hand===heldHand)continue;const envelope=voice.gestureEnvelope??1,weight=frame.weight*envelope;
  if(weight>1e-7)actor.conversationArm(frame.hand,frame.fk,weight);
  const handWeight=(frame.handWeight??frame.weight)*envelope;
  if(handWeight>1e-7){const closure=frame.handPose==='rest'&&frame.restClosure>0&&handBesideThigh(entry,frame.hand)?frame.restClosure:0;actor.gestureHand(frame.hand,closure>0?'conversation-cycle':'conversation-open',handWeight,1-closure);}
 }
}
