import {Vector3,Box3} from 'three';

// Cache head/hair geometry in head-bone space; placement follows the real posed
// head and scales with either rig instead of assuming one character's height.
export function headSignFrame(entry,side){
 const head=entry.actor.bone('head');
 if(!entry.handSignHeadBounds){
  const box=new Box3(),v=new Vector3(),points=[];entry.root.updateMatrixWorld(true);
  entry.root.traverseVisible(mesh=>{
   if(!mesh.isMesh||!mesh.geometry?.attributes.position)return;
   const skin=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight;
   for(let i=0;i<mesh.geometry.attributes.position.count;i++){
    let weight=0;if(mesh.isSkinnedMesh&&skin&&weights)for(let j=0;j<4;j++)if(/head|skull/.test(mesh.skeleton.bones[skin.getComponent(i,j)]?.name||''))weight+=weights.getComponent(i,j);
    if(weight<.6&&!/hair/i.test(mesh.name))continue;
    const p=head.worldToLocal(mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)).clone();box.expandByPoint(p);points.push(p);
   }
  });
  if(box.isEmpty())throw Error('Character head surface is unavailable');
  entry.handSignHeadBounds=box;
  entry.handSignHeadPoints=points;
 }
 const box=entry.handSignHeadBounds,size=box.getSize(new Vector3()),center=box.getCenter(new Vector3()),desired=new Vector3(center.x+side*size.x*.32,center.y+size.y*.40,center.z-size.z*.08);
 let nearest=null,distance=Infinity;for(const p of entry.handSignHeadPoints){const d=p.clone().sub(desired).divide(size).lengthSq();if(d<distance){distance=d;nearest=p;}}
 const outward=new Vector3(side*.65,.76,0).normalize(),point=head.localToWorld(nearest.clone().addScaledVector(outward,.035));
 const normal=outward.clone().negate().transformDirection(head.matrixWorld),direction=new Vector3(-side*.76,.65,-.15).transformDirection(head.matrixWorld);
 return {point,normal,direction};
}
export const headSignPoint=(entry,side)=>headSignFrame(entry,side).point;
