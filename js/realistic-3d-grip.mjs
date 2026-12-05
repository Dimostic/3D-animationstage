import {Vector3,Quaternion,Matrix4,Euler} from 'three';
function handVertices(mesh,arm,includeThumb=false){
    const indices=includeThumb?(arm.allSurfaceIndices??=new WeakMap()):(arm.surfaceIndices??=new WeakMap());if(indices.has(mesh))return indices.get(mesh);
    const index=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight,list=[];
    for(let i=0;i<index.count;i++){let hand=0,thumb=0;for(let j=0;j<4;j++){const name=mesh.skeleton.bones[index.getComponent(i,j)]?.name||'',weight=weights.getComponent(i,j);if(name==='wrist_'+arm.side||(name.startsWith('finger')||name.startsWith('metacarpal'))&&name.endsWith('_'+arm.side))hand+=weight;if((name.startsWith('finger1-')||name.startsWith('metacarpal1_'))&&name.endsWith('_'+arm.side))thumb+=weight;}if(hand>.35&&(includeThumb||thumb<.15))list.push(i);}
    indices.set(mesh,list);return list;
}
export function prepareHandSurface(state,arm,style,outfit,pinch,width=.05,strength=1,anatomical=false,grasp=null,adjustment=null){
    const relaxed=arm.fingers.flat().map(b=>({bone:b,rotation:b.quaternion.clone()}));
    arm.wrist.updateWorldMatrix(true,true);
    // This is the anatomical curl direction used by bindFingers. Inferring it
    // from wrist-to-knuckle versus fingertip directions can select the dorsum.
    const q=arm.wrist.getWorldQuaternion(new Quaternion()),normal=arm.palm.clone().applyQuaternion(q);
    const localNormal=normal.clone().applyQuaternion(q.clone().invert()),y=arm.hand.clone(),x=new Vector3().crossVectors(y,localNormal).normalize(),z=new Vector3().crossVectors(x,y).normalize();
    // A sheet is supported by the palmar surfaces, not by curled fingers which
    // would pass through it. Edge hold retains a little finger flexion.
    for(const finger of arm.fingers.slice(1))for(const bone of finger)bone.quaternion.slerp(new Quaternion(),style==='edge'?.8:1);
    const shaped=['full','partial','hook','precision'].includes(style);
    if(shaped)for(let finger=0;finger<arm.fingers.length;finger++)for(let joint=0;joint<3;joint++){
        const bone=arm.fingers[finger][joint],along=arm.fingers[finger][joint+1]?.position||bone.position;
        const axis=new Vector3().crossVectors(along,arm.palm).normalize();
        // Flex about the anatomical hinge, not a scaled quaternion containing splay/twist.
        const angles=grasp&&finger>0?(grasp.radius/arm.wrist.getWorldScale(new Vector3()).x<.25?[55,82,48]:[42,65,38]):finger===0?[12,18,10]:style==='full'?[38,58,32]:style==='partial'?[24,38,22]:style==='hook'?[12,55,34]:finger===1?[12,22,14]:[24,35,20];
        const amount=grasp?1:Math.max(.7,Math.min(1.15,.05/width));bone.quaternion.setFromAxisAngle(axis,angles[joint]*Math.PI/180*amount);
    }
    if(strength<1)for(const {bone,rotation}of relaxed){const desired=bone.quaternion.clone();bone.quaternion.copy(rotation).slerp(desired,strength);}
    state.actor.updateMatrixWorld(true);
    const mesh=state.nodes.get(outfit===1?'Body1':'Body0'),samples=[];
    for(const i of handVertices(mesh,arm,anatomical&&style==='palm')){const p=arm.wrist.worldToLocal(mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld));if(p.dot(y)>.08)samples.push(p);}
    const knuckles=arm.wrist.worldToLocal(arm.middle.getWorldPosition(new Vector3()).add(arm.index.getWorldPosition(new Vector3())).multiplyScalar(.5));
    const center=knuckles.multiplyScalar(grasp?.94:.6);
    // A cylinder meets the PALM, not the outside of already curled fingertips.
    let depth=-Infinity;const palmSamples=grasp?palmSurface(mesh,arm):samples;for(const p of palmSamples)depth=Math.max(depth,p.dot(z));if(!Number.isFinite(depth))throw Error('Hand surface could not be measured');
    center.addScaledVector(z,depth+.035-center.dot(z));
    const thumbBase=arm.wrist.worldToLocal(arm.fingers[0][0].getWorldPosition(new Vector3())),direction=thumbBase.clone().sub(center).dot(x)<0?1:-1;
    arm.nativeFrame={point:center,rotation:new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z)),normal:z,samples,style,direction};
    // Keep the thumb on the upper face of the supported sheet. Its root stays
    // outside the nearby paper edge; the fingers support the opposite face.
    const target=arm.wrist.localToWorld(center.clone().addScaledVector(z,.14));if(!shaped&&!anatomical)pinch(arm,target);state.actor.updateMatrixWorld(true);
    if(grasp){const radius=grasp.radius/arm.wrist.getWorldScale(new Vector3()).x,centerCylinder=center.clone().addScaledVector(z,radius),indexBase=arm.wrist.worldToLocal(arm.index.getWorldPosition(new Vector3())),targetLocal=centerCylinder.clone().addScaledVector(y,-radius).addScaledVector(x,indexBase.clone().sub(centerCylinder).dot(x)),rest=arm.fingers[0].map(b=>b.quaternion.clone());pinch(arm,arm.wrist.localToWorld(targetLocal));arm.fingers[0].forEach((b,i)=>{const desired=b.quaternion.clone(),angle=rest[i].angleTo(desired);b.quaternion.copy(rest[i]).slerp(desired,Math.min(1,[1.0,1.05,.7][i]/Math.max(.00001,angle))*strength);});state.actor.updateMatrixWorld(true);}

    if(adjustment){
        const frame=arm.nativeFrame,scale=arm.wrist.getWorldScale(new Vector3()).x;
        frame.point.add(new Vector3(...adjustment.offset).multiplyScalar(-1/scale).applyQuaternion(frame.rotation));
        frame.rotation.multiply(new Quaternion().setFromEuler(new Euler(...adjustment.rotation)).invert());
        for(let f=0;f<5;f++)for(let j=0;j<3;j++){
            const bone=arm.fingers[f][j],along=arm.fingers[f][j+1]?.position||bone.position,hinge=new Vector3().crossVectors(along,arm.palm).normalize(),delta=adjustment.fingers[f][j]*strength;
            if(delta&&!grasp){const q=bone.quaternion,angle=2*Math.atan2(new Vector3(q.x,q.y,q.z).dot(hinge),q.w);bone.quaternion.setFromAxisAngle(hinge,Math.max(0,Math.min(95*Math.PI/180,angle+delta)));}
        }
        arm.wrist.updateWorldMatrix(true,true);
    }
    arm.nativeFrame.edge=thumbPlaneEdge(mesh,arm,center,style==='edge'?y:x,z,style==='edge'?1:direction);
    if(style==='precision'){const end=arm.fingers[1][2],tip=end.localToWorld(end.position.clone().multiplyScalar(.65));const thumbJoints=arm.fingers[0],rest=thumbJoints.map(b=>b.quaternion.clone());pinch(arm,tip);thumbJoints.forEach((b,i)=>{const desired=b.quaternion.clone(),angle=rest[i].angleTo(desired);b.quaternion.copy(rest[i]).slerp(desired,Math.min(1,.45/Math.max(.0001,angle)));});state.actor.updateMatrixWorld(true);const thumb=arm.fingers[0][2],pad=thumb.localToWorld(thumb.position.clone().multiplyScalar(.6));arm.nativeFrame.point=arm.wrist.worldToLocal(tip.add(pad).multiplyScalar(.5));}
}
function thumbPlaneEdge(mesh,arm,center,x,normal,direction){
    arm.thumbTriangles??=new WeakMap();let triangles=arm.thumbTriangles.get(mesh);const g=mesh.geometry,index=g.index,skin=g.attributes.skinIndex,weights=g.attributes.skinWeight;
    if(!triangles){triangles=[];for(let i=0;i<(index?index.count:g.attributes.position.count);i+=3){const ids=[0,1,2].map(j=>index?index.getX(i+j):i+j);if(ids.some(id=>[0,1,2,3].some(j=>{const name=mesh.skeleton.bones[skin.getComponent(id,j)]?.name||'';return weights.getComponent(id,j)>.25&&(name.startsWith('finger1-')||name.startsWith('metacarpal1_'))&&name.endsWith('_'+arm.side);})))triangles.push(ids);}arm.thumbTriangles.set(mesh,triangles);}
    const vertices=new Map(),get=i=>{if(!vertices.has(i))vertices.set(i,arm.wrist.worldToLocal(mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld)));return vertices.get(i);};let edge=0,found=false;
    for(const triangle of triangles){const ps=triangle.map(get),ds=ps.map(p=>p.clone().sub(center).dot(normal));for(let i=0;i<3;i++){const j=(i+1)%3;if(ds[i]*ds[j]>0||Math.abs(ds[j]-ds[i])<1e-9)continue;const point=ps[i].clone().lerp(ps[j],-ds[i]/(ds[j]-ds[i]));edge=Math.max(edge,direction*point.sub(center).dot(x));found=true;}}
    return found?edge+.02:0;
}
export function measuredGrip(arm){
    const frame=arm.nativeFrame;if(!frame)throw Error('Prepare the hand grip before attaching an object');
    const wrist=arm.wrist.getWorldPosition(new Vector3()),q=arm.wrist.getWorldQuaternion(new Quaternion());
    return {point:arm.wrist.localToWorld(frame.point.clone()),rotation:q.clone().multiply(frame.rotation),normal:frame.normal.clone().applyQuaternion(q),wrist,support:frame.samples.map(p=>arm.wrist.localToWorld(p.clone())),paperDirection:frame.direction,paperEdge:frame.edge*arm.wrist.getWorldScale(new Vector3()).x,style:frame.style};
}

