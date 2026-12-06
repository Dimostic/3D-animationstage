export const MODEL_BYTES=32*1024*1024,PACKAGE_BYTES=64*1024*1024,PACKAGE_FILES=256;
const decoder=new TextDecoder(),encoder=new TextEncoder(),align=n=>Math.ceil(n/4)*4;
const compressed=['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_meshopt_compression','KHR_texture_basisu'];
const supported=new Set(['KHR_lights_punctual','KHR_materials_clearcoat','KHR_materials_dispersion','KHR_materials_ior','KHR_materials_sheen','KHR_materials_specular','KHR_materials_transmission','KHR_materials_iridescence','KHR_materials_anisotropy','KHR_materials_unlit','KHR_materials_volume','KHR_texture_transform','KHR_mesh_quantization','KHR_materials_emissive_strength','EXT_materials_bump','EXT_texture_webp','EXT_mesh_gpu_instancing']);
export function checkAbort(signal){if(signal?.aborted)throw Error('Model preparation cancelled');}
export function packagePath(path){
 if(typeof path!=='string'||!path||path.length>1024||/[\\\x00-\x1f]/.test(path)||path.startsWith('/')||/^[a-z][a-z\d+.-]*:/i.test(path))throw Error('Use relative package paths without drives, backslashes or control characters');
 const parts=[];for(const part of path.split('/')){if(!part||part==='.')continue;if(part==='..'){if(!parts.length)throw Error('A resource path escapes the selected package');parts.pop();}else parts.push(part);}if(!parts.length)throw Error('Empty package path');return parts.join('/');
}
export function resourcePath(modelPath,uri){
 if(typeof uri!=='string'||!uri||uri!==uri.trim()||uri.startsWith('/')||/^[a-z][a-z\d+.-]*:/i.test(uri)||/[?#\\\x00-\x1f]/.test(uri))throw Error('Use packaged relative resources; external URLs, absolute paths and URL queries are not loaded');
 const decoded=uri.split('/').map(part=>{let text;try{text=decodeURIComponent(part);}catch{throw Error('Invalid resource path encoding');}if(/[\/\\\x00-\x1f]/.test(text))throw Error('Invalid encoded resource path');return text;}).join('/');
 return packagePath(modelPath.slice(0,modelPath.lastIndexOf('/')+1)+decoded);
}
function embedded(uri){
 const match=/^data:([^;,]+);base64,([A-Za-z0-9+/]*={0,2})$/.exec(uri);if(!match||match[2].length%4!==0)throw Error('Use base64 embedded buffers/images or packaged resource files');if(match[2].length>Math.ceil(MODEL_BYTES/3)*4)throw Error('Embedded resource exceeds the 32 MiB model limit');
 let bytes;try{bytes=Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0));}catch{throw Error('Invalid base64 resource');}return {bytes,mime:match[1].toLowerCase()};
}
export function imageMime(bytes){
 if(bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'image/png';
 if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
 if(bytes.length>=12&&decoder.decode(bytes.subarray(0,4))==='RIFF'&&decoder.decode(bytes.subarray(8,12))==='WEBP')return 'image/webp';
 throw Error('Textures must be PNG, JPEG or WebP images. Compressed KTX2 textures need a decoder that is not enabled yet.');
}
export async function packGLTF(input,modelPath,read,{signal,onProgress,validateImage}={}){
 checkAbort(signal);let doc;try{doc=JSON.parse(typeof input==='string'?input:decoder.decode(input));}catch{throw Error('The selected glTF file is not valid JSON');}
 if(doc?.asset?.version!=='2.0'||doc.asset.minVersion&&doc.asset.minVersion!=='2.0')throw Error('Import a glTF 2.0 model');
 for(const field of ['buffers','bufferViews','images','extensionsUsed','extensionsRequired'])if(doc[field]!==undefined&&!Array.isArray(doc[field]))throw Error('Invalid glTF '+field);
 const extensions=[...(doc.extensionsUsed||[]),...(doc.extensionsRequired||[])];if(extensions.some(x=>compressed.includes(x)))throw Error('This model uses compressed geometry/textures. Export an uncompressed glTF/GLB until its decoder is supported.');
 for(const ext of doc.extensionsRequired||[])if(!supported.has(ext))throw Error('Required glTF extension is not supported: '+ext);
 if((doc.buffers?.length||0)+(doc.images?.length||0)>PACKAGE_FILES)throw Error('Use at most 256 model resources');
 const chunks=[],offsets=[],warnings=[],used=new Set();let length=0;
 if(doc.buffers?.some(b=>b.name||b.extras||b.extensions))warnings.push('Buffer-level labels/metadata are not retained when buffers are combined. Keep the original package.');
 function append(bytes){const offset=align(length);if(offset+bytes.length>MODEL_BYTES)throw Error('Prepared GLB exceeds the 32 MiB model limit');chunks.push({offset,bytes});length=offset+bytes.length;return offset;}
 async function resource(uri){checkAbort(signal);if(typeof uri!=='string')throw Error('A glTF buffer or image is missing its resource URI');if(uri.startsWith('data:'))return embedded(uri);const path=resourcePath(modelPath,uri);used.add(path);const bytes=await read(path,signal);checkAbort(signal);return {bytes};}
 for(const [i,buffer]of (doc.buffers||[]).entries()){
  if(!Number.isSafeInteger(buffer?.byteLength)||buffer.byteLength<0||buffer.byteLength>MODEL_BYTES)throw Error('Invalid glTF buffer length');const {bytes}=await resource(buffer.uri);if(bytes.length<buffer.byteLength)throw Error('Buffer is shorter than its declared length: '+buffer.uri);offsets[i]=append(bytes.subarray(0,buffer.byteLength));onProgress?.('Packing buffer '+(i+1));
 }
 for(const view of doc.bufferViews||[]){const source=doc.buffers?.[view?.buffer],start=view?.byteOffset??0;if(!Number.isSafeInteger(view?.buffer)||view.buffer<0||!source||!Number.isSafeInteger(start)||start<0||!Number.isSafeInteger(view.byteLength)||view.byteLength<0||start+view.byteLength>source.byteLength)throw Error('A glTF buffer view is outside its buffer');view.byteOffset=offsets[view.buffer]+start;view.buffer=0;}
 const sourceViews=doc.bufferViews?.length||0;
 for(const [i,image]of (doc.images||[]).entries()){
  if(!image||typeof image!=='object'||Array.isArray(image))throw Error('Invalid glTF image record');
  if(image.uri!==undefined){if(image.bufferView!==undefined)throw Error('An image cannot have both a URI and a buffer view');const {bytes,mime}=await resource(image.uri),type=imageMime(bytes);if(image.mimeType&&image.mimeType!==type||mime&&mime!==type)throw Error('Texture type does not match its image data');await validateImage?.(bytes,type,signal);checkAbort(signal);const offset=append(bytes);(doc.bufferViews??=[]).push({buffer:0,byteOffset:offset,byteLength:bytes.length});image.bufferView=doc.bufferViews.length-1;image.mimeType=type;delete image.uri;}
  else{const view=doc.bufferViews?.[image.bufferView];if(!Number.isSafeInteger(image.bufferView)||image.bufferView>=sourceViews||!view||!['image/png','image/jpeg','image/webp'].includes(image.mimeType))throw Error('Invalid embedded image buffer view or image type');const chunk=chunks.find(c=>view.byteOffset>=c.offset&&view.byteOffset+view.byteLength<=c.offset+c.bytes.length),bytes=chunk?.bytes.subarray(view.byteOffset-chunk.offset,view.byteOffset-chunk.offset+view.byteLength);if(!bytes||imageMime(bytes)!==image.mimeType)throw Error('Embedded texture type does not match its image data');await validateImage?.(bytes,image.mimeType,signal);checkAbort(signal);}
  onProgress?.('Packing texture '+(i+1));
 }
 for(const ext of doc.extensionsUsed||[])if(!supported.has(ext))warnings.push('Optional extension may not render in this editor: '+ext);
 const binLength=align(length);doc.buffers=binLength?[{byteLength:binLength}]:[];const json=encoder.encode(JSON.stringify(doc)),jsonLength=align(json.length),total=20+jsonLength+(binLength?8+binLength:0);if(total>MODEL_BYTES)throw Error('Prepared GLB exceeds the 32 MiB model limit');
 checkAbort(signal);const output=new Uint8Array(total),view=new DataView(output.buffer);view.setUint32(0,0x46546c67,true);view.setUint32(4,2,true);view.setUint32(8,total,true);view.setUint32(12,jsonLength,true);view.setUint32(16,0x4e4f534a,true);output.fill(32,20,20+jsonLength);output.set(json,20);
 if(binLength){view.setUint32(20+jsonLength,binLength,true);view.setUint32(24+jsonLength,0x004e4942,true);for(const c of chunks)output.set(c.bytes,28+jsonLength+c.offset);}
 return {buffer:output.buffer,warnings,resources:[...used]};
}
