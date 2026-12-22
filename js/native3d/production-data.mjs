import {createNode,createProject,validateProject,actionTrack,sampleTransform} from './project.mjs';
import {planAnimationPreset} from './animation-presets.mjs';
import {addTravel} from './travel.mjs';
import {makeProp} from './prop-library.mjs';
const copy=v=>structuredClone(v);
export function compileChoreography(project,recipe){
 if(!recipe||!Array.isArray(recipe.rows)||!recipe.rows.length||recipe.rows.length>40||!['together','sequence'].includes(recipe.mode)||!Number.isFinite(recipe.start)||recipe.start<0)throw Error('Choose up to 40 cues, a start and a coordination mode');
 let p=validateProject(project),cursor=recipe.start;const schedule=[];
 for(const row of recipe.rows){const node=p.nodes.find(n=>n.id===row.actorId&&n.kind==='character');if(!node||node.locked)throw Error('Choose an unlocked native character for each cue');const delay=Number(row.delay||0),duration=Number(row.duration),start=(recipe.mode==='sequence'?cursor:recipe.start)+delay;if(!Number.isFinite(delay)||delay<0||!Number.isFinite(duration)||duration<.1||start+duration>600)throw Error('Keep cue timing within 0–600 seconds');
  if(!node.actionClips&&node.action.name==='idle')node.actionClips=[];
  if(row.kind==='travel'){if(!Array.isArray(row.to)||row.to.length!==3||row.to.some(v=>!Number.isFinite(v)||Math.abs(v)>10000))throw Error('Choose a valid 3D destination');addTravel(p,node.id,{start,duration,gait:row.gait||'natural',position:row.to,rotation:sampleTransform(node,start).rotation,replace:false,extend:true});}
  else{const result=planAnimationPreset(p,node.id,row.preset||'nod',{start,duration,extend:true,replace:false});p=result.project;}
  schedule.push({actorId:node.id,name:node.name,start,end:start+duration,kind:row.kind||'action'});cursor=start+duration;
 }
 return {project:validateProject(p),schedule};
}
export function transferMotion(project,{sourceId,targetId,from,to,at,poses=true}){
 const p=validateProject(project),source=p.nodes.find(n=>n.id===sourceId),target=p.nodes.find(n=>n.id===targetId);if(source?.kind!=='character'||target?.kind!=='character'||source===target||target.locked)throw Error('Choose two different native characters and an unlocked destination');if(![from,to,at].every(Number.isFinite)||from<0||to<=from||at<0||at+to-from>600)throw Error('Choose a valid source range and destination start');
 const clips=actionTrack(source,p.duration).filter(c=>c.start>=from-1e-6&&c.start+c.duration<=to+1e-6);if(clips.some(c=>c.travel||c.interactionId||c.activity))throw Error('Copy linked travel/contact through its full scene or activity; range transfer supports independent actions');if(!clips.length)throw Error('The range contains no complete independent action clips');
 target.actionClips??=target.action.name==='idle'?[]:copy(actionTrack(target,p.duration));
 const offset=at-from;for(const c of clips){const next={...copy(c),id:crypto.randomUUID(),start:c.start+offset};if(target.actionClips.some(o=>o.start<next.start+next.duration-1e-6&&o.start+o.duration>next.start+1e-6))throw Error('Destination actions overlap; choose a free interval');target.actionClips.push(next);}target.actionClips.sort((a,b)=>a.start-b.start);
 let copiedPoses=0;if(poses){const keys=(source.poseKeys||[]).filter(k=>k.time>=from&&k.time<=to);if(keys.some(k=>k.contactMotionId))throw Error('Grouped body contacts cannot be copied as isolated pose keys');target.poseKeys??=[];for(const k of keys){const time=k.time+offset;if(target.poseKeys.some(o=>Math.abs(o.time-time)<1e-6))throw Error('Destination pose keys overlap');target.poseKeys.push({...copy(k),time});copiedPoses++;}target.poseKeys.sort((a,b)=>a.time-b.time);}
 p.duration=Math.max(p.duration,at+to-from);return {project:validateProject(p),actions:clips.length,poses:copiedPoses};
}
export const sceneDesigns=[['classroom','Classroom','School'],['office','Office','Work'],['clinic','Clinic','Community'],['market','Market stall','Community'],['home','Living room','Home'],['bedroom','Bedroom','Home']].map(([id,name,category])=>({id,name,category}));
export function makeSceneDesign(id){
 const spec=sceneDesigns.find(s=>s.id===id);if(!spec)throw Error('Choose a 3D scene design');const p=createProject();p.name=spec.name;p.camera={position:[6,4.5,7],target:[0,1,0],fov:45};p.view={position:p.camera.position,target:p.camera.target};
 const group=createNode('group',{name:spec.name});p.nodes.push(group);const add=(kind,name,position,options={})=>{const n=createNode(kind,{name,parent:group.id,position,...options});p.nodes.push(n);return n;};
 add('plane','Floor',[0,0,0],{shape:{width:8,depth:6},color:'#a9a18d'});add('box','Back wall',[0,0,-3],{shape:{width:8,height:2.8,depth:.08},color:'#c6d8df'});add('light','Main light',[-3,5,4],{intensity:2});
 const prop=(id,position)=>{const data=makeProp(id,{position});data.nodes[0].parent=group.id;p.nodes.push(...data.nodes);};
 if(id==='classroom'){add('box','Teaching board',[0,1.1,-2.9],{shape:{width:3,height:1.1,depth:.04},color:'#285d4b'});add('text','Lesson title',[-1.2,1.5,-2.83],{text:'Our classroom',scale:[.6,.6,.6]});for(const x of [-1.5,1.5])for(const z of [-.7,1.2]){add('table','Student desk',[x,0,z]);add('chair','Student chair',[x,0,z+.65]);}prop('lectern',[-2.7,0,-2]);}
 if(id==='office'){add('table','Work desk',[0,0,-.6]);add('chair','Desk chair',[0,0,-1.4],{rotation:[0,Math.PI,0]});prop('bookcase',[-2.5,0,-2.7]);prop('plant',[2.7,0,-2.5]);prop('sofa',[2,0,1.5]);add('box','Laptop base',[0,.77,-.6],{shape:{width:.4,height:.025,depth:.3},color:'#47596e'});add('box','Laptop screen',[0,.8,-.73],{shape:{width:.4,height:.25,depth:.02},color:'#253446'});}
 if(id==='clinic'){prop('bed',[-1.5,0,0]);add('table','Consultation desk',[1.7,0,-1]);add('chair','Visitor chair',[1.7,0,.1]);prop('bookcase',[2.9,0,-2.5]);add('text','Clinic sign',[-.8,1.8,-2.85],{text:'Health centre',scale:[.7,.7,.7]});}
 if(id==='market'){add('table','Market counter',[0,0,0]);for(const x of [-1,1])for(const z of [-.7,.7])add('box','Canopy post',[x,0,z],{shape:{width:.06,height:2.2,depth:.06},color:'#865f3b'});add('box','Canopy',[0,2.15,0],{shape:{width:2.5,height:.12,depth:2},color:'#b8793b'});for(let i=0;i<8;i++)add('sphere','Produce '+(i+1),[-.5+(i%4)*.3,.8,-.2+Math.floor(i/4)*.3],{shape:{radius:.1},color:i%2?'#dc9d35':'#64834c'});add('text','Market sign',[-1,1.75,.76],{text:'Fresh produce',scale:[.55,.55,.55]});}
 if(id==='home'){prop('sofa',[0,0,-1.4]);prop('bench',[0,0,.6]);prop('plant',[2.6,0,-2.5]);prop('bookcase',[-2.8,0,-2.5]);}
 if(id==='bedroom'){prop('bed',[0,0,-.4]);prop('bookcase',[-2.5,0,-2.7]);prop('plant',[2.5,0,-2.5]);add('table','Bedside table',[1.5,0,-1]);}
 return validateProject(p);
}

export {createSceneBook,validateSceneBook,packSceneBook} from './scene-book.mjs';
