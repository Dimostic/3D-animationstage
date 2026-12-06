import {Box3,Vector3} from 'three';

// Read the loaded model, without changing its rig, materials or animation choice.
export function reviewModel(entry,asset,time){
 if(entry?.node.kind!=='model')throw Error('Select an imported GLB model');
 const bones=[],meshes=[],materials=new Set(),textures=new Set(),geometries=new Set(),skeletons=new Set(),morphs=[];
 entry.root.updateWorldMatrix(true,true);
 entry.root.traverse(o=>{
  if(o.isBone)bones.push(o);
  if(!o.isMesh)return;
  const g=o.geometry,instances=o.isInstancedMesh?o.count:1;geometries.add(g);
  meshes.push({name:o.name||'(unnamed mesh)',vertices:g.attributes.position?.count||0,triangles:Math.floor((g.index?.count||g.attributes.position?.count||0)/3)*instances,instances,skinned:!!o.isSkinnedMesh});
  if(o.isSkinnedMesh){skeletons.add(o.skeleton);}
  for(const m of [o.material].flat()){if(!m)continue;materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}
  const channels=Object.keys(o.morphTargetDictionary||{});if(channels.length)morphs.push({mesh:o.name||'(unnamed mesh)',channels});
 });
 const ids=new Map(bones.map((b,i)=>[b,i])),box=new Box3().setFromObject(entry.root,true),size=box.isEmpty()?null:box.getSize(new Vector3()).toArray(),attributes=new Set();
 for(const g of geometries){if(g.index)attributes.add(g.index);for(const a of Object.values(g.attributes))attributes.add(a);for(const list of Object.values(g.morphAttributes))for(const a of list)attributes.add(a);}
 // Shared attribute arrays count once; this is approximate storage, not total GPU memory.
 const arrays=new Set([...attributes].map(a=>a.isInterleavedBufferAttribute?a.data.array:a.array));
 const geometryBytes=[...arrays].reduce((sum,a)=>sum+(a?.byteLength||0),0),data=asset?.data||'',comma=data.indexOf(','),encoded=comma<0?0:data.length-comma-1,assetBytes=Math.max(0,Math.floor(encoded*3/4)-(data.endsWith('==')?2:data.endsWith('=')?1:0));
 return {format:'animationstage3d-model-review',version:1,name:entry.node.name,assetName:asset?.name||'',time,units:'metres',worldBounds:size?.every(Number.isFinite)?{min:box.min.toArray(),max:box.max.toArray(),size}:null,
  summary:{meshes:meshes.length,vertices:meshes.reduce((sum,m)=>sum+m.vertices*m.instances,0),triangles:meshes.reduce((sum,m)=>sum+m.triangles,0),materials:materials.size,textures:textures.size,skeletons:skeletons.size,bones:bones.length,skinnedMeshes:meshes.filter(m=>m.skinned).length,morphChannels:morphs.reduce((sum,m)=>sum+m.channels.length,0),clips:entry.clips.length,geometryBytes,assetBytes},
  meshes,bones:bones.map((b,i)=>({index:i,name:b.name||'(unnamed bone)',parent:ids.has(b.parent)?ids.get(b.parent):null})),morphs,
  clips:entry.clips.map((clip,index)=>({index,name:clip.name||'Clip '+(index+1),duration:clip.duration,tracks:clip.tracks.length})),
  capabilities:{embeddedClips:entry.clips.length>0,nativeCharacterPresets:false,automaticRetargeting:false,automaticLipSync:false},
  notes:['World-axis bounds describe the reviewed pose, including scene/parent transforms and hidden mesh parts; they are not fixed asset dimensions.','Vertices and triangles include mesh instances. Geometry bytes approximate array storage and exclude textures, renderer buffers and other runtime memory.','Imported clips use the model animation setting. Native character presets, body contacts and speech need a separately supported rig.','Morph names alone do not establish a speech/viseme mapping. No automatic humanoid retargeting or VR performance certification is provided.']};
}
