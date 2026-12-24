import assert from 'node:assert/strict';
import {createProject,createNode} from '../../js/native3d/project.mjs';
import {animateChoices,adjustedSequence,sequenceDuration,nextAnimateStart,planAnimate} from '../../js/native3d/animate-plan.mjs';
const recipe={version:1,name:'Look and return',steps:[{label:'Look',joints:{head:[0,.4,0]},move:1,hold:1,easing:'smooth'}],repeat:1,finish:'initial',returnSeconds:1};
const p=createProject();p.nodes=[createNode('character',{id:'actor',preset:'amaka'}),createNode('box',{id:'box'})];p.poseSequences=[recipe];
const original=JSON.stringify(p),choices=animateChoices(p,p.nodes[0]),sequence=choices.find(c=>c.kind==='sequence'),world={project:p};
const adjusted=adjustedSequence(recipe,6,.5);assert.equal(sequenceDuration(adjusted),6);assert.ok(Math.abs(adjusted.steps[0].joints.head[1]-.2)<1e-9);assert.equal(JSON.stringify(recipe),JSON.stringify(p.poseSequences[0]));assert.throws(()=>adjustedSequence(recipe,.1,1),/Move|return time/);assert.throws(()=>adjustedSequence(recipe,3,2),/strength/);
const result=await planAnimate(world,'actor',sequence,{start:0,duration:6,strength:.5,extend:true});assert.equal(result.end,6);assert.equal(result.project.nodes[0].poseKeys.length,4);assert.equal(JSON.stringify(p),original);
const wave=choices.find(c=>c.key==='preset:wave'),action=await planAnimate(world,'actor',wave,{start:0,duration:2,extend:true});assert.equal(action.project.nodes[0].actionClips.length,1);assert.equal(nextAnimateStart(action.project,action.project.nodes[0],wave),2);await assert.rejects(()=>planAnimate({...world,project:action.project},'actor',wave,{start:1,duration:2}),/overlaps/);
const locked=structuredClone(p);locked.nodes[0].locked=true;await assert.rejects(()=>planAnimate({project:locked},'actor',sequence,{start:0,duration:3,strength:1}),/Unlock/);
assert.ok(!animateChoices(p,p.nodes[1]).some(c=>c.kind==='kit'||c.kind==='sequence'||c.item.type==='action'));
assert.equal(animateChoices(p,{...p.nodes[1],kind:'model'},[{name:'Walk',duration:1}]).find(c=>c.kind==='model').name,'Walk');
assert.ok(!animateChoices(p,{...p.nodes[1],kind:'model'},[{name:'Walk',duration:1},{name:'Walk',duration:1}]).some(c=>c.kind==='model'));
console.log('PASS Animate & Adjust planners: contextual choices, native Move/Hold timing and weighted poses, immutable drafts, editable tracks, overlap/lock guards and unique imported clips');

