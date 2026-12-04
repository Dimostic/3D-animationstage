import {soften,conversationArmPose} from './conversation-motion.mjs';
import {speechGestureSettings} from './speech-gesture-settings.mjs';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const median=values=>values.length?[...values].sort((a,b)=>a-b)[Math.floor(values.length/2)]:.5;
const cache=new WeakMap();

// Audio-relative timing, not a metronome: detect voiced phrases and prominent
// energy peaks. Captions are not forced-aligned word timestamps. Explicit beat
// times let the author match a particular word without inventing that data.
export function planSpeechRhythm(asset,start=0,end=asset.duration,manual=[]){
 const phrases=[];
 for(const c of asset.cues){
  if(c.viseme==='rest'||c.strength<.035||c.end<=start||c.start>=end)continue;
  const a=Math.max(start,c.start),b=Math.min(end,c.end),last=phrases.at(-1);
  if(last&&a-last.end<.38){last.end=b;last.level=Math.max(last.level,c.strength);}
  else phrases.push({start:a,end:b,level:c.strength,beats:[]});
 }
 const dt=.04,r=.10,values=[];let lo=0;
 // A narrow window preserves spoken accents; this is deliberately separate
 // from the broad activity window used for face/body expression intensity.
 for(let t=start;t<=end+dt/2;t+=dt){
  while(lo<asset.cues.length&&asset.cues[lo].end<=t-r)lo++;
  let v=0;const F=x=>x<0?x+x*x/(2*r):x-x*x/(2*r);
  for(let i=lo;i<asset.cues.length&&asset.cues[i].start<t+r;i++){
   const c=asset.cues[i];if(c.viseme==='rest')continue;
   const a=Math.max(-r,c.start-t,start-t),b=Math.min(r,c.end-t,end-t);
   if(b>a)v+=(F(b)-F(a))/r*clamp(c.strength,0,1);
  }values.push(v);
 }
 for(const [index,p]of phrases.entries()){
  p.lead=index%2?'left':'right';const candidates=[];
  for(let i=1;i<values.length-1;i++){
   const time=start+i*dt,v=values[i];if(time<p.start||time>p.end||v<.06||v<=values[i-1]||v<values[i+1])continue;
   const before=Math.min(...values.slice(Math.max(0,i-6),i)),after=Math.min(...values.slice(i+1,i+7));
   const prominence=v-Math.max(before,after);if(prominence>.025)candidates.push({time,strength:v,score:prominence+v*.25});
  }
  const gaps=candidates.slice(1).map((b,i)=>b.time-candidates[i].time).filter(d=>d>.12&&d<1.5);
  p.spacing=clamp(median(gaps)*.85,.60,1.25);
  if(manual.length){
   p.beats=manual.filter(t=>t>=p.start&&t<=p.end).map(time=>({time,strength:1}));
  }else{
   // Select strong accents, not every syllable. Fast speech gets more compact,
   // smaller strokes instead of frantic arm motion.
   for(const b of [...candidates].sort((a,b)=>b.score-a.score))if(!p.beats.some(a=>Math.abs(a.time-b.time)<p.spacing))p.beats.push(b);
   if(!p.beats.length&&p.end-p.start>.25)p.beats.push({time:p.start+Math.min(.65,(p.end-p.start)*.4),strength:p.level});
   p.beats.sort((a,b)=>a.time-b.time);
  }
  if(p.beats.length>1)p.spacing=clamp(median(p.beats.slice(1).map((b,i)=>b.time-p.beats[i].time)),.60,1.25);
 }
 let beatIndex=0;for(const p of phrases)for(const b of p.beats)b.index=beatIndex++;
 for(const p of phrases)p.clipEnd=end;
 return phrases;
}

export function speechRhythm(asset,clip,time){
 // Assets and clips are immutable project snapshots in the editor. Include
 // trim/beat values in the key so direct timing edits also invalidate the plan.
 let plans=cache.get(asset.cues);if(!plans){plans=new Map();cache.set(asset.cues,plans);}
 const key=JSON.stringify([clip.sourceStart,clip.sourceEnd,clip.gestureBeats||[]]);
 if(!plans.has(key)){if(plans.size>=16)plans.clear();plans.set(key,planSpeechRhythm(asset,clip.sourceStart,clip.sourceEnd,clip.gestureBeats));}
 return sampleSpeechRhythm(plans.get(key),time,clip.gestureStyle);
}

