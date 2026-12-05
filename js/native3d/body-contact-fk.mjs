import {Quaternion,Vector3,Euler} from 'three';
import {smoothContact} from './body-contact-mechanics.mjs';
const q=r=>new Quaternion().setFromEuler(new Euler(...(r||[0,0,0])));
const align=(a,b)=>a.dot(b)<0?b.clone().set(-b.x,-b.y,-b.z,-b.w):b.clone();
function log(a){const angle=Math.acos(Math.max(-1,Math.min(1,a.w))),s=Math.sin(angle);return new Vector3(a.x,a.y,a.z).multiplyScalar(Math.abs(s)<1e-8?1:angle/s);}
function exp(v){const a=v.length(),s=a<1e-8?1:Math.sin(a)/a;return new Quaternion(v.x*s,v.y*s,v.z*s,Math.cos(a));}
function tangent(previous,current,next){const inverse=current.clone().invert(),a=log(inverse.clone().multiply(previous)),b=log(inverse.multiply(next));return current.clone().multiply(exp(a.add(b).multiplyScalar(-.25)));}
function overheadTime(t){const r=.2,area=1-r,ramp=x=>(x-r/Math.PI*Math.sin(Math.PI*x/r))/2;return t<r?ramp(t)/area:t>1-r?1-ramp(1-t)/area:(t-r/2)/area;}
function monotone(a,b,c,d,u){
 const delta=log(b.clone().invert().multiply(c)),length=delta.length();if(length<1e-8)return b.clone();
 const axis=delta.multiplyScalar(1/length),before=-log(b.clone().invert().multiply(a)).dot(axis),after=log(c.clone().invert().multiply(d)).dot(axis),m0=before>0?2*before/(before+length):0,m1=after>0?2*after/(after+length):0;
 // Harmonic-mean slopes preserve hinge bounds without stopping at every
 // guide pose. A second quintic ease here used to accelerate elbow flexion
 // abruptly in the middle of an otherwise smoothly timed reach.
 const t=(-2*u*u*u+3*u*u)+(u*u*u-2*u*u+u)*m0+(u*u*u-u*u)*m1;return b.clone().slerp(c,Math.max(0,Math.min(1,t)));
}
// SQUAD gives continuous angular velocity through reviewed FK poses. Contact
// IK establishes the endpoint; it does not drag a rigidly oriented hand through
// arbitrary world targets during the free part of the gesture.
export function sampleContactArm(controls,phase,side,family='front'){
 const t=(family==='overhead'?overheadTime(phase):smoothContact(phase))*(controls.length-1),i=Math.min(controls.length-2,Math.floor(t)),u=Math.min(1,t-i),out={},names=new Set(controls.flatMap(c=>Object.keys(c)));
 for(const name of names){if(!/^(clavicle|shoulder|upperarm|lowerarm|wrist|finger)/.test(name)||!name.endsWith('_'+side))continue;
  const b=q(controls[i][name]),a=align(b,q(controls[Math.max(0,i-1)][name])),c=align(b,q(controls[i+1][name])),d=align(c,q(controls[Math.min(controls.length-1,i+2)][name]));
  // A rear reach must finish turning the palm before the forearm closes
  // behind the head. Preserve that reviewed coordination independently of
  // the faster front-contact hinge timing.
  const rotation=family==='overhead'||/^(wrist|lowerarm01|finger)/.test(name)?family==='around-side'?b.clone().slerp(c,smoothContact(u)):monotone(a,b,c,d,u):b.clone().slerp(c,u).slerp(tangent(a,b,c).slerp(tangent(b,c,d),u),2*u*(1-u)),r=new Euler().setFromQuaternion(rotation);out[name]=[r.x,r.y,r.z];
 }return out;
}
