import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {planSpeechRhythm,sampleSpeechRhythm,speechRhythm} from '../../js/native3d/speech-rhythm.mjs';
import {validateSpeechGestureSettings} from '../../js/native3d/speech-gesture-settings.mjs';
import {parseSpeechPauses} from '../../js/native3d/speech-pauses.mjs';
import {conversationFingerAngle} from '../../js/realistic-3d-conversation.mjs';

export function rhythmFixture(peaks=[.9,1.7,4.1,5],duration=6){
 return {duration,cues:Array.from({length:Math.round(duration/.04)},(_,i)=>{
  const start=i*.04,active=start<2.2||start>=3.5;
  return {start,end:start+.04,viseme:active?'MBP':'rest',strength:active?.12+.8*Math.max(0,...peaks.map(t=>Math.exp(-(((start+.02-t)/.11)**2)))):0};
 })};
}
export function checkRhythmTiming(){
 const asset=rhythmFixture(),plan=planSpeechRhythm(asset),times=plan.flatMap(p=>p.beats.map(b=>b.time));
 for(const t of [.9,1.7,4.1,5])assert.ok(times.some(b=>Math.abs(b-t)<.07),'Detected emphasis must track the audible peak: '+t);
 assert.equal(plan.length,2,'A real pause separates phrases');
 assert.equal(sampleSpeechRhythm(plan,2.9).length,0,'A long pause must relax the hands');
 const beat=t=>sampleSpeechRhythm(plan,t).find(f=>f.hand==='right')?.beat||0;
 assert.ok(beat(.9)>beat(1.3)+.2,'A visible stroke must peak with the spoken accent');
 const dense=planSpeechRhythm(rhythmFixture([.5,.85,1.2,1.55,1.9])),slow=planSpeechRhythm(rhythmFixture([.6,1.8]));
 assert.ok(dense[0].spacing<slow[0].spacing,'Faster speech must shorten gesture timing');
 const manual=planSpeechRhythm(asset,0,6,[1.35,4.6]);
 assert.deepEqual(manual.flatMap(p=>p.beats.map(b=>b.time)),[1.35,4.6],'Custom emphasis replaces automatic accents');
 const clip={sourceStart:0,sourceEnd:6,gestureBeats:[1.35]},before=speechRhythm(asset,clip,1.35);
 assert.deepEqual(speechRhythm(asset,{...clip,start:10},1.35),before,'Moving a clip preserves source-word timing');
 clip.gestureBeats=[1.9];assert.notDeepEqual(speechRhythm(asset,clip,1.35),before,'Changing custom beats must invalidate the cached timing');
 const trimmed=planSpeechRhythm(asset,1.2,2.2);assert.ok(trimmed.every(p=>p.start>=1.2&&p.end<=2.2));
 const shifted={duration:7,cues:asset.cues.map(c=>({...c,start:c.start+.6,end:c.end+.6}))};
 const shiftedTimes=planSpeechRhythm(shifted).flatMap(p=>p.beats.map(b=>b.time));
 for(const t of times)assert.ok(shiftedTimes.some(b=>Math.abs(b-t-.6)<.05),'Moving spoken accents must move gesture accents equally');
 assert.deepEqual(planSpeechRhythm({duration:6,cues:[]}),[]);
 assert.ok(sampleSpeechRhythm(plan,2.9,{pausePose:'hold'}).some(f=>f.weight>.5),'Hold during a pause must preserve a ready arm');
 const chest=sampleSpeechRhythm(plan,1,{height:.9,position:.9})[0].fk,low=sampleSpeechRhythm(plan,1,{height:0,position:0})[0].fk;
 assert.ok(chest.pitch>low.pitch&&chest.flexion>low.flexion&&chest.inward>low.inward,'Height and position must change the actual pose');
 for(let f=0;f<5;f++)for(let j=0;j<3;j++){assert.equal(conversationFingerAngle(f,j,0),conversationFingerAngle(f,j,1),'Closed hands must not pump with speech accents');assert.ok(conversationFingerAngle(f,j,0)>conversationFingerAngle(f,j,0,'open'),'Open hand must be a distinct relaxed pose');}
 const script=parseSpeechPauses('Hello [pause 1.5] there. [pause 2] Goodbye.');assert.equal(script.cleanText,'Hello there. Goodbye.');assert.equal(script.pauseSeconds,3.5);assert.ok(script.xml.includes('<silence msec="1500"/>'));
 assert.equal(parseSpeechPauses('<audio src="file:///private"/> & hi').xml,'&lt;audio src=&quot;file:///private&quot;/&gt; &amp; hi','User markup must stay escaped literal text');
 for(const value of ['hello [pause -1]','hello [pause 31]','hello [pause no]','hello [pause 1','[pause 1]'])assert.throws(()=>parseSpeechPauses(value));
 const custom=planSpeechRhythm({duration:6,cues:[{start:0,end:6,viseme:'MBP',strength:1}]},0,6,[1.5,3.5]);
 const options={arms:'alternate',returnTo:'side'},at=t=>sampleSpeechRhythm(custom,t,options);
 assert.ok(at(1.35).find(f=>f.hand==='right').handOpen>.95,'The hand must be open on the outward stroke');
 assert.equal(at(2.3).find(f=>f.hand==='right').handOpen,1,'The hand must remain open throughout recovery');
 assert.equal(sampleSpeechRhythm(custom,2.3,{...options,backward:0})[0].handOpen,1,'A hand kept forward must remain open');
 const spaced=planSpeechRhythm({duration:6,cues:[{start:0,end:6,viseme:'MBP',strength:1}]},0,6,[1.2,5.2]),rest=t=>sampleSpeechRhythm(spaced,t,{arms:'right',returnTo:'side',handPose:'rest'})[0];
 assert.equal(rest(1.5).restClosure,0,'No finger closure during a moving return');assert.ok(rest(3.2).restClosure>.99,'Closure may happen only after a settled rest');assert.equal(rest(4.3).restClosure,0,'Reopen before the next movement starts');
 assert.equal(sampleSpeechRhythm(spaced,3.2,{handPose:'return'})[0].handPose,'open','Earlier closing modes must revert to gentle open hands');
 assert.deepEqual(at(1.5).filter(f=>f.weight>1e-8).map(f=>f.hand),['right']);assert.deepEqual(at(3.5).filter(f=>f.weight>1e-8).map(f=>f.hand),['left'],'Single-arm beats must alternate');
 assert.ok(at(2.5).every(f=>f.weight<1e-8),'Side return must fully relax between sufficiently separated accents');
 assert.ok(sampleSpeechRhythm(custom,2.5,{...options,returnTo:'front'}).every(f=>f.weight>0),'Front return holds the hands in front');
 assert.ok(sampleSpeechRhythm(custom,2.5,{...options,backward:0}).some(f=>f.weight>.7),'Zero return keeps the arm extended');
 assert.deepEqual(sampleSpeechRhythm(custom,1.5,{arms:'left'}).map(f=>f.hand),['left']);
 assert.equal(sampleSpeechRhythm(custom,1.5,{arms:'both'}).length,2);
 assert.deepEqual(sampleSpeechRhythm(custom,1.5,{forward:0}),[],'Zero forward swing disables arm motion');
 const fast=sampleSpeechRhythm(custom,2,{arms:'right',returnTo:'side',speed:1.5})[0],slowArm=sampleSpeechRhythm(custom,2,{arms:'right',returnTo:'side',speed:.5})[0];
 assert.ok(fast.weight<slowArm.weight,'Fast recovery returns earlier without shifting the spoken accent');
 assert.ok(sampleSpeechRhythm(custom,1.5,{forward:1.5})[0].fk.flexion>sampleSpeechRhythm(custom,1.5,{forward:.5})[0].fk.flexion);
 for(const value of [null,{arms:'unknown'},{returnTo:'back'},{forward:2},{backward:-1},{speed:0}])assert.throws(()=>validateSpeechGestureSettings(value));
 console.log('PASS speech rhythm: accent alignment, changed speech speed, pauses, explicit word emphasis, trim, moved clips and cache invalidation');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)checkRhythmTiming();
