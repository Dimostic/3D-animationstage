import {poseLayerSettings,validatePoseLayer,validatePoseStrength,poseRegion} from './pose-layer-settings.mjs';
import {Quaternion,Euler} from 'three';
const finite=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
const vector=(v,a,b)=>Array.isArray(v)&&v.length===3&&v.every(x=>finite(x,a,b));
export const emptyGrip=()=>({offset:[0,0,0],rotation:[0,0,0],fingers:Array.from({length:5},()=>[0,0,0])});
export function validateGrip(a){
 if(!a||!vector(a.offset,-.1,.1)||!vector(a.rotation,-Math.PI/2,Math.PI/2)||!Array.isArray(a.fingers)||a.fingers.length!==5||a.fingers.some(v=>!vector(v,-Math.PI/3,Math.PI/3)))throw Error('Grip corrections need offsets within 10 cm, rotation within 90 degrees and finger adjustments within 60 degrees');
}
export const editableBone=name=>/^(head|neck|spine0[1-5]|clavicle_[LR]|shoulder01_[LR]|upperarm0[12]_[LR]|lowerarm0[12]_[LR]|wrist_[LR]|upperleg0[12]_[LR]|lowerleg0[12]_[LR]|foot_[LR]|toe[0-9-]*_[LR]|finger[1-5]-[1-3]_[LR])$/.test(name);
export const poseJointLimit=name=>/^(upperarm|lowerarm|wrist|upperleg|lowerleg|foot)/.test(name)?Math.PI:Math.PI/2;
export function validateJoints(joints){
 if(!joints||typeof joints!=='object'||Array.isArray(joints)||Object.keys(joints).length>90||Object.entries(joints).some(([bone,r])=>!editableBone(bone)||!vector(r,-poseJointLimit(bone),poseJointLimit(bone))))throw Error('Pose corrections need supported joints, limb rotations within 180 degrees and other rotations within 90 degrees');
}
export function validatePoseData(p){
 for(const n of p.nodes)validatePoseLayer(n);
 for(const n of p.nodes)if(n.poseKeys!==undefined){if(n.kind!=='character'||!Array.isArray(n.poseKeys)||n.poseKeys.length>1000)throw Error('Pose keys belong to characters (maximum 1000)');let previous=-1;for(const k of n.poseKeys){if(!finite(k.time,0,p.duration)||k.time<=previous)throw Error('Pose key times must be ordered and unique inside the scene');validateJoints(k.joints);if(k.easing!==undefined&&!['smooth','linear'].includes(k.easing))throw Error('Pose interpolation must be smooth or linear');if(k.strength!==undefined)validatePoseStrength(k.strength);previous=k.time;}}
 for(const [field,validate]of [['gripPresets',validateGrip],['posePresets',validateJoints]])if(p[field]!==undefined){if(!Array.isArray(p[field])||p[field].length>100)throw Error('Use at most 100 saved '+field);const names=new Set();for(const preset of p[field]){if(!preset||typeof preset.name!=='string'||!preset.name.trim()||preset.name.length>80||names.has(preset.name))throw Error('Saved corrections need unique names (up to 80 characters)');names.add(preset.name);validate(preset.value);}}
}
// Additive local rotations are evaluated AFTER generated actions and contact IK.
// Each key is a complete correction snapshot; absent joints mean neutral.
export function samplePose(keys,time,{strengths=false}={}){
 if(!keys?.length||time<keys[0].time)return {};
 const left=keys.findLast(k=>k.time<=time),right=keys.find(k=>k.time>time);if(!right)return strengths?weightPose(left.joints,left.strength??1):structuredClone(left.joints);
 const u=(time-left.time)/(right.time-left.time),t=left.easing==='linear'?u:u*u*(3-2*u),out={};
 for(const bone of new Set([...Object.keys(left.joints),...Object.keys(right.joints)])){
  const a=new Quaternion().setFromEuler(new Euler(...(left.joints[bone]||[0,0,0]))),b=new Quaternion().setFromEuler(new Euler(...(right.joints[bone]||[0,0,0])));
  if(strengths&&(left.strength??1)!==1)a.copy(new Quaternion().slerp(a,left.strength));if(strengths&&(right.strength??1)!==1)b.copy(new Quaternion().slerp(b,right.strength));const q=a.slerp(b,t);
  out[bone]=new Euler().setFromQuaternion(q).toArray().slice(0,3);
 }return out;
}
// Raw joint editing keeps the authored angles; playback weights snapshots first,
// then interpolates them and applies character/body-part influence.
export function weightPose(joints,strength){if(strength===1)return structuredClone(joints);const out={};for(const [name,r]of Object.entries(joints)){const q=new Quaternion().slerp(new Quaternion().setFromEuler(new Euler(...r)),strength);out[name]=new Euler().setFromQuaternion(q).toArray().slice(0,3);}return out;}
export function sampleWeightedPose(node,time,settings=node.poseLayer){if(!node.poseKeys?.length)return {};const s=poseLayerSettings(settings);if(!s.enabled||s.strength===0)return {};const joints=samplePose(node.poseKeys,time,{strengths:true}),out={};for(const [name,r]of Object.entries(joints)){const weight=s.strength*s.regions[poseRegion(name)];if(weight===0)continue;out[name]=weight===1?r:weightPose({[name]:r},weight)[name];}return out;}
export function resetPoseCorrections(w){for(const e of w.entries.values())if(e.poseBase){for(const [bone,q]of e.poseBase)bone.quaternion.copy(q);e.poseBase=null;}}
export function applyPoseCorrections(w){
 for(const e of w.entries.values())if(e.actor){e.poseBase=new Map();const draft=w.poseDraft?.actorId===e.node.id?w.poseDraft.joints:null,joints=draft||sampleWeightedPose(e.node,w.time,w.poseLayerDraft?.actorId===e.node.id?w.poseLayerDraft.settings:e.node.poseLayer);for(const [name,r]of Object.entries(joints)){const bone=e.actor.bone(name);if(bone){e.poseBase.set(bone,bone.quaternion.clone());bone.quaternion.multiply(new Quaternion().setFromEuler(new Euler(...r)));}}e.root.updateWorldMatrix(true,true);}
}
