import {Box3,Vector3,Matrix4,Mesh} from 'three';
import {bodyParts} from './solidity.mjs';
const cache=new WeakMap(),point=new Vector3();
function region(name){name=(name||'').toLowerCase();if(/head|eye|neck|jaw|tongue/.test(name))return 'head';const side=/_l(?:\b|$)/.test(name)?'left':/_r(?:\b|$)/.test(name)?'right':null;if(side&&/arm|wrist|finger|metacarpal|clavicle|scapula/.test(name))return side+'Arm';if(side&&/leg|pelvis|foot|toe/.test(name))return side+'Leg';return 'torso';}
function prepared(mesh){const signature=(mesh.morphTargetInfluences||[]).join(','),old=cache.get(mesh);if(old?.signature===signature)return old;
    const groups=new Map(),position=mesh.geometry.attributes.position,index=mesh.geometry.attributes.skinIndex,weight=mesh.geometry.attributes.skinWeight;
    if(!index||!weight)return {signature,groups};
    const value=(a,i,j)=>a.getComponent(i,j);
    for(let i=0;i<position.count;i++){
        let dominant=0;for(let j=1;j<4;j++)if(value(weight,i,j)>value(weight,i,dominant))dominant=j;
        const part=region(mesh.skeleton.bones[value(index,i,dominant)]?.name);if(!groups.has(part))groups.set(part,new Map());const boxes=groups.get(part);
        Mesh.prototype.getVertexPosition.call(mesh,i,point);point.applyMatrix4(mesh.bindMatrix);
        for(let j=0;j<4;j++){if(value(weight,i,j)<=0)continue;const bone=value(index,i,j),inverse=mesh.skeleton.boneInverses[bone];if(!inverse)continue;if(!boxes.has(bone))boxes.set(bone,new Box3());boxes.get(bone).expandByPoint(point.clone().applyMatrix4(inverse));}
    }
    const result={signature,groups};cache.set(mesh,result);return result;
}
export function characterBounds(entry){
    const result=new Map(bodyParts.map(part=>[part,new Box3()]));entry.root.updateWorldMatrix(true,false);entry.root.updateMatrixWorld(true);
    entry.root.traverse(mesh=>{if(!mesh.isMesh)return;for(let o=mesh;o;o=o.parent)if(!o.visible)return;
        if(mesh.isSkinnedMesh){const data=prepared(mesh),prefix=new Matrix4().multiplyMatrices(mesh.matrixWorld,mesh.bindMatrixInverse);for(const [part,boxes]of data.groups)for(const [index,box]of boxes){const bone=mesh.skeleton.bones[index];if(bone)result.get(part).union(box.clone().applyMatrix4(prefix.clone().multiply(bone.matrixWorld)));}}
        else{if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();let bone=mesh.parent;while(bone&&!bone.isBone)bone=bone.parent;result.get(region(bone?.name)).union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));}
    });
    return [...result].filter(([,box])=>!box.isEmpty()).map(([part,box])=>({part,box:box.expandByScalar(.003)}));
}
export function skinnedBounds(mesh){
    const box=new Box3(),prefix=new Matrix4().multiplyMatrices(mesh.matrixWorld,mesh.bindMatrixInverse);
    for(const boxes of prepared(mesh).groups.values())for(const [index,bounds]of boxes){const bone=mesh.skeleton.bones[index];if(bone)box.union(bounds.clone().applyMatrix4(prefix.clone().multiply(bone.matrixWorld)));}
    return box.expandByScalar(.003);
}

