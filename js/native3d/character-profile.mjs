// Portable source setup; calibration is consumed only by explicit retarget baking.
export const PROFILE_FORMAT='animationstage3d-character-profile';
export const PROFILE_LIMIT=256*1024;
export const characterRoles=[
 ['hips','Hips',['hips','pelvis']],['spine','Spine',['spine','spine01']],['chest','Chest',['spine2','spine02','chest']],['neck','Neck',['neck','neck01']],['head','Head',['head']],
 ...['left','right'].flatMap(side=>{const s=side==='left'?'l':'r';return [
 [side+'Shoulder',side+' shoulder',[side+'shoulder','shoulder'+s,'clavicle'+s]],
 [side+'UpperArm',side+' upper arm',[side+'arm',side+'upperarm','upperarm'+s,'upperarm01'+s]],
 [side+'LowerArm',side+' forearm',[side+'forearm',side+'lowerarm','forearm'+s,'lowerarm'+s]],
 [side+'Hand',side+' hand',[side+'hand','hand'+s]],
 [side+'UpperLeg',side+' thigh',[side+'upleg',side+'upperleg','thigh'+s,'upperleg'+s]],
 [side+'LowerLeg',side+' shin',[side+'leg',side+'lowerleg','calf'+s,'lowerleg'+s]],
 [side+'Foot',side+' foot',[side+'foot','foot'+s]],
 [side+'Toes',side+' toes',[side+'toebase',side+'toe','toe'+s,'toes'+s]]];})
].map(([id,label,aliases])=>({id,label:label[0].toUpperCase()+label.slice(1),aliases,optional:['chest','neck'].includes(id)||/Shoulder|Toes/.test(id)}));
const allowed=(o,keys)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.includes(k));
const number=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
const vec=(a,size)=>Array.isArray(a)&&a.length===size&&a.every(n=>number(n,-10000,10000));
export function validateCharacterProfile(p){
 if(!allowed(p,['format','version','name','assetHash','rigHash','bones','roles','fit','restReviewed','motionReviewed','calibration'])||p.format!==PROFILE_FORMAT||![1,2].includes(p.version)||typeof p.name!=='string'||!p.name.trim()||p.name.length>160||!/^[a-f0-9]{64}$/.test(p.assetHash)||!/^[a-f0-9]{64}$/.test(p.rigHash))throw Error('Invalid character setup profile');
 if(!Array.isArray(p.bones)||!p.bones.length||p.bones.length>512)throw Error('Character setup supports 1–512 bones');
 p.bones.forEach((b,i)=>{if(!allowed(b,['name','parent','position','quaternion','scale'])||typeof b.name!=='string'||b.name.length>256||!(b.parent===null||Number.isInteger(b.parent)&&b.parent>=0&&b.parent<i)||!vec(b.position,3)||!vec(b.quaternion,4)||Math.abs(Math.hypot(...b.quaternion)-1)>.001||!vec(b.scale,3)||b.scale.some(n=>Math.abs(n)<1e-8))throw Error('Invalid profile bone/rest transform');});
 if(!allowed(p.roles,characterRoles.map(r=>r.id)))throw Error('Unknown skeleton role');const used=new Set();
 for(const r of characterRoles){const index=p.roles[r.id];if(index===undefined||index===null)continue;if(!Number.isInteger(index)||index<0||index>=p.bones.length||used.has(index))throw Error('Choose a different, valid bone for each role');used.add(index);}
 if(!allowed(p.fit,['scale','yaw','ground'])||!number(p.fit.scale,.001,1000)||!number(p.fit.yaw,-Math.PI,Math.PI)||typeof p.fit.ground!=='boolean'||typeof p.restReviewed!=='boolean'||typeof p.motionReviewed!=='boolean')throw Error('Invalid setup size, facing or review settings');
 if(p.calibration!==undefined){const c=p.calibration;if(p.version!==2||!allowed(c,['forwardYaw','rolls'])||!number(c.forwardYaw,-Math.PI,Math.PI)||!allowed(c.rolls,characterRoles.filter(r=>/Arm|Hand|Shoulder/.test(r.id)).map(r=>r.id))||Object.values(c.rolls).some(n=>!number(n,-Math.PI/2,Math.PI/2)))throw Error('Invalid retarget calibration');}
 if(new TextEncoder().encode(JSON.stringify(p)).length>PROFILE_LIMIT)throw Error('Character profile exceeds 256 KiB');
 return structuredClone(p);
}
const normal=name=>name.toLowerCase().replace(/^.*:/,'').replace(/^mixamorig[0-9]*/,'').replace(/[^a-z0-9]/g,'');
export function suggestCharacterRoles(bones){const roles={},used=new Set();for(const r of characterRoles){const matches=bones.map((b,i)=>r.aliases.includes(normal(b.name))?i:-1).filter(i=>i>=0);roles[r.id]=matches.length===1&&!used.has(matches[0])?matches[0]:null;if(roles[r.id]!==null)used.add(roles[r.id]);}return roles;}
export function profileIssues(profile){
 const p=validateCharacterProfile(profile),issues=[],missing=characterRoles.filter(r=>!r.optional&&p.roles[r.id]==null);if(missing.length)issues.push('Unmapped required roles: '+missing.map(r=>r.label).join(', ')+'.');
 const labels=Object.fromEntries(characterRoles.map(r=>[r.id,r.label])),chains=[['hips','spine','chest','neck','head'],...['left','right'].flatMap(s=>[['spine',s+'Shoulder',s+'UpperArm',s+'LowerArm',s+'Hand'],['hips',s+'UpperLeg',s+'LowerLeg',s+'Foot',s+'Toes']])];
 for(const chain of chains){const mapped=chain.filter(r=>p.roles[r]!=null);for(let i=1;i<mapped.length;i++){const ancestor=p.roles[mapped[i-1]],child=p.roles[mapped[i]];let at=p.bones[child].parent;while(at!==null&&at!==ancestor)at=p.bones[at].parent;if(at!==ancestor)issues.push(labels[mapped[i]]+' is not a descendant of '+labels[mapped[i-1]]+'. Check the mapping.');}}
 if(!p.restReviewed)issues.push('Rest pose has not been confirmed.');if(!p.motionReviewed)issues.push('Joint tests have not been confirmed.');
 return issues;
}
export async function setupHash(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(n=>n.toString(16).padStart(2,'0')).join('');}
export async function assetSetupHash(asset){const text=atob(asset.data.split(',')[1]);return setupHash(Uint8Array.from(text,c=>c.charCodeAt(0)));}
export async function describeCharacter(root,asset){
 const objects=[];root.traverse(o=>{if(o.isBone)objects.push(o);});if(!objects.length||objects.length>512)throw Error('Choose a skeletal model with 1–512 bones. Static props do not need character setup.');
 const ids=new Map(objects.map((b,i)=>[b,i])),bones=objects.map(b=>{let parent=b.parent;while(parent&&!ids.has(parent))parent=parent.parent;return {name:b.name||'',parent:ids.get(parent)??null,position:b.position.toArray(),quaternion:b.quaternion.toArray(),scale:b.scale.toArray()};});
 const assetHash=await assetSetupHash(asset),rigHash=await setupHash(new TextEncoder().encode(JSON.stringify(bones)));
 return {format:PROFILE_FORMAT,version:1,name:asset.name.replace(/\.glb$/i,''),assetHash,rigHash,bones,roles:suggestCharacterRoles(bones),fit:{scale:1,yaw:0,ground:true},restReviewed:false,motionReviewed:false};
}
export function matchCharacterProfile(input,source){const p=validateCharacterProfile(input);if(p.assetHash!==source.assetHash||p.rigHash!==source.rigHash||JSON.stringify(p.bones)!==JSON.stringify(source.bones))throw Error('This profile belongs to a different source asset or rest skeleton. Set up this model separately.');return p;}
export function parseCharacterProfile(text){if(new TextEncoder().encode(text).length>PROFILE_LIMIT)throw Error('Character profile exceeds 256 KiB');let value;try{value=JSON.parse(text);}catch{throw Error('Choose a valid character profile JSON file');}return validateCharacterProfile(value);}
