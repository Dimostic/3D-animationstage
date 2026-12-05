import assert from 'node:assert/strict';
import {emptyGrip} from '../../js/native3d/pose-data.mjs';
import {createProject,validateProject} from '../../js/native3d/project.mjs';
import {CORRECTION_LIMIT,makeCorrection,parseCorrection,validateCorrection,importCorrection,correctionFilename} from '../../js/native3d/correction-files.mjs';
const clone=value=>structuredClone(value);
for(const [kind,value]of [['pose',{head:[.2,0,0],upperarm01_L:[2,0,0]}],['grip',emptyGrip()]]){
 const input={name:'My correction',value},file=makeCorrection(kind,input),p=createProject();assert.deepEqual(parseCorrection(JSON.stringify(file)),file);
 const first=importCorrection(p,file),second=importCorrection(p,file);assert.equal(first.name,'My correction');assert.equal(second.name,'My correction (2)');assert.deepEqual(p[kind+'Presets'][0].value,value);validateProject(p);p[kind+'Presets'][0].value[Object.keys(value)[0]][0]=.03;assert.deepEqual(input.value,value);assert.notDeepEqual(p[kind+'Presets'][0].value,file.value,'Imported values must be independent');
 for(const damage of [f=>f.version=2,f=>f.rig='other',f=>f.units='degrees',f=>f.kind='script',f=>f.name='',f=>f.name='a'.repeat(81),f=>f.url='https://example.invalid',f=>f.value={unsupported:[0,0,0]}]){const bad=clone(file);damage(bad);const before=JSON.stringify(p);assert.throws(()=>importCorrection(p,bad));assert.equal(JSON.stringify(p),before);}
 p[kind+'Presets']=Array.from({length:100},(_,i)=>({name:'Entry '+i,value:clone(value)}));const full=JSON.stringify(p);assert.throws(()=>importCorrection(p,file),/100/);assert.equal(JSON.stringify(p),full);
 assert.ok(!/[\\/:]/.test(correctionFilename({...file,name:'../CON:unsafe\\name'})));
}
assert.throws(()=>parseCorrection('{not json'),/JSON/);assert.throws(()=>parseCorrection(' '.repeat(CORRECTION_LIMIT+1)),/64 KB/);assert.throws(()=>parseCorrection('\u00e9'.repeat(CORRECTION_LIMIT)),/64 KB/);
assert.throws(()=>parseCorrection('{"format":"animationstage3d-correction","version":1,"rig":"native-amaka-tunde-v1","units":"metres-radians","kind":"pose","name":"Bad","value":{"__proto__":[0,0,0]}}'));
const extra=makeCorrection('grip',{name:'Grip',value:emptyGrip()});extra.value.url='file:///private';assert.throws(()=>validateCorrection(extra));
const p=createProject(),long=makeCorrection('pose',{name:'x'.repeat(80),value:{}});for(let i=0;i<4;i++)importCorrection(p,long);assert.equal(new Set(p.posePresets.map(p=>p.name)).size,4);assert.ok(p.posePresets.every(p=>p.name.length<=80));
console.log('PASS Correction files: pose/grip roundtrip, bounded values, native rig/units/schema, UTF-8 size, unsafe/unknown fields, independent copies, unique names, capacity and atomic refusal');
