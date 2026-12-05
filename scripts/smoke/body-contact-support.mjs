import assert from 'node:assert/strict';
import fs from 'node:fs';
import {chromium} from 'playwright';
import {auditStudio} from './audit-studio.mjs';
import {createProject,createNode,validateProject} from '../../js/native3d/project.mjs';
const label=process.argv.includes('--label')?process.argv[process.argv.indexOf('--label')+1]:'ankle-pronation';assert.match(label,/^[a-z0-9][a-z0-9-]*$/i);
const rows=JSON.parse(fs.readFileSync('tmp/body-contact-audit-'+label+'/report.json')).records.filter(r=>r.ready&&r.target.endsWith('ankle')&&r.keys?.[0].transform);assert.equal(rows.length,4,'Expected both ankles on both rigs');
const studio=await auditStudio(),browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),results=[];
try{const page=await browser.newPage({viewport:{width:1300,height:900}});await page.goto(studio.url);await page.waitForFunction(()=>window.Native3D?.world&&document.querySelector('#loading').hidden);
 for(const row of rows){const p=createProject(),actor=createNode('character',{id:'support',preset:row.rig,outfit:row.outfit});actor.keys=row.keys.map(k=>({time:k.time,...k.transform}));actor.poseKeys=row.keys.map(({time,joints,easing})=>({time,joints,easing}));p.nodes=[actor];validateProject(p);
 await page.evaluate(async p=>Native3D.install(p,{reset:true}),JSON.parse(JSON.stringify(p)));
 const result=await page.evaluate(()=>{const w=Native3D.world,e=w.entries.get('support'),V=w.camera.position.clone(),Q=w.camera.quaternion.clone(),snapshot=()=>[e.root.position.toArray(),...['foot_L','foot_R','wrist_L','wrist_R'].map(n=>e.actor.bone(n).getWorldPosition(V.clone()).toArray())].flat();w.seek(0);const feet=['L','R'].map(s=>({p:e.actor.bone('foot_'+s).getWorldPosition(V.clone()),q:e.actor.bone('foot_'+s).getWorldQuaternion(Q.clone())}));let drift=0,turn=0;
 for(let i=0;i<=150;i++){w.seek(i/60);for(const [index,s]of ['L','R'].entries()){const b=e.actor.bone('foot_'+s);drift=Math.max(drift,b.getWorldPosition(V.clone()).distanceTo(feet[index].p));turn=Math.max(turn,b.getWorldQuaternion(Q.clone()).angleTo(feet[index].q)*180/Math.PI);}}
 w.seek(1);const peak=snapshot();w.seek(2.5);w.seek(1);const reverse=snapshot(),session=w.movieSession({width:320,height:180,camera:'editor',quality:'draft'});let movie;try{session.render(1,document.createElement('canvas'),false);movie=snapshot();}finally{session.restore();}return {drift,turn,peak,reverse,movie};});
 assert.ok(result.drift<.012,'Supporting feet moved: '+result.drift);assert.ok(result.turn<1.5,'Supporting feet rotated: '+result.turn);for(const name of ['reverse','movie'])result[name].forEach((v,i)=>assert.ok(Math.abs(v-result.peak[i])<1e-6,name+' disagrees with saved playback'));
 results.push({rig:row.rig,target:row.target,maximumFootDriftMm:result.drift*1000,maximumFootTurnDegrees:result.turn});console.log('PASS saved low reach',results.at(-1));
 }
 fs.writeFileSync('tmp/body-contact-audit-'+label+'/support.json',JSON.stringify(results,null,2)+'\n');
}finally{await browser.close();await studio.close();}
