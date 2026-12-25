import {checkSceneCheck} from './native3d-scene-check.mjs';
import {checkAnimateTravel} from './native3d-animate-travel.mjs';
import {checkAnimateAdjust} from './native3d-animate-adjust.mjs';
import {checkSequenceFeet} from './native3d-sequence-feet.mjs';
import {checkPoseReview} from './native3d-pose-review.mjs';
import {checkPoseSequenceStrip} from './native3d-pose-sequence-strip.mjs';
import {checkPoseSequenceEdit} from './native3d-pose-sequence-edit.mjs';
import {checkPoseSequence} from './native3d-pose-sequence.mjs';
import {checkCreation} from './native3d-creation.mjs';
import {checkProduction} from './native3d-production.mjs';
import {checkRetarget} from './native3d-retarget.mjs';
import {checkCharacterSetup} from './native3d-character-setup.mjs';
import {checkOBJImport} from './native3d-obj-import.mjs';
import {checkModelImport} from './native3d-model-import.mjs';
import {checkModelReview} from './native3d-model-review.mjs';
import {checkCorrectionFiles} from './native3d-correction-files.mjs';
import {checkContactMotionClips} from './native3d-contact-motion-clips.mjs';
import {checkBodyContacts} from './native3d-body-contacts.mjs';
import {checkManualReach} from './native3d-manual-reach.mjs';
import {checkPoseLayers} from './native3d-pose-layers.mjs';
import {checkFootPlants} from './native3d-foot-plants.mjs';
import {checkPoseAuthoring} from './native3d-pose-authoring.mjs';
import {checkPresetUsability} from './native3d-preset-usability.mjs';
import {checkPresetQuality} from './native3d-preset-quality.mjs';
import {checkBodyActions} from './native3d-body-actions.mjs';
import {checkHandSigns} from './native3d-hand-signs.mjs';
import {checkPlaybackClarity} from './native3d-playback-clarity.mjs';
import {checkCameraAlign} from './native3d-camera-align.mjs';
import {captureTutorialPictures} from './native3d-tutorial-pictures.mjs';
import {checkTutorials} from './native3d-tutorials.mjs';
import {checkGestures} from './native3d-gestures.mjs';
import {checkPoseStudio} from './native3d-pose-studio.mjs';
import {checkTableContact} from './native3d-table-contact.mjs';
import {checkContactQuality} from './native3d-contact-quality.mjs';
import {checkActivityKits} from './native3d-activity-kits.mjs';
import {checkContactSequences} from './native3d-contact-sequences.mjs';
import {checkFlexibleWorkspace} from './native3d-flexible-workspace.mjs';
import {checkObjectInteractions} from './native3d-object-interactions.mjs';
import {checkAnimationPresets} from './native3d-animation-presets.mjs';
import {runWorkspaceCheck,openSpeechExample} from './workspace-tools.mjs';
import {checkToolWindows} from './native3d-tool-windows.mjs';
import {installWebGLCounter} from './webgl-context-count.mjs';
import {checkCameraStudio} from './native3d-camera-studio.mjs';
import {checkAnimationTools} from './native3d-animation-tools.mjs';
import {checkTimelineToolbar} from './native3d-timeline-toolbar.mjs';
import {checkClipTools} from './native3d-clip-tools.mjs';
import {checkShotWorkflow} from './native3d-shot-workflow.mjs';
import {checkTimingCamera} from './native3d-timing-camera.mjs';
import {checkTravelViews} from './native3d-travel-views.mjs';
import {checkPaths} from './native3d-paths.mjs';
import {checkDrawingUsability} from './native3d-drawing-usability.mjs';
import {checkDrawing} from './native3d-drawing.mjs';
import {checkRecoveryTravel} from './native3d-recovery-travel.mjs';
import {checkAuthoring} from './native3d-authoring.mjs';
import {checkTimedExceptions} from './native3d-timed-exceptions.mjs';
import {checkSliding} from './native3d-sliding.mjs';
import {checkContactPlacement} from './native3d-contact-placement.mjs';
import {checkExceptions} from './native3d-exceptions.mjs';
import {checkSolidity} from './native3d-solidity.mjs';
import {checkSurfaces} from './native3d-surfaces.mjs';
import {checkCustomProps} from './native3d-custom-props.mjs';
import {checkProps} from './native3d-props.mjs';
import {checkGrouping} from './native3d-grouping.mjs';
import {checkGroups} from './native3d-groups.mjs';
import {checkShapes} from './native3d-shapes.mjs';
import {checkEditing} from './native3d-editing.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright';
import {createProject,createNode,validateProject,sampleTransform,demoProject} from '../../js/native3d/project.mjs';
import {checkNativeContacts} from './native3d-contacts.mjs';
import {checkNativeSpeech} from './native3d-speech.mjs';
import {checkNativeMovie} from './native3d-movie.mjs';
import {checkNativeLayout} from './native3d-layout.mjs';
import {checkNativeTimeline} from './native3d-timeline.mjs';
import {checkChairTimeline} from './native3d-chair-timeline.mjs';
import {checkNativePlayhead} from './native3d-playhead.mjs';
import {checkSeatedStance} from './native3d-seated-stance.mjs';
import {checkNativeGrip} from './native3d-grip.mjs';
import {checkDirectGrip} from './native3d-direct-grip.mjs';
import {checkAttachWorkflow} from './native3d-attach.mjs';
async function runMovieChecks(page){let timer;try{await Promise.race([checkNativeMovie(page),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Movie regression exceeded 180 seconds; release stopped')),180000);})]);}finally{clearTimeout(timer);}}
const p=demoProject();assert.equal(validateProject(p).units,'metres');
const bad=structuredClone(p);bad.nodes[0].parent=bad.nodes[0].id;assert.throws(()=>validateProject(bad),/cyclic/);
const duplicate=structuredClone(p);duplicate.nodes.push({...duplicate.nodes[0]});assert.throws(()=>validateProject(duplicate),/duplicate/);
const wrong=structuredClone(p);wrong.nodes[0].position[0]=Infinity;assert.throws(()=>validateProject(wrong),/Invalid/);
const missing=structuredClone(p);missing.nodes[0].parent='missing';assert.throws(()=>validateProject(missing),/Missing/);
assert.throws(()=>validateProject({format:'animstage'}),/existing editor/);
const n=createNode('box');n.keys=[{time:0,position:[0,0,0],rotation:[0,170*Math.PI/180,0],scale:[1,1,1]},{time:2,position:[2,0,0],rotation:[0,-170*Math.PI/180,0],scale:[2,2,2]}];
assert.equal(sampleTransform(n,1).position[0],1);assert.ok(Math.abs(sampleTransform(n,1).rotation[1]-Math.PI)<1e-8);
const root=path.resolve('dist');
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost'),file=path.resolve(root,'.'+decodeURIComponent(url.pathname));if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.glb':'model/gltf-binary'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
    const page=await browser.newPage({viewport:{width:1500,height:1000}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('favicon'))errors.push(m.text());});
    await installWebGLCounter(page);
    await page.goto(`http://127.0.0.1:${server.address().port}/assets/studio3d/index.html`);
    await page.waitForFunction(()=>window.Native3D?.project?.nodes.length===11,null,{timeout:60000});
    if(process.argv.includes('--capture-tutorial-pictures')){await captureTutorialPictures(page);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--animation-quality-only')){for(const check of [checkPoseStudio,checkCorrectionFiles,checkPoseAuthoring,checkManualReach,checkContactMotionClips,checkBodyContacts,checkFootPlants,checkPoseLayers,checkBodyActions,checkGestures,checkContactQuality,checkActivityKits,checkPresetUsability,checkPresetQuality]){console.log('CHECK animation quality: '+check.name);await runWorkspaceCheck(page,check);assert.deepEqual(errors,[]);}console.log('PASS animation quality benchmark');
    }else if(process.argv.includes('--preset-usability-only')){await runWorkspaceCheck(page,checkPresetUsability);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--preset-quality-only')){await runWorkspaceCheck(page,checkPresetUsability);await runWorkspaceCheck(page,checkPresetQuality);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--hand-signs-only')){await runWorkspaceCheck(page,checkHandSigns);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--body-actions-only')){await runWorkspaceCheck(page,checkBodyActions);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--playback-clarity-only')){await runWorkspaceCheck(page,checkPlaybackClarity);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--camera-align-only')){await runWorkspaceCheck(page,checkCameraAlign);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--tutorials-only')){await checkTutorials(page);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--gestures-only')){await runWorkspaceCheck(page,checkGestures);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--pose-layers-only')){await runWorkspaceCheck(page,checkPoseLayers);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--foot-plants-only')){await runWorkspaceCheck(page,checkFootPlants);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--contact-clips-only')){await runWorkspaceCheck(page,checkContactMotionClips);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--body-contacts-only')){await runWorkspaceCheck(page,checkBodyContacts);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--manual-reach-only')){await runWorkspaceCheck(page,checkManualReach);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--pose-authoring-only')){await runWorkspaceCheck(page,checkPoseAuthoring);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--obj-import-only')){await runWorkspaceCheck(page,checkOBJImport);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--model-import-only')){await runWorkspaceCheck(page,checkModelImport);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--creation-integration-only')){for(const check of [checkCustomProps,checkModelReview,checkModelImport,checkOBJImport,checkCharacterSetup,checkRetarget,checkProduction,checkCreation,checkToolWindows]){console.log('CHECK creation integration: '+check.name);await runWorkspaceCheck(page,check);assert.deepEqual(errors,[]);}await checkTutorials(page);assert.deepEqual(errors,[]);console.log('PASS creation integration');
    }else if(process.argv.includes('--animate-adjust-integration-only')){for(const check of [checkAnimateAdjust,checkAnimateTravel,checkPaths,checkTravelViews,checkTimingCamera,checkAnimationPresets,checkPresetUsability,checkPoseSequence,checkPoseSequenceEdit,checkPoseSequenceStrip,checkPoseReview,checkSequenceFeet,checkToolWindows]){console.log('CHECK animation integration: '+check.name);await runWorkspaceCheck(page,check);assert.deepEqual(errors,[]);}await checkTutorials(page);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--scene-check-integration-only')){for(const check of [checkSceneCheck,checkAnimateAdjust,checkAnimateTravel,checkPoseSequenceEdit,checkToolWindows]){console.log('CHECK Scene Check integration: '+check.name);await runWorkspaceCheck(page,check);assert.deepEqual(errors,[]);}await checkTutorials(page);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--scene-check-only')){const originalQuality=await page.locator('#quality').inputValue();for(const quality of ['balanced','draft']){await page.selectOption('#quality',quality);await runWorkspaceCheck(page,checkSceneCheck);assert.equal(await page.evaluate(()=>Native3D.world.quality),quality,'Scene Check must restore the incoming quality preference');assert.deepEqual(errors,[]);}await page.selectOption('#quality',originalQuality);
    }else if(process.argv.includes('--animate-travel-only')){await runWorkspaceCheck(page,checkAnimateTravel);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--animate-adjust-only')){await runWorkspaceCheck(page,checkAnimateAdjust);await runWorkspaceCheck(page,checkAnimateTravel);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--pose-sequence-integration-only')){for(const check of [checkCreation,checkPoseSequence,checkPoseSequenceEdit,checkPoseSequenceStrip,checkPoseReview,checkSequenceFeet,checkPoseAuthoring,checkContactMotionClips,checkCustomProps,checkToolWindows]){console.log('CHECK pose sequence integration: '+check.name);await runWorkspaceCheck(page,check);assert.deepEqual(errors,[]);}await checkTutorials(page);assert.deepEqual(errors,[]);console.log('PASS pose sequence integration');
    }else if(process.argv.includes('--pose-sequence-strip-only')){await runWorkspaceCheck(page,checkPoseSequenceStrip);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--pose-sequence-edit-only')){await runWorkspaceCheck(page,checkPoseSequenceEdit);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--sequence-feet-only')){await runWorkspaceCheck(page,checkSequenceFeet);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--pose-review-only')){await runWorkspaceCheck(page,checkPoseReview);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--pose-sequence-only')){await runWorkspaceCheck(page,checkSequenceFeet);await runWorkspaceCheck(page,checkPoseReview);await runWorkspaceCheck(page,checkPoseSequence);await runWorkspaceCheck(page,checkPoseSequenceEdit);await runWorkspaceCheck(page,checkPoseSequenceStrip);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--creation-only')){await runWorkspaceCheck(page,checkCreation);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--production-only')){await runWorkspaceCheck(page,checkProduction);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--retarget-only')){await runWorkspaceCheck(page,checkRetarget);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--assets-only')){for(const check of [checkModelReview,checkModelImport,checkOBJImport,checkCharacterSetup]){await runWorkspaceCheck(page,check);assert.deepEqual(errors,[]);}console.log('PASS recent asset workflows');
    }else if(process.argv.includes('--character-setup-only')){await runWorkspaceCheck(page,checkCharacterSetup);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--model-review-only')){await runWorkspaceCheck(page,checkModelReview);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--correction-files-only')){await runWorkspaceCheck(page,checkCorrectionFiles);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--pose-studio-only')){await runWorkspaceCheck(page,checkPoseStudio);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--speech-only')){await runWorkspaceCheck(page,checkNativeSpeech);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--editor-tools-only')){for(const check of [checkTravelViews,checkTimingCamera,checkShotWorkflow,checkClipTools,checkTimelineToolbar,checkAnimationTools,checkAnimationPresets,checkCameraStudio,checkToolWindows,checkNativeLayout,checkFlexibleWorkspace]){await runWorkspaceCheck(page,check);assert.deepEqual(errors,[]);}
    }else if(process.argv.includes('--flexible-layout-only')){await runWorkspaceCheck(page,checkFlexibleWorkspace);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--tool-windows-only')){await runWorkspaceCheck(page,checkToolWindows);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--camera-studio-only')){await runWorkspaceCheck(page,checkCameraStudio);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--grasp-quality-only')){await runWorkspaceCheck(page,p=>checkContactQuality(p,{graspOnly:true}));assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--table-contact-only')){await runWorkspaceCheck(page,checkTableContact);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--contact-quality-only')){await runWorkspaceCheck(page,checkContactQuality);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--activity-kits-only')){await runWorkspaceCheck(page,checkActivityKits);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--contact-sequences-only')){await runWorkspaceCheck(page,checkContactSequences);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--interactions-only')){await runWorkspaceCheck(page,checkObjectInteractions);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--presets-only')){await runWorkspaceCheck(page,checkAnimationPresets);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--animation-tools-only')){await runWorkspaceCheck(page,checkAnimationTools);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--timeline-toolbar-only')){await runWorkspaceCheck(page,checkTimelineToolbar);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--clip-tools-only')){await runWorkspaceCheck(page,checkClipTools);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--shot-workflow-only')){await runWorkspaceCheck(page,checkShotWorkflow);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--timing-camera-only')){await runWorkspaceCheck(page,checkTimingCamera);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--travel-views-only')){await runWorkspaceCheck(page,checkTravelViews);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--paths-only')){await runWorkspaceCheck(page,checkPaths);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--drawing-only')){
        await runWorkspaceCheck(page,checkDrawing);await runWorkspaceCheck(page,checkDrawingUsability);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--recovery-travel-only')){
        await runWorkspaceCheck(page,checkRecoveryTravel);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--authoring-only')){
        await runWorkspaceCheck(page,checkAuthoring);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--timed-exceptions-only')){
        await runWorkspaceCheck(page,checkTimedExceptions);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--sliding-only')){
        await runWorkspaceCheck(page,checkSliding);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--contact-placement-only')){
        await runWorkspaceCheck(page,checkContactPlacement);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--exceptions-only')){
        await runWorkspaceCheck(page,checkExceptions);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--solidity-only')){
        await runWorkspaceCheck(page,checkSolidity);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--surfaces-only')){
        await runWorkspaceCheck(page,checkSurfaces);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--custom-props-only')){
        await runWorkspaceCheck(page,checkCustomProps);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--props-only')){
        await runWorkspaceCheck(page,checkProps);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--grouping-only')){
        await runWorkspaceCheck(page,checkGrouping);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--groups-only')){
        await runWorkspaceCheck(page,checkGroups);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--shapes-only')){
        await runWorkspaceCheck(page,checkShapes);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--editing-only')){
        await runWorkspaceCheck(page,checkEditing);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--attach-only')){
        await runWorkspaceCheck(page,checkAttachWorkflow);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--direct-grip-only')){
        await runWorkspaceCheck(page,checkDirectGrip);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--grip-only')){
        await runWorkspaceCheck(page,checkNativeGrip);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--seated-stance-only')){
        await runWorkspaceCheck(page,checkSeatedStance);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--playhead-only')){
        await runWorkspaceCheck(page,checkNativePlayhead);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--chair-timeline-only')){
        await runWorkspaceCheck(page,checkChairTimeline);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--timeline-only')){
        await runWorkspaceCheck(page,checkNativeTimeline);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--layout-only')){
        await runWorkspaceCheck(page,checkNativeLayout);assert.deepEqual(errors,[]);
    }else if(process.argv.includes('--movie-only')){
        page.once('dialog',d=>d.accept());await openSpeechExample(page);await page.waitForFunction(()=>Native3D.project.speech.length===2,null,{timeout:60000});await runMovieChecks(page);assert.deepEqual(errors,[]);
    }else{
    assert.equal(await page.evaluate(()=>window.contexts),1,'Native workspace must use one WebGL renderer');
    assert.equal(await page.locator('#hierarchy [role=treeitem]').count(),11);
    await page.screenshot({path:'tmp/native3d-desktop.png'});
    const rig=await page.evaluate(()=>{
        const world=Native3D.world,actors=[...world.entries.values()].filter(e=>e.actor);
        return actors.map(e=>({name:e.node.name,head:e.actor.bone('head').getWorldPosition(world.camera.position.clone()).toArray(),parent:e.root.parent===world.content}));
    });assert.equal(rig.length,2);assert.ok(rig.every(a=>a.parent&&a.head[1]>1.2&&a.head[1]<2.5),'Actors must use metre scale in the same scene');
    const cameraGaze=await page.evaluate(async()=>{const world=Native3D.world,actor=[...world.entries.values()].find(e=>e.actor);actor.node.gaze='camera';world.applyGaze();const before=actor.actor.bone('head').rotation.y;world.camera.position.set(-6,4,7);world.orbit.update();world.request();await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));const after=actor.actor.bone('head').rotation.y;return Math.abs(after-before);});assert.ok(cameraGaze>.1,'Camera gaze must follow orbit changes while paused');
    await page.selectOption('#add-kind','box');await page.click('#add');await page.waitForFunction(()=>Native3D.project.nodes.length===12);
    await page.locator('[name=name]').fill('Animated cube');await page.locator('[name=position0]').fill('1');await page.locator('#object-form [type=submit]').click();
    await page.waitForFunction(()=>Native3D.project.nodes.some(n=>n.name==='Animated cube'&&n.position[0]===1));
    await page.locator('.timeline-key-actions').evaluate(el=>el.open=true);await page.click('#key');await page.waitForFunction(()=>Native3D.project.nodes.find(n=>n.name==='Animated cube').keys.length===1);
    await page.locator('#time').evaluate(el=>{el.value='2';el.dispatchEvent(new Event('input',{bubbles:true}));});
    await page.locator('[name=position0]').fill('3');await page.locator('#object-form [type=submit]').click();
    await page.waitForFunction(()=>Native3D.project.nodes.find(n=>n.name==='Animated cube').keys.length===2);
    const seek=await page.evaluate(()=>{const w=Native3D.world,n=Native3D.project.nodes.find(n=>n.name==='Animated cube');return [1,2,0,1].map(t=>{w.seek(t);return w.entries.get(n.id).root.position.x;});});assert.deepEqual(seek,[2,3,1,2]);
    const save=page.waitForEvent('download');await page.click('#save');const projectDownload=await save;await projectDownload.saveAs('tmp/native3d-roundtrip.stage3d');
    const saved=JSON.parse(fs.readFileSync('tmp/native3d-roundtrip.stage3d'));assert.equal(saved.units,'metres');assert.equal(saved.viewerStart.eyeHeight,1.65);
    await page.click('#delete');await page.waitForFunction(()=>Native3D.project.nodes.length===11);await page.click('#undo');await page.waitForFunction(()=>Native3D.project.nodes.length===12);await page.click('#redo');await page.waitForFunction(()=>Native3D.project.nodes.length===11);
    page.once('dialog',d=>d.accept());await page.locator('#project-file').setInputFiles('tmp/native3d-roundtrip.stage3d');await page.waitForFunction(()=>Native3D.project.nodes.length===12);
    // GLB export/import must preserve real scene geometry as embedded data.
    await page.selectOption('#export-type','glb');const glb=page.waitForEvent('download',{timeout:60000});await page.click('#export');const glbFile=await glb;await glbFile.saveAs('tmp/native3d-snapshot.glb');assert.ok(fs.statSync('tmp/native3d-snapshot.glb').size>1000);
    await page.locator('#model-file').setInputFiles('tmp/native3d-snapshot.glb');await page.waitForFunction(()=>document.querySelector('[data-mi-add]')&&!document.querySelector('[data-mi-add]').disabled);await page.click('[data-mi-add]');await page.waitForFunction(()=>Native3D.project.nodes.length===13,null,{timeout:60000});
    assert.equal(await page.evaluate(()=>Object.keys(Native3D.project.assets).length),1);
    // A GLB that references external files must fail before network access or scene mutation.
    const json=Buffer.from(JSON.stringify({asset:{version:'2.0'},buffers:[{uri:'https://example.invalid/model.bin',byteLength:4}]}));const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]),buffer=Buffer.alloc(20+padded.length);buffer.writeUInt32LE(0x46546c67,0);buffer.writeUInt32LE(2,4);buffer.writeUInt32LE(buffer.length,8);buffer.writeUInt32LE(padded.length,12);buffer.writeUInt32LE(0x4e4f534a,16);padded.copy(buffer,20);
    await page.locator('#model-file').setInputFiles({name:'external.glb',mimeType:'model/gltf-binary',buffer});await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('external URLs'));assert.equal(await page.evaluate(()=>Native3D.project.nodes.length),13);await page.click('#model-import-dialog [data-mi-cancel]');
    // The expected rejected import is reported deliberately, not a rendering failure.
    errors.splice(0,errors.length,...errors.filter(s=>!s.includes('external URLs')));
    const before=await page.evaluate(()=>Native3D.world.renderer.info.memory.geometries);
    await page.evaluate(async()=>{const scene=JSON.parse(JSON.stringify(Native3D.project));for(let i=0;i<4;i++)await Native3D.install(scene);});
    const after=await page.evaluate(()=>Native3D.world.renderer.info.memory.geometries);assert.ok(after<=before+8,'Repeated scene loads leaked GPU geometry');
    await page.selectOption('#quality','draft');assert.equal(await page.evaluate(()=>Native3D.world.renderer.getPixelRatio()),.75);
    await page.selectOption('#export-type','png');const png=page.waitForEvent('download');await page.click('#export');await(await png).saveAs('tmp/native3d-image.png');
    await page.setViewportSize({width:390,height:844});await page.screenshot({path:'tmp/native3d-mobile.png',fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
    await page.evaluate(async()=>{const p=JSON.parse(JSON.stringify(Native3D.project));p.name='Recovery test';p.nodes=p.nodes.filter(n=>n.kind!=='model');p.assets={};await Native3D.install(p);});
    page.once('dialog',d=>d.accept());await page.reload();await page.waitForFunction(()=>window.Native3D,null,{timeout:60000});
    await page.locator('#recover').waitFor({state:'visible'});await page.click('#recover');await page.waitForFunction(()=>Native3D.project.name==='Recovery test');
    const camera=await page.evaluate(()=>Native3D.project.camera);await page.click('#camera-view');assert.equal(await page.evaluate(()=>Native3D.world.helpers.visible),false);assert.deepEqual(await page.evaluate(()=>Native3D.world.shot.position.toArray()),camera.position);
    await runWorkspaceCheck(page,checkNativeContacts);
    await runWorkspaceCheck(page,checkNativeSpeech);
    if(!process.argv.includes('--skip-movie'))await runMovieChecks(page);
    await runWorkspaceCheck(page,checkNativeTimeline);
    await runWorkspaceCheck(page,checkNativePlayhead);
    await runWorkspaceCheck(page,checkChairTimeline);
    await runWorkspaceCheck(page,checkSeatedStance);
    await runWorkspaceCheck(page,checkNativeGrip);
    await runWorkspaceCheck(page,checkDirectGrip);
    await runWorkspaceCheck(page,checkAttachWorkflow);
    await runWorkspaceCheck(page,checkEditing);
    await runWorkspaceCheck(page,checkShapes);
    await runWorkspaceCheck(page,checkGroups);
    await runWorkspaceCheck(page,checkGrouping);
    await runWorkspaceCheck(page,checkProps);
    await runWorkspaceCheck(page,checkCustomProps);
    await runWorkspaceCheck(page,checkSurfaces);
    await runWorkspaceCheck(page,checkSolidity);
    await runWorkspaceCheck(page,checkExceptions);
    await runWorkspaceCheck(page,checkTimedExceptions);
    await runWorkspaceCheck(page,checkContactPlacement);
    await runWorkspaceCheck(page,checkSliding);
    await runWorkspaceCheck(page,checkAuthoring);
    await runWorkspaceCheck(page,checkDrawing);await runWorkspaceCheck(page,checkDrawingUsability);
    await runWorkspaceCheck(page,checkRecoveryTravel);
    await runWorkspaceCheck(page,checkPaths);
    await runWorkspaceCheck(page,checkTravelViews);
    await runWorkspaceCheck(page,checkTimingCamera);
    await runWorkspaceCheck(page,checkShotWorkflow);
    await runWorkspaceCheck(page,checkClipTools);
    await runWorkspaceCheck(page,checkTimelineToolbar);
    await runWorkspaceCheck(page,checkAnimationTools);
    await runWorkspaceCheck(page,checkAnimationPresets);
    await runWorkspaceCheck(page,checkObjectInteractions);
    await runWorkspaceCheck(page,checkContactSequences);
    await runWorkspaceCheck(page,checkActivityKits);
    await runWorkspaceCheck(page,checkGestures);
    await runWorkspaceCheck(page,checkPoseStudio);
    await runWorkspaceCheck(page,checkCorrectionFiles);
    await runWorkspaceCheck(page,checkModelReview);
    await runWorkspaceCheck(page,checkCharacterSetup);
    await runWorkspaceCheck(page,checkRetarget);
    await runWorkspaceCheck(page,checkProduction);
    await runWorkspaceCheck(page,checkCreation);
    await runWorkspaceCheck(page,checkSceneCheck);
    await runWorkspaceCheck(page,checkAnimateAdjust);
    await runWorkspaceCheck(page,checkAnimateTravel);
    await runWorkspaceCheck(page,checkPoseSequence);
    await runWorkspaceCheck(page,checkPoseSequenceEdit);
    await runWorkspaceCheck(page,checkPoseSequenceStrip);
    await runWorkspaceCheck(page,checkPoseReview);
    await runWorkspaceCheck(page,checkSequenceFeet);
    await runWorkspaceCheck(page,checkModelImport);
    await runWorkspaceCheck(page,checkOBJImport);
    await runWorkspaceCheck(page,checkPoseAuthoring);
    await runWorkspaceCheck(page,checkManualReach);
    await runWorkspaceCheck(page,checkContactMotionClips);assert.deepEqual(errors,[]);
    await runWorkspaceCheck(page,checkBodyContacts);
    await runWorkspaceCheck(page,checkFootPlants);
    await runWorkspaceCheck(page,checkPoseLayers);
    await runWorkspaceCheck(page,checkContactQuality);
    await runWorkspaceCheck(page,checkTableContact);
    await runWorkspaceCheck(page,checkPresetUsability);await runWorkspaceCheck(page,checkPresetQuality);
    await runWorkspaceCheck(page,checkBodyActions);
    await runWorkspaceCheck(page,checkPlaybackClarity);
    await runWorkspaceCheck(page,checkCameraAlign);
    await runWorkspaceCheck(page,checkCameraStudio);
    await checkTutorials(page);
    await runWorkspaceCheck(page,checkToolWindows);
    await runWorkspaceCheck(page,checkNativeLayout);
    await runWorkspaceCheck(page,checkFlexibleWorkspace);
    assert.deepEqual(errors,[]);console.log('PASS native 3D: one shared renderer, metre-scaled rigs, hierarchy, transforms, reversible keyframes, undo/redo, save/reopen, embedded GLB import/export, external URI rejection, resource cleanup, quality, PNG and mobile layout');
    }
}finally{await browser.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
