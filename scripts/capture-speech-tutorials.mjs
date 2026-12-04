// Explicit authoring command: capture only the new speech tutorial controls.
// Requires npm start on loopback. Never run this while release validation runs.
import fs from 'node:fs';
import {chromium} from 'playwright';
import {openSpeechExample} from './smoke/workspace-tools.mjs';
const directory='assets/studio3d/tutorials/pictures',browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const pictures=[];
try{
 const page=await browser.newPage({viewport:{width:1600,height:1200}});
 await page.goto('http://127.0.0.1:8783/assets/studio3d/index.html');await page.waitForFunction(()=>window.Native3D?.world&&document.querySelector('#loading').hidden);
 await page.selectOption('#help-mode','off');page.once('dialog',d=>d.accept());await openSpeechExample(page,{keepOpen:true});
 const panel=page.locator('[data-workspace-tool=speech-panel]');await panel.evaluate(el=>{Object.assign(el.style,{width:'730px',height:'1100px',left:'850px',top:'45px'});});
 const clip=page.locator('.speech-clip').first();await clip.evaluate(el=>el.open=true);await clip.locator('[data-gesture-rhythm]').evaluate(el=>el.open=true);await clip.locator('[data-speech-gesture-controls] details').nth(1).evaluate(el=>el.open=true);
 async function capture(id,region,targets,caption){
  await page.locator(targets[0][0]).first().scrollIntoViewIfNeeded();await page.mouse.move(5,1190);
  await page.evaluate(targets=>{for(const [selector,label]of targets){const el=document.querySelector(selector),r=el.getBoundingClientRect();el.dataset.captureStyle=el.getAttribute('style')||'';el.style.outline='4px solid #ffcf58';const badge=document.createElement('span');badge.dataset.captureBadge='';badge.textContent=label;Object.assign(badge.style,{position:'fixed',left:Math.max(5,r.left)+'px',top:Math.max(5,r.top-27)+'px',background:'#ffcf58',color:'#101c2b',font:'bold 14px system-ui',padding:'4px 8px',zIndex:2147483647});document.body.append(badge);}},targets);
  try{const box=await page.locator(region).first().boundingBox(),x=Math.max(0,Math.floor(box.x-5)),y=Math.max(0,Math.floor(box.y-36));await page.screenshot({path:directory+'/'+id+'.png',clip:{x,y,width:Math.min(1600-x,Math.ceil(box.width+10)),height:Math.min(1200-y,Math.ceil(box.height+42))},animations:'disabled'});}finally{await page.evaluate(()=>{for(const b of document.querySelectorAll('[data-capture-badge]'))b.remove();for(const el of document.querySelectorAll('[data-capture-style]')){el.setAttribute('style',el.dataset.captureStyle);delete el.dataset.captureStyle;}});}
  pictures.push({id,file:id+'.png',caption,targets:targets.map(([selector,label])=>({selector,label})),region});console.log('CAPTURE '+id);
 }
 await capture('speech-gestures','[data-workspace-tool=speech-panel]',[['[name=gestureHandPose]','Hand shape: open while moving'],['[name=gesturePause]','Position, height and pause controls']],'Speech gesture settings and hand shape');
 await capture('speech-emphasis','[data-workspace-tool=speech-panel]',[['[data-emphasis-now]','Mark emphasis at the playhead'],['[name=gestureBeats]','Custom times in original audio seconds']],'Place an emphasis on a spoken word');
 await page.click('#generate-speech');const dialog=page.locator('#native-tts');await dialog.locator('[name=text]').fill('Please listen before answering.');await dialog.locator('[name=text]').evaluate(el=>el.setSelectionRange(14,14));await dialog.locator('[name=pauseDuration]').fill('1.5');await dialog.locator('[data-insert-pause]').click();
 await capture('speech-pauses','#native-tts',[['[name=pauseDuration]','1. Choose pause duration'],['[data-insert-pause]','2. Insert at the text cursor']],'Insert a timed pause before speech generation');await dialog.locator('[data-close]').click();
 const file=directory+'/manifest.json',manifest=JSON.parse(fs.readFileSync(file,'utf8'));manifest.pictures=manifest.pictures.filter(p=>!pictures.some(n=>n.id===p.id));manifest.pictures.push(...pictures);manifest.speechSupplementCapturedAt=new Date().toISOString();fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');
}finally{await browser.close();}
