import {validateProject} from './project.mjs';
import {keyEditReason} from './keyframe-tools.mjs';
export function compileModelRoutine(project,id,clips,rows,{start=0,extend=true}={}){
 const p=validateProject(project),n=p.nodes.find(n=>n.id===id);if(n?.kind!=='model')throw Error('Select an imported animated model');const why=keyEditReason(p,n);if(why)throw Error(why);if(n.handContact)throw Error('Release the hand-contact link before scheduling a model routine');
 if(!Number.isFinite(start)||start<0||!Array.isArray(rows)||!rows.length||rows.length>40)throw Error('Choose a start and 1-40 sequence steps');let at=start;const added=[];
 for(const row of rows){const matches=clips.filter(c=>c.name===row.animation),c=matches[0],from=row.from??0,to=row.to??c?.duration;
  if(matches.length!==1||!c?.duration||![from,to,row.duration].every(Number.isFinite)||from<0||to<=from||to>c.duration+.000001||row.duration<.1||!Number.isInteger(row.repeat)||row.repeat<1||row.repeat>20)throw Error('Each step needs a uniquely named clip, valid source range, duration and 1-20 repeats');
  for(let i=0;i<row.repeat;i++){if(at+row.duration>600)throw Error('Sequence exceeds the 600-second scene limit');added.push({id:crypto.randomUUID(),name:c.name+(row.repeat>1?' '+(i+1)+'/'+row.repeat:''),animation:c.name,start:at,duration:row.duration,range:[from,to]});at+=row.duration;}
 }
 if((n.modelClips?.length||0)+added.length>100)throw Error('Use at most 100 model clips per object');if(!extend&&at>p.duration+.000001)throw Error('Sequence exceeds the scene; enable Extend scene or shorten it');for(const c of added)if(n.modelClips?.some(o=>o.start<c.start+c.duration-.000001&&o.start+o.duration>c.start+.000001))throw Error('Choose a free interval on this model track');n.modelClips=[...(n.modelClips||[]),...added].sort((a,b)=>a.start-b.start);n.clip=-1;p.duration=Math.max(p.duration,at);return {project:validateProject(p),clips:added,start,end:at};
}
