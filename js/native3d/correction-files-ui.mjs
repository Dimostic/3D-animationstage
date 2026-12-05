import {CORRECTION_LIMIT,makeCorrection,parseCorrection,importCorrection,correctionFilename} from './correction-files.mjs';

export function mountCorrectionFiles({panel,getWorld,change,cancelPreview,selectImported,status}){
 const select=panel.querySelector('[data-ps-presets]'),group=select.closest('details'),controls=document.createElement('div');controls.className='paired';
 controls.innerHTML='<button type="button" data-ps-export-preset>Export preset file</button><button type="button" data-ps-import-preset>Import preset file</button><input data-ps-import-file type="file" accept=".stage3dpreset,application/json" hidden>';
 const hint=document.createElement('p');hint.className='hint';hint.textContent='Share a saved grip or pose between projects. Native Amaka/Tunde corrections only. Import adds to this list; Preview preset lets you inspect it before Apply grip or Save pose key. Files contain correction values, not characters, props or animation clips.';group.append(controls,hint);
 const fileInput=controls.querySelector('input'),exportButton=controls.querySelector('[data-ps-export-preset]'),importButton=controls.querySelector('[data-ps-import-preset]');let busy=false;
 function selected(){const [kind,index]=select.value.split(':');return ['grip','pose'].includes(kind)?{kind,preset:getWorld()?.project?.[kind+'Presets']?.[Number(index)]}:null;}
 exportButton.onclick=()=>{try{const entry=selected();if(!entry?.preset)throw Error('Choose a saved correction first');const file=makeCorrection(entry.kind,entry.preset),url=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)+'\n'],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download=correctionFilename(file);link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('Correction exported. Import this file in another project, then preview its fit.');}catch(e){status(e.message,true);}};
 importButton.onclick=()=>{fileInput.value='';fileInput.click();};
 fileInput.onchange=async()=>{
  const file=fileInput.files[0];if(!file||busy)return;const w=getWorld(),project=w.project;busy=true;render();
  try{
   if(w.playing||w.exporting)throw Error('Pause playback and finish export before importing');if(!document.querySelector('#loading').hidden)throw Error('Wait for the current scene update before importing');if(file.size>CORRECTION_LIMIT)throw Error('Correction files must be no larger than 64 KB');const correction=parseCorrection(await file.text());
   if(getWorld()!==w||w.project!==project)throw Error('The project changed while the file was read. Import again into the current project.');
   // Invalid files and full libraries leave an existing pose/grip draft untouched.
   const field=correction.kind+'Presets';importCorrection({[field]:project[field]},correction);
   if(w.playing||w.exporting)throw Error('Pause playback and finish export before importing');if(!document.querySelector('#loading').hidden)throw Error('Wait for the current scene update before importing');cancelPreview();let added;await change(p=>{if(getWorld()!==w||w.project!==project)throw Error('The project changed. Import again.');added=importCorrection(p,correction);});selectImported(added);status('Imported '+added.kind+' correction "'+added.name+'". Choose Preview preset, then Apply grip or Save pose key to keep it on a character. Undo removes the import.');
  }catch(e){status(e.message,true);}finally{busy=false;fileInput.value='';render();}
 };
 function render(){exportButton.disabled=busy||!selected()?.preset;const w=getWorld();importButton.disabled=busy||!w?.project||w.playing||w.exporting;}
 return {render};
}
