import {preserveEmbeddedRest} from './retarget-clips.mjs';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {bakeRetarget,retargetPresets,retargetCalibration} from './retarget.mjs';
import {makeObject} from './world.mjs';
import {createNode,createProject} from './project.mjs';
import {characterFit} from './character-setup-preview.mjs';
import {characterRoles} from './character-profile.mjs';
const dataURL=buffer=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('Could not embed the animation'));reader.readAsDataURL(new Blob([buffer],{type:'model/gltf-binary'}));});
export function mountRetarget({host,source,entry,getWorld,getNode,readProfile,change,valid,status,onSave,onBusy,readFit}){
 const panel=document.createElement('details');panel.id='retarget-controls';panel.innerHTML='<summary>Use basic animations</summary><p class="hint">Calibrate, preview, then explicitly add a baked animation. This first milestone supports an idle, an in-place walk cycle and a simple wave. Review mesh/clothing clearance before applying. Preview uses your reviewed size/facing/floor fit; to update scene placement too, tick Also apply scale/facing below.</p><details><summary>Rest pose &amp; joint calibration</summary><label>Source forward direction (degrees)<input data-rt-forward type="number" min="-180" max="180" step="any"></label><p class="hint">Default direction is inferred from the mapped left/right thighs. Adjust if motion faces the wrong way. The source must be upright (Y-up).</p><label>Joint roll correction<select data-rt-role></select></label><label>Roll correction (degrees)<input data-rt-roll type="number" min="-90" max="90" step="any" value="0"></label></details><label>Movement<select data-rt-preset></select></label><label>Start time (s)<input data-rt-start type="number" min="0" max="600" step="any" value="0"></label><label>Timeline duration (s)<input data-rt-duration type="number" min=".1" max="30" step="any" value="2"></label><div class="paired"><button type="button" data-rt-preview>Preview movement</button><button type="button" data-rt-apply>Add animation to timeline</button></div><output data-rt-report role="status"></output>';
 host.prepend(panel);const $=s=>panel.querySelector(s);let working=false,closed=false,popup=null;const rolls={...(source.calibration?.rolls||{})};
 const bones=[];entry.root.traverse(o=>{if(o.isBone)bones.push(o);});const p=role=>{const bone=bones[source.roles[role]];return bone?entry.root.worldToLocal(bone.getWorldPosition(entry.root.position.clone())):null;};entry.root.updateMatrixWorld(true);const left=p('leftUpperLeg'),right=p('rightUpperLeg'),side=left&&right?left.sub(right):null;
 $('[data-rt-forward]').value=(source.calibration?.forwardYaw??(side?Math.atan2(-side.z,side.x):0))*180/Math.PI;
 for(const role of characterRoles.filter(r=>/Arm|Hand|Shoulder/.test(r.id)))$('[data-rt-role]').add(new Option(role.label,role.id));
 for(const preset of retargetPresets)$('[data-rt-preset]').add(new Option(preset.name,preset.id));
 $('[data-rt-role]').onchange=()=>{$('[data-rt-roll]').value=(rolls[$('[data-rt-role]').value]||0)*180/Math.PI;};
 $('[data-rt-roll]').onchange=()=>{const input=$('[data-rt-roll]');if(input.value&&input.checkValidity())rolls[$('[data-rt-role]').value]=Number(input.value)*Math.PI/180;};
 $('[data-rt-preset]').onchange=()=>{$('[data-rt-duration]').value=retargetPresets.find(p=>p.id===$('[data-rt-preset]').value).duration;};
 function calibration(){const f=$('[data-rt-forward]'),r=$('[data-rt-roll]');if(!f.value||!f.checkValidity()||!r.value||!r.checkValidity())throw Error('Choose forward direction within 180 degrees and roll within 90 degrees');return {forwardYaw:Number(f.value)*Math.PI/180,rolls:{...rolls,[$('[data-rt-role]').value]:Number(r.value)*Math.PI/180}};}
 async function run(preview){
  if(working)return;let loaded;
  try{
   valid();const w=getWorld(),node=getNode();if(w.editLocked(node.id)||node.rest||node.attachment||node.handContact||node.interactions?.length)throw Error('Use an unlocked, independent model for retargeting');
   const profile={...readProfile(),version:2,calibration:calibration()},preset=retargetPresets.find(p=>p.id===$('[data-rt-preset]').value),start=Number($('[data-rt-start]').value),duration=Number($('[data-rt-duration]').value);
   const applyFit=!preview&&!!readFit?.();if(applyFit&&(node.parent||node.keys.length||w.project.collisionProtection||w.project.nodes.some(o=>o.rest?.targetId===node.id||o.interactions?.some(c=>c.destination?.targetId===node.id))))throw Error('For fitted placement, use an unparented model without transform keys/dependent contacts and turn Prevent Overlap off; otherwise add animation with the placement checkbox off');
   if(!preview&&(!profile.restReviewed||!profile.motionReviewed))throw Error('Review the rest pose and mapped joint chains, then tick both review checks before adding animation');
   if(!Number.isFinite(start)||!Number.isFinite(duration)||start<0||duration<.1||duration>30||start+duration>600)throw Error('Choose valid timing inside 0–600 seconds');
   if((node.modelClips||[]).some(c=>c.start<start+duration-1e-6&&c.start+c.duration>start+1e-6))throw Error('Choose a free interval on this model animation track');
   if(preview){popup=window.open('about:blank','retarget-'+crypto.randomUUID(),'width=1100,height=780');if(!popup)throw Error('Allow popups for movement preview');}
   working=true;onBusy(true);panel.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);$('[data-rt-report]').textContent='Baking movement and checking limb lengths / floor contact…';
   loaded=await makeObject(createNode('model',{asset:'model',clip:-1}),{model:w.project.assets[node.asset]});valid();
   // Appending must start from the original source rest pose, not the previous
   // derived GLB's lowered-arm default (which already includes roll corrections).
   const sourceBones=[];loaded.root.traverse(b=>{if(b.isBone)sourceBones.push(b);});if(sourceBones.length!==profile.bones.length||sourceBones.some((b,i)=>b.name!==profile.bones[i].name))throw Error('The loaded skeleton differs from the original source');for(const [i,b]of sourceBones.entries()){const rest=profile.bones[i];b.position.fromArray(rest.position);b.quaternion.fromArray(rest.quaternion);b.scale.fromArray(rest.scale);}loaded.root.updateMatrixWorld(true);
   const base='Stage3D '+preset.name;let index=1;while(loaded.clips.some(c=>c.name===base+' '+index))index++;const name=base+' '+index,result=bakeRetarget(loaded.root,profile,preset.id,{name,duration:preset.duration});
   // Save a neutral, lowered-arm default pose so adjacent motions do not return to a T-pose.
   const rig=retargetCalibration(loaded.root,profile);rig.pose('idle',0,2);
   const buffer=await new GLTFExporter().parseAsync(loaded.root,{binary:true,animations:[...preserveEmbeddedRest(loaded.root,loaded.clips,profile),result.clip]});valid();if(closed)throw Error('Setup closed');if(buffer.byteLength>32*1024*1024)throw Error('Baked model exceeds 32 MiB');
   const placement=applyFit?characterFit(loaded.root,profile.fit):null;
   const asset={name:'Animated '+w.project.assets[node.retargetSource||node.asset].name,type:'glb',data:await dataURL(buffer)},motion={id:crypto.randomUUID(),name:preset.name,animation:name,start,duration,range:[0,preset.duration]};valid();
   if(preview){
    if(popup.closed)throw Error('Preview was closed');const p=createProject(),fit=characterFit(loaded.root,profile.fit),size=Math.max(.5,...['x','y','z'].map(a=>fit.bounds.max[a]-fit.bounds.min[a])),target=['x','y','z'].map(a=>(fit.bounds.min[a]+fit.bounds.max[a])/2);p.duration=duration;p.assets.model=asset;p.nodes=[createNode('model',{asset:'model',clip:-1,modelClips:[{...motion,start:0}],position:[0,fit.lift,0],scale:[profile.fit.scale,profile.fit.scale,profile.fit.scale],rotation:[0,profile.fit.yaw,0]}),createNode('plane',{scale:[6,1,6]}),createNode('light',{position:[3,5,5]})];p.view={position:[target[0]+size,target[1]+size*.2,target[2]+size*2],target};p.camera={...p.view,fov:45};const event=new CustomEvent('preview-window-request',{detail:{project:p,popup,view:'editor',keepProjectView:true,label:'Retarget preview - not applied'},cancelable:true});document.dispatchEvent(event);if(event.defaultPrevented)throw Error('Could not open movement preview');popup=null;
   }else{
    await change(p=>{valid();const n=p.nodes.find(n=>n.id===node.id),assetId=crypto.randomUUID(),old=n.asset;p.assets[assetId]=asset;n.retargetSource??=old;p.assets[n.retargetSource].characterProfile=profile;n.asset=assetId;n.clip=-1;if(placement){n.scale=[profile.fit.scale,profile.fit.scale,profile.fit.scale];n.rotation=[0,profile.fit.yaw,0];n.position[1]=placement.lift;}n.modelClips=[...(n.modelClips||[]),motion].sort((a,b)=>a.start-b.start);p.duration=Math.max(p.duration,start+duration);if(old!==n.retargetSource&&!p.nodes.some(o=>o.asset===old||o.retargetSource===old))delete p.assets[old];});onSave();
   }
   $('[data-rt-report]').textContent='Checked '+result.report.samples+' samples. No bone stretching; '+(result.report.minSole===null?'ankle floor check':'sampled sole floor check')+' passed. '+(preview?'Preview opened; nothing applied.':'Added to the Model animation lane. Undo is available.');status($('[data-rt-report]').textContent);
  }catch(e){popup?.close();popup=null;if(!closed){$('[data-rt-report]').textContent=e.message;status(e.message,true);}}
  finally{loaded?.dispose();working=false;onBusy(false);if(!closed)panel.querySelectorAll('button,input,select').forEach(el=>el.disabled=false);}
 }
 $('[data-rt-preview]').onclick=()=>void run(true);$('[data-rt-apply]').onclick=()=>void run(false);
 return {calibration,fill(p){$('[data-rt-forward]').value=(p.calibration?.forwardYaw??Number($('[data-rt-forward]').value)*Math.PI/180)*180/Math.PI;for(const key of Object.keys(rolls))delete rolls[key];Object.assign(rolls,p.calibration?.rolls||{});$('[data-rt-role]').onchange();},close(){closed=true;popup?.close();}};
}
