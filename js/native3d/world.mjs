import {modelClipTime} from './retarget.mjs';
import {applyFootPlants} from './foot-plants.mjs';
import {gestureDefinition,gestureWeight,gestureChannels,applyCharacterGesture,applySpeechGesture} from './character-gestures.mjs';
import {bodyActionDefinition,bodyActionSample,applyBodyAction,applyHeldBodyActions,refreshBodyProps} from './body-actions.mjs';
import {applyPoseCorrections,resetPoseCorrections} from './pose-data.mjs';
import {checkContactDraft} from './contact-check.mjs';
import {interactionPoseInfo,applyContactSequences,refreshCompletedBindings} from './interaction-runtime.mjs';
import {activeInteraction} from './interaction-data.mjs';
import {contactActive,contactMotionActive} from './hand-contact.mjs';
import {createCameraMonitor} from './camera-monitor.mjs';
import {createAnimationAids} from './animation-aids.mjs';
import {ease,routePoints,routeLength,actionProgress,cameraAngle,controlsFacing} from './motion-path.mjs';
import {addDrawingGeometry} from './drawing-geometry.mjs';
import {syncTravelEndpoint} from './travel.mjs';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import fontData from 'three/examples/fonts/helvetiker_regular.typeface.json';
import { createWorldActor } from '../realistic-3d-renderer.mjs';
import { sampleTransform,seatBlend,seatForActions,attachmentActive,sampleAction,cameraAt,sampleCameraShot,grippableKinds } from './project.mjs';
import {SpeechPlayer,speechAt,drawCaptions} from './speech.mjs';
import {DEFAULT_MOUTH_STRENGTH} from './speech-gesture-settings.mjs';
import {createGripEditor} from './grip-edit.mjs';
import {gripAnchor,clearPaper} from './grip-placement.mjs';
import {mountNavigation} from './navigation.mjs';
import {applySurface} from './surface.mjs';
import {shapeValues} from './shapes.mjs';
import {createPlacement} from './placement.mjs';

