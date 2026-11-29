import {Matrix4,Vector3,Quaternion,Euler,Matrix3} from 'three';
import {sceneMatrix} from './chair-sequence.mjs';
// Group/ungroup keeps world motion. Rebase authored world source frames too.
export function rebaseContactParents(before,after){
 const previous=new Map(before.nodes.map(n=>[n.id,n]));
 for(const n of after.nodes){const old=previous.get(n.id);if(!old||old.parent===n.parent)continue;
  for(const c of n.interactions||[]){const current=sceneMatrix(before,old.parent,c.start),delta=current.multiply(new Matrix4().fromArray(c.fromFrame||new Matrix4().toArray()).invert()),source=new Matrix4().compose(new Vector3(...c.from.position),new Quaternion().setFromEuler(new Euler(...c.from.rotation)),new Vector3(...c.from.scale)).premultiply(delta),position=new Vector3(),rotation=new Quaternion(),scale=new Vector3();source.decompose(position,rotation,scale);c.from={position:position.toArray(),rotation:new Euler().setFromQuaternion(rotation).toArray().slice(0,3),scale:scale.toArray()};c.delta=new Vector3(...c.delta).applyMatrix3(new Matrix3().setFromMatrix4(delta)).toArray();if(c.finalGrip)c.finalGrip=new Vector3(...c.finalGrip).applyMatrix4(delta).toArray();c.fromFrame=sceneMatrix(after,n.parent,c.start).toArray();}
 }
}
