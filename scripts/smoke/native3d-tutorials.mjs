import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
export async function checkTutorials(editor){
 const files=['index','workspace','scene-building','characters','grip-pose','timeline','contact','speech-export'],errors=[],pages=new Map(),links=[];
 const [page]=await Promise.all([editor.waitForEvent('popup'),editor.click('#tutorials-link')]);
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text());});
 const base=new URL('tutorials/',editor.url()),original=await editor.evaluate(()=>JSON.stringify(Native3D.project));
 try{
  for(const file of files){const url=new URL(file+'.html',base);await page.goto(url.href);await page.waitForLoadState('domcontentloaded');assert.equal(await page.locator('h1').count(),1);assert.equal(await page.locator('audio,video').count(),0);assert.equal(await page.locator('#main').count(),1);
   const content=await page.evaluate(async()=>{await Promise.all([...document.images].map(async img=>{img.loading='eager';await img.decode();}));return {ids:[...document.querySelectorAll('[id]')].map(el=>el.id),links:[...document.querySelectorAll('a[href]')].map(a=>a.href),assets:[...document.querySelectorAll('img[src],script[src],link[href]')].map(el=>el.src||el.href)};});pages.set(url.pathname,new Set(content.ids));links.push(...content.links);
   for(const asset of content.assets){const a=new URL(asset);assert.equal(a.origin,base.origin,'No external tutorial dependency');const local=path.resolve('dist','.'+a.pathname);assert.ok(local.startsWith(path.resolve('dist')+path.sep));assert.ok(fs.statSync(local).size>0,'Packaged tutorial asset '+a.pathname);}
   await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),file+' mobile horizontal overflow');if(file==='grip-pose')await page.screenshot({path:'tmp/tutorial-grip-mobile.png'});await page.setViewportSize({width:1440,height:1000});
  }
  for(const link of new Set(links)){const u=new URL(link);assert.equal(u.origin,base.origin);if(u.pathname.startsWith(base.pathname)){assert.ok(pages.has(u.pathname),'Lesson route exists: '+u.pathname);if(u.hash)assert.ok(pages.get(u.pathname).has(decodeURIComponent(u.hash.slice(1))),'Lesson anchor exists: '+u.href);}else assert.ok(fs.existsSync(path.resolve('dist','.'+u.pathname)),'Studio route exists');}
  await page.goto(new URL('index.html',base).href);await page.fill('#lesson-search','mirror');assert.equal(await page.locator('[data-lesson-card]:visible').count(),1);await page.fill('#lesson-search','no-such-lesson-xyz');assert.match(await page.locator('#lesson-results').innerText(),/No matching/);await page.fill('#lesson-search','');assert.equal(await page.locator('[data-lesson-card]:visible').count(),8);
  await page.locator('#demo-progress').evaluate(el=>{el.value=1;el.dispatchEvent(new Event('input'));});assert.match(await page.locator('#demo-label').innerText(),/Finish/);
  await page.goto(new URL('grip-pose.html',base).href);await page.click('[data-mirror-action=mirror]');assert.match(await page.locator('#mirror-result').innerText(),/Y -8.*Z 6/);await page.click('[data-mirror-action=copy]');assert.match(await page.locator('#mirror-result').innerText(),/Y 8.*Z -6/);await page.screenshot({path:'tmp/tutorial-grip-desktop.png'});
  await page.goto(new URL('speech-export.html',base).href);assert.match(await page.locator('#speech').innerText(),/production VPS does not provide/);assert.deepEqual(errors,[]);assert.equal(await editor.evaluate(()=>JSON.stringify(Native3D.project)),original,'Tutorials preserve the editor project');
 }finally{await page.close();}
 console.log('PASS tutorials: eight lessons, packaged assets and internal links/anchors, mobile layout, search/no-results, camera demonstration, copy/mirror demonstration, hosted TTS scope and editor isolation');
}
