# Porting between studios

## Full-body / everyday preset expansion and speech motion

Reviewed through the read-only reference command at pinned commit
`6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd`:
`js/joint-armature-panel.js` (squat, kick, jump, bow, think, phone and daily
activity poses/movements), `js/joint-armature-core.js` (full-body/resting/core,
phone/face contact, handshake and utility semantic catalog), and
`js/joint-universal-char.js` (shared named pose/movement catalogue selection).
Intent, naming, categories and staged neutral/pose transitions are adapted.
SVG angles, pixel offsets, front/side layer orders, semantic view swapping and
2D contact solvers are not copied into the 3D runtime.

Native `body-actions.mjs` adds 41 action definitions and stateless joint/hand
samples. The native adapter in `realistic-3d-renderer.mjs` evaluates body/leg
rotations and measured skin/shoe support. Native speech motion is smoothed
separately from mouth visemes; authored gestures/gaze blend at their boundaries.
No renderer in a sibling workspace, automatic source sync, hosting target or
new runtime dependency on the 2D project is introduced.

New regression: `scripts/smoke/native3d-body-actions.mjs`, exposed by
`--body-actions-only` and included in the full local/future authorized hosted
checks. It covers both rigs/outfits, floor support, seated everyday actions,
knee/waist/jump/lying movement, neutral recovery, reverse seeking, audio-driven
arm continuity and gesture priority, preset UI/Undo, save/reopen and movie frames.
The existing gesture regression also checks fine frame-to-frame arm continuity.
See [workflows and explicit contact limits](native-body-actions.md).

Baseline: Animation Stage release 20261122c, commit 6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd. This is a source snapshot, not a link or merge subscription.

| Concern | Start here in this workspace |
| --- | --- |
| Amaka/Tunde assets, attribution and rebuild inputs | assets/realistic-3d/, scripts/assets/build-realistic-3d.mjs |
| Poses, gait, ground routes and rendering | js/realistic-3d-renderer.mjs, js/realistic-3d-walk.mjs, js/realistic-3d-path.mjs |
| Builder, action editing, speech scheduling | js/realistic-3d-library.js |
| Speech motion, visemes, gestures and linked captions | js/character-sequence-speech.js, js/audio-lip-sync.js, js/caption-runtime.js |
| Scene time and playback | js/timeline.js, js/animations.js, js/export.js |
| Tests | scripts/smoke/realistic-3d-face.mjs and realistic-3d-library.mjs |

For a request such as "bring seated reading from 2D", inspect the original with npm run reference -- js/activity-kits.js. The command retrieves committed text from the sibling repository, not unsaved edits. Set STAGE2D_REFERENCE to its location if moved. The 3D app and its build do not need that repository to run.

Reuse the action's timing, seated posture constraints, prop ownership and semantics. Reimplement grip and occlusion using 3D hand bones and depth, not SVG coordinates or 2D draw-order tracks. Test standing/seated transitions, save/reopen, popup playback and export before recording the port. To adopt newer 2D work, explicitly review and update the pinned revision; never follow main automatically.

## Native drawing port (version 13)

Source reference: pinned commit `6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd`,
`js/objects.js` primitive drag, scribble/freeform and path-point drawing workflows.
Only the interaction ideas are adopted: drag a shape, sample a freehand stroke,
click polyline points, edit/simplify points, style, duplicate and undo. No 2D SVG
node, coordinate transform, render loop or sibling import is used by the runtime.

New 3D modules: `js/native3d/drawing-data.mjs` (portable plane-local points and
bounded validation), `drawing-geometry.mjs` (merged stroke meshes, fill and arrow
head), `drawing-ui.mjs` (workplanes, direct drawing, point dragging and style).
They use the shared native world, history, project format and export paths.
See [drawing controls and limits](native-drawing.md).

Regression: `scripts/smoke/native3d-drawing.mjs`, invoked by `--drawing-only`, the
full native suite and future hosted smoke runs. Covers six pointer tools,
metre-based plane orientation, cancellation, style/fill, numeric/dragged points,
undo/redo, JSON/custom-prop roundtrip, lock/duplicate, all four planes, independent
window preview, PNG/GLB geometry, a movie render frame and cancelled-draft resource
cleanup. No 2D files or
hosting targets were changed.

## Native travel paths and easing (version 14)

