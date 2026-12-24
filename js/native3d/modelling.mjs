import {Mesh,MeshStandardMaterial,LatheGeometry,TorusGeometry,BoxGeometry,Shape,ExtrudeGeometry,Vector2} from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {validateModelling} from './modelling-data.mjs';
export function modellingGeometry(input){
 const r=validateModelling(input);let g;
 if(r.kind==='soft-box')g=r.radius?new RoundedBoxGeometry(...r.size,r.segments,r.radius):new BoxGeometry(...r.size);
 if(r.kind==='ring'){g=new TorusGeometry(r.radius,r.tube,16,r.segments);g.rotateX(Math.PI/2);}
 if(r.kind==='lathe')g=new LatheGeometry(r.points.map(p=>new Vector2(...p)),r.segments);
 if(r.kind==='extrude'){const s=new Shape(r.points.map(p=>new Vector2(...p)));g=new ExtrudeGeometry(s,{depth:r.depth,bevelEnabled:r.bevel>0,bevelSize:r.bevel,bevelThickness:r.bevel,bevelSegments:2,curveSegments:1,steps:1});}
 g.computeBoundingBox();if(r.anchor!=='origin')g.translate(0,-g.boundingBox.min.y,0);g.computeBoundingBox();g.computeVertexNormals();if(g.attributes.position.count>150000||!Array.from(g.attributes.position.array).every(Number.isFinite)){g.dispose();throw Error('Construction exceeds the supported geometry budget');}return g;
}
export async function makeModellingAsset(recipe,name='3D construction',color='#7296b8'){
 const geometry=modellingGeometry(recipe),material=new MeshStandardMaterial({color,roughness:.65}),mesh=new Mesh(geometry,material);mesh.name=name;
 try{const buffer=await new GLTFExporter().parseAsync(mesh,{binary:true}),hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',buffer))].map(v=>v.toString(16).padStart(2,'0')).join('');let raw='';const bytes=new Uint8Array(buffer);for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));return {name:name.replace(/\.glb$/i,'')+'.glb',type:'glb',data:'data:model/gltf-binary;base64,'+btoa(raw),modelling:{version:1,recipe:validateModelling(recipe),hash}};}finally{geometry.dispose();material.dispose();}
}
