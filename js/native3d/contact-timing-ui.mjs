import {contactPhaseLengths} from './body-contact-motions.mjs';

export function mountContactTiming(form,c,{getWorld}){
 const group=document.createElement('details');group.dataset.contactPhases='';
 group.innerHTML='<summary>Reach, hold and return timing</summary><p class="hint">Adjust one phase without stretching the other two. Length updates to their total. Editing Length scales all three together. Save contact timing applies everything; review playback after changing speed.</p><div class="paired"><label>Reach (s)<input data-contact-phase="0" type="number" step="any"></label><label>Hold (s)<input data-contact-phase="1" type="number" step="any"></label><label>Return (s)<input data-contact-phase="2" type="number" step="any"></label></div><p class="hint">Inspect saved phases (unapplied values are not previewed):</p><div class="paired" data-contact-phase-jumps></div>';
 const fields=[...group.querySelectorAll('[data-contact-phase]')];let edited=false;
 const read=()=>fields.map(el=>el.value.trim()?Number(el.value):NaN),write=values=>values.forEach((v,i)=>fields[i].value=Number(v.toPrecision(12)));
 write(contactPhaseLengths(c));
 for(const field of fields)field.addEventListener('input',()=>{edited=true;const values=read();if(values.every(Number.isFinite))form.elements.duration.value=Number(values.reduce((a,b)=>a+b,0).toPrecision(12));});
 form.elements.duration.addEventListener('input',()=>{const values=read(),total=values.reduce((a,b)=>a+b,0),length=Number(form.elements.duration.value);if(Number.isFinite(length)&&length>0){const ratios=values.every(v=>Number.isFinite(v)&&v>=0)&&total>0?values.map(v=>v/total):[c.phases[0],c.phases[1]-c.phases[0],1-c.phases[1]];write(ratios.map(v=>v*length));}});
 for(const [i,label]of ['Start','Contact','Release','Finish'].entries()){
  const button=document.createElement('button');button.type='button';button.dataset.contactPhaseJump=String(i);const t=c.start+[0,...c.phases,1][i]*c.duration;button.textContent=label+' '+Number(t.toFixed(3))+' s';button.title='Pause and inspect the saved '+label.toLowerCase()+' frame';
  button.onclick=()=>{const w=getWorld();if(w.exporting)return;w.stop();w.seek(t);};group.querySelector('[data-contact-phase-jumps]').append(button);
 }
 form.append(group);form.querySelector('[type=submit]').textContent='Save contact timing';
 return {phaseLengths:()=>edited?read():undefined,afterSave(ok){if(ok&&group.open)document.querySelector('[data-contact-phases]')?.setAttribute('open','');}};
}
