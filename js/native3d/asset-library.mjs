import {validateProject} from './project.mjs';
import {validateCustomProp} from './custom-props.mjs';
let connection;
function open(){
 if(connection)return connection;
 connection=new Promise((resolve,reject)=>{const request=indexedDB.open('animationstage3d-assets',1);request.onupgradeneeded=()=>{for(const key of ['items','metadata'])if(!request.result.objectStoreNames.contains(key))request.result.createObjectStore(key,{keyPath:'id'});};request.onerror=()=>reject(Error('Asset storage is unavailable. Export a scene or prop file instead.'));request.onblocked=()=>reject(Error('Close other library tabs and retry'));request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();connection=null;};resolve(db);};}).catch(e=>{connection=null;throw e;});return connection;
}
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('Library request failed'));});
async function transact(mode,work){const db=await open(),tx=db.transaction(['items','metadata'],mode),done=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(Error('Library update failed; stored assets were preserved. Check browser storage space.'));});try{const result=await work(tx);await done;return result;}catch(e){try{tx.abort();}catch{}await done.catch(()=>{});throw e;}}
export const listAssets=()=>transact('readonly',tx=>request(tx.objectStore('metadata').getAll()));
export const readAsset=id=>transact('readonly',async tx=>{const [item,meta]=await Promise.all([request(tx.objectStore('items').get(id)),request(tx.objectStore('metadata').get(id))]);return item?{...item,...meta}:undefined;});
export async function saveAsset({id=crypto.randomUUID(),name,type,data,favorite=false}){
 if(typeof name!=='string'||!name.trim()||name.length>160||!['scene','prop','cast'].includes(type))throw Error('Give the library item a name and type');
 data=type==='scene'?validateProject(data):validateCustomProp(data);const bytes=new TextEncoder().encode(JSON.stringify(data)).length;if(bytes>64*1024*1024)throw Error('A library item is limited to 64 MiB. Export a file for larger assets.');
 return transact('readwrite',async tx=>{const metadata=tx.objectStore('metadata'),rows=await request(metadata.getAll()),others=rows.filter(r=>r.id!==id);if(others.length>=50||others.reduce((sum,r)=>sum+r.bytes,0)+bytes>256*1024*1024)throw Error('Library limit reached (50 items / 256 MiB). Export and remove unused items first.');const meta={id,name:name.trim(),type,bytes,favorite:!!favorite,updated:Date.now()};tx.objectStore('items').put({...meta,data});metadata.put(meta);return meta;});
}
export const removeAsset=id=>transact('readwrite',async tx=>{const [data,meta]=await Promise.all([request(tx.objectStore('items').get(id)),request(tx.objectStore('metadata').get(id))]);const row=data?{...data,...meta}:null;if(!row)throw Error('This asset no longer exists');tx.objectStore('items').delete(id);tx.objectStore('metadata').delete(id);return row;});
export const favoriteAsset=(id,value)=>transact('readwrite',async tx=>{const store=tx.objectStore('metadata'),row=await request(store.get(id));if(!row)throw Error('This asset no longer exists');row.favorite=!!value;store.put(row);});
