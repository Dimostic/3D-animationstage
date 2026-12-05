import {validateGrip,validateJoints} from './pose-data.mjs';

export const CORRECTION_FORMAT='animationstage3d-correction';
export const CORRECTION_LIMIT=64*1024;
const rig='native-amaka-tunde-v1',clone=value=>structuredClone(value);
function only(object,allowed){if(!object||typeof object!=='object'||Array.isArray(object)||Object.keys(object).some(key=>!allowed.includes(key)))throw Error('Unsupported correction file fields');}
export function validateCorrection(input){
 only(input,['format','version','rig','units','kind','name','value']);
 if(input.format!==CORRECTION_FORMAT||input.version!==1||input.rig!==rig||input.units!=='metres-radians')throw Error('Choose a supported Animation Stage 3D correction file for native Amaka/Tunde');
 if(!['grip','pose'].includes(input.kind)||typeof input.name!=='string'||!input.name.trim()||input.name.length>80)throw Error('A correction needs a grip/pose type and a name of up to 80 characters');
 if(input.kind==='grip'){only(input.value,['offset','rotation','fingers']);validateGrip(input.value);}else validateJoints(input.value);
 return {format:CORRECTION_FORMAT,version:1,rig,units:'metres-radians',kind:input.kind,name:input.name.trim(),value:clone(input.value)};
}
export function makeCorrection(kind,preset){return validateCorrection({format:CORRECTION_FORMAT,version:1,rig,units:'metres-radians',kind,name:preset?.name,value:preset?.value});}
export function parseCorrection(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>CORRECTION_LIMIT)throw Error('Correction files must be no larger than 64 KB');
 let input;try{input=JSON.parse(text);}catch{throw Error('This file is not valid correction JSON');}return validateCorrection(input);
}
export function importCorrection(project,input){
 const file=validateCorrection(input),field=file.kind+'Presets',presets=project[field]||[];
 if(presets.length>=100)throw Error('Use at most 100 saved '+file.kind+' corrections; delete one before importing');
 let name=file.name;for(let i=2;presets.some(p=>p.name===name);i++){const suffix=' ('+i+')';name=file.name.slice(0,80-suffix.length)+suffix;}
 project[field]=[...presets,{name,value:clone(file.value)}];return {kind:file.kind,index:presets.length,name};
}
export function correctionFilename(file){return file.kind+'-'+file.name.replace(/[^\p{L}\p{N}_-]+/gu,'-').slice(0,60)+'.stage3dpreset';}
