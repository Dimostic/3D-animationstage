import {Matrix4,Quaternion,Euler,Vector3,Box3} from 'three';
import {characterBounds} from './character-bounds.mjs';
import {walkingRoute,routeBlockers} from './walking-route.mjs';
import {sampleTransform,validateProject,seatBlend,seatForActions} from './project.mjs';
import {addTravel,putTransformKey,retimeTravel} from './travel.mjs';
import {sampleTravel} from './motion-path.mjs';

export function sceneMatrix(project,id,time){
 if(!id)return new Matrix4();const n=project.nodes.find(n=>n.id===id);if(!n)throw Error('Scene object is unavailable.');const t=sampleTransform(n,time),local=new Matrix4().compose(new Vector3(...t.position),new Quaternion().setFromEuler(new Euler(...t.rotation)),new Vector3(...t.scale));return sceneMatrix(project,n.parent,time).multiply(local);
}
export function planChairSequenceInWorld(w,actorId,options){
 const time=w.time,sampling=w.animationSampling;let matrix,routeCheck,planned={...options};
 try{
  w.animationSampling=true;w.seek(options.start,true);const actor=w.entries.get(actorId);if(!actor?.actor)throw Error('Choose a character.');
  const bounds=new Box3();for(const part of characterBounds(actor))bounds.union(part.box);
  const origin=actor.root.getWorldPosition(new Vector3()),size=bounds.getSize(new Vector3()),radius=Math.hypot(size.x,size.z)/2+.12,scale=actor.root.getWorldScale(new Vector3()).x;
  w.seek(options.arrival,true);const chair=w.entries.get(options.chairId);if(!chair)throw Error('Choose an available Chair object.');chair.root.updateWorldMatrix(true,false);matrix=chair.root.matrixWorld.toArray();
  const excluded=w.placement.assembly(actorId),boxes=new Map();
  for(const o of w.placement.meshes())if(!excluded.has(o.id)&&w.entries.get(o.id)?.node.kind!=='plane'&&w.placement.collides({id:actorId},o)&&o.box.max.y>origin.y+.04&&o.box.min.y<origin.y+size.y){if(!boxes.has(o.id))boxes.set(o.id,new Box3());boxes.get(o.id).union(o.box);}
  const rectangles=[...boxes].map(([id,b])=>({id,minX:b.min.x-radius,maxX:b.max.x+radius,minZ:b.min.z-radius,maxZ:b.max.z+radius}));
  const auto=options.autoRoute!==false,forward=new Vector3(0,0,1).transformDirection(chair.root.matrixWorld),chairOrigin=chair.root.getWorldPosition(new Vector3());
  // Finish outside the destination's body envelope rather than exempting the
  // entire chair (which would let an approach from behind pass through it).
  let distance=options.distance;const chairBox=boxes.get(chair.node.id);
  if(auto&&chairBox){let extent=-Infinity;for(const x of [chairBox.min.x,chairBox.max.x])for(const z of [chairBox.min.z,chairBox.max.z])extent=Math.max(extent,new Vector3(x,chairOrigin.y,z).sub(chairOrigin).dot(forward));distance=Math.max(distance,(extent+radius+.02)/scale);if(distance>2)throw Error('This chair needs more approach space than the supported 2 m distance. Move or resize the furniture.');}
  const target=chairOrigin.clone().addScaledVector(forward,distance*scale).toArray(),points=[origin.toArray(),...(options.waypoints||[]),target],route=auto?walkingRoute(points,rectangles):{points,hits:routeBlockers(points,rectangles),adjusted:false};
  planned={...options,distance,waypoints:route.points.slice(1,-1)};routeCheck={hits:route.hits,adjusted:route.adjusted,clearanceAdjusted:distance>options.distance+1e-6,auto};
 }
 finally{try{w.seek(time,true);}finally{w.animationSampling=sampling;w.request();}}
 return {...planChairSequence(w.project,actorId,{...planned,chairWorldMatrix:matrix}),routeCheck};
}
export function planChairSequence(project,actorId,options){
 const p=structuredClone(project),actor=p.nodes.find(n=>n.id===actorId),chair=p.nodes.find(n=>n.id===options.chairId);if(actor?.kind!=='character'||chair?.kind!=='chair')throw Error('Choose a character and a Chair object.');
 for(const n of [actor,chair])for(let item=n;item;item=p.nodes.find(n=>n.id===item.parent))if(item.locked)throw Error('Unlock the character, chair and their groups first.');
 // Preserve upright orientations while removing alternate XYZ representations
 // that the linked-chair schema intentionally disallows.
 for(const n of [actor,chair])for(let item=n;item;item=p.nodes.find(n=>n.id===item.parent))for(const t of [item,...item.keys]){const q=new Quaternion().setFromEuler(new Euler(...t.rotation)),up=new Vector3(0,1,0).applyQuaternion(q);if(up.y>1-1e-10){const forward=new Vector3(0,0,1).applyQuaternion(q);t.rotation=[0,Math.atan2(forward.x,forward.z),0];}}
 if(p.nodes.some(n=>n.id!==actorId&&n.seat?.chairId===chair.id))throw Error('This chair is already linked to another character.');
 if(actor.attachment||actor.rest)throw Error('Release this character\'s existing attachment or surface link first.');
 if(actor.seat&&!options.replace)throw Error('This character already has chair timing. Enable Replace overlapping animation and chair link to replace it.');
 const {start,arrival,sitDuration,standAt,standDuration,turnDuration,distance}=options,sitStart=arrival+turnDuration;
 if(actor.seat&&seatBlend(seatForActions(actor),start)>1e-6)throw Error('Start walking after the existing Stand finishes, or choose a start before the current Sit.');
 if(![start,arrival,sitDuration,standDuration,turnDuration,distance].every(Number.isFinite)||start<0||arrival-start<.1||sitDuration<.2||sitDuration>10||standDuration<.2||standDuration>10||turnDuration<.2||turnDuration>3||distance<.35||distance>2||standAt!==null&&(!Number.isFinite(standAt)||standAt<sitStart+sitDuration))throw Error('Choose arrival after start, a 0.2–3 s turn, valid Sit/Stand times and a 0.35–2 m approach distance.');
 const required=Math.max(sitStart+sitDuration,standAt===null?0:standAt+standDuration);if(required>600||!options.extend&&required>p.duration)throw Error('Sequence exceeds the scene. Enable Extend scene to fit, within 600 seconds.');
 if(options.chairWorldMatrix&&(!Array.isArray(options.chairWorldMatrix)||options.chairWorldMatrix.length!==16||!options.chairWorldMatrix.every(Number.isFinite)))throw Error('Invalid evaluated chair position. Preview the chair approach again.');
 if(!options.chairWorldMatrix){for(let n=chair;n;n=p.nodes.find(o=>o.id===n.parent))if(n.rest)throw Error('Evaluate the supported chair on stage before planning its approach.');}
 const chairMatrix=options.chairWorldMatrix?new Matrix4().fromArray(options.chairWorldMatrix):sceneMatrix(p,chair.id,arrival),parent=sceneMatrix(p,actor.parent,arrival),chairOrigin=new Vector3().setFromMatrixPosition(chairMatrix),forward=new Vector3(0,0,1).transformDirection(chairMatrix),scale=new Vector3().setFromMatrixScale(sceneMatrix(p,actor.id,start)).x;
 const worldTarget=chairOrigin.clone().addScaledVector(forward,distance*scale),position=worldTarget.clone().applyMatrix4(parent.clone().invert()).toArray(),from=sampleTransform(actor,start),direction=new Vector3(...position).sub(new Vector3(...from.position)),heading=Math.atan2(direction.x,direction.z),chairLocal=forward.clone().transformDirection(sceneMatrix(p,actor.parent,sitStart).invert()),chairYaw=Math.atan2(chairLocal.x,chairLocal.z);
 if(p.nodes.some(n=>n.id===chair.id&&n.parent===actor.id))throw Error('The chair cannot be a child of its seated character.');
 if(options.replace){delete actor.seat;actor.actionClips=actor.actionClips?.filter(c=>!(c.start<required&&c.start+c.duration>start&&['sit','stand'].includes(c.name)));}
 const lateKeys=actor.keys.filter(k=>k.time>arrival+1e-6&&k.time<=sitStart+1e-6);if(lateKeys.length&&!options.replace)throw Error('The turn interval contains transform keys. Choose another time or enable Replace.');if(options.replace)actor.keys=actor.keys.filter(k=>k.time<=arrival+1e-6||k.time>sitStart+1e-6);
 if((actor.actionClips||[]).some(c=>['walk','natural','stroll','strut','jog','run','sit','stand'].includes(c.name)&&c.start<sitStart+sitDuration-1e-6&&c.start+c.duration>arrival+1e-6&&!(options.replace&&c.start<arrival&&c.start+c.duration>start)))throw Error('Another movement or posture action overlaps turning or sitting. Move that action first.');
 const result=addTravel(p,actorId,{start,duration:arrival-start,gait:options.gait,position,rotation:[0,heading,0],replace:options.replace,extend:options.extend});
 Object.assign(result.clip.travel,{waypoints:(options.waypoints||[]).map(point=>{if(point.length!==3||!point.every(Number.isFinite))throw Error('Enter valid waypoint coordinates.');return new Vector3(...point).applyMatrix4(parent.clone().invert()).toArray();}),faceDirection:true,turnSmooth:.3,easing:'linear'});retimeTravel(actor,result.clip);
 const end=actor.keys.find(k=>k.travelRefs?.some(r=>r.id===result.clip.id&&r.edge==='end'));end.rotation=[0,sampleTravel(result.clip.travel,1,result.clip.duration).yaw??heading,0];
 putTransformKey(actor,{position:[...position],rotation:[0,chairYaw,0],scale:[...from.scale]},sitStart);
 actor.seat={chairId:chair.id,start:sitStart,sitDuration,standAt,standDuration};const nextWalk=actor.actionClips.find(c=>['walk','natural','stroll','strut','jog','run'].includes(c.name)&&c.start>=sitStart+sitDuration);if(nextWalk&&standAt!==null&&standAt+standDuration>nextWalk.start+1e-6)throw Error('Stand must finish before the next Walk. Move that Walk or choose earlier Stand timing.');p.duration=Math.max(p.duration,required);validateProject(p);
 return {effectiveSeat:seatForActions(actor),project:p,clipId:result.clip.id,actorId,chairId:chair.id,start,arrival,sitStart,required,worldTarget:worldTarget.toArray(),chairOrigin:chairOrigin.toArray(),forward:forward.toArray()};
}
