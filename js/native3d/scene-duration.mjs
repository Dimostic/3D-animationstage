import {validateProject} from './project.mjs';

// Name the authored content preventing a shorter scene; never discard it implicitly.
export function setSceneDuration(p,length){
 if(!Number.isFinite(length)||length<.1||length>600)throw Error('Scene length must be between 0.1 and 600 seconds.');
 const blockers=[];
 const check=(end,name)=>{if(end>length+1e-8)blockers.push({end,name});};
 for(const c of p.cameraShots)check(c.start+c.duration,'Camera: '+c.name);
 for(const c of p.speech)check(c.start+c.sourceEnd-c.sourceStart,'Speech: '+c.name);
 for(const n of p.nodes){
  for(const k of n.keys)check(k.time,n.name+' transform key');
  for(const k of n.poseKeys||[])check(k.time,n.name+' pose key');
  check(n.action.start,n.name+' action start');
  for(const c of n.actionClips||[])check(c.start+c.duration,n.name+' / '+c.name);
  for(const c of n.interactions||[])check(c.start+c.duration,n.name+' interaction');
  if(n.seat){check(n.seat.start+n.seat.sitDuration,n.name+' Sit');if(n.seat.standAt!==null)check(n.seat.standAt+n.seat.standDuration,n.name+' Stand');}
  for(const field of ['attachment','handContact','rest'])if(n[field]){check(n[field].start,n.name+' '+field+' start');check(n[field].end,n.name+' '+field+' end');}
  if(n.collision?.mode==='range')check(n.collision.end,n.name+' solid range');
  for(const r of Object.values(n.collision?.exceptionTiming||{}))if(r.mode==='range')check(r.end,n.name+' collision exception');
 }
 if(blockers.length){blockers.sort((a,b)=>b.end-a.end);const first=blockers[0];throw Error('Scene is still '+p.duration+' s. “'+first.name+'” reaches '+first.end.toFixed(2)+' s'+(blockers.length>1?' ('+blockers.length+' items extend beyond '+length+' s).':'.')+' Shorten or move that content first, or use View & Range → Set Out to preview a shorter range.');}
 const next={...p,duration:length};validateProject(next);p.duration=length;
}
