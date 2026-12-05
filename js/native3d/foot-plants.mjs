import {Vector3,Quaternion,Euler} from 'three';
import {solvePoseTarget} from './pose-targets.mjs';
import {sampleWeightedPose} from './pose-data.mjs';
const finite=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
export function validateFootPlants(p){
 for(const n of p.nodes)if(n.footPlants!==undefined){
  if(n.kind!=='character'||!Array.isArray(n.footPlants)||n.footPlants.length>200)throw Error('Foot plants belong to characters (maximum 200)');
  const ids=new Set();for(const c of n.footPlants){
   if(!c||typeof c.id!=='string'||!c.id||c.id.length>160||ids.has(c.id)||typeof c.enabled!=='boolean'||!finite(c.start,0,p.duration)||!finite(c.duration,.1,p.duration)||c.start+c.duration>p.duration+1e-6||!finite(c.blend,0,c.duration/2)||!c.feet||Array.isArray(c.feet)||!Object.keys(c.feet).length||Object.keys(c.feet).some(s=>!['left','right'].includes(s)))throw Error('Choose valid foot-plant timing, feet and blend inside the scene');
   ids.add(c.id);for(const a of Object.values(c.feet)){if(!a||!Array.isArray(a.position)||a.position.length!==3||!a.position.every(v=>finite(v,-10000,10000))||!Array.isArray(a.rotation)||a.rotation.length!==4||!a.rotation.every(v=>finite(v,-1,1))||Math.abs(a.rotation.reduce((s,v)=>s+v*v,0)-1)>1e-5)throw Error('Invalid foot-plant anchor');}
  }
  for(const side of ['left','right']){let end=-1;for(const c of n.footPlants.filter(c=>c.enabled&&c.feet[side]).sort((a,b)=>a.start-b.start)){if(c.start<end-1e-6)throw Error('Foot plants on the same foot cannot overlap');end=c.start+c.duration;}}
 }
}
export function captureFeet(entry,choice='both'){
 const scale=entry.root.getWorldScale(new Vector3());if(Math.max(scale.x,scale.y,scale.z)-Math.min(scale.x,scale.y,scale.z)>1e-5)throw Error('Use uniform character and parent scale before planting feet');
 entry.root.updateWorldMatrix(true,true);const parent=entry.root.parent,rotation=parent.getWorldQuaternion(new Quaternion()).invert(),feet={};
 for(const side of choice==='both'?['left','right']:[choice]){if(!['left','right'].includes(side))throw Error('Choose left, right or both feet');const bone=entry.actor.bone('foot_'+(side==='left'?'L':'R'));feet[side]={position:parent.worldToLocal(bone.getWorldPosition(new Vector3())).toArray(),rotation:rotation.clone().multiply(bone.getWorldQuaternion(new Quaternion())).normalize().toArray()};}return feet;
}
export function applyFootPlants(w){
 w.footPlantChecks=[];
 for(const e of w.entries.values())if(e.actor&&w.poseDraft?.actorId!==e.node.id){
  const settings=w.poseLayerDraft?.actorId===e.node.id?w.poseLayerDraft.settings:e.node.poseLayer;let joints=sampleWeightedPose(e.node,w.time,settings);
  for(const c of e.node.footPlants||[]){if(!c.enabled||w.time<c.start||w.time>=c.start+c.duration)continue;const ramp=c.blend?Math.min(1,(w.time-c.start)/c.blend,(c.start+c.duration-w.time)/c.blend):1,weight=ramp*ramp*(3-2*ramp);
   for(const [side,a]of Object.entries(c.feet)){
    const target=e.root.parent.localToWorld(new Vector3(...a.position)),rotation=e.root.parent.getWorldQuaternion(new Quaternion()).multiply(new Quaternion(...a.rotation));
    try{const result=solvePoseTarget(e,side+'-foot',target,joints,rotation);
     for(const name of ['upperleg01_','lowerleg01_','foot_'].map(n=>n+(side==='left'?'L':'R'))){const b=e.actor.bone(name),before=b.quaternion.clone(),base=before.clone().multiply(new Quaternion().setFromEuler(new Euler(...(joints[name]||[0,0,0]))).invert());e.poseBase??=new Map();if(!e.poseBase.has(b))e.poseBase.set(b,before);b.quaternion.slerp(base.multiply(new Quaternion().setFromEuler(new Euler(...result.joints[name]))),weight);}
     e.root.updateWorldMatrix(true,true);w.footPlantChecks.push({actorId:e.node.id,id:c.id,side,weight,error:e.actor.bone('foot_'+(side==='left'?'L':'R')).getWorldPosition(new Vector3()).distanceTo(target),limited:result.limited||result.unreachable});
    }catch(error){w.footPlantChecks.push({actorId:e.node.id,id:c.id,side,weight,error:Infinity,message:error.message});}
   }
  }
 }
}
// Anchors use the character parent's coordinates. Preserve them when changing
// that parent or copying a character; moving a parent moves its anchors too.
export function transformFootPlants(node,matrix){for(const c of node.footPlants||[])for(const a of Object.values(c.feet)){a.position=new Vector3(...a.position).applyMatrix4(matrix).toArray();a.rotation=new Quaternion().setFromRotationMatrix(matrix.clone().extractRotation(matrix)).multiply(new Quaternion(...a.rotation)).normalize().toArray();}}
