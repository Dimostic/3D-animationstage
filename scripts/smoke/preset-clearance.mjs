// Independent skin-space check: test forearm/wrist probes against deformed
// body/clothing triangles, excluding the arm's own skin. This is regression
// evidence for these poses, not a runtime collision/physics implementation.
export async function sampleArmClearance(page,id,names){
 return page.evaluate(({id,names})=>{
  const w=Native3D.world,e=w.entries.get(id),V=w.camera.position.clone(),meshes=[];
  e.root.traverse(m=>{
   if(!m.isSkinnedMesh||!m.visible||!/^Body|^Outfit/.test(m.name))return;
   const g=m.geometry,index=g.index,skin=g.attributes.skinIndex,weights=g.attributes.skinWeight;
   const arm=i=>{let sum=0;for(let j=0;j<4;j++)if(/arm|wrist|finger|metacarpal|clavicle|scapula/.test(m.skeleton.bones[skin.getComponent(i,j)]?.name||''))sum+=weights.getComponent(i,j);return sum>.25;};
   const tri=[];for(let i=0;i<(index?index.count:g.attributes.position.count);i+=3){const ids=[0,1,2].map(j=>index?index.getX(i+j):i+j);if(!ids.some(arm))tri.push(ids);}
   meshes.push({m,tri});
  });
  function inside(p,verts,tri){
   const zs=[];
   for(const [i,j,k]of tri){
    const a=verts[i],b=verts[j],c=verts[k],den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<1e-10)continue;
    const u=((b.y-c.y)*(p.x-c.x)+(c.x-b.x)*(p.y-c.y))/den,v=((c.y-a.y)*(p.x-c.x)+(a.x-c.x)*(p.y-c.y))/den;if(u<0||v<0||u+v>1)continue;
    const z=u*a.z+v*b.z+(1-u-v)*c.z;if(Math.abs(z-p.z)<.004)return false;if(z>p.z+.004&&!zs.some(t=>Math.abs(t-z)<1e-5))zs.push(z);
   }
   return zs.length%2===1;
  }
  const original=e.node.actionClips,time=w.time,hits=[];
  try{for(const name of names){
   if(name)e.node.actionClips=[{id:'clearance',name,start:0,duration:8}];
   for(const phase of [.05,.1,.15,.2,.25,.3,.5,.7,.75,.8,.85,.9,.95]){
    w.seek(phase*8);const probes=[];
    for(const side of ['L','R']){const a=e.actor.bone('lowerarm01_'+side).getWorldPosition(V.clone()),b=e.actor.bone('wrist_'+side).getWorldPosition(V.clone());for(const t of [.5,.75,1])probes.push({side,t,p:a.clone().lerp(b,t)});}
    for(const {m,tri}of meshes){const verts=Array.from({length:m.geometry.attributes.position.count},(_,i)=>m.getVertexPosition(i,V.clone()).applyMatrix4(m.matrixWorld));for(const probe of probes)if(probe.p.y<e.actor.socket('rightShoulder').point.y-.04&&inside(probe.p,verts,tri))hits.push({name,phase,mesh:m.name,side:probe.side,t:probe.t,point:probe.p.toArray()});}
   }
  }}finally{if(original===undefined)delete e.node.actionClips;else e.node.actionClips=original;w.seek(time);}
  return hits;
 },{id,names});
}
