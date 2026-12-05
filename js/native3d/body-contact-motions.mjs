// A contact motion owns ordinary pose/root keys. The runtime still samples
// those portable keys; this metadata gives the editor an atomic timing handle.
const EPS=1e-7,inside=(t,c)=>t>=c.start-EPS&&t<=c.start+c.duration+EPS;
const clone=x=>structuredClone(x),finite=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const id=value=>typeof value==='string'&&value.length>0&&value.length<=160;
export const contactMotionAt=(node,time)=>(node.contactMotions||[]).find(c=>inside(time,c));
export const contactMotion=(node,motionId)=>node?.contactMotions?.find(c=>c.id===motionId);
function actor(p,actorId){const n=p.nodes.find(n=>n.id===actorId&&n.kind==='character');if(!n)throw Error('Choose a native character');let parent=n;while(parent){if(parent.locked)throw Error('Unlock the character and its parent group first');parent=p.nodes.find(n=>n.id===parent.parent);}return n;}
function rootsMatch(a,b){return ['position','rotation','scale'].every(name=>a[name].every((v,i)=>Math.abs(v-b[name][i])<1e-9));}
export function validateContactMotionNode(n,duration){
 for(const keys of [n.poseKeys||[],n.keys]){let previous=-1;for(const k of keys){if(!finite(k.time,0,duration)||k.time<=previous)throw Error('Contact edits must preserve ordered, separate key times');previous=k.time;}}
 const groups=n.contactMotions===undefined?[]:n.contactMotions;
 if(!Array.isArray(groups)||groups.length>100||groups.length&&n.kind!=='character')throw Error('Body contact clips belong to characters (maximum 100)');
 const ids=new Set();for(const c of groups){
  if(!c||!id(c.id)||ids.has(c.id)||!id(c.name)||!finite(c.start,0,duration)||!finite(c.duration,.1,600)||c.start+c.duration>duration+EPS||typeof c.rootMotion!=='boolean'||!Array.isArray(c.phases)||c.phases.length!==2||!finite(c.phases[0],0,1)||!finite(c.phases[1],0,1)||c.phases[0]<=0||c.phases[1]<c.phases[0]||c.phases[1]>=1)throw Error('Invalid body contact clip or timing');
  ids.add(c.id);const poses=(n.poseKeys||[]).filter(k=>k.contactMotionId===c.id),roots=n.keys.filter(k=>k.contactMotionId===c.id),leads=n.keys.filter(k=>k.contactMotionLead===c.id);
  if(poses.length<2||Math.abs(poses[0].time-c.start)>EPS||Math.abs(poses.at(-1).time-c.start-c.duration)>EPS||poses.some(k=>!inside(k.time,c))||(n.poseKeys||[]).some(k=>inside(k.time,c)&&k.contactMotionId!==c.id))throw Error('Body contact pose keys are linked. Use the contact clip or Ungroup before editing their timing.');
  if(c.rootMotion){
   if(roots.length!==poses.length||roots.some((k,i)=>Math.abs(k.time-poses[i].time)>EPS)||n.keys.some(k=>inside(k.time,c)&&k.contactMotionId!==c.id))throw Error('Body contact position and pose keys must stay together. Use the clip or Ungroup first.');
   if(leads.length!==(c.start>0?1:0)||leads.some(k=>k.time!==0||!rootsMatch(k,roots[0])))throw Error('Body contact start position is linked. Ungroup before editing its holding key.');
  }else if(roots.length||leads.length)throw Error('This contact clip does not own position keys');
 }
 const sorted=[...groups].sort((a,b)=>a.start-b.start);for(let i=1;i<sorted.length;i++)if(sorted[i].start<=sorted[i-1].start+sorted[i-1].duration+EPS)throw Error('Body contact clips need separate, free intervals');
 for(const k of [...(n.poseKeys||[]),...n.keys])for(const field of ['contactMotionId','contactMotionLead'])if(k[field]!==undefined&&(!id(k[field])||!ids.has(k[field])||field==='contactMotionLead'&&(!n.keys.includes(k)||k.contactMotionId!==undefined)))throw Error('Orphaned body contact key');
}
export function validateContactMotions(p){for(const n of p.nodes)validateContactMotionNode(n,p.duration);}
function commit(n,next){n.keys=next.keys;n.poseKeys=next.poseKeys;if(next.contactMotions?.length)n.contactMotions=next.contactMotions;else delete n.contactMotions;}
function leadKey(n,c){
 n.keys=n.keys.filter(k=>k.contactMotionLead!==c.id);
 if(c.rootMotion&&c.start>0){if(n.keys.some(k=>k.time===0))throw Error('A position key already occupies scene start. Ungroup before moving this contact.');const first=n.keys.find(k=>k.contactMotionId===c.id);const lead=clone(first);delete lead.contactMotionId;lead.time=0;lead.contactMotionLead=c.id;n.keys.push(lead);n.keys.sort((a,b)=>a.time-b.time);}
}
export function saveContactMotion(p,plan,name){
 const n=actor(p,plan.actorId),next=clone(n),c={id:crypto.randomUUID(),name,start:plan.start,duration:plan.end-plan.start,rootMotion:!!plan.rootMotion,phases:[plan.options.reach/(plan.end-plan.start),(plan.options.reach+plan.options.hold)/(plan.end-plan.start)]};
 if(!plan.ready||!finite(c.duration,.1,600)||plan.keys.length<2)throw Error('Prepare a valid movement first');
 if((next.poseKeys||[]).some(k=>inside(k.time,c)))throw Error('Existing pose keys occupy this interval. Choose a free start time or move those keys first.');
 if(c.rootMotion&&next.keys.length)throw Error('Root transform keys changed. Prepare the preview again.');
 next.poseKeys=[...(next.poseKeys||[]),...plan.keys.map(k=>({time:k.time,joints:clone(k.joints),strength:1,easing:k.easing||'linear',contactMotionId:c.id}))].sort((a,b)=>a.time-b.time);
 if(c.rootMotion)next.keys=plan.keys.map(k=>({time:k.time,...clone(k.transform),contactMotionId:c.id}));
 (next.contactMotions??=[]).push(c);next.contactMotions.sort((a,b)=>a.start-b.start);leadKey(next,c);validateContactMotionNode(next,p.duration);
 if(next.poseKeys.length>1000||next.keys.length>1000)throw Error('Use at most 1000 pose or position keys');commit(n,next);return c;
}
export function retimeContactMotion(p,actorId,motionId,{start,duration,extendScene=false}){
 const n=actor(p,actorId),next=clone(n),c=contactMotion(next,motionId);if(!c)throw Error('Choose a saved body contact clip');
 start??=c.start;duration??=c.duration;const stop=start+duration;if(!finite(start,0,600)||!finite(duration,.1,600)||stop>600+EPS)throw Error('Keep the contact inside 0-600 seconds');if(stop>p.duration+EPS&&!extendScene)throw Error('Enable Extend scene to fit, or shorten this contact');
 const before={...c},scale=duration/c.duration;
 for(const [keys,field]of [[next.poseKeys,'pose'],[next.keys,'position']]){
  if(field==='position'&&!c.rootMotion)continue;
  const owned=keys.filter(k=>k.contactMotionId===c.id),foreign=keys.filter(k=>k.contactMotionId!==c.id&&k.contactMotionLead!==c.id);
  if(foreign.some(k=>k.time>=start-EPS&&k.time<=stop+EPS))throw Error('Another '+field+' key occupies the new interval. Choose a free time.');
  for(const [i,k]of owned.entries())k.time=i===0?start:i===owned.length-1?stop:start+(k.time-before.start)*scale;
  keys.sort((a,b)=>a.time-b.time);
 }
 Object.assign(c,{start,duration});leadKey(next,c);validateContactMotionNode(next,Math.max(p.duration,stop));commit(n,next);if(extendScene)p.duration=Math.max(p.duration,stop);return c;
}
export function removeContactMotion(p,actorId,motionId){const n=actor(p,actorId);if(!contactMotion(n,motionId))throw Error('Choose a saved body contact clip');const next=clone(n);next.poseKeys=(next.poseKeys||[]).filter(k=>k.contactMotionId!==motionId);next.keys=next.keys.filter(k=>k.contactMotionId!==motionId&&k.contactMotionLead!==motionId);next.contactMotions=next.contactMotions.filter(c=>c.id!==motionId);validateContactMotionNode(next,p.duration);commit(n,next);}
export function ungroupContactMotion(p,actorId,motionId){const n=actor(p,actorId);if(!contactMotion(n,motionId))throw Error('Choose a saved body contact clip');const next=clone(n);for(const k of [...next.poseKeys,...next.keys]){if(k.contactMotionId===motionId)delete k.contactMotionId;if(k.contactMotionLead===motionId)delete k.contactMotionLead;}next.contactMotions=next.contactMotions.filter(c=>c.id!==motionId);validateContactMotionNode(next,p.duration);commit(n,next);}
