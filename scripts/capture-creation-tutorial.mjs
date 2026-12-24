// Run npm run test:creation first. Package its actual-app screenshots only.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir='assets/studio3d/tutorials/pictures',entries=[
 ['modelling','Choose a shape, adjust its profile, then Preview 3D shape.','#modelling-dialog [data-md-preview]'],
 ['catalogue','Filter Animal, preview Fox, then explicitly Add resource.','#asset-catalogue-dialog [data-ac-add]'],
 ['sequence','Choose clips, source ranges, timing and repeats; Preview before Apply.','#model-routine-dialog [data-mr-preview]']
];
const file=dir+'/manifest.json',manifest=JSON.parse(fs.readFileSync(file,'utf8'));
for(const [name,caption,selector]of entries){const id='creation-'+name,source='tmp/'+id+'.png';assert.ok(fs.statSync(source).size>1000,'Run npm run test:creation to capture '+source);fs.copyFileSync(source,dir+'/'+id+'.png');manifest.pictures=manifest.pictures.filter(p=>p.id!==id);manifest.pictures.push({id,file:id+'.png',caption,region:'body',viewport:{width:1500,height:1000},source:'Actual native app captured by scripts/smoke/native3d-creation.mjs',targets:[{selector,label:caption}]});}
manifest.creationCapturedAt=new Date().toISOString();fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');console.log('Packaged three actual-app creation/resource/sequence tutorial pictures.');
