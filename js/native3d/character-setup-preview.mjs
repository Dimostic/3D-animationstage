import {AnimationClip,QuaternionKeyframeTrack,Quaternion,Vector3,Box3} from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {validateCharacterProfile} from './character-profile.mjs';
export function characterFit(root,fit,cache){
 // An optional cache is valid only for the wizard's unanimated, private rest root.
 // Uniform positive scale and translation cannot change which vertices bound it.
 let box;
 if(cache?.yaw===fit.yaw&&cache.bounds)box=cache.bounds.clone();
 else{
  root.position.set(0,0,0);root.rotation.set(0,fit.yaw,0);root.scale.setScalar(1);root.updateMatrixWorld(true);
  box=new Box3().setFromObject(root,true);
  if(box.isEmpty()||![...box.min,...box.max].every(Number.isFinite))throw Error('Character has no finite, measurable mesh');
  if(cache){cache.yaw=fit.yaw;cache.bounds=box.clone();}
 }
 box.min.multiplyScalar(fit.scale);box.max.multiplyScalar(fit.scale);
 const lift=fit.ground?-box.min.y:0;
 box.translate(new Vector3(0,lift,0));
 root.position.set(0,lift,0);root.rotation.set(0,fit.yaw,0);root.scale.setScalar(fit.scale);root.updateMatrixWorld(true);
 return {lift,bounds:box};
}
export function jointTest(root,profile,role,axis,degrees){
 validateCharacterProfile(profile);if(!['x','y','z'].includes(axis)||!Number.isFinite(degrees)||Math.abs(degrees)>45)throw Error('Joint tests use local X/Y/Z and at most 45 degrees');
 const index=profile.roles[role],bones=[];root.traverse(o=>{if(o.isBone)bones.push(o);});if(index==null||!bones[index])throw Error('Map the test role to a bone first');const bone=bones[index],q=bone.quaternion.clone(),turn=new Quaternion().setFromAxisAngle(new Vector3(...['x','y','z'].map(a=>a===axis?1:0)),degrees*Math.PI/180),moved=q.clone().multiply(turn);
 return new AnimationClip('Setup joint test: '+role,3,[new QuaternionKeyframeTrack(bone.uuid+'.quaternion',[0,.6,1.4,2.2,3],[...q,...q,...moved,...q,...q])]);
}
export async function exportCharacterCheck(root,profile,test){
 // This root belongs to a separately loaded, unanimated entry, never the live scene.
 root.position.set(0,0,0);root.rotation.set(0,0,0);root.scale.set(1,1,1);root.updateMatrixWorld(true);
 const animations=test?[jointTest(root,profile,test.role,test.axis,test.degrees)]:[];
 return new GLTFExporter().parseAsync(root,{binary:true,animations});
}
