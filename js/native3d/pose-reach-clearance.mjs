import {Vector3} from 'three';
// A lightweight torso envelope built from this rig's posed body/clothing skin.
// It excludes arm skin so the selected limb cannot collide with itself. This is
// a reach-authoring guard, not a whole-scene collision or cloth simulation.
export function reachBodyEnvelope(entry){
 const bins=new Map(),v=new Vector3();entry.root.updateWorldMatrix(true,true);const inverse=entry.root.matrixWorld.clone().invert();
 entry.root.traverseVisible(mesh=>{
  if(!mesh.isSkinnedMesh||!/^Body|^Outfit/.test(mesh.name))return;
  const g=mesh.geometry,indices=g.attributes.skinIndex,weights=g.attributes.skinWeight;if(!indices||!weights)return;
  mesh.skeleton.update();for(let i=0;i<g.attributes.position.count;i++){
   let trunk=0,arm=0;for(let j=0;j<4;j++){const name=mesh.skeleton.bones[indices.getComponent(i,j)]?.name||'',weight=weights.getComponent(i,j);if(/spine|pelvis/.test(name))trunk+=weight;if(/arm|wrist|finger|metacarpal|clavicle|scapula/.test(name))arm+=weight;}
   if(trunk<.5||arm>.15)continue;mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);const key=Math.round(v.y/.025),b=bins.get(key)||{y:key*.025,minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity,count:0};b.minX=Math.min(b.minX,v.x);b.maxX=Math.max(b.maxX,v.x);b.minZ=Math.min(b.minZ,v.z);b.maxZ=Math.max(b.maxZ,v.z);b.count++;bins.set(key,b);
  }
 });
 const bands=[...bins.values()].filter(b=>b.count>5&&b.maxX-b.minX>.07&&b.maxZ-b.minZ>.04).sort((a,b)=>a.y-b.y);
 return {bands};
}
// Confirm close intentional body contacts against the skin, since a padded
// ellipse is deliberately conservative and otherwise rejects palms at a neck
// or abdomen. Arm-weighted triangles cannot collide with their own limb.
function skinInside(entry,context){
 if(!context.skin){const meshes=[],v=new Vector3();entry.root.traverseVisible(m=>{if(!m.isSkinnedMesh||!/^Body|^Outfit/.test(m.name))return;const g=m.geometry,s=g.attributes.skinIndex,w=g.attributes.skinWeight,tri=[];m.skeleton.update();const trunk=i=>{let body=0,arm=0;for(let j=0;j<4;j++){const n=m.skeleton.bones[s.getComponent(i,j)]?.name||'',weight=w.getComponent(i,j);if(/spine|pelvis|neck/.test(n))body+=weight;if(/arm|wrist|finger|metacarpal|clavicle|scapula/.test(n))arm+=weight;}return body>.5&&arm<.15;};for(let i=0;i<(g.index?g.index.count:g.attributes.position.count);i+=3){const ids=[0,1,2].map(j=>g.index?g.index.getX(i+j):i+j);if(ids.every(trunk))tri.push(ids);}meshes.push({tri,verts:Array.from({length:g.attributes.position.count},(_,i)=>m.getVertexPosition(i,v).clone().applyMatrix4(m.matrixWorld))});});context.skin=meshes;}
 return p=>context.skin.some(({tri,verts})=>{const zs=[];for(const [i,j,k]of tri){const a=verts[i],b=verts[j],c=verts[k],den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<1e-10)continue;const u=((b.y-c.y)*(p.x-c.x)+(c.x-b.x)*(p.y-c.y))/den,v=((c.y-a.y)*(p.x-c.x)+(a.x-c.x)*(p.y-c.y))/den;if(u<0||v<0||u+v>1)continue;const z=u*a.z+v*b.z+(1-u-v)*c.z;if(Math.abs(z-p.z)<.004)return false;if(z>p.z+.004&&!zs.some(t=>Math.abs(t-z)<1e-5))zs.push(z);}return zs.length%2===1;});
}
export function reachBodyPenalty(entry,envelope,points,contact=null){
 if(!envelope?.bands.length)return 0;const inverse=entry.root.matrixWorld.clone().invert(),a=new Vector3().fromArray(points.shoulder).applyMatrix4(inverse),b=new Vector3().fromArray(points.elbow).applyMatrix4(inverse),c=new Vector3().fromArray(points.wrist).applyMatrix4(inverse),probes=[];
 for(const t of [.6,.8,1])probes.push(a.clone().lerp(b,t));for(let i=1;i<=8;i++)probes.push(b.clone().lerp(c,i/8));
 let worst=0;for(const p of probes){if(contact?.outward){const world=p.clone().applyMatrix4(entry.root.matrixWorld),target=new Vector3().fromArray(points.hand);if(world.distanceTo(target)<.1&&world.sub(target).dot(contact.outward)>.008)continue;}const row=envelope.bands.reduce((best,b)=>Math.abs(b.y-p.y)<Math.abs(best.y-p.y)?b:best,envelope.bands[0]);if(Math.abs(row.y-p.y)>.035)continue;const x=(row.minX+row.maxX)/2,z=(row.minZ+row.maxZ)/2,rx=(row.maxX-row.minX)/2+.03,rz=(row.maxZ-row.minZ)/2+.03,r=Math.hypot((p.x-x)/rx,(p.z-z)/rz);worst=Math.max(worst,(1-r)*Math.min(rx,rz));}
 {const inside=skinInside(entry,envelope);if(!contact&&inside(new Vector3().fromArray(points.hand))||probes.some(p=>inside(p.clone().applyMatrix4(entry.root.matrixWorld))))return Math.max(.01,worst);if(contact)return 0;}
 return Math.max(0,worst);
}
