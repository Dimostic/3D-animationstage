import {Vector3,Box3,Matrix4} from 'three';

// Landmarks follow the actual posed rig, rather than a generic face height.
export function bodyLandmarks(entry){
 const {actor,root}=entry,scale=root.getWorldScale(new Vector3()).x,rotation=actor.socket('face').rotation;
 const delta=v=>new Vector3(...v).multiplyScalar(scale).applyQuaternion(rotation),point=name=>actor.bone(name).getWorldPosition(new Vector3());
 const upper=point('oris05'),lower=point('oris01'),mouth=upper.clone().add(lower).multiplyScalar(.5),eyes=point('eye_L').add(point('eye_R')).multiplyScalar(.5),head=point('head');
 const earWidth=point('eye_L').distanceTo(point('eye_R'))*1.55;
 const ear=side=>head.clone().add(eyes.clone().lerp(mouth,.32).sub(head).projectOnVector(delta([0,1,0]).normalize())).add(delta([side*earWidth/scale,0,0]));
 return {mouth,chin:lower.clone().add(delta([0,-.027,.004])),leftEar:ear(1),rightEar:ear(-1),delta};
}
export function propContactPoint(entry,profile){
 entry.root.updateWorldMatrix(true,true);const inverse=entry.root.matrixWorld.clone().invert(),box=new Box3();
 entry.root.traverseVisible(mesh=>{if(!mesh.isMesh)return;if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();box.union(mesh.geometry.boundingBox.clone().applyMatrix4(new Matrix4().multiplyMatrices(inverse,mesh.matrixWorld)));});
 if(box.isEmpty())return entry.root.getWorldPosition(new Vector3());
 const p=box.getCenter(new Vector3()),tag=entry.node.contactTags?.find(t=>/mouth|rim|opening/i.test(t.name+' '+t.id));
 if(profile.startsWith('drink')){if(tag)p.fromArray(tag.position);else p.y=box.max.y;}
 if(profile.startsWith('write')||profile.startsWith('eat')){const tip=entry.node.contactTags?.find(t=>/tip|nib/i.test(t.name+' '+t.id));if(tip)p.fromArray(tip.position);else p.y=box.min.y;}
 return entry.root.localToWorld(p);
}
export const usesHeldHand=(profile,hand)=>['left','right'].includes(hand)&&(profile==='read'||['drink','eat','phone','write'].some(prefix=>profile.startsWith(prefix)&&profile.endsWith(hand)));

// The waist may be wider than the skeleton, especially with the second outfit.
export function hipSurface(entry,target,side){
 const inverse=entry.root.matrixWorld.clone().invert(),local=target.clone().applyMatrix4(inverse),vertex=new Vector3();let edge=-Infinity;
 entry.root.traverseVisible(mesh=>{if(!mesh.isMesh||!/^Body|^Outfit/.test(mesh.name))return;const matrix=new Matrix4().multiplyMatrices(inverse,mesh.matrixWorld);for(let i=0;i<mesh.geometry.attributes.position.count;i++){const index=mesh.geometry.attributes.skinIndex,weight=mesh.geometry.attributes.skinWeight;if(index&&weight){let slot=0;for(let j=1;j<4;j++)if(weight.getComponent(i,j)>weight.getComponent(i,slot))slot=j;if(/arm|wrist|finger|metacarpal/.test(mesh.skeleton.bones[index.getComponent(i,slot)]?.name||''))continue;}mesh.getVertexPosition(i,vertex).applyMatrix4(matrix);if(Math.abs(vertex.y-local.y)<.035&&Math.abs(vertex.z-local.z)<.06)edge=Math.max(edge,vertex.x*side);}});
 if(Number.isFinite(edge))local.x=side*(edge+.004);return entry.root.localToWorld(local);
}
