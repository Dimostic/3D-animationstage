export const DEFAULT_MOUTH_STRENGTH=.4;
export const speechGestureDefaults=Object.freeze({arms:'natural',returnTo:'raised',forward:1,backward:1,speed:1,pausePose:'rest',position:.5,height:.4,handPose:'open'});
export function speechGestureSettings(value){const settings={...speechGestureDefaults,...value};if(['closed','return'].includes(settings.handPose))settings.handPose='open';return settings;}
export function validateSpeechGestureSettings(value){
 if(value===undefined)return;
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Choose valid speech gesture settings');
 const s=speechGestureSettings(value),number=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b;
 if(!['rest','open'].includes(s.handPose))throw Error('Choose a gentle open hand, or close only while resting at the side.');
 if(!['natural','right','left','alternate','both'].includes(s.arms)||!['side','front','raised'].includes(s.returnTo)||!['rest','hold'].includes(s.pausePose)||!number(s.position,0,1)||!number(s.height,0,1)||!number(s.forward,0,1.5)||!number(s.backward,0,1)||!number(s.speed,.5,1.5))throw Error('Choose valid gesture patterns, pause pose, position/height 0-100%, forward swing 0-150%, return swing 0-100%, and speed 0.5-1.5x');
}
