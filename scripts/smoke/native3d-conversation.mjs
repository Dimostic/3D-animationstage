import assert from 'node:assert/strict';
import {createProject,createNode} from '../../js/native3d/project.mjs';
import {speechMotionEnergy} from '../../js/native3d/speech.mjs';
import {sampleArmClearance} from './preset-clearance.mjs';
import {checkRhythmTiming,rhythmFixture} from './speech-rhythm.mjs';

// Independently measure visible geometry: a moving quaternion alone can still
// produce the tiny thigh-level fidget seen in the reported recording.
export async function checkConversation(page,audio){
 checkRhythmTiming();
 const voiced={...audio,cues:[{start:0,end:6,viseme:'MBP',strength:.2}]};
 assert.ok(speechMotionEnergy(voiced,2)>.15,'Closed-mouth consonants still carry body activity');
 assert.equal(speechMotionEnergy({...voiced,cues:[]},2),0,'Silence must stay quiet');
 for(const preset of ['amaka','tunde'])for(const seated of [false,true]){
  const p=createProject();p.duration=6;p.nodes=[createNode('character',{id:'conversation',preset,solid:false})];
  if(seated){p.nodes.push(createNode('chair',{id:'seat'}));p.nodes[0].seat={chairId:'seat',start:0,sitDuration:.3,standAt:null,standDuration:.5};}
  p.assets.voice=voiced;p.speech=[{id:'voice',name:'Quiet consonants',assetId:'voice',actorId:'conversation',start:0,sourceStart:0,sourceEnd:6,volume:1,muted:false,performance:true,captions:[]}];
  await page.evaluate(async p=>Native3D.install(p,{reset:true}),p);
  const result=await page.evaluate(()=>{
   const w=Native3D.world,e=w.entries.get('conversation'),v=()=>w.camera.position.clone(),pos=n=>e.actor.bone(n).getWorldPosition(v());
   // Establish actual rest with speech disabled; a speech-timed preparation
   // may already be moving by .5 seconds, especially on an early first word.
   Native3D.project.speech[0].performance=false;w.seek(.5);const feet=['upperleg01_L','lowerleg01_L','upperleg01_R','lowerleg01_R'].map(n=>[n,e.actor.bone(n).quaternion.clone()]);
   const wrists=['L','R'].map(s=>pos('wrist_'+s));Native3D.project.speech[0].performance=true;let rise=0,forward=0,wristAngle=0,leg=0,max=0,prior=null;
   for(let i=30;i<=330;i++){
    w.seek(i/60);const now=[];
    for(const [j,s]of ['L','R'].entries()){
     const wrist=pos('wrist_'+s);rise=Math.max(rise,wrist.y-wrists[j].y);forward=Math.max(forward,wrist.z-wrists[j].z);
     const forearm=wrist.clone().sub(pos('lowerarm01_'+s)),hand=pos('finger3-1_'+s).sub(wrist);
     wristAngle=Math.max(wristAngle,forearm.angleTo(hand));
     for(const n of ['upperarm01_','lowerarm01_','wrist_'])now.push(e.actor.bone(n+s).quaternion.clone());
    }
    for(const [n,q]of feet)leg=Math.max(leg,q.angleTo(e.actor.bone(n).quaternion));
    if(prior)for(let j=0;j<now.length;j++)max=Math.max(max,now[j].angleTo(prior[j]));prior=now;
   }
   w.seek(2.4);const saved=pos('wrist_R'),session=w.movieSession({width:160,height:90,camera:'editor',quality:'draft'});let movie;
   try{session.render(2.4,document.createElement('canvas'),false);movie=saved.distanceTo(pos('wrist_R'));}finally{session.restore();}
   w.seek(5);w.seek(2.4);return {rise,forward,wristAngle,leg,max,movie,reverse:saved.distanceTo(pos('wrist_R'))};
  });
  console.log('conversation geometry',preset,seated?'seated':'standing',result);
  assert.ok(result.rise>.10,'A quiet talking gesture must visibly lift above the thigh');
  // Seated rest already puts hands forward over the lap; require added depth
  // there as well, without mistaking the different starting pose for a failure.
  assert.ok(result.forward>(seated?.06:.12),'The gesture must open forward from its rest pose');
  assert.ok(result.wristAngle<.35,'Hands must stay aligned with the forearm within 20 degrees');
  assert.ok(result.max<.025,'No frame-to-frame arm or wrist jerks at 60fps');
  assert.ok(result.leg<1e-6,'Conversation must preserve the leg pose');
  assert.ok(result.reverse<1e-6&&result.movie<1e-6,'Reverse seeking and movie rendering must agree');
  assert.deepEqual(await sampleArmClearance(page,'conversation',[null]),[],'Conversation arms must clear the torso and thighs');
 }
 // Also sample irregular speech with an internal pause, not only uniform cues.
 const p=createProject();p.duration=6;p.nodes=[createNode('character',{id:'rhythm',preset:'amaka',solid:false})];
 p.assets.voice={...audio,...rhythmFixture()};p.speech=[{id:'voice',name:'Irregular accents',assetId:'voice',actorId:'rhythm',start:0,sourceStart:0,sourceEnd:6,volume:1,muted:false,performance:true,captions:[]}];
 await page.evaluate(async p=>Native3D.install(p,{reset:true}),p);
 const motion=await page.evaluate(()=>{const w=Native3D.world,e=w.entries.get('rhythm'),names=['upperarm01_R','lowerarm01_R','wrist_R','upperarm01_L','lowerarm01_L','wrist_L'];let prior=null,max=0,acceleration=0,velocity=null;for(let i=0;i<=360;i++){w.seek(i/60);const q=names.map(n=>e.actor.bone(n).quaternion.clone());if(prior){const v=q.map((a,j)=>a.angleTo(prior[j]));max=Math.max(max,...v);if(velocity)acceleration=Math.max(acceleration,...v.map((a,j)=>Math.abs(a-velocity[j])));velocity=v;}prior=q;}return {max,acceleration};});
 console.log('speech rhythm continuity',motion);assert.ok(motion.max<.04,'Speech accents and internal pauses must stay smooth at 60fps');assert.ok(motion.acceleration<.008,'Accent timing must not snap velocity');
 assert.deepEqual(await sampleArmClearance(page,'rhythm',[null]),[]);
 const fingers=await page.evaluate(()=>{const w=Native3D.world,a=w.entries.get('rhythm').actor;w.seek(1.7);let pump=0,thumb=0,closure=Infinity,reverse=0;for(const side of ['L','R']){const hand=side==='L'?'left':'right';a.gestureHand(hand,'conversation',1,0);const names=Array.from({length:5},(_,f)=>Array.from({length:3},(_,j)=>'finger'+(f+1)+'-'+(j+1)+'_'+side)).flat(),q=names.map(n=>a.bone(n).quaternion.clone());a.gestureHand(hand,'conversation',1,1);for(let i=0;i<names.length;i++)pump=Math.max(pump,q[i].angleTo(a.bone(names[i]).quaternion));thumb=Math.max(thumb,q[0].angleTo(q[0].clone().identity()));closure=Math.min(closure,a.bone('finger3-2_'+side).quaternion.angleTo(q[0].clone().identity()));a.gestureHand(hand,'conversation-open',1,0);a.gestureHand(hand,'conversation',1,0);for(let i=0;i<names.length;i++)reverse=Math.max(reverse,q[i].angleTo(a.bone(names[i]).quaternion));}return {pump,thumb,closure,reverse};});
 assert.ok(fingers.pump<1e-6&&fingers.reverse<1e-6,'Closed pose must be stable across accents and repeated open/close sampling');assert.ok(fingers.closure>1.2&&fingers.thumb<1.15,'Fingers must close fully with bounded thumb opposition');
 const cycle=await page.evaluate(()=>{const w=Native3D.world,c=Native3D.project.speech[0],actor=w.entries.get('rhythm').actor,bone=actor.bone('finger3-2_R'),identity=bone.quaternion.clone().identity();c.gestureBeats=[1.2,5.2];c.gestureStyle={arms:'right',returnTo:'side',handPose:'rest'};Native3D.project.assets[c.assetId].cues=[{start:0,end:6,viseme:'MBP',strength:1}];const angle=t=>{w.seek(t);return bone.quaternion.angleTo(identity);};const returning=angle(1.5),resting=angle(3.2),reopening=angle(4.3),q=bone.quaternion.clone();w.seek(.1);w.seek(4.3);const reverse=q.angleTo(bone.quaternion);c.gestureStyle.handPose='open';const defaultRest=angle(3.2);return {returning,resting,reopening,defaultRest,reverse};});
 console.log('open movement / settled-rest closure',cycle);assert.ok(cycle.returning<.3&&cycle.reopening<.3&&cycle.defaultRest<.3,'All moving gestures and the default hand must remain open');assert.ok(cycle.resting>1.2&&cycle.reverse<1e-6,'Optional closure belongs only to a stationary thigh-side rest, with deterministic seeking');
 for(const preset of ['amaka','tunde'])for(const seated of [false,true])for(const style of [
  {arms:'alternate',returnTo:'side',speed:1,forward:1},
  {arms:'left',returnTo:'front',speed:.5,forward:1},
  {arms:'both',returnTo:'raised',speed:1,forward:1},
  {arms:'both',returnTo:'side',speed:1.5,forward:1.5},
  {arms:'alternate',returnTo:'raised',position:.9,height:.85,pausePose:'hold',backward:.55},
  {arms:'both',returnTo:'front',position:1,height:1,pausePose:'hold',speed:1.5,forward:1.5},
  {arms:'both',returnTo:'side',position:0,height:0}
 ]){
  const scene=structuredClone(p);scene.nodes[0].preset=preset;scene.speech[0].gestureStyle=style;
  if(seated){scene.nodes.push(createNode('chair',{id:'style-seat'}));scene.nodes[0].seat={chairId:'style-seat',start:0,sitDuration:.3,standAt:null,standDuration:.5};}
  await page.evaluate(async p=>Native3D.install(p,{reset:true}),scene);
  const result=await page.evaluate(()=>{const w=Native3D.world,e=w.entries.get('rhythm'),v=()=>w.camera.position.clone(),names=['upperarm01_R','lowerarm01_R','wrist_R','upperarm01_L','lowerarm01_L','wrist_L'];w.seek(.5);const legs=['upperleg01_L','lowerleg01_L','upperleg01_R','lowerleg01_R'].map(n=>[n,e.actor.bone(n).quaternion.clone()]);let prior=null,max=0,wristAngle=0,leg=0;for(let i=30;i<=330;i++){w.seek(i/60);const now=names.map(n=>e.actor.bone(n).quaternion.clone());for(const [n,q]of legs)leg=Math.max(leg,q.angleTo(e.actor.bone(n).quaternion));for(const side of ['L','R']){const wrist=e.actor.bone('wrist_'+side).getWorldPosition(v()),elbow=e.actor.bone('lowerarm01_'+side).getWorldPosition(v()),finger=e.actor.bone('finger3-1_'+side).getWorldPosition(v());wristAngle=Math.max(wristAngle,wrist.clone().sub(elbow).angleTo(finger.sub(wrist)));}if(prior)for(let j=0;j<now.length;j++)max=Math.max(max,now[j].angleTo(prior[j]));prior=now;}return {max,wristAngle,leg};});
  console.log('speech style',preset,seated?'seated':'standing',style.arms,style.returnTo,result);
  assert.ok(result.max<.12,'Even maximum side-return swings must stay continuous at 60fps');assert.ok(result.wristAngle<.35,'Style controls must retain comfortable wrist alignment');assert.ok(result.leg<1e-6,'Swing controls must preserve the leg pose');
  assert.deepEqual(await sampleArmClearance(page,'rhythm',[null]),[],'Configured swings must clear the body');
 }
}
