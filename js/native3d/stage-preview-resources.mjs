import {makeObject} from './world.mjs';

// Temporary kit props share the existing renderer. They never enter the saved
// project, hierarchy, export or history, and are removed before restoring time.
export async function prepareStagePreview(world,project,valid=()=>true){
 const source=world.project,staged=new Map();let attached=false,disposed=false;
 function dispose(){if(disposed)return;disposed=true;for(const [id,entry]of staged){if(world.entries.get(id)===entry)world.entries.delete(id);entry.dispose();}staged.clear();}
 try{
  for(const n of project.nodes){const original=source.nodes.find(o=>o.id===n.id);if(original){if(original.kind!==n.kind||original.asset!==n.asset)throw Error('This preview needs an unchanged source asset.');continue;}
   const entry=await makeObject(n,project.assets);staged.set(n.id,entry);if(!valid()||world.project!==source)throw Error('Preview cancelled because the scene or selection changed.');
  }
  return {dispose,attach(){if(disposed||attached||!valid()||world.project!==source)throw Error('Preview expired. Try Preview again.');attached=true;for(const [id,e]of staged)world.entries.set(id,e);for(const e of staged.values())(world.entries.get(e.node.parent)?.root||world.content).add(e.root);}};
 }catch(e){dispose();throw e;}
}