Reference reviewed: pinned commit `6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd`,
`js/easing-editor.js`. The selected ideas are plain speed presets and immediate
preview. The 2D cubic-Bezier editor, SVG path coordinates and animation loop are
not imported. Native `motion-path.mjs` implements bounded metre-based polylines,
distance-based sampling, four deterministic easing presets and tangent facing.
`path-ui.mjs` adds world-coordinate numeric/dragged waypoints to the existing
native Travel action and linked endpoint-key timeline contract.

Regression: `scripts/smoke/native3d-paths.mjs` (`--paths-only`, full native suite,
future authorized hosted checks). See [native paths](native-paths.md). No sibling
2D files, deployment targets, runtime imports or automatic synchronization change.

## Native camera frame and timeline editing (version 16)

Reviewed pinned source `6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd`,
`js/stage-camera.js`: draggable/resizable framing rectangle, corner zoom handles,
Apply/Cancel and gentle easing. The native implementation adopts these interaction
ideas with a perspective camera and a 3D look-at plane. It does not import 2D
screen coordinates, crop transforms, camera keyframe arrays or render code.

`camera-frame-editor.mjs` uses the shared native renderer and editor helper group;
`clip-operations.mjs` and `timeline-menu.mjs` add native clip operations. Bounded
source ranges preserve split travel/action phases and camera easing. Controls save
to the selected native camera shot. See [controls and limits](native-clip-tools.md).
New coverage: `scripts/smoke/native3d-clip-tools.mjs` (`--clip-tools-only`), included
in native and future authorized hosted acceptance checks. No 2D files, deployment
targets or runtime imports changed.
## Native timeline toolbar

Reviewed `js/timeline.js` at pinned commit
`6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd`: transport/loop/auto-return,
range controls, zoom, snapping, clipboard/repeat, Undo/Redo and row collapse.
These interactions are reimplemented in native seconds using
`timeline-toolbar.mjs`, `timeline-clipboard.mjs`, `timeline.mjs`, `playhead.mjs`
and the existing shared world/audio clock. No 2D animation objects, millisecond
engine, SVG lanes or recording hooks are imported. See
[control mapping and explicit limits](native-timeline-toolbar.md).

Coverage: `scripts/smoke/native3d-timeline-toolbar.mjs`
(`--timeline-toolbar-only`), full native suite and future authorized hosted
checks. Includes independent character/shot/speech clipboard behaviour,
atomic repeats, native history, range playback with Web Audio and scene reset.
No 2D workspace or hosting target was modified.
## Native dope sheet, ghost poses and graph tools (version 17)

Reviewed `js/dope-sheet.js`, `js/onion-skin.js`, and previously `js/easing-editor.js`
at pinned source `6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd`. Adopted cross-object
key selection/retiming, transform-property curves, past/future tinting, opacity,
sample spacing and hiding onion skin during playback. No sibling source is
imported into the running app and no 2D file was modified.

Native modules: `keyframe-tools.mjs`, `animation-tools-ui.mjs`, `animation-aids.mjs`;
`project.mjs` stores/samples native v17 outgoing key interpolation. Ghosts bake
evaluated world-space vertices from the shared 3D world; trails sample evaluated
origins. Both are editor helpers, not exported assets or 2D canvas composites.
See [workflows and limits](native-animation-tools.md). Regression:
`scripts/smoke/native3d-animation-tools.mjs`, `--animation-tools-only`, full local
suite and authorized hosted checks. VR, physics and skeletal key authoring do not
change.
## Visual camera workflow and tutorials

Reviewed pinned `js/stage-tutorial-data.js` camera-workflow lesson preparation,
state restoration, capture/preview steps and guided framing at
`6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd`. Native Camera Studio adopts visual
composition/playback, explicit Start/Finish capture and an isolated practice
scene. It does not import the 2D runner, SVG camera keys, AI tutoring or voice.
The native tutorial uses original SVG diagrams and native-renderer screenshots.

Modules: `camera-studio-ui.mjs`, `camera-studio-data.mjs`, `camera-monitor.mjs`;
`project.mjs` exposes the existing native shot sampler for inclusive inspection.
`scripts/smoke/native3d-camera-studio.mjs` covers monitor, preview/save/export,
history, practice isolation and tutorial behaviour. See
[Camera Studio](native-camera-studio.md). No sibling paths or 2D hosting changed.

## Native animation preset library