// Palm-only skin samples keep the grip frame independent of finger closure.
function palmSurface(mesh,arm){
 const skin=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight;arm.palmIndices??=new WeakMap();let ids=arm.palmIndices.get(mesh);
 if(!ids){ids=[];for(let i=0;i<skin.count;i++){let palm=0,finger=0;for(let j=0;j<4;j++){const name=mesh.skeleton.bones[skin.getComponent(i,j)]?.name||'',v=weights.getComponent(i,j);if(name==='wrist_'+arm.side||name.startsWith('metacarpal')&&name.endsWith('_'+arm.side)&&!name.startsWith('metacarpal1'))palm+=v;if(name.startsWith('finger')||name.startsWith('metacarpal1'))finger+=v;}if(palm>.7&&finger<.2)ids.push(i);}arm.palmIndices.set(mesh,ids);}
 return ids.map(i=>arm.wrist.worldToLocal(mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld)));
}

// Hand-sign contacts need the central PALM surface, not the highest fingertip
// in the generic prop-support envelope. Coordinates remain local to the wrist.
export function signContactPoint(state,arm,outfit,feature){
 if(feature==='fingertips'){
  return [1,2].map(f=>{const b=arm.fingers[f][2];return arm.wrist.worldToLocal(b.localToWorld(b.position.clone().multiplyScalar(.65)));}).reduce((a,b)=>a.add(b),new Vector3()).multiplyScalar(.5);
 }
 const mesh=state.nodes.get(outfit===1?'Body1':'Body0'),points=palmSurface(mesh,arm),y=arm.hand.clone(),z=arm.palm.clone(),x=y.clone().cross(z).normalize();
 const knuckles=[arm.index,arm.middle,arm.pinky].map(b=>arm.wrist.worldToLocal(b.getWorldPosition(new Vector3()))),center=knuckles.reduce((a,b)=>a.add(b),new Vector3()).multiplyScalar(.55/3),length=Math.max(...knuckles.map(p=>p.dot(y))),width=knuckles[0].distanceTo(knuckles[2]);
 const central=points.filter(p=>p.dot(y)>length*.25&&p.dot(y)<length*.8&&Math.abs(p.clone().sub(center).dot(x))<width*.3);
 const samples=central.length?central:points;if(!samples.length)throw Error('Palm skin surface is unavailable');
 if(feature==='palm-surface'||feature==='back-surface'){
  const depths=samples.map(p=>p.dot(z)),depth=feature==='back-surface'?Math.min(...depths):Math.max(...depths),desired=center.clone().addScaledVector(z,depth-center.dot(z));
  const face=samples.filter(p=>Math.abs(p.dot(z)-depth)<Math.max(.025,width*.12));let nearest=face[0]||samples[0],distance=Infinity;
  for(const p of face.length?face:samples){const d=p.distanceToSquared(desired);if(d<distance){distance=d;nearest=p;}}
  return nearest.clone();
 }
 const depth=Math.max(...samples.map(p=>p.dot(z)));center.addScaledVector(z,depth-center.dot(z));
 return center;
}
function fitCylinderFingers(arm,cylinder,normal,axis,radius,strength,relaxed){
 const size=arm.wrist.getWorldScale(new Vector3()).x,key=[radius,...cylinder.toArray(),...axis.toArray()].map(v=>(Math.round(v*100)/100).toFixed(2)).join(','),cache=arm.cylinderFits??=new Map();let fit=cache.get(key);
 if(!fit){
  const radial=p=>{const v=p.sub(cylinder);return v.addScaledVector(axis,-v.dot(axis));},skin=.005/size;
  for(let f=1;f<5;f++){
   const bones=arm.fingers[f],hinges=bones.map((b,j)=>new Vector3().crossVectors(bones[j+1]?.position||b.position,arm.palm).normalize());
   const apply=angles=>{bones.forEach((b,j)=>b.quaternion.setFromAxisAngle(hinges[j],angles[j]));bones[0].updateWorldMatrix(true,true);};
   const score=()=>{const a=bones.map((b,j)=>2*Math.atan2(new Vector3(b.quaternion.x,b.quaternion.y,b.quaternion.z).dot(hinges[j]),b.quaternion.w));let cost=(a[0]-.75*a[1])**2*.02+(a[2]-.65*a[1])**2*.02;for(let j=0;j<3;j++){const b=bones[j],end=(bones[j+1]?.position||b.position.clone().multiplyScalar(.65));for(const t of [.45,1]){const r=radial(arm.wrist.worldToLocal(b.localToWorld(end.clone().multiplyScalar(t)))).length();cost+=Math.max(0,radius+skin*.5-r)**2*18;if(j===2&&t===1)cost+=(r-radius-skin*.65)**2*5;}}const tip=radial(arm.wrist.worldToLocal(bones[2].localToWorld(bones[2].position.clone().multiplyScalar(.65))));cost+=Math.max(0,radius*.35-tip.dot(normal))**2*(radius<.25?25:.1);return cost;};
   // A coordinated curl avoids jumping between equivalent three-joint minima.
   // Per-joint artistic corrections are applied after the automatic fit.
   let best=Infinity,closure=0;
   const curl=t=>[t*.82,t,t*.65];
   for(let i=0;i<=90;i++){const t=i*Math.PI/180;apply(curl(t));const v=score();if(v<best){best=v;closure=t;}}
   let lo=Math.max(0,closure-Math.PI/180),hi=Math.min(Math.PI/2,closure+Math.PI/180);
   for(let i=0;i<12;i++){const a=lo+(hi-lo)/3,b=hi-(hi-lo)/3;apply(curl(a));const x=score();apply(curl(b));if(x<score())hi=b;else lo=a;}
   apply(curl((lo+hi)/2));
  }
  fit=arm.fingers.map(f=>f.map(b=>b.quaternion.clone()));if(cache.size>128)cache.clear();cache.set(key,fit);
 }
 for(let f=1;f<5;f++)for(let j=0;j<3;j++)arm.fingers[f][j].quaternion.copy(relaxed[f*3+j].rotation).slerp(fit[f][j],strength);
 arm.wrist.updateWorldMatrix(true,true);
}

