// Explicit authoring command; requires the loopback npm start server.
import fs from 'node:fs';
import {chromium} from 'playwright';
import {createProject,createNode} from '../js/native3d/project.mjs';
import {openWorkspaceTool} from './smoke/workspace-tools.mjs';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1600,height:1200}});
 await page.goto('http://127.0.0.1:8783/assets/studio3d/index.html');await page.waitForFunction(()=>window.Native3D?.world&&document.querySelector('#loading').hidden);await page.selectOption('#help-mode','off');
 const p=createProject();p.ambient=1.6;p.nodes=[createNode('character',{id:'reach',name:'Amaka',preset:'amaka'}),createNode('light',{position:[-3,4,5]})];
 await page.evaluate(async p=>{await Native3D.install(p,{reset:true});Native3D.select('reach');Native3D.world.frameSelection();},p);
 await openWorkspaceTool(page,'pose-studio');await page.locator('[data-workspace-tool=pose-studio]').evaluate(el=>Object.assign(el.style,{left:'1010px',top:'180px',width:'570px',height:'940px'}));
 for(const selector of ['[data-ps-pose]','[data-ps-target-begin]','[data-ps-swivel]'])await page.locator(selector).evaluate(el=>el.closest('details').open=true);
 await page.selectOption('[data-ps-target-part]','right-hand');await page.click('[data-ps-target-begin]');await page.click('[data-ps-touch-ear]');await page.locator('[data-ps-swivel]').scrollIntoViewIfNeeded();await page.mouse.move(5,5);
 const targets=[['[data-ps-swivel]','1. Adjust elbow direction'],['[data-ps-keep-hand]','2. Optional fixed hand orientation'],['[data-ps-touch-ear]','3. Prepare an ear reach']];
 await page.evaluate(targets=>{targets.forEach(([selector,label],i)=>{document.querySelector(selector).style.outline='3px solid #ffcf58';const badge=document.createElement('span');badge.textContent=label;Object.assign(badge.style,{position:'fixed',left:'240px',top:(300+i*42)+'px',background:'#ffcf58',color:'#101c2b',font:'bold 14px system-ui',padding:'4px 8px',zIndex:2147483647,pointerEvents:'none'});document.body.append(badge);});},targets);
 const dir='assets/studio3d/tutorials/pictures';await page.screenshot({path:dir+'/pose-natural-reach.png',animations:'disabled'});
 const file=dir+'/manifest.json',manifest=JSON.parse(fs.readFileSync(file,'utf8'));manifest.pictures=manifest.pictures.filter(p=>p.id!=='pose-natural-reach');manifest.pictures.push({id:'pose-natural-reach',file:'pose-natural-reach.png',caption:'Natural limb movement and the same-side ear target',targets:targets.map(([selector,label])=>({selector,label})),region:'body'});manifest.manualReachCapturedAt=new Date().toISOString();fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');
 console.log('CAPTURE pose-natural-reach');
}finally{await browser.close();}
