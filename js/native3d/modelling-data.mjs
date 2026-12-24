import {validateDrawing,drawingPath,isClosed} from './drawing-data.mjs';
const copy=v=>structuredClone(v),number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const allowed=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k));
export const modellingPresets={
 'soft-box':{kind:'soft-box',size:[1,.6,.8],radius:.08,segments:3},
 ring:{kind:'ring',radius:.45,tube:.08,segments:48},
 bottle:{kind:'lathe',segments:48,points:[[0,0],[.12,0],[.13,.03],[.13,.38],[.07,.47],[.045,.5],[.045,.62],[0,.62]]},
 vase:{kind:'lathe',segments:48,points:[[0,0],[.18,0],[.26,.08],[.3,.3],[.16,.55],[.12,.7],[.14,.76],[.11,.76],[.095,.7],[.13,.55],[.27,.3],[.23,.1],[.16,.03],[0,.03]]},
 bowl:{kind:'lathe',segments:48,points:[[0,0],[.12,0],[.22,.05],[.33,.18],[.35,.25],[.32,.25],[.3,.18],[.2,.07],[.1,.03],[0,.03]]},
 plate:{kind:'extrude',depth:.12,bevel:0,anchor:'base',points:Array.from({length:10},(_,i)=>{const a=Math.PI/2+i*Math.PI/5,r=i%2?.22:.5;return [Math.cos(a)*r,Math.sin(a)*r];})}
};
export function validateModelling(r){
 if(!r||!['soft-box','ring','lathe','extrude'].includes(r.kind))throw Error('Choose a supported 3D construction');
 if(r.kind==='soft-box'){if(!allowed(r,['kind','size','radius','segments'])||!Array.isArray(r.size)||r.size.length!==3||!r.size.every(v=>number(v,.005,100))||!number(r.radius,0,Math.min(...r.size)/2-.000001)||!Number.isInteger(r.segments)||!number(r.segments,1,6))throw Error('Soft boxes need positive dimensions, a corner smaller than half the shortest side and 1-6 corner steps');}
 if(r.kind==='ring'&&(!allowed(r,['kind','radius','tube','segments'])||!number(r.radius,.005,100)||!number(r.tube,.001,r.radius*.95)||!Number.isInteger(r.segments)||!number(r.segments,12,96)))throw Error('Choose a ring radius larger than its tube, and 12-96 segments');
 if(['lathe','extrude'].includes(r.kind)){
  const keys=r.kind==='lathe'?['kind','points','segments']:['kind','points','depth','bevel','anchor'];
  if(!allowed(r,keys)||!Array.isArray(r.points)||r.points.length<3||r.points.length>96||r.points.some(p=>!Array.isArray(p)||p.length!==2||p.some(v=>!number(v,-100,100))))throw Error('Use 3-96 profile points within 100 metres');
  if(r.kind==='lathe'){
   if(!Number.isInteger(r.segments)||!number(r.segments,12,96)||r.points.some(p=>p[0]<0)||!r.points.some(p=>p[0]>.001)||Math.max(...r.points.map(p=>p[1]))-Math.min(...r.points.map(p=>p[1]))<.001||r.points.some((p,i)=>i&&Math.hypot(...p.map((v,j)=>v-r.points[i-1][j]))<.000001))throw Error('A lathe needs nonnegative radii, height, distinct points and 12-96 segments');
   // Close on the axis, so a bottle/vase is a solid shell, rather than an open rim.
   if(r.points[0][0]!==0||r.points.at(-1)[0]!==0)throw Error('Start and finish the lathe profile on the axis (radius 0)');
   validateDrawing({tool:'polyline',width:.01,closed:true,fill:true,fillColor:'#ffffff',points:r.points});
  }else{
   if(!number(r.depth,.001,100)||!number(r.bevel,0,Math.min(.1,r.depth/4))||!['base','origin'].includes(r.anchor))throw Error('Choose positive depth, a small bevel and a base/original pivot');
   validateDrawing({tool:'polyline',width:.01,closed:true,fill:true,fillColor:'#ffffff',points:r.points});
  }
 }
   if(r.kind==='extrude'&&r.bevel>0){let sign=0,minimum=Infinity;const center=r.points.reduce((c,p)=>[c[0]+p[0]/r.points.length,c[1]+p[1]/r.points.length],[0,0]);for(let i=0;i<r.points.length;i++){const a=r.points[i],b=r.points[(i+1)%r.points.length],c=r.points[(i+2)%r.points.length],cross=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(cross)>1e-9){if(sign&&Math.sign(cross)!==sign)throw Error('Bevel currently supports convex outlines; use zero bevel for a concave shape');sign=Math.sign(cross);}const edge=Math.hypot(b[0]-a[0],b[1]-a[1]);minimum=Math.min(minimum,edge/4,Math.abs((b[0]-a[0])*(center[1]-a[1])-(b[1]-a[1])*(center[0]-a[0]))/edge/2);}if(r.bevel>minimum)throw Error('Reduce the bevel to preserve this outline\'s narrow edges');}
 return copy(r);
}
export function parseModellingPoints(text){
 return text.split('\n').filter(line=>line.trim()).map((line,i)=>{const pair=(line.includes(',')?line.split(','):line.trim().split(/\s+/)).map(v=>v.trim());if(pair.length!==2||pair.some(v=>!v||!Number.isFinite(Number(v))))throw Error('Profile line '+(i+1)+' needs two complete numeric coordinates');return pair.map(Number);});
}
export function validateModellingAsset(a){if(a.modelling===undefined)return;const m=a.modelling;if(a.type!=='glb'||!allowed(m,['version','recipe','hash'])||m.version!==1||typeof m.hash!=='string'||!/^[a-f0-9]{64}$/.test(m.hash))throw Error('Invalid editable modelling metadata');validateModelling(m.recipe);}
export function outlineRecipe(node,depth=.1){if(node?.kind!=='drawing'||!isClosed(node.drawing))throw Error('Select a closed drawing first');return validateModelling({kind:'extrude',depth,bevel:0,anchor:'origin',points:drawingPath(node.drawing)});}
