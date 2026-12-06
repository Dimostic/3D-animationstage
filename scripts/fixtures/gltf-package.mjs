import {deflateSync} from 'node:zlib';
import {reviewFixtureGLB} from './model-review.mjs';
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=c>>>1^(c&1?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function png(){const signature=Buffer.from([137,80,78,71,13,10,26,10]),chunk=(name,data)=>{const type=Buffer.from(name),out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length,0);type.copy(out,4);data.copy(out,8);out.writeUInt32BE(crc32(Buffer.concat([type,data])),out.length-4);return out;},header=Buffer.alloc(13);header.writeUInt32BE(1,0);header.writeUInt32BE(1,4);header[8]=8;header[9]=6;return Buffer.concat([signature,chunk('IHDR',header),chunk('IDAT',deflateSync(Buffer.from([0,220,60,40,255]))),chunk('IEND',Buffer.alloc(0))]);}
export function gltfPackageFixture(){
 const glb=reviewFixtureGLB(),size=glb.readUInt32LE(12),doc=JSON.parse(glb.subarray(20,20+size).toString()),bin=glb.subarray(28+size),uv=Buffer.from(new Float32Array([0,0,1,1,0,1]).buffer);
 for(const view of doc.bufferViews){view.buffer=view.byteOffset>=96?1:0;if(view.buffer===1)view.byteOffset-=96;}
 doc.buffers=[{byteLength:96,uri:'../buffers/mesh%20data.bin'},{byteLength:bin.length-96+uv.length,uri:'../buffers/rig.bin'}];doc.bufferViews.push({buffer:1,byteOffset:bin.length-96,byteLength:uv.length});doc.accessors.push({bufferView:doc.bufferViews.length-1,componentType:5126,count:3,type:'VEC2'});doc.meshes[0].primitives[0].attributes.TEXCOORD_0=doc.accessors.length-1;doc.images=[{uri:'../textures/Tiny%20color.png'}];doc.textures=[{source:0}];doc.materials[0].pbrMetallicRoughness.baseColorTexture={index:0};
 const files=new Map([['bundle/models/scene.gltf',Buffer.from(JSON.stringify(doc))],['bundle/buffers/mesh data.bin',bin.subarray(0,96)],['bundle/buffers/rig.bin',Buffer.concat([bin.subarray(96),uv])],['bundle/textures/Tiny color.png',png()]]);return {doc,files,model:'bundle/models/scene.gltf'};
}
