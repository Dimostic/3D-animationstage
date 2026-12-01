// Horizontal furniture routing. Corners sit just outside inflated body-clearance
// rectangles; this plans authored waypoints, not a live physics/navigation agent.
const EPS=1e-7;
export function crossesFurniture(a,b,r){
 let lo=0,hi=1;
 for(const [axis,min,max] of [[0,r.minX+EPS,r.maxX-EPS],[2,r.minZ+EPS,r.maxZ-EPS]]){
  const d=b[axis]-a[axis];if(Math.abs(d)<EPS){if(a[axis]<=min||a[axis]>=max)return false;continue;}
  let t=(min-a[axis])/d,u=(max-a[axis])/d;if(t>u)[t,u]=[u,t];lo=Math.max(lo,t);hi=Math.min(hi,u);if(lo>=hi)return false;
 }
 return hi>0&&lo<1;
}
export function routeBlockers(points,rectangles){return [...new Set(rectangles.filter(r=>points.slice(1).some((p,i)=>crossesFurniture(points[i],p,r))).map(r=>r.id))];}
export function walkingRoute(points,rectangles){
 const directHits=routeBlockers(points,rectangles);if(!directHits.length)return {points,hits:[],adjusted:false};
 // Bound graph size and refuse unsafe shortcuts in unusually large scenes.
 if(rectangles.length>128)return {points,hits:directHits,adjusted:false};
 const clear=(a,b)=>!rectangles.some(r=>crossesFurniture(a,b,r)),corners=[];
 for(const r of rectangles)for(const x of [r.minX-.002,r.maxX+.002])for(const z of [r.minZ-.002,r.maxZ+.002]){const p=[x,0,z];if(!rectangles.some(o=>x>o.minX&&x<o.maxX&&z>o.minZ&&z<o.maxZ))corners.push(p);}
 const result=[points[0]];
 for(let leg=1;leg<points.length;leg++){
  const start=points[leg-1],end=points[leg];if(clear(start,end)){result.push(end);continue;}
  const nodes=[start,end,...corners],dist=nodes.map(()=>Infinity),prev=[],done=new Set();dist[0]=0;
  for(let step=0;step<nodes.length;step++){
   let u=-1;for(let i=0;i<nodes.length;i++)if(!done.has(i)&&(u<0||dist[i]<dist[u]))u=i;
   if(u<0||!Number.isFinite(dist[u])||u===1)break;done.add(u);
   for(let v=0;v<nodes.length;v++)if(!done.has(v)&&clear(nodes[u],nodes[v])){const d=dist[u]+Math.hypot(nodes[v][0]-nodes[u][0],nodes[v][2]-nodes[u][2]);if(d<dist[v]){dist[v]=d;prev[v]=u;}}
  }
  if(!Number.isFinite(dist[1]))return {points,hits:directHits,adjusted:false};
  const path=[];for(let i=1;i!==undefined;i=prev[i])path.unshift(nodes[i]);let distance=0;
  for(let i=1;i<path.length;i++){distance+=Math.hypot(path[i][0]-path[i-1][0],path[i][2]-path[i-1][2]);result.push([path[i][0],start[1]+(end[1]-start[1])*distance/Math.max(dist[1],EPS),path[i][2]]);}
 }
 if(result.length>34)return {points,hits:directHits,adjusted:false};
 return {points:result,hits:routeBlockers(result,rectangles),adjusted:true};
}
