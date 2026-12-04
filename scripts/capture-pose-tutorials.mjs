// Explicit tutorial authoring command; requires the loopback npm start server.
// Captures the real app with temporary callouts, without changing user projects.
import fs from 'node:fs';
import {chromium} from 'playwright';
import {createProject,createNode} from '../js/native3d/project.mjs';
import {openWorkspaceTool,closeWorkspaceTools} from './smoke/workspace-tools.mjs';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),directory='assets/studio3d/tutorials/pictures',pictures=[];
try{
 const page=await browser.newPage({viewport:{width:1600,height:1200}});await page.goto('http://127.0.0.1:8783/assets/studio3d/index.html');await page.waitForFunction(()=>window.Native3D?.world&&document.querySelector('#loading').hidden);await page.selectOption('#help-mode','off');
 const p=createProject();p.ambient=1.6;p.nodes=[createNode('character',{id:'tutorial-actor',name:'Amaka',preset:'amaka',poseKeys:[{time:0,joints:{}},{time:2,joints:{upperarm01_R:[.15,0,.2]}},{time:4,joints:{}}]}),createNode('light',{position:[-3,4,5]})];
 await page.evaluate(async p=>{await Native3D.install(p,{reset:true});Native3D.select('tutorial-actor');Native3D.world.frameSelection();Native3D.world.seek(2);},p);await openWorkspaceTool(page,'pose-studio');
 await page.locator('[data-workspace-tool=pose-studio]').evaluate(el=>Object.assign(el.style,{left:'1010px',top:'175px',width:'570px',height:'930px'}));
 await page.locator('[data-ps-pose]').evaluate(el=>el.closest('details').open=true);await page.locator('[data-ps-target-begin]').evaluate(el=>el.closest('details').open=true);await page.selectOption('[data-ps-target-part]','right-hand');await page.click('[data-ps-target-begin]');
 const field=page.locator('[data-pose-target-axis="1"]');await field.fill(String(Number(await field.inputValue())+.05));
 async function capture(id,targets,caption){
  await page.mouse.move(5,5);await page.evaluate(targets=>{for(const [index,[selector,label]]of targets.entries()){const el=document.querySelector(selector);el.dataset.poseCaptureStyle=el.getAttribute('style')||'';el.style.outline='3px solid #ffcf58';const badge=document.createElement('span');badge.dataset.poseCaptureBadge='';badge.textContent=label;Object.assign(badge.style,{position:'fixed',left:'245px',top:(330+index*42)+'px',background:'#ffcf58',color:'#101c2b',font:'bold 14px system-ui',padding:'4px 8px',zIndex:2147483647,pointerEvents:'none'});document.body.append(badge);}},targets);
  try{await page.screenshot({path:directory+'/'+id+'.png',animations:'disabled'});}finally{await page.evaluate(()=>{document.querySelectorAll('[data-pose-capture-badge]').forEach(el=>el.remove());document.querySelectorAll('[data-pose-capture-style]').forEach(el=>{el.setAttribute('style',el.dataset.poseCaptureStyle);delete el.dataset.poseCaptureStyle;});});}
  pictures.push({id,file:id+'.png',caption,targets:targets.map(([selector,label])=>({selector,label})),region:'body'});console.log('CAPTURE '+id);
 }
 await page.locator('[data-ps-target-begin]').scrollIntoViewIfNeeded();await capture('pose-targets',[['[data-ps-target-part]','1. Choose hand or foot'],['[data-ps-target-begin]','2. Activate stage arrows'],['[data-ps-target-fields]','3. Drag or enter world metres']],'Move a hand or foot directly on stage');
 await page.click('[data-ps-cancel]');await closeWorkspaceTools(page);await page.locator('[data-pose-time="2"]').click();await page.locator('[data-workspace-tool=clip-properties]').evaluate(el=>Object.assign(el.style,{left:'1060px',top:'190px',width:'520px',height:'420px'}));await page.locator('[data-pose-time="2"]').scrollIntoViewIfNeeded();
 await capture('pose-timeline',[['[data-pose-time="2"]','Drag a diamond to retime'],['[data-pose-key-edit-timeline]','Double-click key or edit here'],['[data-pose-key-neutral-timeline]','Return to generated motion']],'Edit pose-key timing and return to neutral');
 const file=directory+'/manifest.json',manifest=JSON.parse(fs.readFileSync(file,'utf8'));manifest.pictures=manifest.pictures.filter(p=>!pictures.some(n=>n.id===p.id));manifest.pictures.push(...pictures);manifest.poseAuthoringCapturedAt=new Date().toISOString();fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');
}finally{await browser.close();}
