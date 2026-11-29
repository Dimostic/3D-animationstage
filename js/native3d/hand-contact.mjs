export function contactActive(node,time){const c=node?.handContact;return !!c&&time>=c.start&&time<c.end;}
// Keep a stopped pair together after its interval while both authored poses
// remain frozen. A later movement or explicit release resumes ordinary solids.
export function contactMotionActive(node,actor,time,sample){
 const c=node?.handContact;if(!c||!actor||!['push','pull'].includes(c.mode)||(c.released&&time>=c.end)||time<c.start)return false;if(time<c.end)return true;
 return [node,actor].every(n=>{const a=sample(n,c.end),b=sample(n,time);return ['position','rotation','scale'].every(k=>a[k].every((v,i)=>Math.abs(v-b[k][i])<1e-6));});
}
export function validateHandContacts(project,ids){
 const busy=[];
 for(const n of project.nodes){if(n.attachment)busy.push({actorId:n.attachment.actorId,start:n.attachment.start,end:n.attachment.end??Infinity});const c=n.handContact;if(!c)continue;
  const vector=v=>Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<=1000),actor=ids.get(c.actorId);if(c.released!==undefined&&typeof c.released!=='boolean')throw Error('Invalid hand-contact release flag');
  if(actor?.kind!=='character'||['character','camera','light','plane'].includes(n.kind)||n.attachment||n.rest||project.nodes.some(o=>o.seat?.chairId===n.id)||!['push','pull','brace'].includes(c.mode)||!['left','right','both'].includes(c.hand)||!Number.isFinite(c.start)||!Number.isFinite(c.end)||c.start<0||c.end-c.start<.1-1e-6||c.end>project.duration+1e-6||!vector(c.normal)||Math.hypot(...c.normal)<.5)throw Error('Choose a free object, character and valid hand-contact interval.');
  const children=new Set([n.id]);for(let i=0;i<project.nodes.length;i++){const before=children.size;for(const child of project.nodes)if(children.has(child.parent))children.add(child.id);if(children.size===before)break;}for(const child of project.nodes.filter(o=>o.id!==n.id&&children.has(o.id)))if(['character','camera','light'].includes(child.kind)||child.keys.length||child.kind==='model'&&child.clip!==-1||child.rest||child.attachment||child.handContact||child.seat)throw Error('Contact groups may contain only free props and models.');
  for(const side of c.hand==='both'?['left','right']:[c.hand])if(!vector(c.anchors?.[side]))throw Error('Choose valid object-local hand contact points.');
  for(let at=actor;at;at=ids.get(at.parent))if([at,...at.keys].some(t=>Math.max(...t.scale)-Math.min(...t.scale)>1e-6))throw Error('Hand contact needs uniform character/group scale.');
  busy.push({actorId:c.actorId,start:c.start,end:c.end});
 }
 for(let i=0;i<busy.length;i++)for(let j=i+1;j<busy.length;j++)if(busy[i].actorId===busy[j].actorId&&Math.max(busy[i].start,busy[j].start)<Math.min(busy[i].end,busy[j].end)-1e-6)throw Error('A character cannot hold an object and use another hand contact at the same time.');
}
