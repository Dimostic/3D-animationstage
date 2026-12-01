import {setSceneDuration} from './scene-duration.mjs';

export function mountScenePlayback({getWorld,getProject,change,status}){
 const input=document.querySelector('#duration'),label=input.closest('label');label.firstChild.textContent='Scene length ';
 input.setAttribute('aria-describedby','scene-duration-status');input.title='Scene length in seconds. Press Enter or Apply length. Clips and keys must fit inside it.';
 const apply=document.createElement('button');apply.type='button';apply.id='apply-scene-duration';apply.textContent='Apply length';label.after(apply);
 const message=document.createElement('output');message.id='scene-duration-status';message.className='scene-duration-status';message.setAttribute('role','status');message.textContent='';apply.after(message);
 const view=document.createElement('label');view.className='playback-view-choice';view.innerHTML='Playback view <select id="playback-view" title="Automatic follows saved camera shots and travel cameras during Play. Working View keeps your free editor perspective."><option value="auto">Auto · follow camera shots</option><option value="scene">Scene Camera</option><option value="editor">Working View</option></select>';document.querySelector('#time-label').after(view);
 view.querySelector('select').onchange=e=>{const w=getWorld();w.playbackView=e.target.value;if(w.playbackView!=='auto')w.setCameraView(w.playbackView==='scene');};
 const after=document.createElement('label');after.innerHTML='After camera shots <select id="camera-after-shot"><option value="hold">Hold final view until next shot</option><option value="base">Return to scene / follow camera</option></select>';
 const help=document.createElement('p');help.className='hint';help.textContent='A 1 s move can finish zooming at 1 s and stay zoomed for the rest of the scene. Travel-follow cameras still take over outside shot bars. To hold before a travel camera takes over, extend the shot End and keep Move duration short.';
 document.querySelector('#camera-studio').append(after,help);
 after.querySelector('select').onchange=async e=>{try{await change(p=>p.cameraAfterShot=e.target.value);status('After-shot camera behaviour saved.');}catch(err){status(err.message,true);refresh();}};
 let applying=false;
 async function applyLength(){if(applying)return;if(!document.querySelector('#loading').hidden){message.textContent='Wait for the current scene update, then apply again.';return;}applying=true;apply.disabled=true;const requested=input.value;
  try{if(!requested.trim())throw Error('Enter a scene length in seconds.');await change(p=>setSceneDuration(p,Number(requested)));message.dataset.error='false';input.removeAttribute('aria-invalid');message.textContent='Scene length: '+getProject().duration+' s. Timeline updated; Undo is available.';status(message.textContent);}
  catch(err){input.value=requested;input.setAttribute('aria-invalid','true');message.dataset.error='true';message.textContent=err.message;status(err.message,true);}
  finally{applying=false;apply.disabled=false;}
 }
 apply.onclick=applyLength;input.onchange=applyLength;input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void applyLength();}});
 function refresh(){after.querySelector('select').value=getProject().cameraAfterShot||'hold';if(!applying){message.textContent='';input.removeAttribute('aria-invalid');}}
 return {refresh};
}
