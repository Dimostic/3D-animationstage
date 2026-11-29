// Geometry only: never moves form controls between parents or touches scene data.
export const directions=['n','s','e','w','ne','nw','se','sw'];
let front=500;
export function frontSurface(el){el.style.zIndex=String(++front);return front;}
export function resizeRect(r,edge,dx,dy,minWidth=220,minHeight=120){
 const next={...r};
 if(edge.includes('e'))next.width=Math.max(minWidth,r.width+dx);
 if(edge.includes('s'))next.height=Math.max(minHeight,r.height+dy);
 if(edge.includes('w')){next.width=Math.max(minWidth,r.width-dx);next.x=r.x+r.width-next.width;}
 if(edge.includes('n')){next.height=Math.max(minHeight,r.height-dy);next.y=r.y+r.height-next.height;}
 return next;
}
export function fitRect(r){
 const width=Math.min(Math.max(180,r.width),innerWidth-16),height=Math.min(Math.max(90,r.height),innerHeight-16);
 return {width,height,x:Math.max(8,Math.min(innerWidth-width-8,r.x)),y:Math.max(8,Math.min(innerHeight-height-8,r.y))};
}
export function edgeGrips(el,title){
 return directions.map(edge=>{const grip=document.createElement('span');grip.className='surface-edge';grip.dataset.resizeEdge=edge;grip.tabIndex=0;grip.role='separator';grip.setAttribute('aria-label',`Resize ${title} ${edge.toUpperCase()} edge`);grip.title='Drag to resize; arrow keys adjust this edge. Shift: larger steps.';el.append(grip);return grip;});
}
export function bindGeometry(el,handle,{grips=edgeGrips(el,'panel'),enabled=()=>true,before=()=>{},changed=()=>{},cancelled=()=>{},read=()=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};},write=r=>{Object.assign(el.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});}}={}){
 let drag,moved=false;
 const finish=(cancel=false)=>{if(!drag)return;const d=drag;drag=null;if(cancel&&d.started){write(d.rect);cancelled();}if(d.target.hasPointerCapture(d.id))d.target.releasePointerCapture(d.id);document.body.classList.remove('moving-surface');changed();};
 for(const target of [handle,...grips]){
  target.addEventListener('pointerdown',e=>{if(e.button!==0||drag||!enabled()||e.target.closest('button,input,select,a,textarea'))return;e.preventDefault();e.stopPropagation();moved=false;target.focus({preventScroll:true});drag={rect:read(),x:e.clientX,y:e.clientY,id:e.pointerId,target,edge:target.dataset.resizeEdge,started:false};target.setPointerCapture(e.pointerId);document.body.classList.add('moving-surface');});
  target.addEventListener('pointermove',e=>{if(!drag||drag.target!==target||e.pointerId!==drag.id)return;const d=drag,dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.started){if(Math.abs(dx)+Math.abs(dy)<=3)return;before();d.rect=read();d.started=true;}moved=true;write(fitRect(d.edge?resizeRect(d.rect,d.edge,dx,dy):{...d.rect,x:d.rect.x+dx,y:d.rect.y+dy}));});
  target.addEventListener('click',e=>{if(moved&&!e.target.closest('button,input,select,a,textarea')){e.preventDefault();e.stopPropagation();moved=false;}},true);
  target.addEventListener('pointerup',()=>finish());target.addEventListener('pointercancel',()=>finish(true));target.addEventListener('lostpointercapture',()=>finish());
  target.addEventListener('keydown',e=>{if(e.target!==target&&e.target.closest('button,input,select,a,textarea'))return;if(e.key==='Escape'&&drag){e.preventDefault();e.stopPropagation();finish(true);return;}if(!enabled()||!e.key.startsWith('Arrow'))return;e.preventDefault();e.stopPropagation();before();const step=e.shiftKey?40:10,dx=e.key==='ArrowRight'?step:e.key==='ArrowLeft'?-step:0,dy=e.key==='ArrowDown'?step:e.key==='ArrowUp'?-step:0,r=read(),edge=target.dataset.resizeEdge;write(fitRect(edge?resizeRect(r,edge,dx,dy):{...r,x:r.x+dx,y:r.y+dy}));changed();});
 }
 const onBlur=()=>finish(true);window.addEventListener('blur',onBlur);
 return {cancel:()=>finish(true),dispose:()=>{finish(true);window.removeEventListener('blur',onBlur);}};
}