// Opt-in contact bounds: measure the posed skin rather than bone influence envelopes.
const contactCache=new WeakMap();
const handPartitionCache=new WeakMap();
function handPartitions(mesh,regionFor){
 const signature=(mesh.morphTargetInfluences||[]).join(','),cached=handPartitionCache.get(mesh);if(cached?.signature===signature)return cached.parts;
 const index=mesh.geometry.attributes.skinIndex,weight=mesh.geometry.attributes.skinWeight,planes=new Map(),parts=[];
 for(const side of ['L','R']){const wrist=mesh.skeleton.bones.findIndex(b=>b.name==='wrist_'+side),middle=mesh.skeleton.bones.findIndex(b=>b.name==='finger3-1_'+side);if(wrist<0||middle<0)continue;const inverse=mesh.skeleton.boneInverses[wrist],axis=new Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[middle].clone().invert()).applyMatrix4(inverse).normalize();planes.set(side,{inverse,axis});}
 for(let i=0;i<mesh.geometry.attributes.position.count;i++){let dominant=0;for(let j=1;j<4;j++)if(weight.getComponent(i,j)>weight.getComponent(i,dominant))dominant=j;const name=mesh.skeleton.bones[index.getComponent(i,dominant)]?.name||'';let part=regionFor(name);
  // The wrist seam shares lower-arm skin weights. Classify its distal skin by
  // the anatomical wrist plane, so palm contact does not exempt the forearm.
  if(/lowerarm/i.test(name)){const side=/_L$/.test(name)?'L':'R',plane=planes.get(side);if(plane){const bind=Mesh.prototype.getVertexPosition.call(mesh,i,new Vector3()).applyMatrix4(mesh.bindMatrix).applyMatrix4(plane.inverse);if(bind.dot(plane.axis)>=0)part=side==='L'?'leftHand':'rightHand';}}
  parts.push(part);
 }
 handPartitionCache.set(mesh,{signature,parts});return parts;
}

export function contactBounds(entry,{hands=false}={}){
    const regions=hands?[...bodyParts,'leftHand','rightHand','leftFoot','rightFoot']:bodyParts,result=new Map(regions.map(part=>[part,new Box3()])),fine=[];
    const contactRegion=name=>{const base=region(name);if(hands&&/wrist|finger|metacarpal/i.test(name))return base.startsWith('left')?'leftHand':'rightHand';if(hands&&/foot|toe/i.test(name))return base.startsWith('left')?'leftFoot':'rightFoot';return base;};
    entry.root.updateWorldMatrix(true,false);entry.root.updateMatrixWorld(true);
    entry.root.traverse(mesh=>{if(!mesh.isMesh)return;for(let o=mesh;o;o=o.parent)if(!o.visible)return;
        if(mesh.isSkinnedMesh){
            const signature=mesh.skeleton.bones.map(b=>new Matrix4().multiplyMatrices(mesh.bindMatrixInverse,b.matrixWorld).elements.map(v=>Math.round(v*1e8)).join(',')).join(';')+'|'+(mesh.morphTargetInfluences||[]).join(',')+'|'+hands;
            let data=contactCache.get(mesh);
            if(data?.signature!==signature){mesh.skeleton.update();const boxes=new Map(regions.map(part=>[part,new Box3()])),cells=new Map(),indices=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight,parts=hands?handPartitions(mesh,contactRegion):null;
                for(let i=0;i<mesh.geometry.attributes.position.count;i++){let dominant=0;for(let j=1;j<4;j++)if(weights.getComponent(i,j)>weights.getComponent(i,dominant))dominant=j;const part=parts?parts[i]:contactRegion(mesh.skeleton.bones[indices.getComponent(i,dominant)]?.name);mesh.getVertexPosition(i,point);boxes.get(part).expandByPoint(point);
                    if(hands){const x=Math.floor(point.x/.6),y=Math.floor(point.y/.6),key=part+':'+indices.getComponent(i,dominant)+':'+x+':'+y;if(!cells.has(key))cells.set(key,{part,x,y,box:new Box3()});cells.get(key).box.expandByPoint(point);}
                }
                // Solid slices follow the posed skin rather than filling the air between
                // raised arms and the torso. XY cells retain front-to-back thickness.
                for(const cell of cells.values()){cell.box.min.x=Math.max(cell.x*.6,cell.box.min.x-.06);cell.box.max.x=Math.min((cell.x+1)*.6,cell.box.max.x+.06);cell.box.min.y=Math.max(cell.y*.6,cell.box.min.y-.06);cell.box.max.y=Math.min((cell.y+1)*.6,cell.box.max.y+.06);}
                data={signature,boxes,cells};contactCache.set(mesh,data);
            }
            for(const [part,box]of data.boxes)if(!box.isEmpty())result.get(part).union(box.clone().applyMatrix4(mesh.matrixWorld));
            if(hands)for(const cell of data.cells.values())fine.push({part:cell.part,box:cell.box.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.002)});
        }else{if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();let bone=mesh.parent;while(bone&&!bone.isBone)bone=bone.parent;const part=contactRegion(bone?.name),box=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);result.get(part).union(box);if(hands)fine.push({part,box:box.expandByScalar(.001)});}
    });return hands?fine:[...result].filter(([,box])=>!box.isEmpty()).map(([part,box])=>({part,box:box.expandByScalar(.001)}));
}