Reviewed pinned commit `6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd`, `js/animations.js` (movement, spin/turn, float, swing, scale pulse, gestures and library categories) and `js/activity-kits.js` (activity requirements and prop-contact workflows). The port adopts the catalogue, parameter editing, preview/apply distinction and editable generated results. Pixel distances, SVG paths, 2D property arrays, procedural effects and activity hand-contact code are not imported. Advanced activities are deferred until their native 3D rigs/contacts support them.

`js/native3d/animation-presets.mjs` generates ordinary native action clips and metre/radian transform keys, with lock/contact/travel and interval-conflict guards. `animation-presets-ui.mjs` adds a searchable, categorized movable panel; destination and chair presets delegate to the established 3D setup tools. `window-preview.mjs` supports independent draft/range/editor-view previews; preview tabs do not read or write the editor recovery copy. No new scene-format fields or runtime dependency on the sibling repository are introduced.

New 3D coverage: `scripts/smoke/native3d-animation-presets.mjs`, `--presets-only`, full native checks and authorized hosted acceptance. Covers categories/search, full-turn sampling, transform-key editing, gestures, conflicts, locked/contact objects, isolated preview/recovery, Apply/Undo/Redo, movie frames and native travel/chair handoffs. No 2D files or deployment target changed.

The expanded native catalogue also adapts the pinned library's shake, jump/bounce, reverse-spin and combination ideas. Native orbit, figure-eight and zigzag paths use metre-based transform samples rather than SVG paths; greeting combinations use existing native action clips. Expanded checks sample path endpoints/extrema, bounce decay, reverse rotation, combined rise/spin and short sequence timings. No new 2D asset or effects engine is imported.

## Object interaction presets (native version 18)

Reviewed `js/activity-kits.js` at pinned source `6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd`, including follow-hand carrying, Push Cart, Carry Box, Carry File and existing prop ownership/timing. Adopted the coordinated activity workflow, contact requirements and ordinary editable motion results. No SVG anchors, draw-order layers, armature angles, 2D track format or sibling runtime import is used.

Native `object-interactions.mjs` and `object-interactions-ui.mjs` build grip attachment or timed prop-surface contact, character travel and prop transform keys. `hand-contact.mjs` validates the new portable contract; the native renderer adapter adds bounded arm rotation. `world.mjs` samples contacts and couples blocked travel with the existing collision system. Holding reuses palm/edge grips. Group/custom-prop references are remapped, and release preserves pose/history.

Regression: `scripts/smoke/native3d-object-interactions.mjs`, `--interactions-only`, full native and authorized hosted checks. See [supported interactions and limits](native-object-interactions.md). Two-handed holding, articulated finger grasp planning, physical force simulation and automatic pickup/reach trajectories are not implemented by this port. No 2D file or deployment target changed.


## Simple native activity kits

Reviewed pinned commit `6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd`:
`js/activity-kits.js` (matching props, handGrip, existing-object selection,
follow-hand carry and coordinated cart/box activities),
`js/joint-armature-panel.js` (named pose/movement categories) and
`js/joint-universal-char.js` (semantic pose/movement catalogue selection).
The SVG authored-control entry point was also inspected. Adopted the named
scenario and prepared-object workflow, rather than the full 2D pose catalogue.
No SVG artwork, pixel coordinates, armature angles, depth-layer keys or sibling
runtime imports are used. The pinned read-only reference command was used; no
2D source or hosting target changed.

`activity-kits.mjs` and `activity-kits-ui.mjs` compile a compact form into native
contact sequences, ordinary linked timeline blocks and embedded GLB props.
Advanced contact cards are progressively disclosed. New regression coverage in
`scripts/smoke/native3d-activity-kits.mjs` covers both native rigs, actual checked
contacts, standard resources, labelled timing, portable saves and atomic Undo.
See [simple activities and current limits](native-activity-kits.md).

## Native communication and gesture catalog

Reviewed the pinned commit `6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd`
using `npm run reference -- js/joint-armature-core.js` and
`npm run reference -- js/joint-armature-panel.js`. Relevant sections are
`_addScenarioMovements` (forward/alternating emphasis and twelve conversational
beats), the communication semantic families, and the head/utility pose catalog.

