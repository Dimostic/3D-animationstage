import {validateProject} from './project.mjs';
// Scene-specific anchors remain ordinary foot-plant clips, outside pose recipes.
export function amendSequenceFeet(result,actorId,edits){
 if(!edits.size)return result;
 const project=structuredClone(result.project),node=project.nodes.find(n=>n.id===actorId);
 if(node?.kind!=='character')throw Error('Choose a native character');
 for(let at=node;at;at=project.nodes.find(n=>n.id===at.parent))if(at.locked)throw Error('Unlock the character and its group first');
 const holds=new Map((node.footPlants||[]).map(c=>[c.id,c]));
 for(const [id,value]of edits){if(value&&value.id!==id)throw Error('Foot-hold edit IDs must match');if(value)holds.set(id,structuredClone(value));else holds.delete(id);}
 node.footPlants=[...holds.values()];
 return {...result,project:validateProject(project),warnings:[...result.warnings,'Foot holds override reachable leg corrections. Their scene timing is independent of the pose recipe.']};
}
