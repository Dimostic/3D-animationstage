import {bindGeometry,edgeGrips,fitRect,frontSurface} from './window-geometry.mjs';
const KEY='animationstage.native3d.flexible-workspace.v1';
export function mountFlexibleWorkspace(){
 let nextSurface=0,saved={};try{saved=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
 const states=new Map(),center=document.querySelector('.center'),timeline=document.querySelector('.timeline');
 const store=()=>{const data={};for(const [id,s]of states)if(s.persist)data[id]={placement:s.placement,rect:s.rect,sideWidth:s.sideWidth};try{localStorage.setItem(KEY,JSON.stringify(data));}catch{}};
 const notify=()=>document.dispatchEvent(new Event('workspace-layout'));
 function floating(s){return s.placement==='floating';}
 function sync(s){
  const active=floating(s);s.el.classList.toggle('surface-floating',active);s.el.classList.toggle('surface-managed',active);
  if(active){const r=fitRect(s.rect);Object.assign(s.el.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px',zIndex:String(s.z||500)});}
  else for(const name of ['left','top','width','height','z-index'])s.el.style.removeProperty(name);
  if(s.select)s.select.value=s.placement;if(s.button)s.button.textContent=active?'Dock':'Float';
  s.grips.forEach(g=>g.hidden=!active);s.el.dataset.panelPlacement=s.placement;
  const r=s.el.getBoundingClientRect();for(const [key,value]of Object.entries({x:r.x,y:r.y,w:r.width,h:r.height}))s.el.style.setProperty('--surface-'+key,value+'px');
 }
 function place(s,value,{capture=true,publish=true}={}){
  if(value==='floating'&&s.placement!=='floating'&&capture){const r=s.el.getBoundingClientRect();s.rect=fitRect({x:r.x,y:r.y,width:Math.max(300,r.width),height:Math.max(180,r.height)});}
  s.placement=value;sync(s);
  if(s.kind==='timeline'){center.dataset.timelinePlacement=value;center.style.setProperty('--side-timeline-width',Math.min(innerWidth*.6,s.sideWidth||480)+'px');}
  document.body.classList.toggle('floating-'+s.id,value==='floating');if(publish){notify();store();}
 }
 function register(el,handle,{id,kind='panel',persist=false,placement='docked',control=true}={}){
  const r=el.getBoundingClientRect(),raw=persist?saved[id]:null;
  const title=handle.textContent.trim()||id,s={id,kind,el,handle,persist,placement,rect:fitRect({x:r.x,y:r.y,width:r.width||380,height:r.height||300}),grips:edgeGrips(el,title)};states.set(id,s);
  if(raw?.rect&&['x','y','width','height'].every(k=>Number.isFinite(raw.rect[k])))s.rect=fitRect(raw.rect);
  handle.classList.add('surface-handle');handle.tabIndex=0;handle.title='Drag to float and move this panel. Arrow keys move it. Use Dock to return it.';
  if(control){const button=document.createElement('button');button.type='button';button.className='surface-dock';button.textContent='Float';button.title='Float this panel for free movement and resizing; Dock returns it to its original place.';button.setAttribute('aria-label','Float or dock '+title);button.onclick=e=>{e.preventDefault();e.stopPropagation();if(el instanceof HTMLDetailsElement)el.open=true;place(s,floating(s)?'docked':'floating');};handle.append(button);s.button=button;}
  el.addEventListener('pointerdown',()=>{if(floating(s))s.z=frontSurface(el);});
  s.geometry=bindGeometry(el,handle,{grips:s.grips,enabled:()=>!(s.kind==='timeline'&&document.body.classList.contains('timeline-focus')),before:()=>{s.previousPlacement=s.placement;if(el instanceof HTMLDetailsElement)el.open=true;if(!floating(s))place(s,'floating');s.z=frontSurface(el);sync(s);},read:()=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};},write:r=>{s.rect=r;sync(s);},changed:store,cancelled:()=>place(s,s.previousPlacement,{capture:false})});
  s.observer=new ResizeObserver(()=>{if(!el.hidden)sync(s);});s.observer.observe(el);
  if(raw&&['floating','docked','left','right','bottom'].includes(raw.placement))s.placement=raw.placement;if(Number.isFinite(raw?.sideWidth))s.sideWidth=raw.sideWidth;
  sync(s);return s;
 }
 for(const [id,selector]of [['scene','.scene-panel'],['inspector','.inspector']]){const el=document.querySelector(selector),s=register(el,el.querySelector('.panel-title'),{id,persist:true});place(s,s.placement,{capture:false});}
 const bar=document.createElement('div');bar.className='timeline-placement-bar';bar.innerHTML='<strong>Timeline</strong><label>Place <select id="timeline-placement" aria-label="Timeline placement"><option value="bottom">Bottom</option><option value="left">Left of stage</option><option value="right">Right of stage</option><option value="floating">Floating</option></select></label>';
 timeline.prepend(bar);const ts=register(timeline,bar,{id:'timeline',kind:'timeline',persist:true,placement:'bottom',control:false});ts.select=bar.querySelector('select');ts.select.onchange=e=>place(ts,e.target.value);place(ts,['left','right','floating'].includes(ts.placement)?ts.placement:'bottom',{capture:false});
 function effectiveDock(){const preferred=center.dataset.timelinePlacement,effective=['left','right'].includes(preferred)&&(innerWidth<=760||center.clientWidth<460)?'bottom':preferred;if(center.dataset.timelineEffective===effective)return;center.dataset.timelineEffective=effective;notify();}
 new ResizeObserver(effectiveDock).observe(center);document.addEventListener('workspace-layout',effectiveDock);effectiveDock();
 const divider=document.createElement('div');divider.className='timeline-side-divider';divider.tabIndex=0;divider.role='separator';divider.setAttribute('aria-label','Resize side timeline');divider.setAttribute('aria-orientation','vertical');divider.title='Drag to change the stage / timeline widths. Arrow keys resize; double-click resets.';center.append(divider);
 let sideDrag;
 function sideWidth(value){ts.sideWidth=Math.max(240,Math.min(center.clientWidth-160,value));center.style.setProperty('--side-timeline-width',ts.sideWidth+'px');store();}
 divider.onpointerdown=e=>{if(e.button)return;e.preventDefault();divider.focus();sideDrag={id:e.pointerId,x:e.clientX,width:timeline.getBoundingClientRect().width};divider.setPointerCapture(e.pointerId);};
 divider.onpointermove=e=>{if(sideDrag?.id===e.pointerId)sideWidth(sideDrag.width+(e.clientX-sideDrag.x)*(ts.placement==='left'?1:-1));};
 const endSide=(cancel=false)=>{if(!sideDrag)return;const d=sideDrag;sideDrag=null;if(cancel)sideWidth(d.width);if(divider.hasPointerCapture(d.id))divider.releasePointerCapture(d.id);};
 divider.onpointerup=()=>endSide();divider.onpointercancel=()=>endSide(true);divider.onlostpointercapture=()=>endSide();divider.ondblclick=()=>sideWidth(480);
 divider.onkeydown=e=>{if(e.key==='Escape'&&sideDrag){e.preventDefault();e.stopPropagation();endSide(true);}if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();sideWidth(timeline.getBoundingClientRect().width+(e.key==='ArrowRight'?1:-1)*(ts.placement==='left'?1:-1)*(e.shiftKey?40:10));}};
 // Details remain inside their original forms: floating cannot break submit or delegated handlers.
 const selector='.scene-panel details,.viewport details,.viewport-toolbar details,.inspector details,.timeline-menu-group,.timeline-view-tools,.timeline-key-actions,.timeline-tool-launchers,.snap-settings,.viewport-navigation,dialog details,.tool-window-body details';
 function prune(){for(const [key,s]of states)if(!s.el.isConnected){s.observer?.disconnect();s.geometry?.dispose();states.delete(key);document.body.classList.remove('floating-'+s.id);}}
 function discover(){
  prune();
  document.querySelectorAll(selector).forEach(el=>{if(el.dataset.flexibleSurface||el.parentElement.classList.contains('tool-window-body'))return;const handle=el.querySelector(':scope > summary');if(!handle)return;el.dataset.flexibleSurface='true';const id=el.id||'section-'+(++nextSurface);register(el,handle,{id});});
  document.querySelectorAll('dialog,[role="menu"][id$="context-menu"],#control-search-results').forEach(el=>{
   let s=states.get(el);if(!s){const id=el.id||'dialog-'+(++nextSurface),handle=document.createElement('div');handle.className='popup-drag-handle';handle.textContent=(el.querySelector('h1,h2,h3')?.textContent|| (el.matches('dialog')?'Move window':'Move menu'));handle.tabIndex=0;s={el,handle,id,placement:'floating',grips:edgeGrips(el,id),rect:null};states.set(el,s);
    s.geometry=bindGeometry(el,handle,{grips:s.grips,before:()=>{s.rect=fitRect((()=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};})());el.classList.add('popup-positioned');},read:()=>s.rect,write:r=>{s.rect=r;Object.assign(el.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px',margin:'0'});syncEdges(s);}});
    s.observer=new ResizeObserver(()=>syncEdges(s));s.observer.observe(el);
   }
   if(!s.handle.isConnected)el.prepend(s.handle);for(const g of s.grips)if(!g.isConnected)el.append(g);syncEdges(s);
  });
 }
 function syncEdges(s){const r=s.el.getBoundingClientRect();for(const [key,v]of Object.entries({x:r.x,y:r.y,w:r.width,h:r.height})){const name='--surface-'+key,value=v+'px';if(s.el.style.getPropertyValue(name)!==value)s.el.style.setProperty(name,value);}s.el.classList.add('popup-flexible');}
 const candidates=selector+',dialog,[role="menu"][id$="context-menu"],#control-search-results';
 discover();let queued=false;new MutationObserver(records=>{if(queued||!records.some(r=>r.removedNodes.length||r.target.matches?.('dialog,[role="menu"][id$="context-menu"],#control-search-results')||[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches(candidates)||n.querySelector(candidates)))))return;queued=true;queueMicrotask(()=>{queued=false;discover();});}).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('workspace-layout',()=>{for(const s of states.values())if(s.persist)sync(s);});
 window.addEventListener('resize',()=>{endSide(true);for(const s of states.values())if(s.rect){if(s.persist||s.el instanceof HTMLDetailsElement)sync(s);else if(s.el.classList.contains('popup-positioned')){const r=fitRect(s.rect);Object.assign(s.el.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});syncEdges(s);}}});
 document.addEventListener('workspace-layout-reset',()=>{endSide(true);prune();for(const s of states.values()){if(s.kind==='timeline'){s.sideWidth=480;place(s,'bottom',{publish:false});}else if(s.kind==='panel')place(s,'docked',{publish:false});}notify();store();});
}