const font = new FontLoader().parse(fontData);
const v = a => new THREE.Vector3().fromArray(a);
const visible=root=>{for(let item=root;item;item=item.parent)if(!item.visible)return false;return true;};
function material(color) {return new THREE.MeshStandardMaterial({color,roughness:.8});}
function box(group,size,position,color) {const mesh=new THREE.Mesh(new THREE.BoxGeometry(...size),material(color));mesh.position.fromArray(position);group.add(mesh);return mesh;}
export function readGLB(buffer) {
    const view=new DataView(buffer);
    if(buffer.byteLength<20||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==buffer.byteLength||view.getUint32(16,true)!==0x4e4f534a)throw Error('Choose a valid GLB 2.0 file');
    const length=view.getUint32(12,true);
    if(length>buffer.byteLength-20)throw Error('Invalid GLB JSON chunk');
    const data=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,length)).trim());
    for(const resource of [...(data.buffers||[]),...(data.images||[])])if(resource.uri&&!resource.uri.startsWith('data:'))throw Error('GLB must embed all buffers and textures; external URLs are not loaded');
    if(data.extensionsRequired?.some(n=>['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_texture_basisu'].includes(n)))throw Error('This GLB needs a compression decoder. Export an uncompressed GLB for this first workspace.');
    return data;
}
export function dataBuffer(data) {const text=atob(data.split(',')[1]);return Uint8Array.from(text,c=>c.charCodeAt(0)).buffer;}
export async function makeObject(node,assets) {
    const root=new THREE.Group();root.name=node.name;root.userData.nodeId=node.id;
    let actor,mixer,clips=[];const retired=new Set();
    try {
        const c=node.color;
        if(node.kind==='drawing') {addDrawingGeometry(root,node);}
        else if(node.kind==='character') {actor=await createWorldActor(node.preset);root.add(actor.group);actor.pose({outfit:node.outfit||0});}
        else if(node.kind==='model') {
            const buffer=dataBuffer(assets[node.asset].data);readGLB(buffer);
            const loader=new GLTFLoader();loader.register(parser=>{parser.textureLoader=new THREE.TextureLoader(parser.options.manager);return {name:'StageEmbeddedTextures'};});
            const gltf=await loader.parseAsync(buffer,'');gltf.scene.traverse(o=>{delete o.userData.nodeId;});root.add(gltf.scene);clips=gltf.animations;
            if(clips.length){mixer=new THREE.AnimationMixer(gltf.scene);const index=node.clip??0;if(!node.modelClips?.length&&clips[index])mixer.clipAction(clips[index]).play();}for(const c of node.modelClips||[])if(clips.filter(a=>a.name===c.animation).length!==1||c.range[1]>clips.find(a=>a.name===c.animation).duration+.001)throw Error('Model timeline references a missing animation/source range');
        }
        else if(node.kind==='chair') {
            box(root,[.48,.055,.48],[0,.46,0],c);box(root,[.48,.5,.055],[0,.75,-.215],c);
            for(const x of [-.19,.19])for(const z of [-.19,.19])box(root,[.045,.44,.045],[x,.22,z],'#48525e');
        } else if(node.kind==='table') {
            box(root,[1.5,.06,.85],[0,.74,0],c);for(const x of [-.65,.65])for(const z of [-.33,.33])box(root,[.06,.71,.06],[x,.355,z],'#48525e');
        } else if(node.kind==='document') {
            box(root,[.21,.297,.003],[0,.1485,0],c);for(let i=0;i<6;i++)box(root,[i?.155:.12,.003,.001],[0,.25-i*.025,.002],'#47566a');
        } else if(node.kind==='emoji') {
            const mesh=new THREE.Mesh(new THREE.SphereGeometry(.3,32,20),material('#ffd34e'));root.add(mesh);mesh.position.y=.3;
            for(const x of [-.105,.105]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.027,12,8),material('#243045'));eye.position.set(x,.36,.275);root.add(eye);}
            const smile=new THREE.Mesh(new THREE.TorusGeometry(.125,.014,8,32,Math.PI),material('#243045'));smile.rotation.z=Math.PI;smile.position.set(0,.28,.28);root.add(smile);
        } else if(node.kind==='text') {
            const mesh=new THREE.Mesh(new TextGeometry(node.text||'3D Text',{font,size:.22,depth:.025,curveSegments:4,bevelEnabled:false}),material(c));root.add(mesh);
        } else if(node.kind==='light') {const light=new THREE.DirectionalLight(c,node.intensity??2);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.left=-8;light.shadow.camera.right=8;light.shadow.camera.top=8;light.shadow.camera.bottom=-8;light.shadow.normalBias=.03;root.add(light);}
        else if(node.kind==='camera') {const camera=new THREE.PerspectiveCamera(45,16/9,.05,500);root.add(camera);}
        else if(node.kind!=='group') {
            const s=shapeValues(node);
            const geometry=node.kind==='sphere'?new THREE.SphereGeometry(s.radius,32,20):node.kind==='cylinder'?new THREE.CylinderGeometry(s.radiusTop,s.radiusBottom,s.height,24):node.kind==='plane'?new THREE.PlaneGeometry(s.width,s.depth):new THREE.BoxGeometry(s.width,s.height,s.depth);
            const mesh=new THREE.Mesh(geometry,material(c));if(node.kind==='plane')mesh.rotation.x=-Math.PI/2;else mesh.position.y=node.kind==='sphere'?s.radius:s.height/2;root.add(mesh);
        }
        await applySurface(root,node,assets,retired);
        root.traverse(o=>{if(o.isMesh){o.castShadow=node.castShadow??node.kind!=='plane';o.receiveShadow=true;}});
        return {root,actor,mixer,clips,node,dispose(){mixer?.stopAllAction();actor?.dispose();disposeObject(root,retired);}};
    }catch(error){actor?.dispose();disposeObject(root,retired);throw error;}
}
function disposeObject(root,extras=[]) {
    const geometries=new Set(),materials=new Set(),textures=new Set(extras);
    root.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of [o.material].flat()){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}}if(o.isLight)o.shadow?.dispose();});
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());root.removeFromParent();
}
export class World {
    constructor(canvas,{onSelect,onChange,onStats,onTime,onError,onGripMode}) {
        Object.assign(this,{canvas,onSelect,onChange,onStats,onTime,onError,onGripMode});this.entries=new Map();this.time=0;this.playing=false;this.cameraView=false;this.quality='balanced';
        this.audio=new SpeechPlayer();this.playRequest=0;this.starting=false;this.captionEntries=[];
        this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
        this.scene=new THREE.Scene();this.content=new THREE.Group();this.scene.add(this.content);
        this.ambient=new THREE.HemisphereLight('#dbeafa','#657268',.8);this.scene.add(this.ambient);
        this.camera=new THREE.PerspectiveCamera(45,1,.05,500);this.camera.position.set(6,4,7);
        this.shot=new THREE.PerspectiveCamera(45,16/9,.05,500);
        this.orbit=new OrbitControls(this.camera,canvas);this.orbit.target.set(0,1,0);this.orbit.addEventListener('change',()=>this.request());
        this.helpers=new THREE.Group();this.scene.add(this.helpers);const grid=new THREE.GridHelper(20,20,'#60758c','#344859');grid.position.y=.003;this.helpers.add(grid,new THREE.AxesHelper(.7));
        this.gizmo=new TransformControls(this.camera,canvas);this.helpers.add(this.gizmo.getHelper());
        this.gizmo.addEventListener('change',()=>this.request());
        this.gizmo.addEventListener('dragging-changed',e=>{this.orbit.enabled=!e.value&&!this.cameraView;if(e.value)this.gripEditor?.startTransform();if(!e.value&&this.selected&&!this.gripEditor?.endTransform()){this.captureTransform();this.onChange();}});
        this.box=new THREE.Box3Helper(new THREE.Box3(),0x78c8ff);this.helpers.add(this.box);this.box.visible=false;
        this.gizmo.addEventListener('objectChange',()=>{this.captureTransform();this.seek(this.time);});
        this.gripEditor=createGripEditor(this);
        this.navigation=mountNavigation(this);this.animationAids=createAnimationAids(this);this.cameraMonitor=createCameraMonitor(this);
        this.placement=createPlacement(this);
        this.facingArrow=new THREE.ArrowHelper(new THREE.Vector3(0,0,1),new THREE.Vector3(),1,0x55caff);this.cameraArrow=new THREE.ArrowHelper(new THREE.Vector3(0,0,1),new THREE.Vector3(),1,0xffcc66);this.helpers.add(this.facingArrow,this.cameraArrow);this.facingArrow.visible=this.cameraArrow.visible=false;
        const ray=new THREE.Raycaster();let down;
        canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
        canvas.addEventListener('pointerup',e=>{
            if(this.suppressPick){this.suppressPick=false;return;}if(this.poseEditing||this.cameraStudioEditing||!down||this.gizmo.dragging||this.gizmo.axis||Math.hypot(e.clientX-down[0],e.clientY-down[1])>4||this.playing)return;
            const r=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.cameraView?this.shot:this.camera);
            for(const hit of ray.intersectObjects(this.content.children,true)){let o=hit.object;while(o&&!o.userData.nodeId)o=o.parent;if(o&&!this.editLocked(o.userData.nodeId)){this.onSelect(o.userData.nodeId);return;}}
            this.onSelect(null);
        });
        this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas.parentElement);this.setQuality('balanced');
        const gl=this.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
        this.hardware=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
        canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.playing=false;this.onError('Graphics context lost. Save your project and reload the workspace.');});
    }
    async load(project) {this.modelReviewCleanup?.();this.animationAids.clear();this.cameraEditorCleanup?.();this.pathCleanup?.();this.drawingCleanup?.();
        if(this.exporting)throw Error('Finish or cancel movie export before changing the scene');
        this.gripEditor.finish();this.gripPreview=null;this.stop();
        const staged=new Map();
        let audioBuffers;
        try{for(const node of project.nodes)staged.set(node.id,await makeObject(node,project.assets));for(const entry of staged.values())if(entry.mixer&&entry.node.clip!==-1)for(let n=entry.node;n;n=n.parent?project.nodes.find(o=>o.id===n.parent):null)if(n.rest)throw Error('Choose No animation for models inside a surface-linked object');audioBuffers=await this.audio.prepare(project);}
        catch(error){staged.forEach(e=>e.dispose());throw error;}
        this.stop();this.gizmo.detach();this.entries.forEach(e=>e.root.removeFromParent());this.entries.forEach(e=>e.dispose());this.entries=staged;this.poseEditing=false;this.poseLayerDraft=null;this.bodyContactRootDraft=null;this.poseDraft=null;this.gripDraft=null;this.project=project;this.placement.settings.prevent=project.collisionProtection===true;this.selected=null;this.facingGuide=null;this.cameraDraft=null;
        this.audio.commit(project,audioBuffers);
        this.uniformIds=new Set();this.uprightIds=new Set();
        const mark=(id,uniform,upright)=>{let node=project.nodes.find(n=>n.id===id);while(node){if(uniform)this.uniformIds.add(node.id);if(upright)this.uprightIds.add(node.id);uniform=true;node=project.nodes.find(n=>n.id===node.parent);}};
        for(const n of project.nodes){for(const c of n.interactions||[]){mark(c.actorId,true,true);if(c.receiverId)mark(c.receiverId,true,true);if(n.parent)mark(n.parent,true,false);}if(n.seat){mark(n.id,true,true);mark(n.seat.chairId,false,true);}if(n.handContact)mark(n.handContact.actorId,true,false);if(n.attachment){mark(n.attachment.actorId,true,false);if(n.parent)mark(n.parent,true,false);}}
        for(const n of project.nodes)if(n.rest){for(let parent=n.parent?staged.get(n.parent)?.node:null;parent;parent=parent.parent?staged.get(parent.parent)?.node:null)this.uniformIds.add(parent.id);for(let support=n.rest.targetId?staged.get(n.rest.targetId)?.node:null;support;support=support.parent?staged.get(support.parent)?.node:null)this.uprightIds.add(support.id);}
        for(const e of staged.values())(e.node.parent?staged.get(e.node.parent).root:this.content).add(e.root);
        this.scene.background=new THREE.Color(project.background);this.ambient.intensity=project.ambient;
        this.camera.position.fromArray(project.view.position);this.orbit.target.fromArray(project.view.target);this.orbit.update();
        this.shot.position.fromArray(project.camera.position);this.shot.lookAt(v(project.camera.target));this.shot.fov=project.camera.fov;this.shot.updateProjectionMatrix();
        this.seek(0);this.select(null);this.request();
    }
    previewGrip(info){if(this.exporting)throw Error('Finish export first');this.gripEditor.finish();this.stop();if(info){if(!['left','right'].includes(info.hand)||!['palm','edge'].includes(info.gripStyle)||!grippableKinds.includes(this.entries.get(info.objectId)?.node.kind))throw Error('Choose a movable object, hand and grip style');const actor=this.entries.get(info.actorId);if(!actor?.actor)throw Error('Choose a character first');for(const [id,a]of this.activeAttachments||[])if(a.actorId===info.actorId&&id!==info.objectId)throw Error('This character already holds an object at this time. Detach it or change its Hold timing.');}this.gripPreview=info;this.seek(this.time);this.request();}
    rayForPoint(x,y,r){const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(x/r.width*2-1,-(y/r.height)*2+1),this.cameraView?this.shot:this.camera);return ray.ray;}
    updateFacing(){const e=this.entries.get(this.facingGuide);const show=!!e&&this.facingGuide===this.selected&&!this.cameraView;this.facingArrow.visible=this.cameraArrow.visible=show;if(!show)return;e.root.updateWorldMatrix(true,true);const origin=e.root.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0,1,0));for(const [arrow,direction]of [[this.facingArrow,new THREE.Vector3(0,0,1).transformDirection(e.root.matrixWorld)],[this.cameraArrow,this.shot.position.clone().sub(origin).normalize()]]){arrow.position.copy(origin);arrow.setDirection(direction);arrow.setLength(1,.18,.1);}}
    editLocked(id){let n=this.entries.get(id)?.node;while(n){if(n.locked)return true;n=n.parent?this.entries.get(n.parent)?.node:null;}return [...this.entries.values()].some(e=>e.node.locked&&this.placement.subtree(id).has(e.node.id));}
    checkInteraction(result){return checkContactDraft(this,result);}
    constrained(id){const e=this.entries.get(id);return !!(e&&(e.node.rest||activeInteraction(e.node,this.time)||this.activeAttachments?.has(id)||e.node.seat&&seatBlend(seatForActions(e.node),this.time)>0));}
    select(id) {if(id!==this.selected){this.stopPresetPreview();this.placement?.clearFeedback();this.facingGuide=null;}if(this.gripEditor?.id&&id!==this.gripEditor.id)this.gripEditor.finish();this.selected=this.entries.has(id)?id:null;const entry=this.entries.get(this.selected);this.gizmo.detach();if(entry&&!this.editLocked(id)&&!this.poseEditing&&!this.drawingActive&&!this.cameraStudioEditing&&this.navigationMode==='orbit'&&!this.cameraView&&!this.playing&&(!this.constrained(id)||this.gripEditor?.id===id))this.gizmo.attach(this.gripEditor?.id===id?this.gripEditor.proxy:entry.root);this.updateBox();this.request();}
    updateBox(){const e=this.entries.get(this.selected);this.box.visible=!!e&&!this.cameraView;if(e){e.root.updateWorldMatrix(true,true);this.box.box.setFromObject(e.root);if(this.box.box.isEmpty())this.box.box.setFromCenterAndSize(e.root.getWorldPosition(new THREE.Vector3()),new THREE.Vector3(.2,.2,.2));}}
    captureTransform(){if(this.editLocked(this.selected)){this.seek(this.time);return;}if(this.gripEditor?.id){this.gripEditor.capture();return;}const e=this.entries.get(this.selected);if(!e)return;const route=e.node.actionClips?.find(c=>c.travel&&(c.travel.waypoints!==undefined||c.travel.easing!==undefined||c.travel.faceDirection!==undefined||c.travel.headings!==undefined)&&this.time>c.start+.000001&&this.time<c.start+c.duration-.000001);if(route&&(this.gizmo.getMode()==='translate'||this.gizmo.getMode()==='rotate'&&controlsFacing(route.travel))){this.seek(this.time);this.onError('This route controls the character position/facing here. Edit its waypoints or path settings.');return;}if(e.node.contactMotions?.some(c=>c.rootMotion&&this.time>=c.start&&this.time<=c.start+c.duration)){this.seek(this.time);this.onError('This body contact controls position here. Edit its timeline clip, or Ungroup before moving the character.');return;}if(e.node.rest){this.placement.applyRests();return;}e.root.scale.max(new THREE.Vector3(.001,.001,.001));if(this.uniformIds?.has(e.node.id)){const values=e.root.scale.toArray(),axis=values.map((v,i)=>Math.abs(v-e.node.scale[i])).indexOf(Math.max(...values.map((v,i)=>Math.abs(v-e.node.scale[i]))));e.root.scale.setScalar(values[axis]);}if(this.uprightIds?.has(e.node.id)){const forward=new THREE.Vector3(0,0,1).applyQuaternion(e.root.quaternion);e.root.rotation.set(0,Math.atan2(forward.x,forward.z),0);}this.placement.enforce(e.node.id,sampleTransform(e.node,this.time));if(this.autoKey&&!e.node.keys.length&&this.time>.001)e.node.keys.push({time:0,position:[...e.node.position],rotation:[...e.node.rotation],scale:[...e.node.scale]});for(const field of ['position','scale'])e.node[field]=e.root[field].toArray();e.node.rotation=e.root.rotation.toArray().slice(0,3);let key=e.node.keys.find(k=>Math.abs(k.time-this.time)<.001);if(!key&&(e.node.keys.length||this.autoKey)){key={time:this.time};e.node.keys.push(key);e.node.keys.sort((a,b)=>a.time-b.time);}if(key){for(const field of ['position','rotation','scale'])key[field]=[...e.node[field]];syncTravelEndpoint(e.node,key);}}
    setMode(mode){if(this.navigationMode!=='orbit')this.navigation.mode('orbit');if(this.gripEditor?.id&&mode==='scale'){this.onError('Grip mode supports Move and Rotate. Finish adjusting the grip before scaling.');return;}this.gizmo.setMode(mode);this.request();}
    setQuality(quality){this.quality=quality;this.renderer.shadowMap.enabled=quality!=='draft';this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.resize();}
    resize(){if(this.exporting){this.resizeAfterExport=true;return;}const r=this.canvas.parentElement.getBoundingClientRect(),preferred=this.quality==='draft'?.75:this.quality==='high'?Math.min(devicePixelRatio,2):1,ratio=Math.min(preferred,Math.sqrt(4000000/Math.max(1,r.width*r.height)),8192/Math.max(1,r.width,r.height));if(this.renderer.getPixelRatio()!==ratio)this.renderer.setPixelRatio(ratio);this.renderer.setSize(Math.max(1,r.width),Math.max(1,r.height),false);this.camera.aspect=Math.max(1,r.width)/Math.max(1,r.height);this.camera.updateProjectionMatrix();this.shot.aspect=this.cameraPreviewAspect||this.camera.aspect;this.shot.updateProjectionMatrix();this.request();}
    setCameraView(value){this.cameraView=value;this.helpers.visible=!value;this.orbit.enabled=!value;this.select(this.selected);this.navigation?.sync();this.request();}
    frameSelection(){this.navigation.fit();}
    seek(time,internal=false){if(!internal)this.stopPresetPreview();if(!this.animationSampling)this.animationAids?.invalidate();if(!this.animationSampling&&Math.abs(time-this.time)>1e-9)this.placement?.clearFeedback();if(this.exporting&&!internal)throw Error('Finish or cancel movie export before seeking');resetPoseCorrections(this);if(this.gripPreview&&Math.abs(time-this.time)>1e-9)this.gripPreview=null;if(this.gripEditor?.id&&Math.abs(time-this.time)>1e-9)this.gripEditor.finish();if(this.playing&&!internal)this.stop();this.time=Math.max(0,Math.min(!this.exporting&&this.cameraStudioPreview?Math.max(this.project.duration,this.cameraStudioPreview.start+this.cameraStudioPreview.duration):this.project.duration,time));
        const framing=!this.exporting&&this.cameraDraft||(!this.exporting&&this.cameraStudioPreview?sampleCameraShot(this.project,this.cameraStudioPreview,this.time-this.cameraStudioPreview.start):cameraAt(this.project,this.time));this.sceneCameraTarget=new THREE.Vector3().fromArray(framing.target);this.shot.position.fromArray(framing.position);this.shot.lookAt(this.sceneCameraTarget);this.shot.fov=framing.fov;this.shot.updateProjectionMatrix();
        const speech=speechAt(this.project,this.time);this.speechFrames=speech.frames;this.captionEntries=speech.captions;
        for(const e of this.entries.values()) {
            const n=e.node,t=sampleTransform(n,this.time);e.root.position.fromArray(this.bodyContactRootDraft?.actorId===n.id?this.bodyContactRootDraft.position:t.position);e.root.rotation.fromArray(t.rotation);e.root.scale.fromArray(t.scale);e.root.visible=n.visible;
        }
        this.content.updateMatrixWorld(true);
        // Resolve supported furniture before characters read their chair frames.
        this.placement.applyRests();
        this.activeAttachments=new Map();const hands=new Map();
        for(const e of this.entries.values())if(attachmentActive(e.node,this.time)&&visible(e.root)){const actor=this.entries.get(e.node.attachment.actorId);if(actor&&visible(actor.root)){this.activeAttachments.set(e.node.id,e.node.attachment);hands.set(actor.node.id,{...e.node.attachment,gripStyle:e.node.attachment.gripStyle||(e.node.kind==='document'?'palm':'edge')});}}
        if(this.gripPreview){const current=hands.get(this.gripPreview.actorId);if(!current||this.activeAttachments.has(this.gripPreview.objectId))hands.set(this.gripPreview.actorId,this.gripPreview);}
        for(const e of this.entries.values()) {
            const n=e.node;
            if(e.actor){const a=sampleAction(n,this.time),p=ease(actionProgress(a,(this.time-a.start)/a.duration),a.travel?.source?.route.easing||a.travel?.easing),channels={};e.actionSample={...a,progress:p};
                if(a.name==='walk')channels.realistic3DWalk=p;
                if(a.name==='stroll')channels.realistic3DStroll=p;if(a.name==='strut')channels.realistic3DStrut=p;if(a.name==='jog'||a.name==='run')channels.realistic3DJog=p;if(a.name==='natural')channels.realistic3DNaturalWalk=p;if(a.name==='run')channels.realistic3DCycleSteps=Math.max(2,Math.round(a.duration*5));if(a.travel){const distance=routeLength(routePoints(a.travel.source?.route||a.travel).map(p=>e.root.parent.localToWorld(new THREE.Vector3().fromArray(p)).toArray())),stride=(a.name==='run'?.5:a.name==='jog'?.7:.55)*e.root.getWorldScale(new THREE.Vector3()).x;channels.realistic3DCycleSteps=Math.max(2,Math.min(100,Math.round(distance/Math.max(.05,stride))));}
                if(a.name==='wave')channels.realistic3DWave=p;
                if(a.name==='sit')channels.realistic3DSit=p;
                if(a.name==='stand')channels.realistic3DSit=this.time<a.start?1:1-p;
                if(a.name==='nod')channels.realistic3DHeadPitch=Math.sin(p*Math.PI*4)*12;Object.assign(channels,gestureChannels(a.name,p));e.gestureHead=a.name==='nod'||!!gestureDefinition(a.name)?.head||!!bodyActionDefinition(a.name)?.head||['thank-you','acknowledge-response'].includes(a.name);
                let seat=null;
                if(n.seat){const chair=this.entries.get(n.seat.chairId).root;seat={floor:chair.localToWorld(new THREE.Vector3()),top:chair.localToWorld(new THREE.Vector3(0,.4875,0)),forward:new THREE.Vector3(0,0,1).transformDirection(chair.matrixWorld)};channels.realistic3DSit=seatBlend(seatForActions(n),this.time);e.actionSample.sitting=channels.realistic3DSit;}
                const guided=interactionPoseInfo(this,n.id);if(guided?.channels){const sitting=channels.realistic3DSit;for(const key of Object.keys(channels))delete channels[key];Object.assign(channels,guided.channels);if(sitting!==undefined)channels.realistic3DSit=sitting;}const held=hands.get(n.id),hand=held?.hand;
                const body=bodyActionSample(a.name,p),gestureBlend=Math.max(gestureWeight(a.name,p),body?.weight||0);e.gestureHeadWeight=e.gestureHead?(a.name==='nod'?Math.max(0,Math.min(1,p/.08,(1-p)/.08)):gestureBlend):0;
                e.bodyTargets=[];let voice=this.speechFrames.get(n.id);if(voice){voice={...voice};const strength=n.lipSyncStrength??DEFAULT_MOUTH_STRENGTH;voice.jaw*=strength;voice.lower*=strength;voice.upper*=Math.sqrt(strength);if(Number.isFinite(voice.tongue))voice.tongue*=strength;const free=guided?0:1-gestureBlend;voice.gestureEnvelope=(voice.gestureEnvelope??1)*free;voice.handA=(voice.handA||0)*free;voice.handB=(voice.handB||0)*free;if(e.gestureHead)voice.nod=(voice.nod||0)*(1-gestureBlend);}
                if(body?.sleep)voice={...voice,blink:Math.max(voice?.blink||0,body.sleep)};
                e.actor.pose({outfit:n.outfit||0,holdStyle:held?.gripStyle==='edge'?'edge':'palm',heldProp:hand==='left'?'documentLeft':hand==='right'?'documentRight':'none'},channels,seat,voice?{...voice,handA:0,handB:0}:null);if(!guided?.channels){const reserved=hand||guided?.hand;if(!['walk','natural','stroll','strut','jog','run'].includes(a.name))applySpeechGesture(e,voice,reserved);applyBodyAction(e,a.name,p,reserved);applyCharacterGesture(e,a.name,p,reserved);}e.authoredGaze=['head','eye_L','eye_R'].map(name=>{const bone=e.actor.bone(name);return [bone,bone.quaternion.clone()];});
            }
            if(e.mixer){if(n.modelClips?.length){e.mixer.stopAllAction();const c=n.modelClips.find(c=>this.time>=c.start&&this.time<=c.start+c.duration);if(c){const clip=e.clips.find(a=>a.name===c.animation),action=e.mixer.clipAction(clip);action.reset();action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();e.mixer.setTime(modelClipTime(c,this.time));}}else e.mixer.setTime(this.time);}
        }
        this.applyAttachments();this.placement.applyRests();this.gripEditor?.sync();
        if(!this.playing&&!this.gizmo.dragging&&!this.exporting){this.gizmo.detach();if(this.selected&&!this.editLocked(this.selected)&&!this.poseEditing&&!this.drawingActive&&!this.cameraStudioEditing&&this.navigationMode==='orbit'&&!this.cameraView&&(!this.constrained(this.selected)||this.gripEditor?.id===this.selected))this.gizmo.attach(this.gripEditor?.id===this.selected?this.gripEditor.proxy:this.entries.get(this.selected).root);}
        this.applyGaze();applyContactSequences(this,false);this.applyHandContacts(true);this.placement.protectPlayback();this.applyHandContacts();applyContactSequences(this,true);this.placement.applyRests();refreshCompletedBindings(this);this.bodyPropBindings=applyHeldBodyActions(this);applyPoseCorrections(this);applyFootPlants(this);if([...this.entries.values()].some(e=>e.poseBase?.size)){this.applyAttachments();refreshCompletedBindings(this);}refreshBodyProps(this.bodyPropBindings);this.updateTravelCamera();if(this.activeTravelCamera){this.applyGaze();refreshCompletedBindings(this);}this.updateBox();if(!this.exporting&&!this.animationSampling)this.onTime(this.time);this.request();
    }
    updateTravelCamera(){
        this.activeTravelCamera=null;if(!this.exporting&&(this.cameraDraft||this.cameraStudioPreview)||this.project.cameraShots.some(c=>this.time>=c.start&&this.time<c.start+c.duration))return;
        const candidates=[...this.entries.values()].filter(e=>e.actor&&visible(e.root)).flatMap(e=>(e.node.actionClips||[]).filter(c=>c.travel?.camera&&this.time>=c.start&&this.time<c.start+c.duration).map(c=>({e,c}))).sort((a,b)=>b.c.start-a.c.start);const selected=candidates[0];if(!selected)return;
        const {e,c}=selected,settings=c.travel.source?.route.camera||c.travel.camera,origin=e.root.getWorldPosition(new THREE.Vector3()),forward=new THREE.Vector3(0,0,1).transformDirection(e.root.matrixWorld);forward.y=0;if(forward.lengthSq()<1e-8)forward.set(0,0,1);forward.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),cameraAngle(c.travel,(this.time-c.start)/c.duration,c.duration));
        const target=origin.clone().add(new THREE.Vector3(0,settings.targetHeight,0));this.sceneCameraTarget=target.clone();this.shot.position.copy(origin).addScaledVector(forward,settings.distance);this.shot.position.y=origin.y+settings.height;this.shot.lookAt(target);this.shot.updateMatrixWorld(true);this.activeTravelCamera={actorId:e.node.id,clipId:c.id,target:target.toArray()};
    }
    applyHandContacts(capture=false){
        if(capture)this.handContactMotion=[];
        else for(const item of this.handContactMotion||[]){const object=this.entries.get(item.objectId),actor=this.entries.get(item.actorId);if(!object||!actor)continue;const actualObject=object.root.getWorldPosition(new THREE.Vector3()),actualActor=actor.root.getWorldPosition(new THREE.Vector3()),correction=Math.min(0,actualObject.clone().sub(item.object).dot(item.direction),actualActor.clone().sub(item.actor).dot(item.direction));if(correction<-.00001){for(const [entry,desired,actual]of [[object,item.object,actualObject],[actor,item.actor,actualActor]]){const position=desired.clone().addScaledVector(item.direction,correction);position.y=actual.y;entry.root.position.copy(entry.root.parent.worldToLocal(position));entry.root.updateWorldMatrix(true,true);if(!this.collisionCorrections.includes(entry.node.id))this.collisionCorrections.push(entry.node.id);}}}
        this.handContactChecks=[];
        for(const e of this.entries.values())if(e.node.handContact&&visible(e.root)){const c=e.node.handContact,actor=this.entries.get(c.actorId);if(!actor?.actor||!visible(actor.root))continue;const active=contactActive(e.node,this.time),motion=contactMotionActive(e.node,actor.node,this.time,sampleTransform);if(!active&&!motion)continue;e.root.updateWorldMatrix(true,true);if(capture&&motion){const direction=new THREE.Vector3(...c.normal).transformDirection(e.root.matrixWorld).multiplyScalar(c.mode==='pull'?1:-1);direction.y=0;direction.normalize();this.handContactMotion.push({objectId:e.node.id,actorId:c.actorId,object:e.root.getWorldPosition(new THREE.Vector3()),actor:actor.root.getWorldPosition(new THREE.Vector3()),direction});}if(!active)continue;for(const hand of c.hand==='both'?['left','right']:[c.hand]){const style=c.mode==='pull'?'partial':'palm';actor.actor.prepareContactHands(style,.05,[hand]);const target=e.root.localToWorld(new THREE.Vector3(...c.anchors[hand])),normal=new THREE.Vector3(...c.normal).transformDirection(e.root.matrixWorld).negate(),result=actor.actor.reachHand(hand,target,normal,style,.05,{bounded:true,prepared:true});this.handContactChecks.push({objectId:e.node.id,actorId:c.actorId,hand,target:target.toArray(),error:result.error});}}
    }
    applyAttachments(){
        this.attachmentChecks=[];
        for(const [id,attachment]of this.activeAttachments||[]){
            const e=this.entries.get(id),actor=this.entries.get(attachment.actorId),grip=actor.actor.grip(attachment.hand);
            const scale=e.root.getWorldScale(new THREE.Vector3());
            const rotation=grip.rotation.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...(attachment.rotation||[0,0,0]))));
            const target=grip.point.clone().add(v(attachment.offset||[0,0,0]).multiply(actor.root.getWorldScale(new THREE.Vector3())).applyQuaternion(grip.rotation));
            const localAnchor=gripAnchor(e,grip),position=target.clone().sub(localAnchor.clone().multiply(scale).applyQuaternion(rotation));
            const clearance=clearPaper(e,grip,position,rotation,scale,actor.root.getWorldScale(new THREE.Vector3()).x);target.addScaledVector(new THREE.Vector3(0,0,1).applyQuaternion(rotation),new THREE.Vector3(0,0,1).applyQuaternion(rotation).dot(grip.normal)>=0?clearance.correction:-clearance.correction);
            const matrix=new THREE.Matrix4().compose(position,rotation,scale);
            e.root.parent.updateWorldMatrix(true,false);matrix.premultiply(e.root.parent.matrixWorld.clone().invert());matrix.decompose(e.root.position,e.root.quaternion,e.root.scale);e.root.updateWorldMatrix(false,true);
            const anchor=e.root.localToWorld(localAnchor);
            this.attachmentChecks.push({id,actorId:actor.node.id,hand:attachment.hand,grip:grip.point.toArray(),target:target.toArray(),anchor:anchor.toArray(),pinchDistance:grip.distance,clearance:clearance.minClearance,supportCount:clearance.samples,correction:clearance.correction,error:anchor.distanceTo(target)});
        }
    }
    applyGaze(){
        if(!this.project)return;
        this.content.updateMatrixWorld(true);
        for(const e of this.entries.values())if(e.actor){const n=e.node;let point;
            if(n.gaze==='camera')point=(this.cameraView?this.shot:this.camera).position.clone();
            if(n.gaze==='sceneCamera')point=this.shot.position.clone();
            if(n.gaze==='character'){const other=this.entries.get(n.gazeTarget);if(other?.actor&&visible(other.root))point=other.actor.bone('head').getWorldPosition(new THREE.Vector3());}
            if(n.gaze==='document'){const doc=[...(this.activeAttachments||[])].find(([,a])=>a.actorId===n.id);if(doc)point=this.entries.get(doc[0]).root.localToWorld(new THREE.Vector3(0,.1485,0));}
            if(point&&!(e.gestureHeadWeight>=1)&&![...(e.poseBase?.keys()||[])].some(b=>b.name==='head'||b.name.startsWith('neck'))){const authored=e.authoredGaze||['head','eye_L','eye_R'].map(name=>{const bone=e.actor.bone(name);return [bone,bone.quaternion.clone()];});for(const [bone,q]of authored)bone.quaternion.copy(q);e.actor.aim(point);if(e.gestureHeadWeight)for(const [bone,q]of authored)bone.quaternion.slerp(q,e.gestureHeadWeight);e.root.updateMatrixWorld(true);}
        }
    }
    startPresetPreview(project,start,end,label,onEnd=null,{time=null,onFrame=null,onSample=null,ownerElement=null,cleanup=null}={}){
        if(this.exporting||this.poseEditing)throw Error('Finish export or pose editing before previewing a preset.');
        this.stop();this.cameraEditorCleanup?.();this.pathCleanup?.();this.drawingCleanup?.();
        this.presetPreview={project,start,end,label,onEnd,onFrame,onSample,ownerElement,cleanup,sampleTime:time,started:performance.now(),time:this.time,helpers:this.helpers.visible};this.gizmo.detach();this.helpers.visible=false;this.request();
    }
    stopPresetPreview(reason='stopped'){const preview=this.presetPreview;if(!preview)return;this.presetPreview=null;try{preview.cleanup?.();}finally{this.helpers.visible=preview.helpers;this.seek(preview.time,true);this.select(this.selected);preview.onEnd?.(reason);}}
    setPresetPreviewTime(time){const p=this.presetPreview;if(!p||!Number.isFinite(time))return;p.sampleTime=Math.max(p.start,Math.min(p.end,time));this.request();}
    renderPresetPreview(now){
        const preview=this.presetPreview,manual=preview.sampleTime!==null,t=manual?preview.sampleTime:preview.start+(now-preview.started)/1000;if(!manual&&t>=preview.end){this.stopPresetPreview('complete');return;}
        const project=this.project,time=this.time,sampling=this.animationSampling,nodes=[...this.entries.values()].map(e=>[e,e.node]);
        const measureStart=preview.onSample?performance.now():null;
        try{
            this.project=preview.project;const byId=new Map(preview.project.nodes.map(n=>[n.id,n]));for(const [e]of nodes)e.node=byId.get(e.node.id)||e.node;
            this.animationSampling=true;this.seek(t,true);this.gizmo.detach();this.renderer.render(this.scene,this.cameraView?this.shot:this.camera);
        }finally{this.project=project;this.time=time;this.animationSampling=sampling;for(const [e,node]of nodes)e.node=node;}
        preview.onSample?.({time:t,jsRenderMs:performance.now()-measureStart,calls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles});preview.onFrame?.(t);if(!manual)this.request();
    }
    async play(){this.stopPresetPreview();if(this.poseEditing)throw Error('Apply or cancel the Grip / Pose Studio preview before playback');this.cameraEditorCleanup?.();this.pathCleanup?.();this.drawingCleanup?.();this.gripPreview=null;this.gripEditor?.finish();if(this.exporting)throw Error('Finish or cancel movie export before playback');if(this.playing||this.starting){this.stop();return;}const bounds=this.previewBounds();if(this.time<bounds.start||this.time>=bounds.end)this.seek(bounds.start);this.playbackOrigin=this.time;const token=++this.playRequest;this.starting=true;
        if(this.playbackView==='editor')this.setCameraView(false);else if(this.playbackView==='scene'||this.project.cameraShots.length||this.cameraStudioPreview||this.activeTravelCamera)this.setCameraView(true);
        try{await this.audio.start(this.project,this.time,()=>token===this.playRequest,bounds.end);if(token!==this.playRequest)return;this.playing=true;this.gizmo.detach();this.started=performance.now()-this.time*1000;this.request();}finally{if(token===this.playRequest)this.starting=false;}
    }
    previewBounds(){const settings=this.previewShotRange||this.playbackOptions||{},end=Math.min(!this.exporting&&this.cameraStudioPreview?Math.max(this.project.duration,this.cameraStudioPreview.start+this.cameraStudioPreview.duration):this.project.duration,settings.end??this.project.duration);return {start:Math.max(0,Math.min(settings.start??0,end-.001)),end};}
    stop(){this.stopPresetPreview();this.playRequest++;this.starting=false;this.playing=false;this.audio?.stop();this.select(this.selected);if(this.project)this.onTime(this.time);}
    request(){if(this.pending||this.exporting)return;this.pending=requestAnimationFrame(now=>{this.pending=0;if(this.exporting)return;try{if(this.presetPreview){this.renderPresetPreview(now);return;}if(this.playing){const audioTime=this.audio.time(),t=audioTime??(now-this.started)/1000;this.clockSample={audioTime,time:t};const bounds=this.previewBounds();this.seek(Math.min(t,bounds.end),true);if(t>=bounds.end){const settings=this.previewShotRange||this.playbackOptions,loop=settings?.loop,back=settings?.autoReturn,origin=this.playbackOrigin;this.stop();if(loop){this.seek(bounds.start);void this.play().catch(e=>this.onError(e.message));}else if(back)this.seek(origin);}}this.applyGaze();this.placement.updateDebug();this.updateFacing();this.updateCameraRig?.();this.animationAids.update();this.cameraMonitor.main();this.cameraMonitor.render();this.onStats({calls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,hardware:this.hardware,quality:this.quality});if(this.playing)this.request();}catch(error){this.stop();this.onError(error.message);}});}
    movieSession(options){this.stopPresetPreview();if(this.poseEditing)throw Error('Apply or cancel the Grip / Pose Studio preview before export');this.cameraEditorCleanup?.();this.pathCleanup?.();this.drawingCleanup?.();
        if(this.exporting)throw Error('A movie export is already running');this.gripPreview=null;this.gripEditor?.finish();this.stop();
        const resumeViewer=this.viewerRuntime?.suspend();
        const state={time:this.time,selected:this.selected,size:this.renderer.getSize(new THREE.Vector2()),ratio:this.renderer.getPixelRatio(),shadows:this.renderer.shadowMap.enabled,helpers:this.helpers.visible,cameraView:this.cameraView,orbit:this.orbit.enabled,cameraAspect:this.camera.aspect,shotAspect:this.shot.aspect};
        this.exporting=true;cancelAnimationFrame(this.pending);this.pending=0;let restored=false;
        const restore=()=>{if(restored)return;restored=true;
            try{this.renderer.setSize(state.size.x,state.size.y,false);this.renderer.setPixelRatio(state.ratio);this.renderer.shadowMap.enabled=state.shadows;this.helpers.visible=state.helpers;this.cameraView=state.cameraView;this.orbit.enabled=state.orbit;this.camera.aspect=state.cameraAspect;this.shot.aspect=state.shotAspect;this.camera.updateProjectionMatrix();this.shot.updateProjectionMatrix();}
            finally{this.exporting=false;resumeViewer?.();this.seek(state.time);this.select(state.selected);if(this.resizeAfterExport){this.resizeAfterExport=false;this.resize();}this.request();}
        };
        try{this.gizmo.detach();this.helpers.visible=false;this.orbit.enabled=false;this.cameraView=options.camera==='scene';this.renderer.setPixelRatio(1);this.renderer.setSize(options.width,options.height,false);this.renderer.shadowMap.enabled=options.quality!=='draft';const camera=this.cameraView?this.shot:this.camera;camera.aspect=options.width/options.height;camera.updateProjectionMatrix();
            return {restore,render:(time,canvas,captions=true)=>{if(restored)throw Error('Movie render session has ended');if(this.renderer.getContext().isContextLost())throw Error('Graphics context lost during export. Reload the workspace and retry.');this.seek(time,true);this.applyGaze();this.renderer.render(this.scene,camera);const ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(this.canvas,0,0,canvas.width,canvas.height);if(captions){const settings={...this.project.captionSettings,enabled:true},entries=this.project.captionSettings.enabled?this.captionEntries:speechAt({...this.project,captionSettings:settings},time).captions;drawCaptions(ctx,canvas.width,canvas.height,entries,settings);}}};
        }catch(error){restore();throw error;}
    }
    async exportGLB(){this.stopPresetPreview();if(this.poseEditing)throw Error('Apply or cancel the Grip / Pose Studio preview before export');this.cameraEditorCleanup?.();this.pathCleanup?.();this.drawingCleanup?.();const exporter=new GLTFExporter(),resume=this.viewerRuntime?.suspend();try{return await exporter.parseAsync(this.content,{binary:true,onlyVisible:true});}finally{resume?.();this.request();}}
    screenshot(){this.stopPresetPreview();if(this.poseEditing)throw Error('Apply or cancel the Grip / Pose Studio preview before export');this.cameraEditorCleanup?.();this.pathCleanup?.();this.drawingCleanup?.();const visible=this.helpers.visible;this.helpers.visible=false;this.renderer.render(this.scene,this.cameraView?this.shot:this.camera);const image=document.createElement('canvas');image.width=this.canvas.width;image.height=this.canvas.height;const ctx=image.getContext('2d');ctx.drawImage(this.canvas,0,0);drawCaptions(ctx,image.width,image.height,this.captionEntries,this.project.captionSettings);const url=image.toDataURL('image/png');this.helpers.visible=visible;this.request();return url;}
    dispose(){this.modelReviewCleanup?.();this.cameraMonitor.dispose();this.animationAids.dispose();this.cameraEditorCleanup?.();this.pathCleanup?.();this.drawingCleanup?.();this.placement?.dispose();this.navigation?.dispose();this.gripEditor?.finish();this.gripEditor?.dispose();cancelAnimationFrame(this.pending);this.audio.dispose();this.observer.disconnect();this.entries.forEach(e=>e.root.removeFromParent());this.entries.forEach(e=>e.dispose());this.orbit.dispose();this.gizmo.dispose();disposeObject(this.helpers);this.renderer.dispose();}
}