Intent, alternating-hand timing, stationary legs and neutral entry/exit are
adapted into `js/native3d/character-gestures.mjs`. Native runtime evaluation uses
metre-based shoulder-relative targets, bounded arm IK, native hand shapes and
head channels. No 2D joint angles, SVG contact coordinates, front/side layer
orders, view swaps, source imports or asset synchronization are reused.

The 42 motions are normal action clips through `animation-presets.mjs`,
`project.mjs`, `world.mjs` and labelled timeline controls. Prop/contact-dependent
phone, microphone, prayer/clap, reading/writing and locomotion stunts are not
claimed as newly ported. Existing contact and travel tools retain ownership.

Regression: `scripts/smoke/native3d-gestures.mjs` checks every new motion on both
native rigs, standing and linked seated (both outfits), leg stability, finite
rotations, bounded elbows, deterministic reverse seeks, catalog/Apply/Undo,
portable saving and movie frames. `native3d-pose-studio.mjs` covers automatic field
activation, copying and mirrored corrections. These join local/hosted acceptance
for future authorized releases; no 2D files or deployment targets were changed.


## Expanded simple activity examples

Reviewed `js/activity-kits.js` using `npm run reference` at the same pinned
`6db5dfe504c7397764a8e7eed09b48a9d6aa7fcd` source: carry-bag and drink scenarios,
prepared prop/grip placement, sequential ordinary tracks and keeping a prop
following the hand. The native expansion composes its existing contact sequence
with Drink, Explain or Thinking clips and adds left/right kit preparation.
SVG prop artwork, pixel anchors and the 2D armature solver are not copied.
Regression: `native3d-activity-kits.mjs` covers twelve examples on both rigs,
left/right grips, follow-up timing/rim contact, portable data and Undo; the native
body/gesture suites check motion, neutral recovery, speech priority and exports.


## December production and learning adaptations (v27)

The reference was explicitly advanced on 22 December 2026 to
`908cdcfa5ba754b7658f2caa74f600a7e7fe69c2`. See the
[complete reviewed port inventory and remaining requirements](2d-parity-2026-12.md)
for source modules, native replacements and regression coverage. This increment
adds native scene collections/designs/diagrams, a persistent reusable asset
library, coordinated cues, guarded action/pose transfer, soundtracks, movie
proofs/key reduction, clickable 3D learning targets/questions, portable HTML and
SCORM 1.2 practice lessons. SVG art, 2D coordinate solvers, provider credentials,
billing/account services and sibling runtime code are not copied.

New data/browser regressions: `production.mjs`, `native3d-production.mjs`,
`native3d-learning.mjs`; run `npm run test:production`. Separate native humanoid
retargeting uses `retarget.mjs` and `native3d-retarget.mjs`; run
`npm run test:retarget`. No 2D source or deployment target changes.

## 24 December creation and animal-resource phase

Explicitly reviewed/advanced the source pin to
`9f4cbf8bddeac2ef1385d91758916f6785f74229` (Deploy 20261224b). The
[review and phase gates](2d-parity-2026-12-24.md) supersede older classroom
priorities: **animation classroom development is deferred**.

Reviewed live pose/strip/motion, object properties/recording, illustrated
studio/director/portrait performance, African SVG catalogues, animal studio/
sequence and writing modules. Adopted the reusable-resource, authored identity/
wardrobe/provenance and ordered animal-clip concepts in native `asset-info`,
`asset-catalogue-ui`, `asset-preview` and `model-routine` modules. Native
`modelling-data`, `modelling` and `modelling-ui` add modest volumetric construction
for the user's 3D priority; this geometry is not copied SVG artwork.

Saved resources retain model-clip duration and distinct metadata, ordinary model
timeline bars remain editable, previews are independent, and Apply is reversible.
The licensed stylised Fox is a real animated sample; Amaka/Tunde remain the two
human pilots. Realistic diverse human/animal packs, unified pose-strip authoring,
video mocap, AI, dynamics and XR have explicit later gates, not placeholder claims.

Regression: `creation.mjs`, `native3d-creation.mjs`; run `npm run test:creation`.
Existing resource/import/retarget/production/tutorial checks cover integration.
No 2D runtime imports, SVG joint solvers, files, credentials or hosting changed.

## Native pose-sequence increment and creation debugging

