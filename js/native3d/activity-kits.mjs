import {Vector3,Quaternion,Euler,Matrix4,Matrix3,Box3} from 'three';
import {createNode} from './project.mjs';
import {sceneMatrix} from './chair-sequence.mjs';
import {shapeValues} from './shapes.mjs';
import {createContactResource} from './contact-resources.mjs';
import {planContactSequence} from './contact-sequence.mjs';

export const activityKits=[
 {id:'pull-bag',name:'Pull travel bag',object:'suitcase',mode:'pull',hint:'Walk forward with the bag beside and slightly behind you.'},
 {id:'push-chair',name:'Push chair',object:'chair',mode:'push',hint:'Hands meet the backrest; character and chair move together.'},
 {id:'push-box',name:'Push box',object:'box',mode:'push',hint:'Push a waist-high box forward with both hands.'},
 {id:'carry-bottle',name:'Carry bottle',object:'bottle',mode:'carry',hint:'Start with a bottle at the prepared hand height and carry it forward.'},
 {id:'hold-bottle',name:'Hold bottle',object:'bottle',mode:'support',hint:'Establish a grip on a bottle at prepared hand height, then keep holding it.'},
 {id:'chair-contact',name:'Hands on chair',object:'chair',mode:'brace',hint:'Rest both hands against the backrest without moving the chair.'}
];
export function kitCompatible(node,kit){
 if(node.kind===kit.object&&['chair','box'].includes(node.kind))return true;
 if(!['suitcase','bottle'].includes(kit.object))return false;
 return node.kind==='model'&&node.clip===-1&&node.contactTags?.some(t=>t.id==='grip'&&t.name===(kit.object==='suitcase'?'Pull handle':'Grip - near side'))&&node.contactTags?.some(t=>t.id==='fit'&&t.name===(kit.object==='suitcase'?'Floor':'Bottom centre'));
}
const V=a=>new Vector3(...a),Q=a=>new Quaternion().setFromEuler(new Euler(...a));
function tagsFor(node){
 const tag=(id,position)=>({id,name:'Activity kit '+id,position,normal:[0,0,-1],rotation:[0,0,0]});
 if(node.kind==='chair')return [tag('kit-left',[.15,.97,-.2425]),tag('kit-right',[-.15,.97,-.2425])];
 const s=shapeValues(node);return [tag('kit-left',[s.width*.3,s.height-.025,-s.depth/2]),tag('kit-right',[-s.width*.3,s.height-.025,-s.depth/2])];
}
function boundsOf(root){const b=new Box3(),inverse=root.matrixWorld.clone().invert();root.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld)));});return {min:b.min.toArray(),max:b.max.toArray()};}
// Compiles the simple form into the same portable contacts and timeline as advanced setup.
export async function buildActivityKit(w,{kitId,actorId,objectId='',start=0,duration=5,distance=1,extend=true}){
 const kit=activityKits.find(k=>k.id===kitId),actor=w.project.nodes.find(n=>n.id===actorId);
 if(!kit||actor?.kind!=='character')throw Error('Choose an activity and character.');
 if(!Number.isFinite(start)||start<0||!Number.isFinite(duration)||duration<1||start+duration>600)throw Error('Choose valid timing within the 600-second scene limit.');
 if(!Number.isFinite(distance)||distance<.05||distance>10)throw Error('Use a distance between 0.05 and 10 metres.');
 if(w.exporting||w.playing)throw Error('Stop playback or finish export first.');
 const previous=w.time;try{
  w.seek(start);const p=structuredClone(w.project),a=w.entries.get(actorId),matrix=sceneMatrix(p,actorId,start),scale=new Vector3().setFromMatrixScale(matrix).x;
  if(Math.abs(new Vector3().setFromMatrixPosition(matrix).y)>.02)throw Error('Place the character on the floor before using an activity kit.');
  let object=p.nodes.find(n=>n.id===objectId),bounds,from;
  if(objectId){if(!object||!kitCompatible(object,kit))throw Error('Choose the matching standard object, or Add matching object. Use advanced contact for custom models.');if(object.interactions?.length||object.attachment||object.handContact||object.rest)throw Error('This object already has an animation/contact link. Choose a free object or Add matching object.');const entry=w.entries.get(objectId);bounds=boundsOf(entry.root);const pos=new Vector3(),rot=new Quaternion(),size=new Vector3();entry.root.matrixWorld.decompose(pos,rot,size);from={position:pos.toArray(),rotation:new Euler().setFromQuaternion(rot).toArray().slice(0,3),scale:size.toArray()};}
  else{
   if(kit.object==='chair'){object=createNode('chair');bounds={min:[-.24,0,-.2425],max:[.24,1,.24]};}
   else if(kit.object==='box'){object=createNode('box',{shape:{width:.5,height:.95,depth:.45},color:'#b78a54'});bounds={min:[-.25,0,-.225],max:[.25,.95,.225]};}
   else{const resource=await createContactResource(kit.object);object=resource.node;bounds=resource.bounds;p.assets[resource.assetId]=resource.asset;}
   object.name=kit.object==='chair'?'Activity chair':kit.object==='box'?'Activity box':object.name;
   object.scale=[scale,scale,scale];object.rotation=[0,Math.atan2(new Vector3(0,0,1).transformDirection(matrix).x,new Vector3(0,0,1).transformDirection(matrix).z),0];
   if(kit.object==='suitcase')object.rotation[1]+=Math.PI;
   object.position=new Vector3(kit.object==='suitcase'?-.45:kit.object==='bottle'?-.135:0,kit.object==='bottle'?.97:0,kit.object==='suitcase'?-.5:kit.object==='bottle'?.3:kit.object==='box'?.605:.6225).applyMatrix4(matrix).toArray();p.nodes.push(object);from={position:object.position,rotation:object.rotation,scale:object.scale};
  }
  const both=['chair','box'].includes(kit.object);if(both){const tags=tagsFor(object);object.contactTags=[...(object.contactTags||[]).filter(t=>!tags.some(k=>k.id===t.id)),...tags];}
  if(kit.object==='suitcase'){const tag=object.contactTags.find(t=>t.id==='grip');tag.position=[0,bounds.max[1],-.2];tag.normal=[0,1,0];}
  if(kit.object==='bottle'){const tag=object.contactTags.find(t=>t.id==='grip'),normal=new Vector3(-1,0,0).transformDirection(matrix).applyQuaternion(Q(from.rotation).invert());tag.position=normal.clone().multiplyScalar(.035).add(new Vector3(0,.11,0)).toArray();tag.normal=normal.toArray();}
  const grip=object.contactTags.find(t=>t.id===(both?'kit-left':'grip')),objectMatrix=new Matrix4().compose(V(from.position),Q(from.rotation),V(from.scale)),worldBounds=new Box3(V(bounds.min),V(bounds.max)).applyMatrix4(objectMatrix),forward=new Vector3(0,0,1).transformDirection(matrix),delta=forward.multiplyScalar(distance);
  const result=planContactSequence(p,{mode:kit.mode,actorId,objectId:object.id,gripTag:grip.id,secondTag:both?'kit-right':'',hand:both?'both':'right',grasp:kit.object==='suitcase'?{radius:.0175,axis:[-1,0,0]}:kit.object==='bottle'?{radius:.035,axis:[0,1,0]}:null,gripStyle:kit.object==='suitcase'?'hook':kit.object==='bottle'?'full':'palm',gripWidth:.05,start,duration,delta:delta.toArray(),lift:kit.object==='bottle'?.03:0,clearance:.03,direction:kit.object==='suitcase'?'away':'face',stanceLateral:kit.object==='suitcase'?.45:.17,keepFacing:kit.object==='bottle',posture:'upright',stanceDistance:both?.38:.3,arrange:true,extend},{from,bounds,worldBounds:{min:worldBounds.min.toArray(),max:worldBounds.max.toArray()},normal:V(grip.normal).applyMatrix3(new Matrix3().getNormalMatrix(objectMatrix)).normalize().toArray(),bodyMatrixOffset:new Matrix4().multiplyMatrices(a.root.matrixWorld.clone().invert(),a.actor.bodyFrame().matrix).toArray()});
  for(const n of result.project.nodes)for(const c of n.actionClips||[])if(c.interactionId===result.id)c.interactionName=kit.name;
  return {...result,kit};
 }finally{w.seek(previous);}
}
