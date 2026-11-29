// Reflect additive rotations across the character's sagittal (YZ) plane.
// Native rigs share mirrored bind axes. A reflection reverses axial Y/Z.
export const mirrorRotation=r=>[r[0],-r[1],-r[2]];
export const oppositeJoint=name=>/_[LR]$/.test(name)?name.slice(0,-1)+(name.endsWith('L')?'R':'L'):null;
export function mirrorSide(joints,side){
 const result=structuredClone(joints),target=side==='L'?'R':'L';for(const name of Object.keys(result))if(name.endsWith('_'+target))delete result[name];for(const [name,value]of Object.entries(joints))if(name.endsWith('_'+side))result[oppositeJoint(name)]=mirrorRotation(value);return result;
}
export function mirrorGrip(value){return {...structuredClone(value),offset:[-value.offset[0],value.offset[1],value.offset[2]],rotation:mirrorRotation(value.rotation)};}