Continued the same pinned `9f4cbf8bddeac2ef1385d91758916f6785f74229` review,
reading `joint-live-strip.js` through `npm run reference`: ordered poses,
Move/Hold timing, duplicate/reorder/reverse and explicit preview/save. The native
`pose-sequence-data`, `pose-sequence`, `pose-sequence-ui` modules adapt those ideas
to native joint corrections, quaternion interpolation and ordinary Pose keys.
Recipes are project metadata or portable `.stage3dposes` files. Append-only
compilation protects existing interpolation, linked contacts and manual edits;
full rendered-pose recording, thumbnail strips, pins and in-between generation
remain separate work. No classroom features were added.

Regression: `pose-sequence.mjs`, `native3d-pose-sequence.mjs`, plus creation input
and existing hand/foot pose-authoring checks. Run `npm run test:pose-sequence`.
See [workflow, debugging fixes and exact limits](native-pose-sequences.md).


## Reopening pose sequences and live review

Continued the native editing workflow from the same pinned live-strip design
reference. Applied takes now retain compact recipe/start/context metadata and
can be reopened when their expected ordinary keys remain intact. Replacement and
deletion protect manual keys and later timing; removing a stale edit record keeps
those keys. Inline local-joint refinement, exact pose inspection and a copied
stage monitor reuse the existing preview renderer, with play/scrub/frame controls.
No SVG joint angles, classroom services or second WebGL renderer were introduced.

Regression: `pose-sequence-edit.mjs`, `native3d-pose-sequence-edit.mjs`, plus the
existing sequence, preset-usability, pose-authoring and portable-resource suites.
Run `npm run test:pose-sequence`; see [controls and limits](native-pose-sequences.md).

## Visual strip and sampled in-betweens

Re-read `joint-live-strip.js` at pinned 2D commit
`9f4cbf8bddeac2ef1385d91758916f6785f74229` using `npm run reference`:
thumbnail cards, click selection, internal drag ordering, step history and
sampled in-betweens compiled into ordinary editable poses. Native modules
`pose-sequence-strip-ui` and `pose-sequence-inbetweens` adapt these concepts using
the shared 3D stage renderer and quaternion correction sampling. No SVG artwork,
pixel coordinates, 2D solvers or runtime imports were copied.

Pictures are cancellable editor-only captures. In-betweens preserve duration and
destination Hold, with sampled linear steps and an explicit smooth-approximation
limit. Draft step Undo/Redo is independent of project Undo. No classroom work,
generated-action motion capture, physics or VR feature is added.

Regression: `pose-sequence-strip.mjs`, `native3d-pose-sequence-strip.mjs`, included
in `npm run test:pose-sequence`, full native and future authorized hosted checks.

## Animated joint capture and sampled review ? 24 December

Read-only reference at `9f4cbf8bddeac2ef1385d91758916f6785f74229`,
`js/joint-live-pose.js` (Capture current/next pose, current versus idle base,
selected pose inspection) and the earlier recorded `joint-live-motion.js` review
in `2d-parity-2026-12-24.md`. The workflow idea is adapted; no SVG angles, pixel
positions, live recorder implementation or sibling runtime code is copied.
Native `pose-sampling.mjs` captures supported quaternion rotations relative to
the same rig's idle pose. `pose-quality.mjs` and `pose-quality-ui.mjs` inspect
sampled native joint speeds, low-foot motion and reported contact misses, with
frame/joint navigation. Root/body/facial performance capture, dense skin clearance
and balance certification remain incomplete. Regression:
`scripts/smoke/pose-quality.mjs` and `native3d-pose-review.mjs`, included in local
pose-sequence and future authorized hosted acceptance. No 2D files or deployment
targets changed.

## Foot holds alongside sequence authoring ? 24 December

This increment reuses the existing native foot-plant IK, parent-space anchors
and timeline clips. It extends the previously reviewed pin/pose-strip workflow
intent (`joint-live-pose.js` / `joint-live-strip.js`, reference commit
`9f4cbf8bddeac2ef1385d91758916f6785f74229`) with a native scene-specific draft
editor, rather than copying 2D pixel pins. `pose-sequence-feet` and its UI keep
anchors separate from portable correction recipes, preserve existing hold timing,
and apply poses/foot edits atomically. Tests in `pose-sequence-feet.mjs` and
`native3d-sequence-feet.mjs` verify actual foot geometry on both rigs, parent
transforms, preview/cancel/history, safeguards and movie rendering. No 2D runtime
or hosting target changes.