export function fitContactCylinder(state,arm,center,axis,radius,strength,pinch,adjustment,surfaceNormal=null){
 const wrist=arm.wrist,size=wrist.getWorldScale(new Vector3()).x,inverse=(arm.contactSolvedWrist||wrist.matrixWorld).clone().invert(),localCenter=center.clone().applyMatrix4(inverse),localAxis=axis.clone().transformDirection(inverse),normal=surfaceNormal&&radius/size<.25?surfaceNormal.clone().transformDirection(inverse):arm.nativeFrame.normal,relaxed=arm.fingers.flat().map(b=>({rotation:b.quaternion.clone()}));
 fitCylinderFingers(arm,localCenter,normal,localAxis,radius/size,strength,relaxed);
 // Oppose the wrapped index/middle fingers on the real cylinder surface.
 const radial=p=>{const v=p.sub(localCenter);return v.addScaledVector(localAxis,-v.dot(localAxis));},finger=arm.fingers[1][2],direction=radial(wrist.worldToLocal(finger.localToWorld(finger.position.clone().multiplyScalar(.65)))).normalize().negate(),thumb=arm.fingers[0][2],thumbPoint=wrist.worldToLocal(thumb.localToWorld(thumb.position.clone().multiplyScalar(.6))),along=thumbPoint.clone().sub(localCenter).dot(localAxis),target=localCenter.clone().addScaledVector(localAxis,along).addScaledVector(direction,radius/size),before=arm.fingers[0].map(b=>b.quaternion.clone());
 pinch(arm,wrist.localToWorld(target));arm.fingers[0].forEach((b,j)=>{const desired=b.quaternion.clone(),angle=before[j].angleTo(desired);b.quaternion.copy(before[j]).slerp(desired,Math.min(1,.6/Math.max(angle,.00001))*strength);});
 if(adjustment)for(let f=0;f<5;f++)for(let j=0;j<3;j++){const b=arm.fingers[f][j],delta=adjustment.fingers[f][j]*strength;if(!delta)continue;const hinge=new Vector3().crossVectors(arm.fingers[f][j+1]?.position||b.position,arm.palm).normalize(),q=b.quaternion,angle=2*Math.atan2(new Vector3(q.x,q.y,q.z).dot(hinge),q.w);b.quaternion.setFromAxisAngle(hinge,Math.max(0,Math.min(95*Math.PI/180,angle+delta)));}
 state.actor.updateMatrixWorld(true);
}
