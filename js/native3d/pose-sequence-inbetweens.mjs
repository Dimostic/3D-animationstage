import {samplePose,validateJoints} from './pose-data.mjs';
import {validatePoseSequence} from './pose-sequence-data.mjs';
// Ordinary correction snapshots, not a new animation channel or generated action.
export function insertPoseInbetweens(input,index,count=1,initial={}){
 const recipe=validatePoseSequence(input);validateJoints(initial);
 if(!Number.isInteger(index)||index<0||index>=recipe.steps.length||!Number.isInteger(count)||count<1||count>5)throw Error('Choose a pose and 1-5 in-betweens');
 if(recipe.steps.length+count>40)throw Error('Keep at most 40 poses, including in-betweens');
 const destination=recipe.steps[index],duration=Math.max(.1,destination.move/(count+1));if(destination.move<(count+1)*.1-1e-12)throw Error('Allow at least 0.1 seconds per new move; increase Move or choose fewer in-betweens');
 const left=index?recipe.steps[index-1].joints:initial,keys=[{time:0,joints:left,easing:destination.easing},{time:1,joints:destination.joints}],inserted=[];
 for(let i=1;i<=count;i++){const joints=samplePose(keys,i/(count+1));validateJoints(joints);inserted.push({label:('In-between '+i+'/'+count+': '+destination.label).slice(0,80),joints,move:duration,hold:0,easing:'linear',...((destination.captured||recipe.steps[index-1]?.captured)?{captured:structuredClone(destination.captured||recipe.steps[index-1].captured)}:{})});}
 destination.move=duration;destination.easing='linear';recipe.steps.splice(index,0,...inserted);
 return validatePoseSequence(recipe);
}
