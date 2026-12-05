import {Vector3,Triangle,Box3,Matrix4} from 'three';
const topology=new WeakMap(),handIndices=new WeakMap(),posedSurfaces=new WeakMap();
const axes=['X','Y','Z'];
function layout(node){return node.triangles?{ids:node.triangles.map(t=>t.id)}:{left:layout(node.left),right:layout(node.right)};}
// Skin topology never changes during a reach. Refit a fixed tree instead of
// sorting thousands of deformed triangles again for every sampled pose.
function refit(node,triangles){
 const out=node.ids?{triangles:node.ids.map(i=>triangles[i])}:{left:refit(node.left,triangles),right:refit(node.right,triangles)},children=out.triangles||[out.left,out.right];
 for(const axis of axes){out['min'+axis]=Infinity;out['max'+axis]=-Infinity;for(const t of children){out['min'+axis]=Math.min(out['min'+axis],t['min'+axis]);out['max'+axis]=Math.max(out['max'+axis],t['max'+axis]);}}return out;
}
function tree(triangles){
 const node={minX:Infinity,minY:Infinity,minZ:Infinity,maxX:-Infinity,maxY:-Infinity,maxZ:-Infinity};for(const t of triangles)for(const axis of ['X','Y','Z']){node['min'+axis]=Math.min(node['min'+axis],t['min'+axis]);node['max'+axis]=Math.max(node['max'+axis],t['max'+axis]);}
 if(triangles.length<=24){node.triangles=triangles;return node;}const axis=['X','Y','Z'].sort((a,b)=>(node['max'+b]-node['min'+b])-(node['max'+a]-node['min'+a]))[0],sorted=[...triangles].sort((a,b)=>(a['min'+axis]+a['max'+axis])-(b['min'+axis]+b['max'+axis])),middle=sorted.length>>1;node.left=tree(sorted.slice(0,middle));node.right=tree(sorted.slice(middle));return node;
}
function boxDistance(node,p){const x=Math.max(0,node.minX-p.x,p.x-node.maxX),y=Math.max(0,node.minY-p.y,p.y-node.maxY),z=Math.max(0,node.minZ-p.z,p.z-node.maxZ);return x*x+y*y+z*z;}
function nearestSurface(node,p,result,triangle,closest){
 if(boxDistance(node,p)>=result.distance*result.distance)return;
 if(node.triangles){for(const t of node.triangles){if(boxDistance(t,p)>=result.distance*result.distance)continue;triangle.set(t.a,t.b,t.c).closestPointToPoint(p,closest);const d=p.distanceTo(closest);if(d<result.distance){result.distance=d;result.point.copy(closest);}}return;}
 const a=boxDistance(node.left,p),b=boxDistance(node.right,p);nearestSurface(a<b?node.left:node.right,p,result,triangle,closest);nearestSurface(a<b?node.right:node.left,p,result,triangle,closest);
}
function rayIntersections(node,p,zs){
 if(p.x<node.minX||p.x>node.maxX||p.y<node.minY||p.y>node.maxY||node.maxZ<p.z-.0015)return false;
 if(!node.triangles)return rayIntersections(node.left,p,zs)||rayIntersections(node.right,p,zs);
 for(const t of node.triangles){if(p.x<t.minX||p.x>t.maxX||p.y<t.minY||p.y>t.maxY)continue;const {a,b,c}=t,den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<1e-12)continue;const u=((b.y-c.y)*(p.x-c.x)+(c.x-b.x)*(p.y-c.y))/den,v=((c.y-a.y)*(p.x-c.x)+(a.x-c.x)*(p.y-c.y))/den;if(u<0||v<0||u+v>1)continue;const z=u*a.z+v*b.z+(1-u-v)*c.z;if(Math.abs(z-p.z)<.0015)return true;if(z>p.z&&!zs.some(s=>Math.abs(s-z)<1e-6))zs.push(z);}return false;
}
// Closed body/garment slices, excluding both arms so a hand never collides
// with its own skin. Hair is not a closed volume and is a placement surface only.
export function bodyContactCollider(entry,{fresh=false}={}){
 entry.root.updateWorldMatrix(true,true);const inverse=entry.root.matrixWorld.clone().invert(),parts=[],v=new Vector3();
 entry.root.traverseVisible(mesh=>{
  if(!mesh.isSkinnedMesh||!/^Body|^Outfit|Shoes|Hair/.test(mesh.name))return;
  const g=mesh.geometry;let indices=topology.get(mesh);
  if(!indices){const s=g.attributes.skinIndex,w=g.attributes.skinWeight,arm=i=>{let sum=0;for(let j=0;j<4;j++)if(/arm|wrist|finger|metacarpal/.test(mesh.skeleton.bones[s.getComponent(i,j)]?.name||''))sum+=w.getComponent(i,j);return sum>.15;};indices=[];for(let i=0;i<(g.index?g.index.count:g.attributes.position.count);i+=3){const ids=[0,1,2].map(j=>g.index?g.index.getX(i+j):i+j);if(!ids.some(arm))indices.push(ids);}topology.set(mesh,indices);}
  mesh.skeleton.update();indices.used??=[...new Set(indices.flat())];
  if(!indices.dependencies){const s=g.attributes.skinIndex,w=g.attributes.skinWeight;indices.dependencies=new Map(indices.used.map(i=>[i,[0,1,2,3].filter(j=>w.getComponent(i,j)>0).map(j=>s.getComponent(i,j))]));indices.bones=[...new Set([...indices.dependencies.values()].flat())];}
  // CPU getVertexPosition uses double-precision bone matrices, not the
  // Float32 GPU palette. Compare the same precision to avoid stale subpixel
  // geometry after very small joint edits.
  const matrices=new Float64Array(mesh.skeleton.bones.length*16),boneMatrix=new Matrix4();for(const b of indices.bones)boneMatrix.multiplyMatrices(mesh.skeleton.bones[b].matrixWorld,mesh.skeleton.boneInverses[b]).toArray(matrices,b*16);
  const space=[...inverse.elements,...mesh.matrixWorld.elements,...mesh.bindMatrix.elements,...mesh.bindMatrixInverse.elements,...(mesh.morphTargetInfluences||[]),g.attributes.position.version].join(','),previous=posedSurfaces.get(mesh),reuse=!fresh&&previous?.space===space&&previous.geometry===g,changed=new Set();
  for(const b of indices.bones)if(!reuse||Array.from({length:16},(_,j)=>matrices[b*16+j]).some((n,j)=>n!==previous.matrices[b*16+j]))changed.add(b);
  if(reuse&&!changed.size){parts.push(previous.part);return;}
  // Keep old vertices immutable: an earlier fitting query may still own its
  // collider. Only vertices influenced by changed bones need skinning again.
  const vertices=[];for(const i of indices.used)vertices[i]=reuse&&!indices.dependencies.get(i).some(b=>changed.has(b))?previous.vertices[i]:mesh.getVertexPosition(i,v).clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(inverse);
  const triangles=indices.map((ids,id)=>{const [a,b,c]=ids.map(i=>vertices[i]),old=reuse?previous.part.triangles[id]:null;if(old&&old.a===a&&old.b===b&&old.c===c)return old;return {id,a,b,c,minX:Math.min(a.x,b.x,c.x),maxX:Math.max(a.x,b.x,c.x),minY:Math.min(a.y,b.y,c.y),maxY:Math.max(a.y,b.y,c.y),minZ:Math.min(a.z,b.z,c.z),maxZ:Math.max(a.z,b.z,c.z)};});
  if(triangles.length){const root=indices.layout?refit(indices.layout,triangles):tree(triangles);indices.layout??=layout(root);const box=new Box3(new Vector3(root.minX,root.minY,root.minZ),new Vector3(root.maxX,root.maxY,root.maxZ)),part={box,triangles,tree:root,open:/Hair/.test(mesh.name)};parts.push(part);posedSurfaces.set(mesh,{space,geometry:g,matrices:matrices.slice(),vertices,part});}
 });return {inverse,matrix:entry.root.matrixWorld.clone(),parts,scale:entry.root.getWorldScale(new Vector3()).x};
}
export function bodyContactPenetration(collider,samples){
 let depth=0,hits=0,escape=[0,0,0];const p=new Vector3(),closest=new Vector3(),triangle=new Triangle();
 for(const sample of samples){p.fromArray(sample).applyMatrix4(collider.inverse);for(const part of collider.parts){if(part.open||!part.box.containsPoint(p))continue;const zs=[];if(rayIntersections(part.tree,p,zs)||zs.length%2===0)continue;const nearest={distance:Infinity,point:new Vector3()};nearestSurface(part.tree,p,nearest,triangle,closest);hits++;if(nearest.distance*collider.scale>depth){depth=nearest.distance*collider.scale;escape=nearest.point.clone().sub(p).transformDirection(collider.matrix).multiplyScalar(depth+.003).toArray();}}}return {depth,hits,escape};
}
export function bodyContactDistance(collider,samples){
 const nearest={distance:Infinity,point:new Vector3()},p=new Vector3(),closest=new Vector3(),triangle=new Triangle();for(const sample of samples){p.fromArray(sample).applyMatrix4(collider.inverse);for(const part of collider.parts)nearestSurface(part.tree,p,nearest,triangle,closest);}return nearest.distance*collider.scale;
}
export function bodyContactArmPenetration(collider,points){
 const s=new Vector3(...points.shoulder),e=new Vector3(...points.elbow),w=new Vector3(...points.wrist),samples=[];
 for(const t of [.6,.8,1])samples.push(s.clone().lerp(e,t).toArray());
 for(let i=1;i<=8;i++)samples.push(e.clone().lerp(w,i/8).toArray());
 return bodyContactPenetration(collider,samples).depth;
}
export function bodyContactHandSamples(entry,hand,part='all'){
 const side=hand==='left'?'L':'R',points=[],v=new Vector3();entry.root.updateWorldMatrix(true,true);
 entry.root.traverseVisible(mesh=>{
  if(!mesh.isSkinnedMesh||!/^Body/.test(mesh.name))return;let bySide=handIndices.get(mesh);if(!bySide){bySide=new Map();handIndices.set(mesh,bySide);}let ids=bySide.get(side);
  if(!ids){const g=mesh.geometry,s=g.attributes.skinIndex,w=g.attributes.skinWeight,groups=new Map();for(let i=0;i<g.attributes.position.count;i++){let weight=0,owner='',best=0;for(let j=0;j<4;j++){const n=mesh.skeleton.bones[s.getComponent(i,j)]?.name||'',amount=w.getComponent(i,j);if(/^(wrist|metacarpal|finger)/.test(n)&&n.endsWith('_'+side)){weight+=amount;if(amount>best){owner=n;best=amount;}}}if(weight>.7){if(!groups.has(owner))groups.set(owner,[]);groups.get(owner).push(i);}}
   const chosen=new Set();for(const group of groups.values()){const stride=Math.max(1,Math.floor(group.length/8));for(let k=0;k<group.length;k+=stride)chosen.add(group[k]);}for(const group of groups.values())for(const axis of ['getX','getY','getZ']){let min=group[0],max=min;for(const i of group){if(g.attributes.position[axis](i)<g.attributes.position[axis](min))min=i;if(g.attributes.position[axis](i)>g.attributes.position[axis](max))max=i;}chosen.add(min);chosen.add(max);}ids=[...chosen];bySide.set(side,ids);
  }
  if(part==='palm'){let palm=bySide.get(side+':palm');if(!palm){palm=[];const s=mesh.geometry.attributes.skinIndex,w=mesh.geometry.attributes.skinWeight;for(let i=0;i<mesh.geometry.attributes.position.count;i++){let amount=0;for(let j=0;j<4;j++){const n=mesh.skeleton.bones[s.getComponent(i,j)]?.name||'';if(/^(wrist|metacarpal)/.test(n)&&n.endsWith('_'+side))amount+=w.getComponent(i,j);}if(amount>.65)palm.push(i);}bySide.set(side+':palm',palm);}ids=palm;}
  mesh.skeleton.update();for(const i of ids){if(part!=='all'){const s=mesh.geometry.attributes.skinIndex,w=mesh.geometry.attributes.skinWeight;let amount=0;for(let j=0;j<4;j++){const n=mesh.skeleton.bones[s.getComponent(i,j)]?.name||'';if((part==='index'?/^finger2-3_/.test(n):/^(wrist|metacarpal)/.test(n))&&n.endsWith('_'+side))amount+=w.getComponent(i,j);}if(amount<.65)continue;}points.push(mesh.getVertexPosition(i,v).clone().applyMatrix4(mesh.matrixWorld).toArray());}
 });if(part==='palm'||part==='all')points.push(entry.actor.bodyContactPoint(hand,'palm').toArray());return points;
}
