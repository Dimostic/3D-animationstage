import JSZip from 'jszip';
import {MODEL_BYTES,PACKAGE_BYTES,PACKAGE_FILES,packagePath,checkAbort} from './gltf-package.mjs';
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n>>>1^(n&1?0xedb88320:0);return n>>>0;});

function zipIndex(bytes){
 const view=new DataView(bytes),length=bytes.byteLength;let end=-1;
 for(let i=length-22;i>=Math.max(0,length-65557);i--)if(view.getUint32(i,true)===0x06054b50&&i+22+view.getUint16(i+20,true)===length){end=i;break;}
 if(end<0)throw Error('Choose a complete ZIP archive');const count=view.getUint16(end+10,true),size=view.getUint32(end+12,true),start=view.getUint32(end+16,true);
 if(view.getUint16(end+4,true)||view.getUint16(end+6,true)||view.getUint16(end+8,true)!==count)throw Error('Multi-volume ZIP archives are not supported');if(count>PACKAGE_FILES)throw Error('ZIP contains more than 256 entries');if(start+size>end)throw Error('Invalid ZIP directory');
 const names=new Set();let at=start;for(let i=0;i<count;i++){if(at+46>end||view.getUint32(at,true)!==0x02014b50)throw Error('Invalid ZIP directory entry');if(view.getUint16(at+8,true)&1)throw Error('Encrypted ZIP archives are not supported');const nameLength=view.getUint16(at+28,true),next=at+46+nameLength+view.getUint16(at+30,true)+view.getUint16(at+32,true);if(next>end)throw Error('Invalid ZIP directory bounds');const name=new TextDecoder().decode(new Uint8Array(bytes,at+46,nameLength));if(names.has(name))throw Error('ZIP contains duplicate paths');names.add(name);at=next;}if(at!==start+size)throw Error('ZIP directory count or size is inconsistent');return count;
}
export async function modelPackage(files,{signal}={}){
 checkAbort(signal);if(!files.length||files.length>PACKAGE_FILES)throw Error('Choose a model package with 1–256 files');
 const entries=[],zipInput=files.length===1&&/\.zip$/i.test(files[0].name);
 if(zipInput){
  if(files[0].size>MODEL_BYTES)throw Error('Choose a ZIP no larger than 32 MiB');const bytes=await files[0].arrayBuffer(),count=zipIndex(bytes),zip=await JSZip.loadAsync(bytes,{createFolders:false});checkAbort(signal);if(Object.keys(zip.files).length!==count)throw Error('ZIP contains duplicate or ambiguous paths');
  if(Object.keys(zip.files).length>PACKAGE_FILES)throw Error('ZIP contains more than 256 entries');
  for(const item of Object.values(zip.files)){
   const original=item.unsafeOriginalName||item.name;if(item.dir&&['.','./'].includes(original))continue;if(original.split('/').includes('..'))throw Error('ZIP contains an unsafe path');packagePath(original);if(item.dir)continue;if((Number(item.unixPermissions)&0xf000)===0xa000)throw Error('ZIP symbolic links are not supported');
   const size=item._data?.uncompressedSize;if(!Number.isSafeInteger(size)||size>MODEL_BYTES)throw Error('ZIP entry exceeds the 32 MiB resource limit');
   entries.push({path:item.name,size,read:(signal,budget)=>new Promise((resolve,reject)=>{const stream=item.internalStream('uint8array'),chunks=[];let length=0,crc=-1,done=false;const fail=e=>{if(done)return;done=true;stream.pause();signal?.removeEventListener('abort',abort);reject(e);},abort=()=>fail(Error('Model preparation cancelled'));signal?.addEventListener('abort',abort,{once:true});stream.on('data',chunk=>{if(done)return;length+=chunk.length;if(length>MODEL_BYTES||length>budget){fail(Error('Expanded package exceeds its resource or 64 MiB total limit'));return;}for(const byte of chunk)crc=crcTable[(crc^byte)&255]^(crc>>>8);chunks.push(chunk);}).on('error',fail).on('end',()=>{if(done)return;if(((crc^-1)>>>0)!==(item._data.crc32>>>0)){fail(Error('ZIP resource checksum failed: '+item.name));return;}done=true;signal?.removeEventListener('abort',abort);const result=new Uint8Array(length);let offset=0;for(const c of chunks){result.set(c,offset);offset+=c.length;}resolve(result);});if(signal?.aborted)abort();else stream.resume();})});
  }
 }else for(const file of files){if(file.size>MODEL_BYTES)throw Error('Each resource must be no larger than 32 MiB');entries.push({path:packagePath(file.webkitRelativePath||file.name),size:file.size,read:async()=>new Uint8Array(await file.arrayBuffer())});}
 const map=new Map(),folded=new Set();let declared=0;for(const entry of entries){const path=packagePath(entry.path),fold=path.toLowerCase();if(folded.has(fold))throw Error('Package contains duplicate or case-conflicting paths: '+path);folded.add(fold);map.set(path,entry);declared+=entry.size;}if(declared>PACKAGE_BYTES)throw Error('Selected package exceeds the 64 MiB expanded limit');
 const models=[...map.keys()].filter(p=>/\.(gltf|glb|obj)$/i.test(p)&&!p.split('/').includes('__MACOSX')&&!p.split('/').at(-1).startsWith('._'));if(!models.length)throw Error('The selected package contains no .gltf, .glb or .obj model');const cache=new Map();let total=0;
 async function read(path,signal){checkAbort(signal);const item=map.get(path);if(!item)throw Error('Missing packaged resource: '+path+'. Choose its complete folder or ZIP.');if(!cache.has(path))cache.set(path,(async()=>{const data=await item.read(signal,PACKAGE_BYTES-total);checkAbort(signal);total+=data.length;if(total>PACKAGE_BYTES)throw Error('Expanded package exceeds the 64 MiB limit');return data;})());return cache.get(path);}
 return {models,files:map.size,read,has:path=>map.has(path),source:zipInput?files[0].name:'Selected files'};
}
