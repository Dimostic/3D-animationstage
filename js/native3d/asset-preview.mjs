import {Box3,Vector3,Group} from 'three';
import {createProject,createNode} from './project.mjs';
import {makeObject} from './world.mjs';
export function previewProject(project,{popup,label='3D preview',bounds}={}){
 if(bounds&&!bounds.isEmpty()){const target=bounds.getCenter(new Vector3()),size=Math.max(.3,bounds.getSize(new Vector3()).length());project.view={position:target.clone().add(new Vector3(size,size*.5,size*1.5)).toArray(),target:target.toArray()};project.camera={...structuredClone(project.view),fov:45};}
 const event=new CustomEvent('preview-window-request',{detail:{project,popup,view:'editor',keepProjectView:true,label},cancelable:true});document.dispatchEvent(event);if(event.defaultPrevented)throw Error('Allow popups for this site');
}
export function placePreviewEntry(entry,node){entry.root.position.fromArray(node.position);entry.root.rotation.fromArray(node.rotation);entry.root.scale.fromArray(node.scale);entry.root.visible=node.visible;entry.root.updateMatrixWorld(true);}
export async function resourceBounds(project){const entries=new Map(),root=new Group();try{for(const n of project.nodes){const e=await makeObject(n,project.assets);placePreviewEntry(e,n);entries.set(n.id,e);}for(const n of project.nodes)(n.parent?entries.get(n.parent).root:root).add(entries.get(n.id).root);root.updateMatrixWorld(true);return new Box3().setFromObject(root,true);}finally{for(const e of entries.values())e.dispose();}}
export async function assetPreview(asset,options={},popup){
 const node=createNode('model',{...options,asset:'preview',parent:null,position:[0,0,0]}),entry=await makeObject(node,{preview:asset});
 try{placePreviewEntry(entry,node);const bounds=new Box3().setFromObject(entry.root,true),lift=-bounds.min.y;node.position[1]=lift;bounds.translate(new Vector3(0,lift,0));const p=createProject();p.assets.preview=asset;p.nodes=[node,createNode('plane',{scale:[6,1,6],color:'#405465'}),createNode('light',{position:[3,5,5],color:'#ffffff'})];previewProject(p,{popup,label:'Asset preview - not applied',bounds});}finally{entry.dispose();}
}
