import {AnimationClip,PropertyBinding,QuaternionKeyframeTrack} from 'three';
// The derived model has a lowered-arm default. Existing clips may omit some
// bones; retain those bones' original rest rotations within each existing clip.
export function preserveEmbeddedRest(root,clips,profile){
 const bones=[];root.traverse(b=>{if(b.isBone)bones.push(b);});
 if(bones.length!==profile.bones.length||bones.some((b,i)=>b.name!==profile.bones[i].name))throw Error('Original animation skeleton differs from its source profile');
 return clips.map(clip=>{
  if(!(clip.duration>0))return clip;
  const keyed=new Set();for(const track of clip.tracks){const binding=PropertyBinding.parseTrackName(track.name);if(binding.propertyName==='quaternion')keyed.add(PropertyBinding.findNode(root,binding.nodeName));}
  const extra=bones.flatMap((b,i)=>keyed.has(b)?[]:[new QuaternionKeyframeTrack(b.uuid+'.quaternion',[0,clip.duration],[...profile.bones[i].quaternion,...profile.bones[i].quaternion])]);
  return extra.length?new AnimationClip(clip.name,clip.duration,[...clip.tracks,...extra],clip.blendMode):clip;
 });
}
