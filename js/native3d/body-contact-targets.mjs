import {Vector3,Ray} from 'three';
import {bodyLandmarks} from './body-targets.mjs';
export const handBodyTargets=[
 ['left-eye','Left eye'],['right-eye','Right eye'],['forehead','Forehead'],['scalp','Top of head / scalp'],['back-head','Back of head'],['left-ear','Left ear'],['right-ear','Right ear'],['nose','Nose'],['mouth','Mouth'],['neck','Front of neck'],['chest','Centre of chest'],['left-chest','Left chest / nipple area'],['right-chest','Right chest / nipple area'],['abdomen','Belly / abdomen'],['left-waist','Left waist'],['right-waist','Right waist'],['left-knee','Left knee'],['right-knee','Right knee'],['left-ankle','Left ankle'],['right-ankle','Right ankle']
].map(([id,label])=>({id,label}));
export const footBodyTargets=[['opposite-ankle','Opposite ankle'],['opposite-shin','Opposite lower leg'],['opposite-knee','Opposite knee (seated)']].map(([id,label])=>({id,label}));
export const naturalContactFeature=(target,foot=false)=>foot?'sole':/eye|ear|nose|mouth|neck|ankle/.test(target)?'fingertip':'palm';
export const bodyContactFeatures={auto:'Natural contact (recommended)',palm:'Palm',fingertip:'Index fingertip',back:'Back of hand',knuckles:'Closed-hand knuckles',sole:'Sole of foot',toes:'Toes'};
const point=(e,n)=>e.actor.bone(n).getWorldPosition(new Vector3());
// Project onto actual posed body/clothing triangles, not a skeleton point
// inside the skin. Exclude the approaching arm from the target surface.
export function bodyContactSurface(entry,desired,outward,region,metadata=null){
 const ray=new Ray(desired.clone().addScaledVector(outward,.6*entry.root.getWorldScale(new Vector3()).x),outward.clone().negate()),V=new Vector3(),hit=new Vector3();let nearest=null,distance=Infinity;
 entry.root.updateWorldMatrix(true,true);
 entry.root.traverseVisible(mesh=>{
  if(!mesh.isSkinnedMesh||!/^Body|^Outfit|Hair|Shoes/.test(mesh.name))return;
  const g=mesh.geometry,skin=g.attributes.skinIndex,weights=g.attributes.skinWeight;if(!skin||!weights)return;mesh.skeleton.update();
  const vertices=new Map(),belongs=i=>{let amount=0,arm=0;for(let j=0;j<4;j++){const name=mesh.skeleton.bones[skin.getComponent(i,j)]?.name||'',w=weights.getComponent(i,j);if(!region||region.test(name))amount+=w;if(/arm|wrist|finger|metacarpal/.test(name))arm+=w;}return arm<.2&&(amount>.35||/Hair/.test(mesh.name));},vertex=i=>{if(!vertices.has(i))vertices.set(i,mesh.getVertexPosition(i,V).clone().applyMatrix4(mesh.matrixWorld));return vertices.get(i);};
  for(let i=0;i<(g.index?g.index.count:g.attributes.position.count);i+=3){const ids=[0,1,2].map(j=>g.index?g.index.getX(i+j):i+j);if(!ids.some(belongs))continue;if(!ray.intersectTriangle(...ids.map(vertex),false,hit))continue;const d=hit.distanceTo(ray.origin);if(d<distance){distance=d;nearest=hit.clone();if(metadata){const [a,b,c]=ids.map(vertex),normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(normal.dot(outward)<0)normal.negate();metadata.normal=normal;}}}
 });
 if(!nearest)throw Error('The body surface could not be found at this target. Try a nearby target or manual limb editing.');
 return nearest;
}
export function bodyContactFrame(entry,id,limb){
 const foot=limb.endsWith('foot'),side=limb.startsWith('left')?1:-1,scale=entry.root.getWorldScale(new Vector3()).x,frame=entry.actor.bodyFrame(),rotation=frame.rotation,delta=a=>new Vector3(...a).multiplyScalar(scale).applyQuaternion(rotation),headRotation=entry.actor.socket('face').rotation,headDelta=a=>new Vector3(...a).multiplyScalar(scale).applyQuaternion(headRotation),land=bodyLandmarks(entry);
 let desired,outward=delta([0,0,1]).normalize(),region=/spine|pelvis|clavicle|shoulder/;
 if(foot){
  if(!footBodyTargets.some(t=>t.id===id))throw Error('Choose an available foot target');
  if(id==='opposite-knee'&&!entry.node.seat)throw Error('Link the character to a chair for the seated knee contact.');if(id==='opposite-knee'&&(entry.actionSample?.sitting||0)<.95)throw Error('Move the playhead to a fully seated frame for this knee contact.');
  const other=side===1?'R':'L',ankle=point(entry,'foot_'+other),knee=point(entry,'lowerleg01_'+other);desired=id==='opposite-ankle'?ankle.clone().lerp(knee,.12):id==='opposite-shin'?ankle.clone().lerp(knee,.45):knee.clone();outward=delta([side,0,0]).normalize();region=new RegExp('(upperleg|lowerleg|foot).*_'+other+'$');
 }else{
  if(!handBodyTargets.some(t=>t.id===id))throw Error('Choose an available hand target');
  if(['left-eye','right-eye','forehead','scalp','back-head','left-ear','right-ear','nose','mouth'].includes(id)){
   region=/head|skull|eye|oris|jaw|temporalis|special|nose|brow/;outward=headDelta([0,0,1]).normalize();const eyes=point(entry,'eye_L').add(point(entry,'eye_R')).multiplyScalar(.5);
   if(id.endsWith('eye'))desired=point(entry,'eye_'+(id.startsWith('left')?'L':'R'));
   else if(id==='forehead')desired=eyes.clone().add(headDelta([0,.055,0]));
   else if(id==='scalp'){desired=point(entry,'head').add(headDelta([side*.045,.16,0]));outward=headDelta([0,1,0]).normalize();}
   else if(id==='back-head'){desired=point(entry,'head').add(headDelta([side*.035,.03,-.04]));outward=headDelta([0,0,-1]).normalize();}
   else if(id.endsWith('ear')){const left=id.startsWith('left');desired=land[left?'leftEar':'rightEar'];outward=headDelta([left?1:-1,0,0]).normalize();}
   else desired=id==='mouth'?land.mouth:eyes.clone().lerp(land.mouth,.55);
  }else if(id==='neck'){desired=point(entry,'neck01').add(delta([side*.018,-.015,0]));region=/neck|spine|clavicle/;}
  else if(id==='chest')desired=point(entry,'spine01').add(delta([0,-.045,0]));
  else if(id.endsWith('chest'))desired=point(entry,'spine01').add(delta([id.startsWith('left')?.075:-.075,-.075,0]));
  else if(id==='abdomen')desired=point(entry,'spine03').add(delta([0,.02,0]));
  else if(id.endsWith('waist')){const left=id.startsWith('left');desired=point(entry,'spine04').add(delta([left?.12:-.12,.06,.08]));outward=delta([left?.85:-.85,0,.5]).normalize();}
  else{const suffix=id.startsWith('left')?'L':'R';desired=point(entry,(id.endsWith('knee')?'lowerleg01_':'foot_')+suffix);region=new RegExp('(upperleg|lowerleg|foot).*_'+suffix+'$');}
 }
 const metadata={},surface=bodyContactSurface(entry,desired,outward,foot?region:null,metadata);if(metadata.normal&&metadata.normal.dot(outward)>.25)outward.copy(metadata.normal);
 return {point:surface.clone().addScaledVector(outward,.006*scale),surface,outward,rotation,scale};
}
