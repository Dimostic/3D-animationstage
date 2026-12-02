import {characterGestures} from './character-gestures.mjs';
import {bodyActions} from './body-actions.mjs';
import {activityKits} from './activity-kits.mjs';
import {contactModes,interactionNames} from './interaction-data.mjs';
import {sampleTransform,actionTrack,validateProject} from './project.mjs';
import {keyEditReason} from './keyframe-tools.mjs';

export const animationPresets=[
 ...characterGestures.map(g=>({...g,type:"action",target:"character",action:g.id})),
 ...bodyActions.map(g=>({...g,type:'action',target:'character',action:g.id})),
 ...activityKits.map(k=>({id:'kit-'+k.id,name:k.name,category:'Simple Activity Kits',type:'kit',target:'either',kitId:k.id,hint:k.hint,defaults:{duration:k.duration||5},minDuration:k.minDuration||1})),
 ...contactModes.map(mode=>({id:'contact-'+mode,name:interactionNames[mode],category:'Guided contact & transfer',type:'interaction',target:'either',mode,guided:true,hint:'Tag actual grip and destination surfaces. Check reach, floor clearance and body contact before applying.'})),
 ...[['hold','Hold object'],['carry','Carry object'],['push','Push object'],['pull','Pull / drag object'],['brace','Hands on stationary object'],['release','Release object at current pose']].map(([mode,name])=>({id:'interact-'+mode,name,category:'Object interactions',type:'interaction',target:'either',mode:mode==='hold'?'support':mode,guided:mode!=='release',hint:'Choose a character and object in Object Interactions; preview contact before applying.'})),
 {id:'wave',name:'Wave',category:'Gestures',type:'action',target:'character',hint:'Wave with the existing character rig.'},
 {id:'nod',name:'Nod',category:'Gestures',type:'action',target:'character',hint:'A short head-nodding gesture.'},
 {id:'greet',name:'Greet: wave then nod',category:'Character sequences',type:'action',target:'character',parts:['wave','nod'],hint:'A wave followed by a nod, created as two editable action clips.'},
 {id:'double-wave',name:'Wave twice',category:'Character sequences',type:'action',target:'character',parts:['wave','wave'],hint:'Two consecutive waves with shared total duration.'},
 {id:'acknowledge',name:'Acknowledge: nod then pause',category:'Character sequences',type:'action',target:'character',parts:['nod','idle'],hint:'Nod, then pause in an idle pose.'},
 ...['walk','natural','jog','run'].map(action=>({id:'cycle-'+action,name:({walk:'Walk cycle',natural:'Natural walk cycle',jog:'Jog cycle',run:'Run cycle'})[action],category:'Character cycles',type:'action',target:'character',action,hint:'Animate the gait without adding travel keys. Existing movement keys still apply.'})),
 ...['natural','walk','stroll','strut','jog','run'].map(id=>({id:'travel-'+id,name:({natural:'Natural walk',walk:'Walk',stroll:'Stroll',strut:'Strut',jog:'Jog',run:'Run'})[id]+' to point / path',category:'Character movement',type:'travel',target:'character',gait:id,hint:'Choose a destination in Travel to Point, then edit its on-stage waypoints.'})),
 {id:'chair',name:'Walk to chair & sit',category:'Chair sequences',type:'chair',target:'character',hint:'Choose a chair; preview approach, facing and linked Sit/Stand timing.'},
 {id:'move',name:'Move / slide',category:'Object motion',type:'transform',target:'object',control:'distance',hint:'Move along an axis. Uses scene axes, or the parent group axes.'},
 {id:'lift',name:'Lift',category:'Object motion',type:'transform',target:'object',control:'distance',hint:'Raise along the parent Y axis; this is authored motion, not physics.'},
 {id:'lower',name:'Lower',category:'Object motion',type:'transform',target:'object',control:'distance',hint:'Lower along the parent Y axis. Keep the destination above its support.'},
 {id:'turn',name:'Turn in place',category:'Gestures',type:'transform',target:'either',control:'angle',hint:'Turn around Y, or choose another axis for objects.'},
 {id:'spin',name:'Spin',category:'Object motion',type:'transform',target:'object',control:'spin',hint:'One complete turn using intermediate keys so the rotation does not collapse.'},
 {id:'swing',name:'Swing',category:'Object motion',type:'transform',target:'object',control:'angle',hint:'Rotate back and forth around the object pivot. Authored motion, not a physics pendulum.'},
 {id:'float',name:'Float',category:'Object motion',type:'transform',target:'object',control:'distance',hint:'Rise and return gently along Y.'},
 {id:'pulse',name:'Scale pulse',category:'Object motion',type:'transform',target:'object',control:'factor',hint:'Grow uniformly and return to the original scale.'},
 {id:'move-return',name:'Move out & return',category:'Object motion',type:'transform',target:'object',control:'distance',axis:true,hint:'Move along the chosen axis and return to the original position.'},
 {id:'shake',name:'Shake',category:'Object emphasis',type:'transform',target:'object',control:'distance',axis:true,defaults:{distance:.1,axis:0},hint:'Small alternating position changes that settle back at the start.'},
 {id:'wobble',name:'Wobble & settle',category:'Object emphasis',type:'transform',target:'object',control:'angle',axis:true,defaults:{angle:12,axis:2},hint:'Alternating rotations with decreasing strength; returns to the original orientation.'},
 {id:'hop',name:'Hop',category:'Object motion',type:'transform',target:'object',control:'distance',defaults:{distance:.5},hint:'One authored upward arc and return. Distance is hop height; no gravity is simulated.'},
 {id:'bounce',name:'Bounce & settle',category:'Object motion',type:'transform',target:'object',control:'distance',defaults:{distance:.5},hint:'Three decreasing upward hops, ending at the original position. Authored motion.'},
 {id:'orbit',name:'Circular orbit',category:'Object paths',type:'transform',target:'object',control:'distance',axis:true,defaults:{distance:1,axis:1},hint:'A complete circular path. Distance is radius; Axis is perpendicular to the orbit plane. Keeps its orientation.'},
 {id:'figure-eight',name:'Figure-eight path',category:'Object paths',type:'transform',target:'object',control:'distance',axis:true,defaults:{distance:1,axis:1},hint:'A complete figure-eight around the starting point. Distance sets its size; Axis selects the plane normal.'},
 {id:'zigzag',name:'Zigzag travel',category:'Object paths',type:'transform',target:'object',control:'distance',axis:true,defaults:{distance:2,axis:0},hint:'Advance along the chosen axis with alternating sideways steps. Ends at the requested distance.'},
 {id:'grow',name:'Grow & hold',category:'Object emphasis',type:'transform',target:'object',control:'factor',defaults:{factor:1.5},hint:'Scale uniformly to the chosen multiplier and hold.'},
 {id:'shrink',name:'Shrink & hold',category:'Object emphasis',type:'transform',target:'object',control:'factor',defaults:{factor:.5},hint:'Scale uniformly to the chosen smaller multiplier and hold.'},
 {id:'spin-reverse',name:'Reverse spin',category:'Object motion',type:'transform',target:'object',control:'spin',axis:true,hint:'One complete turn in the opposite direction with constant speed.'},
 {id:'rise-spin',name:'Rise & spin',category:'Object motion',type:'transform',target:'object',control:'distance',defaults:{distance:1},hint:'Rise along Y while turning once around Y. Holds its final height.'}
];
export function presetReason(project,node,preset){
 if(!node)return 'Select a character or object first.';
 if(preset.target==='character'&&node.kind!=='character')return 'Select a character.';
 if(preset.fullBody&&node.seat)return 'Unlink the chair before using a full-body preset. Seated characters can use Everyday actions and communication gestures.';
 if(preset.target==='object'&&['character','camera','light'].includes(node.kind))return 'Select a prop, shape, text, drawing or group.';
 if(['camera','light'].includes(node.kind))return 'Use Camera Studio or the light controls for this selection.';
 for(let n=node;n;n=project.nodes.find(o=>o.id===n.parent))if(n.locked)return 'Unlock this selection or its parent group first.';
 if(preset.type==='transform'){
  const subtree=new Set([node.id]);for(let count=0;count<project.nodes.length;count++){const before=subtree.size;for(const n of project.nodes)if(subtree.has(n.parent))subtree.add(n.id);if(subtree.size===before)break;}
  for(const n of project.nodes.filter(n=>subtree.has(n.id))){const reason=keyEditReason(project,n);if(reason)return reason;if(n.actionClips?.some(c=>c.travel))return 'Travel owns movement on this selection. Edit its route instead.';if(project.nodes.some(other=>other.seat?.chairId===n.id))return 'This chair has a seated character. Use its chair controls.';}
 }
 return '';
}
export function planAnimationPreset(project,nodeId,presetId,options={}){
 const preset=animationPresets.find(p=>p.id===presetId);if(!preset)throw Error('Choose a supported animation preset.');const p=structuredClone(project),n=p.nodes.find(n=>n.id===nodeId),reason=presetReason(p,n,preset);if(reason)throw Error(reason);
 if(['travel','chair','interaction','kit'].includes(preset.type))throw Error('This preset needs its destination or chair setup first.');
 options={...preset.defaults,...options};
 const {start=0,duration=2,extend=true,replace=false,axis=1,distance=1,angle=90,factor=1.15,easing='easeInOut'}=options,end=start+duration;
 if(!Number.isFinite(start)||!Number.isFinite(duration)||start<0||duration<.1||end>600||!['linear','easeIn','easeOut','easeInOut'].includes(easing))throw Error('Choose valid timing within 0–600 seconds.');
 if(preset.minDuration&&duration<preset.minDuration)throw Error('Allow at least '+preset.minDuration+' seconds for '+preset.name.toLowerCase()+'.');
 if(end>p.duration&&!extend)throw Error('Enable Extend scene to fit, or shorten the preset.');
 if(preset.type==='action'){
  const clips=structuredClone(actionTrack(n,p.duration)),overlap=c=>c.start<end-1e-6&&c.start+c.duration>start+1e-6;
  if(clips.some(c=>overlap(c)&&c.travel))throw Error('A travel action owns this interval. Choose another start time.');
  if(clips.some(c=>overlap(c)&&c.interactionId))throw Error('An object contact owns this interval. Edit or remove its complete interaction first.');
  if(!replace&&clips.some(overlap))throw Error('This preset overlaps an action. Choose another time or enable Replace.');
  const parts=preset.parts||[preset.action||preset.id];if(duration<parts.length*.1-1e-8)throw Error('Allow at least '+(parts.length*.1).toFixed(1)+' seconds for this sequence.');
  n.actionClips=clips.filter(c=>!overlap(c));for(const [i,name]of parts.entries()){const at=start+duration*i/parts.length,stop=i===parts.length-1?end:start+duration*(i+1)/parts.length;n.actionClips.push({id:crypto.randomUUID(),name,start:at,duration:Math.max(.1,stop-at)});}n.actionClips.sort((a,b)=>a.start-b.start);
 }else{
  if(!Number.isInteger(axis)||axis<0||axis>2||!Number.isFinite(distance)||Math.abs(distance)>100||!Number.isFinite(angle)||Math.abs(angle)>360||!Number.isFinite(factor)||factor<.1||factor>5)throw Error('Use a valid axis, distance (up to 100 m), angle (±360°) and scale factor (0.1–5).');
  if(['swing','wobble'].includes(preset.id)&&Math.abs(angle)>90)throw Error('Swing/wobble angle must be between -90 and 90 degrees.');
  if(['hop','bounce','orbit','figure-eight'].includes(preset.id)&&distance<=0)throw Error('Use a positive height or radius.');
  if(preset.id==='grow'&&factor<1||preset.id==='shrink'&&factor>1)throw Error('Grow needs a multiplier of at least 1; Shrink needs a multiplier no greater than 1.');
  if(n.kind==='character'&&axis!==1)throw Error('Character turns use the upright Y axis.');
  const overlaps=n.keys.some(k=>k.time>=start-1e-6&&k.time<=end+1e-6)||n.keys.length>1&&n.keys[0].time<end&&n.keys.at(-1).time>start;
  if(overlaps&&!replace)throw Error('Existing transform animation overlaps this interval. Enable Replace keys in interval, or choose another time.');
  const base=sampleTransform(n,start),keys=[];const add=(fraction,offset)=>{const pose=structuredClone(base);offset(pose);keys.push({time:Number((start+duration*fraction).toFixed(6)),...pose,easing:['spin','spin-reverse','rise-spin','orbit','figure-eight','hop','bounce'].includes(preset.id)?'linear':easing});};
  if(['spin','spin-reverse'].includes(preset.id)){for(let i=0;i<=8;i++)add(i/8,t=>t.rotation[axis]+=i*Math.PI/4*(preset.id==='spin-reverse'?-1:1));}
  else if(preset.id==='rise-spin'){for(let i=0;i<=8;i++)add(i/8,t=>{t.rotation[1]+=i*Math.PI/4;t.position[1]+=distance*i/8;});}
  else if(preset.id==='move-return'){for(const [i,v]of [0,1,0].entries())add(i/2,t=>t.position[axis]+=distance*v);}
  else if(preset.id==='shake'){for(const [i,v]of [0,1,-1,.7,-.7,.35,-.35,0].entries())add(i/7,t=>t.position[axis]+=distance*v);}
  else if(preset.id==='wobble'){for(const [i,v]of [0,1,-1,.6,-.6,.25,-.25,0].entries())add(i/7,t=>t.rotation[axis]+=angle*Math.PI/180*v);}
  else if(['hop','bounce'].includes(preset.id)){const hops=preset.id==='hop'?1:3;for(let i=0;i<=hops*8;i++){const segment=Math.min(hops-1,Math.floor(i/8)),u=i===hops*8?1:i/8-segment,height=distance*Math.pow(.45,segment)*4*u*(1-u);add(i/(hops*8),t=>t.position[1]+=height);}}
  else if(['orbit','figure-eight'].includes(preset.id)){const plane=axis===0?[1,2]:axis===1?[0,2]:[0,1];for(let i=0;i<=32;i++){const phase=i*Math.PI/16,done=i===32;add(i/32,t=>{t.position[plane[0]]+=done?0:distance*(preset.id==='orbit'?Math.cos(phase)-1:Math.sin(phase));t.position[plane[1]]+=done?0:distance*(preset.id==='orbit'?Math.sin(phase):.5*Math.sin(phase*2));});}}
  else if(preset.id==='zigzag'){const side=axis===0?2:0;for(const [i,v]of [0,1,-1,1,-1,0].entries())add(i/5,t=>{t.position[axis]+=distance*i/5;t.position[side]+=Math.abs(distance)*.2*v;});}
  else if(['grow','shrink'].includes(preset.id)){add(0,()=>{});add(1,t=>t.scale=t.scale.map(v=>v*factor));}
  else if(preset.id==='turn'){const steps=Math.max(1,Math.ceil(Math.abs(angle)/90));for(let i=0;i<=steps;i++)add(i/steps,t=>t.rotation[axis]+=angle*Math.PI/180*i/steps);}
  else if(preset.id==='swing'){for(const [i,value]of [0,1,0,-1,0].entries())add(i/4,t=>t.rotation[axis]+=value*angle*Math.PI/180);}
  else if(preset.id==='pulse'){for(const [i,value]of [1,factor,1].entries())add(i/2,t=>t.scale=t.scale.map(v=>v*value));}
  else if(preset.id==='float'){for(const [i,value]of [0,1,0].entries())add(i/2,t=>t.position[1]+=value*distance);}
  else{add(0,()=>{});add(1,t=>{if(preset.id==='turn')t.rotation[axis]+=angle*Math.PI/180;else t.position[preset.id==='move'?axis:1]+=(preset.id==='lower'?-1:1)*distance;});}
  if(!n.keys.length&&start>0)n.keys.push({time:0,...structuredClone(base)});
  n.keys=n.keys.filter(k=>k.time<start-1e-6||k.time>end+1e-6);n.keys.push(...keys);n.keys.sort((a,b)=>a.time-b.time);
 }
 p.duration=Math.max(p.duration,end,...n.keys.map(k=>k.time));validateProject(p);return {project:p,preset,start,end,nodeId};
}