function strokeTiming(p,s,b){
 const travel=(s.arms==='natural'?.26:s.returnTo==='side'?.75:s.returnTo==='front'?.55:.36)*(1+Math.max(0,s.height-.4)*.8);
 return {apex:b.time-.035,attack:clamp(Math.max(clamp(p.spacing*.42,.26,.42),travel)/s.speed,.26,1.5),release:clamp(Math.max(clamp(p.spacing*.55,.34,.55),travel*1.2)/s.speed,.34,1.8)};
}
function restingClosure(phrases,time,s,hand){
 let previous=-Infinity,next=Infinity;
 for(const p of phrases){
  const delay=s.arms==='natural'&&hand!==p.lead?.05:0;
  const intervals=s.pausePose==='hold'||s.arms==='natural'||s.returnTo!=='side'||s.backward<1
   ?[[p.start-.4+delay,s.pausePose==='hold'?(p.clipEnd??p.end)+delay:p.end+.65+delay]]
   :p.beats.flatMap((b,i)=>{if(s.arms==='alternate'&&hand!==((b.index??i)%2?'left':'right'))return [];const t=strokeTiming(p,s,b);return [[t.apex-t.attack+delay,t.apex+.06+t.release+delay]];});
  for(const [a,b]of intervals){if(time>=a&&time<=b)return 0;if(b<time)previous=Math.max(previous,b);if(a>time)next=Math.min(next,a);}
 }
 // Never curl during a stroke. Allow a settling interval first, and finish
 // reopening before the next stroke. Short gaps therefore stay gently open.
 return soften((time-previous-.35)/.5)*soften((next-time-.35)/.5);
}
export function sampleSpeechRhythm(phrases,time,options){
 const frames=[],s=speechGestureSettings(options);
 for(const hand of ['left','right']){
  if(s.arms==='left'&&hand!=='left'||s.arms==='right'&&hand!=='right'||s.forward===0)continue;
  let total=0,beatSum=0,handWeight=0;const fk={abduction:0,pitch:0,flexion:0,wristFlex:0,palmForward:0,inward:0};
  for(const [index,p]of phrases.entries()){
   const next=phrases[index+1],hold=s.pausePose==='hold',end=hold?(next?next.start+.55:p.clipEnd??p.end):p.end+.65;
   if(time<p.start-.4||time>end)continue;
   const secondary=s.arms==='natural'&&hand!==p.lead,delay=secondary?.05:0,t=time-delay;
   const release=hold&&next?1-soften((t-next.start+.4)/.95):soften((end-t)/.95);
   const envelope=soften((t-p.start+.4)/.95)*release;
   handWeight+=envelope;
   let remaining=1,rest=1;
   for(const [i,b]of p.beats.entries()){
    if(s.arms==='alternate'&&hand!==((b.index??i)%2?'left':'right'))continue;
    // Main stroke arrives just before the audible accent; supporting hand
    // follows gently. Quintic transitions have zero speed/acceleration at joins.
    const {apex,attack,release}=strokeTiming(p,s,b);
    const pulse=soften((t-apex+attack)/attack)*(1-soften((t-apex-.06)/release));
    remaining*=1-pulse*(.45+.55*clamp(b.strength,0,1));rest*=1-pulse;
   }
   const floor=s.returnTo==='side'?0:s.returnTo==='front'?.38:s.arms==='natural'?1:.72;
   const baseActivity=1-s.backward*(1-floor)*rest,pauseHold=hold?soften((t-p.end+.35)/.7):0,activity=baseActivity+(1-baseActivity)*pauseHold;
   const beat=(1-remaining)*clamp(p.spacing/.9,.65,1),weight=envelope*(secondary?.42:.78)*activity*Math.min(1.15,s.forward)*(1+Math.max(0,s.height-.4)*.8);
   // Natural support keeps a steady ready arm; its return amount controls
   // recovery of the smaller elbow stroke instead of pumping the whole arm.
   const poseBeat=s.arms==='natural'&&s.returnTo==='raised'?1-s.backward*(1-beat):beat;
   const pose=conversationArmPose(secondary,poseBeat);
   pose.pitch*=.6+.4*s.forward;pose.flexion*=.65+.35*s.forward;
   const height=s.height-.4;pose.pitch=clamp(pose.pitch+height*(height>0?65:35),0,58);pose.flexion=clamp(pose.flexion+height*40,15,108);
   // Keep a small lateral gap even at Center so the palms/fingers do not
   // intersect when both arms share the same ready pose.
   pose.abduction=clamp(pose.abduction+(.5-s.position)*24,10,32);pose.inward=clamp((s.position-.5)*1.2,0,.55);
   for(const k of Object.keys(fk))fk[k]+=pose[k]*weight;
   total+=weight;beatSum+=beat*weight;
  }
  const restClosure=s.handPose==='rest'?restingClosure(phrases,time,s,hand):0;
  if(s.handPose==='rest')handWeight=1;
  if(total>1e-8||handWeight>1e-8){if(total>1e-8)for(const k of Object.keys(fk))fk[k]/=total;frames.push({hand,weight:Math.min(1,total),handWeight:Math.min(1,handWeight),handPose:s.handPose,handOpen:1,restClosure,beat:total>1e-8?beatSum/total:0,fk});}
 }
 return frames;
}
