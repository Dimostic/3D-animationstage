// Tutorial-only interactions. No editor/project state or storage is accessed.
const search=document.querySelector('#lesson-search');
if(search){
 const cards=[...document.querySelectorAll('[data-lesson-card]')],result=document.querySelector('#lesson-results');
 search.addEventListener('input',()=>{const terms=search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);let count=0;for(const card of cards){card.hidden=!terms.every(t=>card.textContent.toLocaleLowerCase().includes(t));if(!card.hidden)count++;}result.textContent=count?count+' lesson'+(count===1?'':'s'):'No matching lessons. Try a shorter topic such as grip, drawing or camera.';});
}
const mirror=document.querySelector('#mirror-demo');
if(mirror){
 const fields=[...mirror.querySelectorAll('[data-mirror-axis]')],output=mirror.querySelector('output');
 for(const button of mirror.querySelectorAll('[data-mirror-action]'))button.addEventListener('click',()=>{if(fields.some(f=>!f.value.trim()||!f.reportValidity())){output.textContent='Enter source angles between -90 and 90 degrees.';return;}const source=fields.map(f=>Number(f.value)),result=source.map((n,i)=>button.dataset.mirrorAction==='mirror'&&i>0?-n:n),format=values=>values.map((v,i)=>['X','Y','Z'][i]+' '+(Object.is(v,-0)?0:v)+'°').join(', ');output.textContent=(button.dataset.mirrorAction==='mirror'?'Mirrored':'Copied')+' — other side: '+format(result)+'. Save pose key in the studio to keep an actual correction.';});
}
for(const link of document.querySelectorAll('nav a')){const url=new URL(link.href);if(url.pathname===location.pathname&&!url.hash)link.setAttribute('aria-current','page');}
