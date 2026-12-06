import {validateCharacterProfile} from './character-profile.mjs';

export const characterLibraryKey='animationstage3d.character-profiles.v1';
export const characterProfileKey=p=>JSON.stringify([p.assetHash,p.rigHash,p.name]);

// Never turn a damaged/unavailable library into an empty, writable library.
export function readCharacterLibrary(storage){
 try{
  const raw=storage.getItem(characterLibraryKey)||'[]';
  if(raw.length>4*1024*1024)throw Error('Library exceeds its storage limit');
  const entries=JSON.parse(raw);
  if(!Array.isArray(entries)||entries.length>12)throw Error('Invalid profile library');
  const profiles=entries.map(validateCharacterProfile),keys=profiles.map(characterProfileKey);
  if(new Set(keys).size!==keys.length)throw Error('Duplicate browser profiles');
  return {profiles,error:null};
 }catch{
  return {profiles:[],error:'Browser profiles could not be read. Existing storage has been preserved. Use a profile file instead.'};
 }
}
export function writeCharacterLibrary(storage,{profile,remove}={}){
 const library=readCharacterLibrary(storage);
 if(library.error)throw Error(library.error);
 const profiles=library.profiles;
 if(remove!==undefined){
  const index=profiles.findIndex(p=>characterProfileKey(p)===remove);
  if(index<0)throw Error('That profile is no longer in the browser library. Refresh the profile list.');
  profiles.splice(index,1);
 }else{
  const valid=validateCharacterProfile(profile),key=characterProfileKey(valid),index=profiles.findIndex(p=>characterProfileKey(p)===key);
  if(index>=0)profiles[index]=valid;
  else{if(profiles.length>=12)throw Error('Browser library holds 12 profiles. Remove one or export a file.');profiles.push(valid);}
 }
 try{storage.setItem(characterLibraryKey,JSON.stringify(profiles));}
 catch{throw Error('Browser storage is unavailable or full. Export a profile file instead.');}
 return profiles;
}
