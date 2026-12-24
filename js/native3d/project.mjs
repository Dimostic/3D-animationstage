import {validatePoseSequences} from './pose-sequence-data.mjs';
import {validateAssetInfo} from './asset-info.mjs';
import {validateModellingAsset} from './modelling-data.mjs';
import {validateEditions} from './language-editions.mjs';
import {validateLearning} from './learning-data.mjs';
import {validateModelClips} from './retarget.mjs';
import {validateCharacterProfile} from './character-profile.mjs';
import {validateContactMotions} from './body-contact-motions.mjs';
import {validateFootPlants} from './foot-plants.mjs';
import {characterGestures} from './character-gestures.mjs';
import {bodyActions,bodyActionDefinition} from './body-actions.mjs';
import {validatePoseData} from './pose-data.mjs';
import {validateInteractions} from './interaction-data.mjs';
import {validateHandContacts} from './hand-contact.mjs';
import {sampleRoute,sampleTravel,validateRoute,ease,easingNames,controlsFacing} from './motion-path.mjs';
import {validateDrawings} from './drawing-data.mjs';
import {VISEMES,clipDuration} from './speech.mjs';
import {DEFAULT_MOUTH_STRENGTH,validateSpeechGestureSettings} from './speech-gesture-settings.mjs';
import {surfaceKinds} from './surface.mjs';
import {validateShape} from './shapes.mjs';
import {validateSurfaceLinks} from './surface-contract.mjs';
import {validateSolidity} from './solidity.mjs';
import {Euler,Quaternion,Vector3} from 'three';
// XYZ Euler angles can encode an upright turn as [PI, yaw, PI].
// Interpolating those X/Z values makes an ordinary turn tip through the floor.
function interpolationRotation(rotation){
    const q=new Quaternion().setFromEuler(new Euler(...rotation)),up=new Vector3(0,1,0).applyQuaternion(q);
    if(up.y<1-1e-10)return rotation;
    const forward=new Vector3(0,0,1).applyQuaternion(q);
    return [0,Math.atan2(forward.x,forward.z),0];
}
export const FORMAT = 'animationstage-world';
export const VERSION = 27;
export const kinds = ['box','sphere','cylinder','plane','chair','table','document','emoji','text','character','camera','light','group','model','drawing'];
export const actions = ['idle','walk','natural','stroll','strut','jog','run','wave','sit','stand','nod',...characterGestures.map(g=>g.id),...bodyActions.map(g=>g.id)];
export const grippableKinds=['document','box','sphere','cylinder','emoji','text','model','chair','table'];
const clone = value => JSON.parse(JSON.stringify(value));
const finite = (n,min,max) => typeof n === 'number' && Number.isFinite(n) && n>=min && n<=max;
const vector = (v,min=-10000,max=10000) => Array.isArray(v)&&v.length===3&&v.every(n=>finite(n,min,max));
const color = v => typeof v==='string'&&/^#[a-f\d]{6}$/i.test(v);
const label = (s,n=160) => typeof s==='string'&&s.length<=n;
export function createNode(kind, options={}) {
    if (!kinds.includes(kind)) throw Error('Unsupported 3D object');
    return {id:crypto.randomUUID(),name:kind[0].toUpperCase()+kind.slice(1),kind,parent:null,visible:true,
        position:[0,0,0],rotation:[0,0,0],scale:[1,1,1],color:'#6495ed',
        ...(kind==='character'?{lipSyncStrength:DEFAULT_MOUTH_STRENGTH}:{}),...clone(options),keys:options.keys||[],action:options.action||{name:'idle',start:0,duration:3}};
}
export function createProject() {
    return {format:FORMAT,version:VERSION,name:'Untitled 3D scene',units:'metres',up:'Y',duration:10,
        background:'#172432',ambient:.8,collisionProtection:false,view:{position:[6,4,7],target:[0,1,0]},
        camera:{position:[5,2.8,6],target:[0,1,0],fov:45},cameraAfterShot:'hold',
        viewerStart:{position:[0,0,4],yaw:0,eyeHeight:1.65},assets:{},nodes:[],speech:[],cameraShots:[],captionSettings:{enabled:true,showSpeaker:true}};
}
export function validateProject(input) {
    if (!input || input.format!==FORMAT || ![1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,VERSION].includes(input.version)) throw Error('This is not a supported native 3D project. Legacy .animstage files stay in the existing editor.');
    if (input.units!=='metres'||input.up!=='Y'||!label(input.name)||!finite(input.duration,.1,600)||!color(input.background)||!finite(input.ambient,0,5)) throw Error('Invalid scene settings');
    if (!vector(input.view?.position)||!vector(input.view?.target)||!vector(input.camera?.position)||!vector(input.camera?.target)||!finite(input.camera?.fov,10,100)) throw Error('Invalid camera');
    if(!vector(input.viewerStart?.position)||!finite(input.viewerStart?.yaw,-1000,1000)||!finite(input.viewerStart?.eyeHeight,.5,2.5))throw Error('Invalid viewer start');
    if(!Array.isArray(input.nodes)||input.nodes.length>300||!input.assets||Array.isArray(input.assets)||typeof input.assets!=='object')throw Error('Invalid scene objects/assets');
    const p=clone(input), ids=new Map();p.version=VERSION;
    p.collisionProtection??=false;p.speech??=[];p.cameraShots??=[];p.captionSettings??={enabled:true,showSpeaker:true};
    p.cameraAfterShot??='hold';if(!['hold','base'].includes(p.cameraAfterShot))throw Error('Choose Hold final view or Return to scene camera after shots');
    if(!Array.isArray(p.cameraShots)||p.cameraShots.length>200)throw Error('Invalid camera shots');
    const shotIds=new Set();let shotEnd=0;
    const cameraPose=pose=>pose&&vector(pose.position)&&vector(pose.target)&&finite(pose.fov,10,100)&&pose.position.some((v,i)=>v!==pose.target[i]);
    for(const shot of p.cameraShots){if(shot?.moveDuration!==undefined&&!finite(shot.moveDuration,.000001,600)||shot?.motion!==undefined&&(!shot.motion||!cameraPose(shot.motion.from)||!cameraPose(shot.motion.to)||!Array.isArray(shot.motion.range)||shot.motion.range.length!==2||!shot.motion.range.every(v=>finite(v,0,1))||shot.motion.range[1]<=shot.motion.range[0]))throw Error('Invalid camera movement source/range');if(shot?.easing!==undefined&&!Object.hasOwn(easingNames,shot.easing))throw Error('Invalid camera easing');if(shot?.transition!==undefined&&!['cut','smooth'].includes(shot.transition))throw Error('Invalid camera transition');if(!shot||!label(shot.id)||!shot.id||shotIds.has(shot.id)||!label(shot.name)||!finite(shot.start,Math.max(0,shotEnd-.000001),p.duration)||!finite(shot.duration,.1,p.duration)||shot.start+shot.duration>p.duration+.000001||!vector(shot.position)||!vector(shot.target)||!finite(shot.fov,10,100)||shot.position.every((v,i)=>v===shot.target[i]))throw Error('Camera shots need unique IDs, valid framing and ordered, non-overlapping times inside the scene');shotEnd=shot.start+shot.duration;shotIds.add(shot.id);}
    const cs=p.captionSettings;if(cs.fontSize!==undefined&&!finite(cs.fontSize,12,72)||cs.maxWords!==undefined&&(!Number.isInteger(cs.maxWords)||!finite(cs.maxWords,1,20))||cs.pacing!==undefined&&!['full','sentence','phrase'].includes(cs.pacing)||cs.position!==undefined&&!['bottom','top'].includes(cs.position)||cs.color!==undefined&&!/^#[0-9a-f]{6}$/i.test(cs.color)||cs.background!==undefined&&!/^#[0-9a-f]{6}$/i.test(cs.background))throw Error('Invalid caption style');
    if(!Array.isArray(p.speech)||p.speech.length>100||typeof p.captionSettings.enabled!=='boolean'||typeof p.captionSettings.showSpeaker!=='boolean')throw Error('Invalid speech or caption settings');
    let bytes=0;
    for(const [id,a] of Object.entries(p.assets)) {
        if(!label(id)||!a||!label(a.name)||!['glb','audio','image'].includes(a.type)||typeof a.data!=='string')throw Error('Only embedded GLB/audio/image assets are supported');
        if(a.type==='image'&&(!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(a.data)||a.data.length>12*1024*1024||!Number.isInteger(a.width)||!Number.isInteger(a.height)||!finite(a.width,1,2048)||!finite(a.height,1,2048)))throw Error('Textures need embedded PNG, JPEG or WebP images up to 2048 pixels');
        if(a.type==='glb'&&!/^data:model\/gltf-binary;base64,[A-Za-z0-9+/]+=*$/.test(a.data))throw Error('Invalid embedded GLB');
        if(a.type==='audio'){
            if(!/^data:audio\/(?:wav|mpeg|ogg|webm|mp4);base64,[A-Za-z0-9+/]+=*$/.test(a.data)||!finite(a.duration,.01,600)||!Array.isArray(a.cues)||a.cues.length>30000)throw Error('Invalid embedded audio or mouth cues');
            let end=0;for(const cue of a.cues){if(!finite(cue.start,end-1e-6,a.duration)||!finite(cue.end,cue.start+.00001,a.duration+.001)||!Object.hasOwn(VISEMES,cue.viseme)||!finite(cue.strength,0,1.2))throw Error('Invalid speech cue timing/shape');end=cue.end;}
        }
        if(a.characterProfile!==undefined){if(a.type!=='glb')throw Error('Character setup requires a GLB asset');validateCharacterProfile(a.characterProfile);}
        validateAssetInfo(a.assetInfo);validateModellingAsset(a);
        bytes+=a.data.length;if(bytes>180*1024*1024)throw Error('Embedded asset budget exceeded (approximately 128 MB)');
    }
    for(const n of p.nodes) {
        if(!label(n.id)||!n.id||ids.has(n.id)||!label(n.name)||!kinds.includes(n.kind)||!vector(n.position)||!vector(n.rotation,-1000,1000)||!vector(n.scale,.001,1000)||!color(n.color)||typeof n.visible!=='boolean'||(n.parent!==null&&!label(n.parent)))throw Error('Invalid or duplicate 3D object');
        if(n.kind==='character'&&!['amaka','tunde'].includes(n.preset))throw Error('Unknown character');
        if(n.kind==='model'&&p.assets[n.asset]?.type!=='glb')throw Error('Missing embedded model');
        if(n.castShadow!==undefined&&typeof n.castShadow!=='boolean')throw Error('Invalid cast shadow setting');
        if(n.locked!==undefined&&typeof n.locked!=='boolean')throw Error('Invalid object lock');
        if(n.lipSyncStrength!==undefined&&!finite(n.lipSyncStrength,0,1))throw Error('Mouth strength must be between 0 and 1');
        validateModelClips(n,p);validateAssetInfo(n.assetInfo);
        validateShape(n);
        if(n.surface!==undefined){const s=n.surface;if(!s||!surfaceKinds.includes(n.kind)||!finite(s.roughness,0,1)||!finite(s.metalness,0,1)||!finite(s.opacity,.05,1)||!(s.texture===null||p.assets[s.texture]?.type==='image')||!Array.isArray(s.repeat)||s.repeat.length!==2||!s.repeat.every(v=>finite(v,.1,100)))throw Error('Invalid material or missing texture');}
        if(n.kind==='text'&&!label(n.text,100))throw Error('3D text is limited to 100 characters');
        if(n.outfit!==undefined&&![0,1].includes(n.outfit))throw Error('Invalid outfit');
        if(n.heldDocument!==undefined&&typeof n.heldDocument!=='boolean')throw Error('Invalid document attachment');
        if(n.gaze && !['manual','camera','sceneCamera','character','document'].includes(n.gaze))throw Error('Invalid native gaze target');
        if(n.gazeTarget!==undefined&&!label(n.gazeTarget))throw Error('Invalid gaze target');
        if(n.kind==='light'&&!finite(n.intensity??2,0,20))throw Error('Invalid light intensity');
        if(n.clip!==undefined&&(!Number.isInteger(n.clip)||n.clip< -1||n.clip>1000))throw Error('Invalid model clip');
        if(!Array.isArray(n.keys)||n.keys.length>1000)throw Error('Invalid transform keyframes');
        let last=-1;
        for(const k of n.keys) {
            if(!finite(k.time,0,p.duration)||k.time<=last||!vector(k.position)||!vector(k.rotation,-1000,1000)||!vector(k.scale,.001,1000))throw Error('Invalid or unsorted transform keyframes');
            if(k.easing!==undefined&&!['linear','easeIn','easeOut','easeInOut','hold'].includes(k.easing))throw Error('Invalid transform key interpolation');
            last=k.time;
        }
        if(!n.action||!actions.includes(n.action.name)||!finite(n.action.start,0,p.duration)||!finite(n.action.duration,.1,600))throw Error('Invalid character action');
        if(n.seat&&[n.action,...(n.actionClips||[])].some(c=>bodyActionDefinition(c.name)?.fullBody))throw Error('Unlink the chair before using a full-body action');
        if(n.actionClips!==undefined){
            if(n.kind!=='character'||!Array.isArray(n.actionClips)||n.actionClips.length>200)throw Error('Only characters can have action tracks (up to 200 clips)');
            let end=0;const clipIds=new Set();for(const clip of n.actionClips){if(clip?.activity!==undefined&&!['hold','carry','push','pull','brace','transfer'].includes(clip.activity))throw Error('Unknown object interaction label');if(!clip||!label(clip.id)||!clip.id||clipIds.has(clip.id)||!actions.includes(clip.name)||!finite(clip.start,Math.max(0,end-.000001),p.duration)||!finite(clip.duration,.1,p.duration)||clip.start+clip.duration>p.duration+.000001||n.seat&&['sit','stand'].includes(clip.name))throw Error('Actions on one character cannot overlap or exceed the scene; linked chairs control Sit/Stand');if(clip.travel!==undefined&&(!clip.travel||!['walk','natural','stroll','strut','jog','run'].includes(clip.name)||!vector(clip.travel.from)||!vector(clip.travel.to)))throw Error('Invalid travel target');if(clip.phase!==undefined&&(!Array.isArray(clip.phase)||clip.phase.length!==2||!clip.phase.every(v=>finite(v,0,1))||clip.phase[1]<=clip.phase[0]))throw Error('Invalid split animation phase');if(clip.travel)validateRoute(clip.travel);end=clip.start+clip.duration;clipIds.add(clip.id);}
        }
        // Earlier Travel to Point authored two ordinary keys plus a gait action.
        // Recognise only an unambiguous, moving two-endpoint segment when upgrading.
        if(input.version<=11&&n.kind==='character'){
            const gaits=['walk','natural','stroll','strut','jog','run'],clips=n.actionClips|| (gaits.includes(n.action.name)?[{...n.action,id:'legacy-'+n.id}]:[]);let migrated=false;
            for(const c of clips){if(c.travel||!gaits.includes(c.name))continue;const end=c.start+c.duration,a=n.keys.find(k=>Math.abs(k.time-c.start)<.000001),b=n.keys.find(k=>Math.abs(k.time-end)<.000001);if(!a||!b||n.keys.some(k=>k.time>c.start+.000001&&k.time<end-.000001)||a.position.every((v,i)=>Math.abs(v-b.position[i])<.000001))continue;c.travel={from:[...a.position],to:[...b.position]};for(const [key,edge]of [[a,'start'],[b,'end']]){key.travelRefs??=[];key.travelRefs.push({id:c.id,edge});}migrated=true;}
            if(migrated&&!n.actionClips)n.actionClips=clips;
        }
        ids.set(n.id,n);
    }
    for(const n of p.nodes) {
        const visited=new Set([n.id]);let parent=n.parent;
        while(parent!==null){if(!ids.has(parent)||visited.has(parent))throw Error('Missing parent or cyclic hierarchy');visited.add(parent);parent=ids.get(parent).parent;}
        if(n.parent&&ids.get(n.parent).kind!=='group')throw Error('Objects can be parented only to groups in this version');
    }
    const seats=new Set(),holds=[];
    const speechIds=new Set();
    for(const clip of p.speech){const asset=p.assets[clip.assetId];
        validateSpeechGestureSettings(clip.gestureStyle);
        if(!label(clip.id)||!clip.id||speechIds.has(clip.id)||!label(clip.name)||asset?.type!=='audio'||!(clip.actorId===null||ids.get(clip.actorId)?.kind==='character')||!finite(clip.start,0,p.duration)||!finite(clip.sourceStart,0,asset.duration)||!finite(clip.sourceEnd,clip.sourceStart+.01,asset.duration+.001)||clip.start+clipDuration(clip)>p.duration+.001||!finite(clip.volume,0,1)||typeof clip.muted!=='boolean'||typeof clip.performance!=='boolean'||!Array.isArray(clip.captions)||clip.captions.length>300)throw Error('Choose a character or narration, valid speech timing and volume');
        if(clip.gestureBeats!==undefined){if(!Array.isArray(clip.gestureBeats)||clip.gestureBeats.length>500||clip.gestureBeats.some((t,i)=>!finite(t,0,asset.duration)||i>0&&t<=clip.gestureBeats[i-1]))throw Error('Gesture emphasis times need unique, increasing seconds within the original recording');}
        let end=0;for(const cap of clip.captions){if(!finite(cap.start,end-1e-6,asset.duration)||!finite(cap.end,cap.start+.01,asset.duration+.001)||!label(cap.text,5000)||!cap.text.trim())throw Error('Caption segments need text and ordered, non-overlapping audio times');end=cap.end;}
        if(clip.actorId&&p.speech.some(other=>other!==clip&&other.actorId===clip.actorId&&Math.max(other.start,clip.start)<Math.min(other.start+clipDuration(other),clip.start+clipDuration(clip))-.0001))throw Error('Speech clips for the same character cannot overlap');
        speechIds.add(clip.id);
    }
    const upright=n=>{
        for(let item=n;item;item=item.parent?ids.get(item.parent):null){
            if([item,...item.keys].some(t=>Math.abs(t.rotation[0])>1e-6||Math.abs(t.rotation[2])>1e-6))throw Error('Chair contact needs upright characters, chairs and groups; use Y rotation to turn them');
            if(Array.isArray(item.rest?.rotation)&&item.rest.rotation.length===4&&new Vector3(0,1,0).applyQuaternion(new Quaternion().fromArray(item.rest.rotation)).y<1-1e-6)throw Error('Chair contact needs an upright surface placement; turn the chair around Y only');
            if(item.kind!=='chair'&&[item,...item.keys].some(t=>Math.max(...t.scale)-Math.min(...t.scale)>1e-6))throw Error('Linked characters and their groups need uniform scale');
        }
    };
    const uniformParents=n=>{for(let item=n;item;item=item.parent?ids.get(item.parent):null)if([item,...item.keys].some(t=>Math.max(...t.scale)-Math.min(...t.scale)>1e-6))throw Error('Hand attachments need uniform character and group scale');};
    for(const n of p.nodes){
        if(n.seat){const s=n.seat,chair=ids.get(s.chairId);
            if(n.kind!=='character'||chair?.kind!=='chair'||!finite(s.start,0,p.duration)||!finite(s.sitDuration,.2,10)||s.start+s.sitDuration>p.duration||!(s.standAt===null||finite(s.standAt,s.start+s.sitDuration,p.duration))||!finite(s.standDuration,.2,10)||(s.standAt!==null&&s.standAt+s.standDuration>p.duration))throw Error('Choose an available chair and valid Sit/Stand times inside the scene');
            if(seats.has(s.chairId))throw Error('A chair can be linked to only one character');seats.add(s.chairId);upright(n);upright(chair);
            for(const clip of n.actionClips||[])if(['walk','natural','stroll','strut','jog','run'].includes(clip.name)&&clip.start<s.start+s.sitDuration-.000001&&clip.start+clip.duration>s.start+.000001)throw Error('Walk overlaps the Sit transition. Move Walk after Sit finishes, or move Sit later.');
        }
        if(n.attachment){const a=n.attachment,actor=ids.get(a.actorId);
            if(n.kind==='chair'&&p.nodes.some(other=>other.seat?.chairId===n.id))throw Error('Unlink this chair from seated characters before attaching it to a hand');
            if(!grippableKinds.includes(n.kind)||actor?.kind!=='character'||!['left','right'].includes(a.hand)||!finite(a.start,0,p.duration)||!(a.end===null||finite(a.end,a.start+.01,p.duration)))throw Error('Choose a character, hand and valid object hold range');
            uniformParents(actor);if(n.parent)uniformParents(ids.get(n.parent));
            if(a.offset!==undefined&&!vector(a.offset,-.3,.3)||a.rotation!==undefined&&!vector(a.rotation,-Math.PI,Math.PI))throw Error('Grip adjustment needs offsets within 30 cm and angles within 180 degrees');
            if(a.adjustRange!==undefined&&!['hand','extended'].includes(a.adjustRange))throw Error('Choose a valid grip adjustment range');
            if(a.gripStyle!==undefined&&!['palm','edge'].includes(a.gripStyle)||a.anchor!==undefined&&!vector(a.anchor,-1000,1000))throw Error('Choose a valid grip style and object anchor');
            if(holds.some(h=>h.actorId===a.actorId&&Math.max(h.start,a.start)<Math.min(h.end??Infinity,a.end??Infinity)))throw Error('A character can hold one object at a time; adjust the hold ranges');holds.push(a);
        }
    }
    validateEditions(p);
    validateLearning(p);
    validateHandContacts(p,ids);
    validateInteractions(p,ids);validatePoseData(p);validatePoseSequences(p);validateFootPlants(p);validateContactMotions(p);
    validateSurfaceLinks(p,ids);
    validateDrawings(p);
    validateSolidity(p);
    return p;
}
export function seatBlend(seat,time){
    if(!seat)return 0;
    // Rig posing applies its own smooth transition to this normalized progress.
    const ease=n=>Math.max(0,Math.min(1,n));
    if(time<seat.start)return 0;
    if(seat.standAt!==null&&time>=seat.standAt)return 1-ease((time-seat.standAt)/seat.standDuration);
    return ease((time-seat.start)/seat.sitDuration);
}
export function seatForActions(node){
    if(!node.seat)return null;const seat={...node.seat},sitEnd=seat.start+seat.sitDuration;
    const walk=actionTrack(node,600).find(c=>['walk','natural','stroll','strut','jog','run'].includes(c.name)&&c.start>=sitEnd-.000001);
    if(walk&&(seat.standAt===null||seat.standAt+seat.standDuration>walk.start+.000001)){
        seat.standDuration=Math.min(seat.standDuration,Math.max(.000001,walk.start-sitEnd));seat.standAt=walk.start-seat.standDuration;seat.autoStand=true;
    }
    return seat;
}
export function sampleAction(node,time){
    if(!node.actionClips)return node.action;
    const active=node.actionClips.find(c=>time>=c.start&&time<c.start+c.duration);
    if(active)return active;
    const previous=node.actionClips.filter(c=>c.start+c.duration<=time).at(-1);
    return previous&&['sit','stand'].includes(previous.name)?previous:{name:'idle',start:0,duration:1};
}
export function sampleCameraShot(project,shot,localTime){if(shot.transition!=='smooth')return shot;const preceding=project.cameraShots.filter(s=>s.start<shot.start).at(-1),previous=shot.motion?.from||(preceding&&(project.cameraAfterShot!=='base'||Math.abs(preceding.start+preceding.duration-shot.start)<.000001)?sampleCameraShot(project,preceding,preceding.duration):project.camera),target=shot.motion?.to||shot,range=shot.motion?.range||[0,1],t=Math.max(0,Math.min(1,localTime/Math.min(shot.duration,shot.moveDuration||shot.duration))),a=ease(range[0]+(range[1]-range[0])*t,shot.easing||'easeInOut');return {...shot,position:target.position.map((v,i)=>previous.position[i]+(v-previous.position[i])*a),target:target.target.map((v,i)=>previous.target[i]+(v-previous.target[i])*a),fov:previous.fov+(target.fov-previous.fov)*a};}
export function cameraAt(project,time){const shot=project.cameraShots?.find(c=>time>=c.start&&time<c.start+c.duration);if(shot)return sampleCameraShot(project,shot,time-shot.start);const previous=project.cameraAfterShot!=='base'&&project.cameraShots?.filter(c=>c.start+c.duration<=time).at(-1);return previous?sampleCameraShot(project,previous,previous.duration):project.camera;}
export function actionTrack(node,duration){
    if(!node)return [];
    if(node.actionClips)return node.actionClips;
    const action=node.action,end=Math.min(duration,action.start+action.duration);
    return action.name!=='idle'&&!(node.seat&&['sit','stand'].includes(action.name))&&end-action.start>=.1?[{...action,id:'legacy-'+node.id,duration:end-action.start}]:[];
}
export function attachmentActive(node,time){return !!node.attachment&&time>=node.attachment.start&&(node.attachment.end===null||time<node.attachment.end);}
export function sampleTransform(node,time) {
    const keys=node.keys;
    if(!keys.length)return {position:[...node.position],rotation:[...node.rotation],scale:[...node.scale]};
    const b=keys.find(k=>k.time>=time)||keys.at(-1), i=keys.indexOf(b), a=i>0?keys[i-1]:b;
    const raw=a===b?0:Math.max(0,Math.min(1,(time-a.time)/(b.time-a.time))),t=a.easing==='hold'?(raw>=1?1:0):ease(raw,a.easing||'linear');
    const result={};for(const key of ['position','rotation','scale']){const from=key==='rotation'?interpolationRotation(a[key]):a[key],to=key==='rotation'?interpolationRotation(b[key]):b[key];result[key]=from.map((v,j)=>{
        let delta=to[j]-v;if(key==='rotation')delta=((delta+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
        return v+delta*t;
    });}const clip=node.actionClips?.filter(c=>c.travel&&time>=c.start&&time<=c.start+c.duration).at(-1);if(clip){const route=sampleTravel(clip.travel,(time-clip.start)/clip.duration,clip.duration);result.position=route.position;if(controlsFacing(clip.travel)&&route.yaw!==null){if(node.kind==='character')result.rotation=[0,route.yaw,0];else result.rotation[1]=route.yaw;}}return result;
}
export function demoProject() {
    const p=createProject();p.name='Classroom • native 3D';
    const floor=createNode('plane',{name:'Classroom floor',scale:[12,1,10],color:'#adb9b6'});
    const wall=createNode('box',{name:'Back wall',position:[0,1.5,-3],scale:[10,3,.15],color:'#e3e0d3'});
    const board=createNode('box',{name:'Teaching board',position:[0,1.9,-2.9],scale:[3.4,1.3,.06],color:'#264a45'});
    const a=createNode('character',{name:'Amaka • teacher',preset:'amaka',position:[-1,0,0],rotation:[0,.4,0],outfit:1});
    const b=createNode('character',{name:'Tunde • colleague',preset:'tunde',position:[1,0,0],rotation:[0,-.4,0],outfit:1});
    a.gaze='character';a.gazeTarget=b.id;b.gaze='character';b.gazeTarget=a.id;
    p.nodes=[floor,wall,board,a,b,createNode('chair',{name:'Teacher chair',position:[-1,0,-.6],color:'#be8755'}),createNode('chair',{name:'Colleague chair',position:[1,0,-.6],color:'#be8755'}),createNode('table',{name:'Lesson table',position:[0,0,1.1],color:'#b78157'}),createNode('document',{name:'Lesson plan',position:[0,.77,1.1],rotation:[-Math.PI/2,0,0],scale:[.8,.8,.8],color:'#fff4d9'}),createNode('text',{name:'Classroom title',text:'Animation Stage',position:[-1.6,2.65,-2.77],color:'#faf2d7'}),createNode('light',{name:'Key light',position:[3,5,4],color:'#fff3dd',intensity:2.5})];
    a.seat={chairId:p.nodes[5].id,start:2,sitDuration:1.2,standAt:8,standDuration:1.2};
    b.seat={chairId:p.nodes[6].id,start:2,sitDuration:1.2,standAt:8,standDuration:1.2};
    p.nodes[8].attachment={actorId:a.id,hand:'left',start:0,end:null};
    return p;
}
