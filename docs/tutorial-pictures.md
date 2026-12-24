# Maintaining the tutorial control pictures

The eight tutorial pages use actual native-editor browser captures, with
temporary yellow DOM outlines and labels showing the control to click. They
are example projects, not the user's project and not AI-generated UI mockups.
Pictures are static references, not live video or automatically synchronized
views of a user's workspace. Captions explain state-dependent controls.

In particular, **Edit Start View** is inside Camera Studio after creating or
choosing a shot, and is hidden for **Cut / hold Finish view**. The camera guide
shows these states separately, plus editing/capture, timing, preview and save.
The editor also explains the current state and offers **Show Start / Finish
controls** for moving shots. Start view (preview) and Edit Start View (compose)
are different buttons.

To intentionally refresh the screenshots after changing the interface:

```sh
npm run build
node scripts/smoke/native3d.mjs --capture-tutorial-pictures
node scripts/link-tutorial-pictures.mjs
npm run build
node scripts/smoke/native3d.mjs --tutorials-only
node scripts/smoke/native3d.mjs --camera-studio-only
```

Use `npm.cmd` on Windows. Do not build while a browser smoke/capture run is
still using `dist/`. The capture command creates an isolated browser and native
fixtures, follows real interface controls, and writes tracked PNGs plus
`assets/studio3d/tutorials/pictures/manifest.json`. It records the viewport,
capture time, target selectors, callout text and image captions. It makes no
VPS requests and uses no user projects or beta credentials. Review the pictures
visually before committing them. A changed selector fails capture rather than
inventing a picture of a nonexistent control.

The link script maps pictures to numbered steps and relevant explanatory cards,
and can be rerun without duplicating figures. Update that map when adding or
reordering tutorial steps. It fails on a missing capture or changed step count.
Not every picture needs a unique step: a control group can explain more than
one adjacent action. The manifest also retains useful reference captures.

Pictures load lazily in lessons. Enlarge picture opens an accessible modal;
Actual size enables scrolling over native-size labels, Fit picture scales it
back, and Escape or Close returns focus to the opener. The original camera
practice scene and schematic remain separate, labelled demonstrations.

Normal smoke tests and deploys only validate the checked-in pictures and pages;
they never regenerate source assets during validation. The tutorial checks cover
all lesson routes/assets/anchors, pictures on numbered steps, enlargement,
keyboard closing, mobile layout, search, both demonstrations and editor-state
isolation. The camera regression separately checks empty, cut and moving-shot
discovery states.

## Manual pose authoring supplement

After a build, with the loopback server running, use
`node scripts/capture-pose-tutorials.mjs` to capture the hand/foot target controls
and pose-key timeline. This explicit authoring command creates a prepared example
in an isolated browser context and appends its two entries to the manifest.
Normal tests/deployments validate these images rather than regenerate them.
Run supplements again after a complete capture that replaces the base manifest.
Review the screenshots for readable controls and keep labels outside the buttons.

## Pose strength supplement

After a build, with the loopback server running, use
`node scripts/capture-pose-layer-tutorials.mjs` to capture the real overall/body-part
controls and per-key strength form. It adds two annotated images to the manifest.
Normal tests and deployments validate the pictures rather than regenerate them.
Run supplements again after a full base capture that replaces the manifest.

## Natural limb reach supplement

After building, with the loopback server running, use
`node scripts/capture-manual-reach-tutorial.mjs` for the elbow/knee direction,
optional hand orientation and near-ear target controls. It adds one actual-app
image to the manifest (73 total with the earlier supplements).

## Body contact supplement

After building with the loopback server running, use
`node scripts/capture-body-contact-tutorials.mjs` for four real app pictures of
contact selection, shoulder-supported ear reaching, supported low-reaching
timing and linked Body contacts timeline editing. The third image highlights
Start/Length, Edit nearest pose key and Ungroup. With earlier supplements the
manifest contains 77 pictures. A separate phase-timing image highlights independent
Reach/Hold/Return, the unified Save button and saved-phase inspection.

## Correction file supplement

After a build with the loopback server running, use
`node scripts/capture-correction-files-tutorial.mjs` for the actual search,
Export/Import and Preview preset controls. It adds one picture to the manifest
(78 total with earlier supplements). Normal checks validate the packaged image;
they do not regenerate it.

## Imported-model review supplement

After building with the loopback server running, use
`node scripts/capture-model-review-tutorial.mjs` to show the Inspector review,
animated skeleton, bone search and report controls using an original example rig.
It adds one picture (79 total with earlier supplements).

## Model import supplement

After building with the loopback server running, use
`node scripts/capture-model-import-tutorial.mjs`. It replaces scene-import with
the current chooser, and adds prepared-model review and independent-preview
pictures, plus OBJ orientation review (82 total with earlier supplements).

Character Setup supplement: run `node scripts/capture-character-setup-tutorial.mjs`
after building and starting the loopback server. Three actual-app images cover
size/facing, editable roles and joint checks/saving (85 total). The mannequin is
an original generated fixture, not a newly supplied production character.

Creation/resource supplement: run `npm run test:creation`, then
`node scripts/capture-creation-tutorial.mjs`. This packages three actual-app
screenshots produced by the browser regression: Build 3D Shape, Characters &
Animals and Model Animation Sequence. The test also captures independent mesh
and animated Fox previews in ignored `tmp/`. Rebuild before tutorial checks.
No generated illustration, voice-over or additional classroom feature is added.

Pose-sequence supplement: run `npm run test:pose-sequence`, then
`node scripts/capture-pose-sequence-tutorial.mjs`. Five actual-app captures show
adding/ordering corrections, the scrolled Preview/Apply controls, reopening an
applied take, inline joint/live-stage review and the visual strip/in-between controls. Rebuild
before checking the tutorials.
