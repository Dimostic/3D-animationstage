import {sampleTransform} from './project.mjs';
import {routePoints,routeLength,ease} from './motion-path.mjs';

// Reconstruct the authored polyline for deterministic playback/reverse seeking.
// A chord from the start key to the current pose can cut across obstacles even
// when the authored route goes around them. Include split-route source corners.
export function collisionRoute(node,time,desired){
 const released=node.attachment?.end??(node.handContact?.released?node.handContact.end:null),cutoff=released!==null&&time>=released?Math.max(node.keys[0].time,released):node.keys[0].time,times=[cutoff,...node.keys.filter(k=>k.time>cutoff&&k.time<time).map(k=>k.time)];
 for(const clip of node.actionClips||[]){if(!clip.travel||clip.start>time)continue;const source=clip.travel.source,travel=source?.route||clip.travel,range=source?.range||[0,1],points=routePoints(travel),length=routeLength(points);times.push(clip.start);if(!length)continue;let distance=0;
  for(let i=1;i<points.length-1;i++){distance+=Math.hypot(...points[i].map((v,j)=>v-points[i-1][j]));const target=distance/length;let lo=0,hi=1;for(let step=0;step<40;step++){const mid=(lo+hi)/2;if(ease(mid,travel.easing)<target)lo=mid;else hi=mid;}const local=((lo+hi)/2-range[0])/(range[1]-range[0]);if(local>0&&local<1)times.push(clip.start+local*clip.duration);}
 }
 return [...new Set(times.filter(t=>t>=cutoff&&t<=time))].sort((a,b)=>a-b).map(t=>sampleTransform(node,t).position).concat([desired]);
}
