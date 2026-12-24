import {Box3,Vector3} from 'three';
import {characterBounds} from './character-bounds.mjs';
import {walkingRoute,routeBlockers} from './walking-route.mjs';
import {planChairSequenceInWorld,sceneMatrix} from './chair-sequence.mjs';
import {addTravel,retimeTravel} from './travel.mjs';
import {validateProject} from './project.mjs';
import {routePoints,routeLength} from './motion-path.mjs';

export function travelOrigin(project,id,start){return new Vector3().setFromMatrixPosition(sceneMatrix(project,id,start));}
function freeActor(project,id,start,end,{chair=false}={}){
 const actor=project.nodes.find(n=>n.id===id);if(actor?.kind!=='character')throw Error('Choose a native character for travel or chair timing.');
 for(let n=actor;n;n=project.nodes.find(o=>o.id===n.parent)){
  if(n.locked)throw Error('Unlock the character and its group first.');
  if(n.rest||n.attachment||n.handContact||n.interactions?.length||n!==actor&&(n.keys.length||n.seat))throw Error('Use a character in a stationary group without surface or hand ownership.');
 }
 if(actor.seat&&!chair)throw Error('This character has chair timing. Use the chair tools to stand and unlink the chair before adding free travel.');
 const overlap=c=>c.start<end-1e-6&&c.start+c.duration>start+1e-6;
 if(actor.poseSequenceTakes?.some(t=>t.recipe.steps.some(s=>s.captured)&&t.start<end&&(t.recipe.finish==='hold'?600:t.start+t.recipe.steps.reduce((sum,s)=>sum+s.move+s.hold,0)*t.recipe.repeat+t.recipe.returnSeconds)>start))throw Error('A captured pose sequence needs an idle interval here. Move the travel outside that sequence or edit its pose keys first.');
 if(actor.contactMotions?.some(overlap)||actor.footPlants?.some(c=>c.enabled&&overlap(c))||project.nodes.some(o=>o.attachment?.actorId===id&&o.attachment.start<end&&(o.attachment.end??600)>start||o.handContact?.actorId===id&&o.handContact.start<end&&(o.handContact.end??600)>start||o.interactions?.some((c,i)=>{const participant=c.actorId===id||c.receiverId===id,persistent=['support','carry','lift','switch'].includes(c.mode)&&c.actorId===id||c.mode==='handover'&&c.receiverId===id,until=persistent?(o.interactions[i+1]?.start??600):c.start+c.duration;return participant&&c.start<end&&until>start;})))throw Error('A body contact, foot hold or object interaction owns this character. Finish or edit that contact before adding travel.');
 return actor;
}
function clearRoute(world,route){
 if(route.hits.length)throw Error('No clear walking route to this destination. Move the destination or clear space around '+route.hits.map(id=>world.project.nodes.find(n=>n.id===id)?.name||id).join(', ')+'. Nothing was applied.');
}
export function planAnimateTravel(world,id,{start,duration,destination,autoRoute=true,replace=false,extend=true,gait='natural'}){
 const end=start+duration,source=world.project;freeActor(source,id,start,end);
 if(![start,duration].every(Number.isFinite)||start<0||duration<.1||end>600||!Array.isArray(destination)||destination.length!==2||destination.some(v=>!Number.isFinite(v)||Math.abs(v)>10000))throw Error('Choose valid timing and destination X / Z coordinates.');
 const time=world.time,sampling=world.animationSampling;let origin,parent,size,scale,rectangles;
 try{
  world.animationSampling=true;world.seek(start,true);const entry=world.entries.get(id);entry.root.updateWorldMatrix(true,false);origin=travelOrigin(source,id,start);parent=sceneMatrix(source,entry.node.parent,start);scale=entry.root.getWorldScale(new Vector3());
  if(entry.root.matrixWorld.determinant()<=0||Math.abs(scale.x-scale.y)>1e-5||Math.abs(scale.x-scale.z)>1e-5||new Vector3(0,1,0).transformDirection(entry.root.matrixWorld).y<1-1e-5)throw Error('Use an upright character and uniformly scaled, stationary groups for this walking setup.');
  const bounds=new Box3();for(const part of characterBounds(entry))bounds.union(part.box);size=bounds.getSize(new Vector3());const radius=Math.hypot(size.x,size.z)/2+.12;
  world.seek(Math.min(end,source.duration),true);const excluded=world.placement.assembly(id),boxes=new Map();
  for(const part of world.placement.meshes())if(!excluded.has(part.id)&&world.entries.get(part.id)?.node.kind!=='plane'&&world.placement.collides({id},part)&&part.box.max.y>origin.y+.04&&part.box.min.y<origin.y+size.y){if(!boxes.has(part.id))boxes.set(part.id,new Box3());boxes.get(part.id).union(part.box);}
  rectangles=[...boxes].map(([object,b])=>({id:object,minX:b.min.x-radius,maxX:b.max.x+radius,minZ:b.min.z-radius,maxZ:b.max.z+radius}));
 }finally{try{world.seek(time,true);}finally{world.animationSampling=sampling;world.request();}}
 const target=[destination[0],origin.y,destination[1]],points=[origin.toArray(),target];if(routeLength(points)<.05)throw Error('Choose a destination at least 5 cm away.');
 const route=autoRoute?walkingRoute(points,rectangles):{points,hits:routeBlockers(points,rectangles),adjusted:false};clearRoute(world,route);
 const p=structuredClone(source),node=p.nodes.find(n=>n.id===id),inverse=parent.clone().invert(),local=route.points.map(point=>new Vector3(...point).applyMatrix4(inverse).toArray());
 if(!replace&&node.keys.some(k=>k.time>start+1e-6&&k.time<=end+1e-6))throw Error('This travel interval contains transform keys. Choose another time or explicitly enable Replace.');
 const heading=Math.atan2(local[1][0]-local[0][0],local[1][2]-local[0][2]),result=addTravel(p,id,{start,duration,gait,position:local.at(-1),rotation:[0,heading,0],replace,extend});
 Object.assign(result.clip.travel,{waypoints:local.slice(1,-1),faceDirection:true,turnSmooth:.3,easing:'linear'});retimeTravel(node,result.clip);validateProject(p);
 return {project:p,start,end,clipId:result.clip.id,actorId:id,routeWorld:route.points,routeScale:scale.x,routeCheck:route,warnings:['Route checks use furniture at arrival. Review any moving furniture in playback.']};
}
export function planAnimateChair(world,id,options){
 const {start,duration,sitDuration=1.2,turnDuration=.6,standAt=null,standDuration=1.2}=options;if(![start,duration,sitDuration,turnDuration,standDuration].every(Number.isFinite)||start<0||duration<.1||start+duration>600)throw Error('Choose valid walking and Sit/Stand timing.');if(world.project.nodes.find(n=>n.id===options.chairId)?.kind!=='chair')throw Error('Choose an available chair.');
 freeActor(world.project,id,start,Math.max(start+duration+turnDuration+sitDuration,standAt===null?0:standAt+standDuration),{chair:true});
 const result=planChairSequenceInWorld(world,id,{...options,arrival:start+duration,sitDuration,turnDuration,standAt,standDuration,distance:.65,waypoints:[]});clearRoute(world,result.routeCheck);
 const node=result.project.nodes.find(n=>n.id===id),clip=node.actionClips.find(c=>c.id===result.clipId),parent=sceneMatrix(result.project,node.parent,start),routeWorld=routePoints(clip.travel).map(point=>new Vector3(...point).applyMatrix4(parent).toArray());
 return {...result,end:Math.min(result.project.duration,result.required+(standAt===null?1:0)),routeWorld,routeScale:new Vector3().setFromMatrixScale(sceneMatrix(result.project,id,start)).x,warnings:['The duration field controls walking. Turning, sitting and optional standing have separate timings. Furniture is checked at arrival; review moving furniture in playback.']};
}
