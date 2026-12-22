import {drawCaptions} from './speech.mjs';
import {World,readGLB,dataBuffer} from './world.mjs';
import {registerEmbeddedWorldAssets} from '../realistic-3d-renderer.mjs';
import {validateSceneBook} from './scene-book.mjs';
import {mountLearningRuntime} from './learning-runtime.mjs';

const payload=JSON.parse(document.querySelector('#stage3d-lesson-data').textContent),book=validateSceneBook(payload.book),$=s=>document.querySelector(s);let index=book.scenes.findIndex(s=>s.id===book.active),world,changing=false,lastPlaying=false,api,finished=false;const results=new Map();
function captions(){if(!world)return;const canvas=$('#player-captions');if(canvas.width!==world.canvas.width||canvas.height!==world.canvas.height){canvas.width=world.canvas.width;canvas.height=world.canvas.height;}const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);drawCaptions(ctx,canvas.width,canvas.height,world.captionEntries||[],world.project.captionSettings);}
function status(text){$('#player-status').textContent=text;}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function lms(){try{let parent=window;for(let i=0;i<8;i++){if(parent.API?.LMSInitialize)return parent.API;if(parent.parent===parent)break;parent=parent.parent;}}catch{}return null;}
api=lms();try{if(api?.LMSInitialize('')==='true'){api.LMSSetValue('cmi.core.lesson_status','incomplete');api.LMSCommit('');}else api=null;}catch{api=null;}
async function show(next,play=false){if(changing||next<0||next>=book.scenes.length)return;changing=true;world?.stop();try{await world.load(structuredClone(book.scenes[next].project));index=next;world.setCameraView(true);world.select(null);document.body.dataset.previewScene=book.scenes[index].id;$('#player-title').textContent=book.name+' · '+(index+1)+' / '+book.scenes.length+' · '+book.scenes[index].name;$('#player-time').max=world.project.duration;$('#player-prev').disabled=index===0;$('#player-next').disabled=index===book.scenes.length-1;if(play)await world.play();status('Ready. Play enables sound.');}catch(e){status(e.message);}finally{changing=false;lastPlaying=false;}}
try{
 for(const id of new Set(book.scenes.flatMap(s=>s.project.nodes.filter(n=>n.kind==='character').map(n=>n.preset)))){if(!payload.models[id])throw Error('Missing packaged character '+id);readGLB(dataBuffer(payload.models[id]));}
 registerEmbeddedWorldAssets(payload.models);world=new World($('#player-canvas'),{onSelect:()=>{},onChange:()=>{},onGripMode:()=>{},onError:status,onStats:()=>{},onTime:time=>{$('#player-time').value=time;$('#player-clock').textContent=time.toFixed(2)+' s';captions();}});
 await show(index);mountLearningRuntime({getWorld:()=>world,status,download,standalone:true});
 $('#player-play').onclick=()=>{if(world.playing)world.stop();else void world.play().catch(e=>status(e.message));};$('#player-start').onclick=()=>world.seek(0);$('#player-time').oninput=e=>world.seek(Number(e.target.value));$('#player-prev').onclick=()=>void show(index-1,world.playing);$('#player-next').onclick=()=>void show(index+1,world.playing);$('#player-view').onclick=()=>{world.setCameraView(!world.cameraView);world.select(null);};
 document.addEventListener('viewer-scene-request',e=>{const next=book.scenes.findIndex(s=>s.id===e.detail?.id);if(next<0)return;e.preventDefault();void show(next,false);});
 document.addEventListener('viewer-continue',e=>{if($('#player-auto').checked&&index<book.scenes.length-1&&world.time>=world.project.duration-.01){e.preventDefault();void show(index+1,true);}});
 document.addEventListener('viewer-practice-result',e=>{results.set(e.detail.key,e.detail.result);});
 $('#player-finish').onclick=()=>{const total=book.scenes.filter(s=>s.project.lesson?.question).length,correct=[...results.values()].filter(r=>r.correct).length,score=total?Math.round(correct/total*100):100;status(total?'Practice result: '+correct+' / '+total+' ('+score+'%).':'Lesson viewed.');try{if(api&&!finished){api.LMSSetValue('cmi.core.score.raw',String(score));api.LMSSetValue('cmi.core.score.min','0');api.LMSSetValue('cmi.core.score.max','100');api.LMSSetValue('cmi.core.lesson_status',total?(score>=80?'passed':'failed'):'completed');api.LMSCommit('');api.LMSFinish('');finished=true;}}catch{status('Local result recorded; the LMS did not accept the update.');}};
 const tick=()=>{if(!world)return;$('#player-play').textContent=world.playing?'Pause':'Play';if(!changing&&lastPlaying&&!world.playing&&world.time>=world.project.duration-.01&&!world.viewerRuntime?.blocking?.()&&$('#player-auto').checked&&index<book.scenes.length-1)void show(index+1,true);lastPlaying=world.playing;requestAnimationFrame(tick);};tick();
 window.Stage3DLesson=Object.freeze({get world(){return world;},get sceneIndex(){return index;},get results(){return [...results.values()];}});
 window.addEventListener('beforeunload',()=>{try{api?.LMSCommit('');if(!finished)api?.LMSFinish('');}catch{}world.dispose();});
}catch(e){status('Lesson could not open: '+e.message);}
