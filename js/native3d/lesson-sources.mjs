// Sources belong to this loaded editor version. Scene/project data is never
// cached here. Coalesce concurrent reads; bound retained decoded text memory.
export function createLessonSourceCache({limit=32*1024*1024,load}={}){
 const values=new Map();let bytes=0;
 return async function read(url,kind='text'){
  const key=kind+':'+String(url),existing=values.get(key);
  if(existing){values.delete(key);values.set(key,existing);return existing.promise;}
  const entry={bytes:0,promise:null};entry.promise=Promise.resolve().then(()=>load(url,kind)).then(value=>{
   if(typeof value!=='string')throw Error('Invalid bundled lesson source');
   entry.bytes=value.length*2;
   if(values.get(key)===entry){bytes+=entry.bytes;while(bytes>limit&&values.size){const [oldKey,old]=values.entries().next().value;values.delete(oldKey);bytes-=old.bytes;}}
   return value;
  }).catch(error=>{if(values.get(key)===entry){values.delete(key);bytes-=entry.bytes;}throw error;});values.set(key,entry);return entry.promise;
 };
}
export async function fetchLessonSource(url,kind){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),60000);
 try{
  const response=await fetch(url,{signal:controller.signal});if(!response.ok)throw Error('Could not read bundled lesson source ('+response.status+')');
  if(kind==='text')return await response.text();
  const blob=await response.blob();return await new Promise((resolve,reject)=>{const reader=new FileReader(),abort=()=>reader.abort(),cleanup=()=>controller.signal.removeEventListener('abort',abort);if(controller.signal.aborted){reject(Error('Lesson source timed out'));return;}reader.onload=()=>{cleanup();resolve(String(reader.result).replace(/^data:[^;]+;/,'data:model/gltf-binary;'));};reader.onerror=()=>{cleanup();reject(Error('Could not prepare the bundled character'));};reader.onabort=()=>{cleanup();reject(Error('Lesson source timed out'));};controller.signal.addEventListener('abort',abort,{once:true});reader.readAsDataURL(blob);});
 }catch(error){if(controller.signal.aborted)throw Error('Bundled lesson source timed out. Check the connection and retry; your scene is unchanged.');throw error;}
 finally{clearTimeout(timeout);}
}
