import {Quaternion} from 'three';
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
export function analysePoseFrames(frames,{speedLimit=200,slideLimit=.08,contactLimit=.03}={}){
 if(!Number.isFinite(speedLimit)||speedLimit<30||speedLimit>1440)throw Error('Choose a joint speed threshold from 30 to 1440 degrees/s');
 const issues=new Map(),velocities=new Map();let peak=0;
 function flag(type,joint,time,value,message){const key=type+':'+joint,old=issues.get(key);if(!old||value>old.value)issues.set(key,{type,joint,time,value,message});}
 for(let i=0;i<frames.length;i++){
  const f=frames[i],previous=frames[i-1],dt=previous?f.time-previous.time:0;if(previous&&dt<=0)throw Error('Review samples must have increasing times');
  for(const c of f.contacts||[])if((c.weight??1)>.8&&(c.error>contactLimit||c.limited))flag('contact',c.name,f.time,Number.isFinite(c.error)?c.error:10000,'Contact target may be out of reach: '+c.name+'. Check target placement and limb reach.');
  if(!previous)continue;
  for(const [name,q]of Object.entries(f.joints)){
   if(!previous.joints[name])continue;const turn=new Quaternion(...previous.joints[name]).invert().multiply(new Quaternion(...q)).normalize();if(turn.w<0)turn.set(-turn.x,-turn.y,-turn.z,-turn.w);const angle=2*Math.acos(Math.max(-1,Math.min(1,turn.w))),speed=angle/dt*180/Math.PI,length=Math.hypot(turn.x,turn.y,turn.z),velocity=[turn.x,turn.y,turn.z].map(v=>length>1e-10?v/length*speed:0);peak=Math.max(peak,speed);
   if(speed>speedLimit)flag('speed',name,f.time,speed,'Fast joint movement: '+name+' ('+Math.round(speed)+' degrees/s). Increase Move time or refine the pose.');
   const prior=velocities.get(name),acceleration=prior?Math.hypot(...velocity.map((v,i)=>v-prior[i]))/dt:0;if(acceleration>speedLimit*12)flag('change',name,f.time,acceleration,'Abrupt joint speed or direction change: '+name+'. Inspect adjacent frames and easing.');velocities.set(name,velocity);
  }
 }
 // A low, nearly level foot moving horizontally is a candidate for sliding,
 // not proof of a missed plant (a deliberate shuffle can be valid).
 for(const side of ['L','R']){const floor=Math.min(...frames.map(f=>f.feet?.[side]?.[1]??Infinity));for(let i=1;i<frames.length;i++){const a=frames[i-1],b=frames[i],p=a.feet?.[side],q=b.feet?.[side];if(!p||!q||p[1]>floor+.02||q[1]>floor+.02||Math.abs(q[1]-p[1])>.003)continue;const speed=distance([p[0],p[2]],[q[0],q[2]])/(b.time-a.time);if(speed>slideLimit)flag('slide','foot_'+side,b.time,speed,'Possible foot sliding: '+(side==='L'?'left':'right')+' foot ('+speed.toFixed(2)+' m/s near its lowest sampled height). Inspect the ground/contact and foot plants.');}}
 return {issues:[...issues.values()].sort((a,b)=>a.time-b.time),peakDegreesPerSecond:peak,samples:frames.length,start:frames[0]?.time,end:frames.at(-1)?.time};
}
