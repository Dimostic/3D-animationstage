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
// Show original browser captures at a readable size; the tutorial never edits a project.
let pictureViewer=null,pictureOpener=null;
document.addEventListener('click',event=>{
 const opener=event.target.closest('[data-picture-open]');if(!opener)return;
 const url=new URL(opener.dataset.pictureOpen,location.href),allowed=new URL('pictures/',location.href);
 if(url.origin!==location.origin||!url.pathname.startsWith(allowed.pathname)||!url.pathname.endsWith('.png'))return;
 if(!pictureViewer){pictureViewer=document.createElement('dialog');pictureViewer.className='tutorial-image-viewer';pictureViewer.setAttribute('aria-labelledby','tutorial-picture-title');pictureViewer.innerHTML='<header><strong id="tutorial-picture-title">Actual app screenshot</strong><div><button type="button" data-picture-size>Actual size</button><button type="button" data-picture-close>Close picture</button></div></header><p data-picture-caption></p><div class="picture-scroll"><img alt=""></div>';
  document.body.append(pictureViewer);pictureViewer.querySelector('[data-picture-close]').onclick=()=>pictureViewer.close();pictureViewer.querySelector('[data-picture-size]').onclick=()=>{const actual=pictureViewer.classList.toggle('picture-actual');pictureViewer.querySelector('[data-picture-size]').textContent=actual?'Fit picture':'Actual size';};pictureViewer.addEventListener('close',()=>pictureOpener?.focus({preventScroll:true}));
 }
 pictureOpener=opener;pictureViewer.classList.remove('picture-actual');pictureViewer.querySelector('[data-picture-size]').textContent='Actual size';pictureViewer.querySelector('img').src=url.href;pictureViewer.querySelector('img').alt=opener.dataset.pictureAlt||'Actual app with the target control highlighted';pictureViewer.querySelector('[data-picture-caption]').textContent=opener.dataset.pictureAlt||'';pictureViewer.showModal();pictureViewer.querySelector('[data-picture-close]').focus();
});
