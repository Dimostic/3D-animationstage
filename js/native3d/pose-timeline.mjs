import {poseKey,movePoseKey,putPoseKey} from './pose-operations.mjs';
// Pose corrections are discrete keys, not resizable action clips.
export function mountPoseTimeline({getWorld,getProject,getSelected,choose,update,status,getZoom,snap,copyPose,pastePose,hasPoseClipboard}){
 const actor=(p,ref)=>p.nodes.find(n=>n.id===ref.actorId);
 async function move(ref,time,form){const at=Number(time.toFixed(6));const ok=await update(p=>movePoseKey(actor(p,ref),Number(ref.id),at,p.duration),form);if(ok)choose({...ref,id:String(at)},false);return ok;}
 function edit(ref){document.dispatchEvent(new CustomEvent('pose-studio-request',{detail:{actorId:ref.actorId,time:Number(ref.id),editPose:true}}));}
 function marker(lane,node,key){
  const ref={kind:'pose',actorId:node.id,id:String(key.time)},b=document.createElement('button');b.type='button';b.className='pose-timeline-key';b.dataset.poseTime=key.time;b.dataset.poseActor=node.id;b.textContent='◆';b.style.left=key.time*getZoom()+'px';
  const label=node.name+' pose at '+key.time.toFixed(3)+' s'+(Object.keys(key.joints).length?'':' (neutral)');b.setAttribute('aria-label',label);b.title=label+'. Drag to retime; double-click to edit joints; Delete removes this key.';
  b.setAttribute('aria-pressed',String(getSelected()?.kind==='pose'&&getSelected()?.actorId===node.id&&getSelected()?.id===ref.id));
  b.onclick=()=>choose(ref);b.ondblclick=()=>edit(ref);let drag=null;
  const reset=()=>{drag=null;b.style.left=key.time*getZoom()+'px';b.classList.remove('dragging');};
  b.onpointerdown=e=>{if(e.button!==0||getWorld().exporting||getWorld().editLocked(node.id))return;e.preventDefault();e.stopPropagation();choose(ref);b.focus();drag={id:e.pointerId,x:e.clientX,time:key.time};b.setPointerCapture(e.pointerId);};
  b.onpointermove=e=>{if(!drag)return;const step=e.altKey?.01:.1;drag.time=Math.max(0,Math.min(getProject().duration,snap(key.time+Math.round((e.clientX-drag.x)/getZoom()/step)*step,[key.time])));b.style.left=drag.time*getZoom()+'px';b.classList.add('dragging');};
  b.onpointerup=e=>{if(!drag)return;const time=drag.time;drag=null;if(b.hasPointerCapture(e.pointerId))b.releasePointerCapture(e.pointerId);if(Math.abs(time-key.time)>1e-6)void move(ref,time);else reset();};b.onpointercancel=b.onlostpointercapture=()=>{if(drag)reset();};
  b.onkeydown=e=>{if(e.key==='Escape'&&drag){e.preventDefault();e.stopPropagation();reset();return;}if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();if(!getWorld().editLocked(node.id))void move(ref,key.time+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?1:.1));}if(e.key==='Delete'){e.preventDefault();e.stopPropagation();choose(ref,false);document.querySelector('[data-pose-key-delete-timeline]')?.click();}};
  b.oncontextmenu=e=>{e.preventDefault();choose(ref,false);document.querySelector('[data-pose-key-edit-timeline]')?.focus();status('Pose key selected. Edit, copy, retime or delete it in Clip Properties.');};lane.append(b);
 }
 function editor(container,ref,remove){
  const node=actor(getProject(),ref),key=poseKey(node,ref.id);if(!key)return;
  const form=document.createElement('form');form.className='timeline-clip-form';form.innerHTML='<strong>Character pose key</strong><label>Time (s)<input name="time" type="number" min="0" step="any" required></label><button type="submit">Save key time</button><button type="button" data-pose-key-edit-timeline>Edit pose on stage</button><button type="button" data-pose-key-copy-timeline>Copy pose</button><button type="button" data-pose-key-paste-timeline>Paste pose at playhead</button><button type="button" data-pose-key-neutral-timeline>Add neutral at playhead</button><button type="button" data-pose-key-delete-timeline>Delete pose key</button><p class="hint">Drag diamonds to change timing. Pose keys blend smoothly; the last key holds. Add a neutral key to return to the generated animation. Keys do not have a length.</p><output role="status" data-timing-error></output>';
  form.elements.time.value=key.time;form.elements.time.max=getProject().duration;
  const button=attr=>form.querySelector('[data-pose-key-'+attr+'-timeline]');
  const locked=getWorld().editLocked(node.id)||getWorld().exporting;
  form.querySelectorAll('button,input').forEach(b=>b.disabled=locked);
  form.onsubmit=e=>{e.preventDefault();void move(ref,Number(form.elements.time.value),form);};button('edit').onclick=()=>edit(ref);
  button('copy').onclick=()=>{copyPose(ref);status('Pose copied. Choose a character and a free playhead time, then Paste pose.');button('paste').disabled=locked;};
  button('paste').disabled=locked||!hasPoseClipboard();
  button('paste').onclick=()=>pastePose(getWorld().selected||ref.actorId);
  button('neutral').onclick=async()=>{const time=getWorld().time,ok=await update(p=>putPoseKey(actor(p,ref),time,{},p.duration));if(ok)choose({...ref,id:String(time)},false);};button('delete').onclick=remove;container.append(form);
 }
 return {marker,editor};
}
