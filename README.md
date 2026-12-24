# Animation Stage 3D

**Scene Check (local):** open **Scene > Check Scene...** to inspect resource counts,
find the largest items and run a short silent stage sample on this computer.
Download a report to compare views/devices, or try Draft quality and restore it.
Scene objects and keys stay unchanged. See [measurements and limits](docs/native-scene-check.md).

**Animate & Adjust (local):** select a character or object and open **Inspector >
Animate & Adjust...** for Choose, Preview, Adjust, Inspect and Apply in one movable
window. Supports presets, activity kits, saved pose sequences and imported model
clips. Travel to Point and Walk to Chair & Sit now share the same preview/Apply
workflow, with stage destination picking, route markers and separate Sit/Stand timing.
Preview uses the stage without editing the saved scene; Apply creates
ordinary editable timeline tracks with Undo. See [controls and limits](docs/native-animate-adjust.md).

**Pose sequences (local):** select a native character and open **Inspector >
Build pose sequence...**. Arrange saved joint corrections with Move/Hold timing,
reorder/duplicate/reverse, repeat, choose a return, preview, then Apply as editable
pose keys. Save recipes in the project or share `.stage3dposes` files. This first
increment appends new sequences after existing pose keys and protects contact ownership; it
does not automatically balance the character. Capture from an animation now
samples supported visible joint rotations for reuse on an idle character; root
travel, body lift/tilt, face and contact ownership remain separate.
Reopen the latest intact applied sequence to refine joint angles/timing and Save
changes. Live stage preview adds scrubbing and frame steps before Apply; manual
key edits are protected from rebuilding.
Visual pose-strip cards now show actual stage pictures, support click/keyboard
inspection and drag ordering. Step editing tools add draft Undo/Redo and 1–5
editable in-betweens, with preserved timing/holds and sampled linear transitions.
Refresh pictures after editing; smooth moves are approximated when split.
**Foot holds** now lets you capture, inspect, retime, recapture or disable foot
anchors in the same draft. Apply saves poses and foot edits together; Cancel
discards them. Holds keep independent scene timing and are not included in pose
recipe exports.
Expand **Review movement quality** for timed advisory flags and click-to-inspect
frames/joints. Review samples joint speed, possible foot sliding and reported
contact misses; it does not certify anatomy, skin clearance or balance.
See [the workflow and limits](docs/native-pose-sequences.md).
Run `npm run test:pose-sequence`.

**3D creation phase 1 (local, 24 December):** use **Scene > Build 3D Shape...**
for soft boxes, rings, revolved profiles and outline extrusion; select the result
and choose **Edit 3D construction...** to refine it. **Characters & Animals...**
adds searchable resources, source/clothing metadata and a licensed animated Fox
sample alongside the existing human pilots. **Model animation clips > Build
animation sequence...** compiles repeated supplied clips into editable timeline
bars. See [controls and limits](docs/3d-creation-phase1.md),
[the latest 2D review and phased plan](docs/2d-parity-2026-12-24.md), and run
`npm run test:creation`. The animation classroom is deferred; realistic African
character packs, video mocap, AI, physics and VR remain future phases.

**Imported-character animation (local):** **Inspector > Set up imported character
> 3. Check & save > Use basic animations** adds calibrated Idle, in-place Walk
and Wave to a Model animation timeline lane. Preview first, then explicitly Apply;
original sources/profiles, Undo and animated GLB downloads are retained. Other
native presets, body contacts and lip sync are not enabled on arbitrary rigs.
See [retargeting and boundaries](docs/native-retargeting.md).
Run `npm run test:retarget`.

**Production Studio (local):** open **Scene > Production Studio...** for editable 3D
scene packs/diagrams, scene collections, coordinated cues, movement transfer,
searchable saved assets, language soundtracks, short movie proofs and key
reduction. Add clickable 3D objects/practice questions and export self-contained
HTML or SCORM 1.2 lessons. See [controls and file formats](docs/native-production-studio.md),
the [reviewed 2D port inventory and remaining requirements](docs/2d-parity-2026-12.md),
and run `npm run test:production`. No new changes are deployed automatically.

**Model package import:** **Import 3D Model** accepts self-contained GLB,
embedded glTF, glTF folders/ZIPs, and OBJ/MTL static props with packaged textures. Preparation produces
an embedded GLB; preview it, adjust scale/placement, then explicitly **Add to Scene**.
You can also download the prepared GLB. See [model import](docs/native-model-import.md).
OBJ includes an optional Z-up correction; check units and material approximations in preview.
Run `npm run test:model-import` and `npm run test:obj-import`. FBX/USD/Blender conversion remains future work.

**Imported model review (local):** Select a GLB model and open **Inspect imported
model** in the Inspector for dimensions, geometry/skeleton counts, bone search,
clips, morphs, a skeleton overlay and an exportable report. This supports asset
assessment; use Character Setup for bone-role mapping. Retargeting is a separate Character Setup workflow. See
[model review](docs/native-model-review.md). Run `npm run test:model-review`.

**Reusable correction files (local):** Grip & Pose Studio now offers search,
**Export preset file** and **Import preset file** under **Reusable corrections**.
Share custom grips/poses between projects, then preview and explicitly apply them.
See [correction files](docs/native-correction-files.md). Run
`npm run test:correction-files` for the import/export workflow checks.

**Body contact timeline clips (local):** Applied reach/hold/return movements now
appear as one **Body contacts** bar. Move, stretch or delete it to keep pose and
body-position keys together. Clip Properties offers **Edit nearest pose key**
and **Ungroup and keep keys**; generated diamonds stay hidden unless requested.
Expand **Reach, hold and return timing** in Clip Properties to edit each phase
separately, then **Save contact timing**. Start/Contact/Release/Finish buttons
inspect the saved frames. Run `npm run test:contact-clips` for the grouped editing checks.

**Body contact overhaul (local):** Grip & Pose Studio adds 20 hand targets
(head/face, torso, waist, knees and ankles), plus reachable sole/toe contacts
on the opposite leg. Preview a pose or a timed reach-hold-return, then Apply.
Natural contact chooses an appropriate hand surface. Guided reaches keep the elbow
on the intended side, fit actual palm/finger surfaces and check saved interpolation.
Unsafe reaches are refused. High reaches share shoulder/collar movement and upper-arm
twist; low hand reaches
can lower/bend the body with supported feet. Low reaches save both pose and
body-position keys. See [body contacts](docs/native-body-contacts.md) and the
[detailed movement audit](docs/body-contact-audit.md). Run `npm run test:body-contacts`
for the catalogue workflow and dense critical-motion checks.

**Natural hand/foot targeting (local):** Move a hand or foot now uses elbow/knee
hinges, automatic wrist alignment, stable bend direction and a lightweight torso
clearance guard. Expand **Natural limb movement** for elbow/knee direction and
optional hand orientation. **Move hand to same-side ear** prepares a reach; Save
pose key keeps it. See [pose editing](docs/native-pose-studio.md).

**Pose correction strength (local):** Grip & Pose Studio adds overall and body-part
strength controls, an enable/mute switch and isolated Preview/Apply/Cancel.
Each Pose keys diamond also has a Key strength percentage in Clip Properties,
so corrections can fade without losing their original joint angles.
Foot plants keep their own priority. See [pose layer controls](docs/native-pose-layers.md).
Local saves now use v27 for model animation clips, source profiles and optional learning/language metadata; v1-v26 projects remain readable.
Older live versions cannot open v27 files until explicitly updated.

**Foot planting:** Grip & Pose Studio now offers **Keep feet planted**
for left/right/both feet, timed holds, soft blending, enable/disable and deletion.
Edit its Foot plants timeline bar to move or resize a hold. Anchors follow the
parent group; unreachable movement reports a warning without stretching bones.
See [foot planting](docs/native-foot-plants.md). Foot planting was introduced in format v21; current format and compatibility
notes are above.

**Manual animation refinement:** Grip & Pose Studio now includes
**Edit Character Pose > Move a hand or foot** with draggable world-axis targets.
Save the resulting pose key, then retime, copy or delete its diamond in the
character's **Pose keys** timeline lane. Double-click a diamond to edit its pose.
See [pose editing](docs/native-pose-studio.md) and the
[current capability checklist and development gates](docs/development-roadmap.md).
Run `npm run test:animation-quality` for the focused animation benchmark.
After `npm run build` and `npm start`, open the native workspace at
http://127.0.0.1:8783/assets/studio3d/index.html.

**Hand gestures:** fourteen timed presets add thumbs up/down (left, right or
both hands), prayer, hands on head, peace/V signs, raised fists and salutes.
Select a character, open **Animation Presets > Hand gestures**, click to preview,
then set Start/Duration and Apply Preset. See
[character gestures](docs/native-character-gestures.md#hand-sign-presets).

**Expanded activities and conversation:** twelve Simple Activity Kits now include
bag holding/carrying and bottle-to-drink/explain/think sequences, with left/right
choice and visible steps. Explanation and automatic talking use asymmetric
phrase gestures with softer fingers and clear holds. See
[activity kits](docs/native-activity-kits.md) and
[conversation gestures](docs/native-character-gestures.md).

**Speech-timed gestures:** automatic talking follows detected sound accents and
pauses, with smaller strokes for faster delivery. In Speech & Captions, choose
**Lip sync & gentle gestures > Gesture rhythm & emphasis** to mark an exact word
at the playhead, then Apply Speech. Custom marks use original audio seconds and
survive clip moves, trims and project saves. This is acoustic rhythm estimation,
not word recognition or semantic gesture generation.

Speech gesture controls now offer single, alternating and paired arms, side/front/
partly extended returns, and forward/return/speed sliders. Find them in the same
**Gesture rhythm & emphasis** section and Apply Speech to save. Default mouth
strength is **0.4**; individual character settings remain adjustable.

**Speech pauses & gesture placement:** Generate Speech can insert timed pauses
at the text cursor. Gesture controls include pause rest/hold, position and height
sliders, and an alternating chest-level preset. Hands stay gently open throughout active gestures by default. Optional closure
is restricted to settled rests beside the thigh. See [speech pauses](docs/speech-pauses.md).

**Preset previews and pose refinement:** click ordinary animation cards to try
an unsaved animation on the main stage, then use Apply Preset to keep it.
Stop/Escape restores the scene. Travel deletion restores the start position;
body-target poses, clapping, Nod with gaze and automatic speech arms are refined.
See [animation presets](docs/native-animation-presets.md).

**Full-body & everyday presets** adds 41 character actions, including squats,
jumps, waist bows/twists, kicks, lunges, kneeling, floor sitting, lying/sleeping,
thinking, phone calls and social gestures. Speech arm motion is smoothed
independently of lip sync and blends with authored gestures. Open **Editing
Panels → Animation Presets**. See [body actions](docs/native-body-actions.md).

**Align with Camera** above the stage matches the working perspective to the
camera at the playhead. Orbit, pan or zoom freely afterward; click again to
restore alignment. Saved camera animation is unchanged.

A local narrated camera walkthrough adds a 5-minute recording of the actual UI,
12 selectable chapters, visible clicks, captions, transcript, replay/speed controls
and an optional pause between chapters. Open
`assets/studio3d/tutorials/camera-video.html` through the local server.

The refreshed **Tutorials** library covers workspace/navigation, building scenes,
characters and activity kits, grip/pose editing and mirroring, timeline/keys,
camera animation, advanced contact, speech/captions and export. It includes a
searchable lesson index, 75 actual app screenshots with highlighted controls,
enlargeable step pictures, diagrams, an interactive mirroring example and the
existing camera practice scene, without audio. Open **Tutorials** in the app.

**42 native character gestures** adds communication, presentation,
pointing, listening, head movements and upper-body reactions in **Animation
Presets**, with editable character timeline bars. See
[character gestures](docs/native-character-gestures.md).

**Grip & Pose Studio** adds fitted bottle/bag fingers, live hand/finger
corrections, automatic field activation, copy/paste and left/right mirroring,
joint rotation rings, additive pose keys and reusable project
presets. Open **Editing Panels > Grip & Pose Studio**. See
[manual grip and pose editing](docs/native-pose-studio.md).

**Simple Activity Kits** offers prepared bag, chair, box and bottle
activities without contact-tag setup. Custom fitting remains advanced. See
[using simple activities](docs/native-activity-kits.md).

**Contact & Transfer** adds real surface/body tags, checked pickup/place,
wearing, insertion, handover, hand switching and coordinated movement presets,
plus tagged bottle/cap/glasses/pen/earpiece/bag/ball resources. See
[contact and transfer guide](docs/native-contact-transfer.md).

**flexible workspace** adds Timeline placement (bottom/left/right/floating),
Float/Dock for Scene, Inspector and contextual sections, draggable app dialogs
and menus, and resizing from every edge/corner. See
[arranging the workspace](docs/flexible-workspace.md).

**Object Interactions** adds hold/carry, push/pull, stationary hand contact
and timed release, integrated with Animation Presets. See
[supported interactions](docs/native-object-interactions.md).

**Editing Panels > Animation Presets** adds a shared searchable library for
character actions, travel/chair setup and editable object motion, with isolated
draft preview and Undo. See [animation presets](docs/native-animation-presets.md).

**Walk to Chair & Sit** automatically routes around solid furniture, leaves room
in front of the destination chair, and saves editable approach waypoints. It guides chair-facing turns and linked
Sit/Seated/Stand timing. Protected playback names blocking objects. See
[chair contact](docs/chair-contact.md).

The local timeline now starts compact. Camera Studio, Camera Presets & Shots,
Animation Tools, Speech & Captions and Clip Properties open in separate movable,
resizable windows with left/right placement, minimize/maximize and collapse.
See [tool windows and compact timeline](docs/native-tool-windows.md).

Camera Studio also includes a collapsed **Camera review & project checklist**: joins/gaps,
draft Start matching, sampled subject framing and saved/draft comparison.

**Camera Studio** adds Start/Finish composition, a live camera monitor,
aspect-aware preview, frame stepping, shot scrubbing and storyboard pictures.
**Tutorials** opens visual camera/timeline lessons and a safe practice scene
without audio. See [Camera Studio](docs/native-camera-studio.md).

**Animation Tools** now adds a native Dope Sheet, transform Graph Editor,
selected-object Ghost Poses / Onion Skin and time-labelled Motion Trails.
See [animation tools](docs/native-animation-tools.md) for workflows and limits.

The local native timeline now has transport/frame steps, looping, In/Out preview
ranges, visible clip-edit/clipboard/repeat/history buttons, zoom-to-fit, edge
snapping and track collapse/filtering adapted from the pinned 2D timeline.
See [timeline toolbar controls](docs/native-timeline-toolbar.md).

Private staging is at https://preview.3d.animationstage.com/; use
`npm.cmd run deploy:preview` for explicitly requested preview milestone releases.
Production deployments remain separate. Both deploy commands run checks, commit
outstanding non-ignored changes on `main`, and push to the dedicated 3D repository
before uploading. A failed check, commit or push stops deployment. See [staging operations](docs/staging.md).

The native 3D overhaul foundation is available at
http://127.0.0.1:8783/assets/studio3d/index.html (after build/start), or through
**3D Studio → Open Native 3D Workspace** in the existing editor. It provides a
shared 3D world, hierarchy, transform tools, objects, models, camera/lighting,
keyframes, portable `.stage3d` saving and quality settings. The existing editor
stays available during migration. Native chair
contact and timed document holding are now available locally in the inspector:
select a character to link a chair, or select a document to choose a character
and hand. **Speech & Captions** now imports recordings, links speakers, edits
caption timing and plays a voiced native conversation example, all locally.
**Hold / Attach Object** offers **Palm Support**, **Edge Hold**, **Preview Grip**
and **Attach to Grip** for papers, props and imported models. Choose snap or
keep placement. **Grip Placement → Adjust Grip in Viewport** supports dragging,
rotation and an **Extended** range; paper presets use measured hand clearance.
**Generate Speech** creates an embedded recording with installed Windows voices,
lip sync and optional captions. Start/restart `npm start` for the local voice
endpoint; no cloud key is required. See [speech generation](docs/native-speech.md).
**Animation & Camera Timeline** now sequences character actions, speech/caption
tracks and captured camera shots locally. Add at the playhead; drag blocks to
move them and drag their edges to change length. Use **Camera View** to preview
cuts. See [timeline controls](docs/native-timeline.md).
**Draw** opens native freehand, line, arrow, rectangle, ellipse and polyline tools.
Choose a 3D plane, then draw in the stage; select a drawing for styling and point
editing. Selected objects and characters also have a **Cast shadow** switch.
See [native drawing controls and limits](docs/native-drawing.md).
**Travel Path & Speed** adds editable waypoints, speed easing and smoother
turning to travel actions. Camera clips now have speed presets too. See
[travel paths and easing](docs/native-paths.md). These additions are local only.
**Show/Hide Travel Path** and **Frame Travel Path** reveal the selected route
without point-edit mode. **Direction & Camera View** adds per-leg body headings
and front/side/back follow-camera views. See [travel views](docs/native-travel-views.md).
These view additions are local only.
Local timing edits now offer **Extend scene to fit** and preserve rejected input
with an inline reason. The camera timeline has guided face/full-body/scene framing.
See [timing and camera walkthrough](docs/native-timing-camera.md).
The local camera-shot workflow now has explicit **Start/End**, **Save Shot to
Timeline**, a **Saved camera shots** list and sequential multi-shot entry. See
[camera shot workflow](docs/native-shot-workflow.md).
Local timeline editing adds a right-click clip menu, preserved-motion splitting,
explicit **Save Camera Changes**, move/hold duration and an adjustable 3D camera
focus-frame guide. See [timeline and camera editing](docs/native-clip-tools.md).
New projects use format v17; native v1-v16 projects upgrade on open.
**Export → Movie** now creates local MP4/WebM video with sound, burned captions,
camera/range controls and cancellable frame-by-frame rendering. See
[movie export](docs/native-movie-export.md) and
[implementation and migration gates](docs/native-3d-workspace.md).

**Navigate** on the stage now offers **Orbit / Pan / Zoom**, **Home**, **Frame**
and Front/Back/Left/Right/Top perspective views. Pan mode uses left-drag, so a
right mouse button is optional. Navigation remains available in Expand Stage.
Select an object and open **Materials & Textures** or **Align & Snap** in the
Inspector for surface presets, embedded images, floor placement and alignment.
Choose increments under **Snap settings** beside the toolbar Snap checkbox.
See [navigation, materials and placement](docs/native-editing-tools.md).
**Place Beside / Against** positions objects or free characters beside a target
with adjustable spacing; blocked editor moves show the obstacle name and contact
bounds. Move drags also slide along blocked faces while Prevent Overlap is enabled.
See [placement controls](docs/native-surface-placement.md).
**Surface Placement** now offers actual-surface placement, optional **Surface Snap**
and **Prevent Overlap** controls, and **Rest on Surface** links for moving tables
and platforms. See [surface placement](docs/native-surface-placement.md).
**Solid Object** now includes characters, always/timed/action-linked solidity,
selected protected parts and playback response controls. **Prevent Overlap** is
saved with the scene. See [solid protection](docs/native-solidity.md).
**Shape Dimensions** in the Inspector now edits boxes, floors, spheres and
cylinders/cones in metres. Transform Scale and animation keys stay separate;
see [shape dimensions](docs/native-shape-dimensions.md).
**Create Group…** in the Scene panel groups chosen objects without moving them;
**Ungroup** preserves placement and speech where transforms can be represented.
See [group organisation](docs/native-grouping.md).
**Prop Library…** adds editable 3D bookcases, sofas, beds, plants, lecterns and
benches, with size, colour, placement and rendered previews. See the
[prop library](docs/native-prop-library.md).
**Custom Props → Save Selected Group… / Import Custom Prop…** now transfers
your own reusable groups as portable `.stage3dprop` files, with embedded assets,
animation and speech. See [custom props](docs/native-custom-props.md).
Select a group and use **Duplicate Group** to reuse nested objects, animation,
internal contacts and character speech. See [group copying](docs/native-group-copy.md).

The **Workspace** bar independently shows/hides Scene, Inspector, Timeline,
Tools and Project menus. **Expand Stage** temporarily hides them for a large
stage; **Restore Workspace** or Escape returns to your previous layout.
**Full Screen** uses the whole display and **Reset Layout** restores defaults.
Inspector sections expand/collapse too. Hover or focus a control for brief help.
Panel preferences stay in this browser and do not alter saved scenes.
Drag the gripped edges between Scene/Inspector and the stage to change panel
widths, or the edge above Timeline to change its height. On narrow screens,
drag the bottom edges of the stacked side panels. Focus an edge and use arrow
keys (Shift for larger steps); double-click it to reset its size. Panels,
expanded sections and dialogs scroll when their contents overflow. Dialogs
can also be resized from the bottom-right corner. Reset Layout clears saved sizes.

Open Animation Stage 3D.code-workspace, or this folder alone. This is an independent local studio, not a branch or worktree of Animation Stage 2D.

    npm ci
    npm run build
    npm start

Open http://127.0.0.1:8783 and select **3D Studio** in the top bar. The panel offers **Add 3D Character**, **Edit Selected Character** and **Open Teacher & Colleague Example**. Opening the example replaces the project after confirmation; save your work first. Use the File menu to open or save .animstage projects. Import speech audio locally; hosted TTS, login and cloud storage are not configured. Browser autosaves on another site/port do not transfer automatically. Use a copy of an exported project for migration.

The shared editor shell still contains legacy menus and supporting JavaScript. This is a compatibility starting point, not a finished 3D-only user interface. The 2D character artwork catalogues and the production PHP backend are not installed here.

Character development uses the [teacher-and-colleague reference scene](examples/teacher-colleague/README.md) and [capability audit / adapted brief](docs/character-development.md). **Edit Selected Character** includes a bone-attached document under **Held prop**, **Chair contact** for placed characters, and **Gaze target** for camera, document or another scene character. Chairs have fixed floor position, facing, height, seat alignment and sole correction. Look/Release gaze actions blend the chosen target on the timeline. General furniture/cloth collisions remain incomplete; see [chair contact](docs/chair-contact.md), [gaze targets](docs/gaze-targets.md) and the [pilot rig contract](docs/3d-rig-contract.md).

Use **Go > Open 2D Studio** to open https://animationstage.com/ in another tab.
Use **File > Studio Exchange / Send to 2D** to review every scene and download
a separate `.animstage` handoff copy plus a compatibility report. Load the copy
in the destination studio. Files from 2D or an unidentified studio are reviewed
before opening; accepting opens a copy without retaining a writable source-file
handle. Unsupported object types and unknown 3D presets are blocked before the
current project changes. The exchange does not convert 3D characters to 2D.

Configuration lives in `js/studio-config.js`. Hosted speech, AI proxy, feedback,
credits and billing are disabled. The built-in command engine, uploaded audio,
local lip sync and manual/imported captions remain available. See
[the exchange and shared-service design](docs/studio-integration.md) and
[production preparation](docs/production-setup.md) for the remaining integration.
On Windows PowerShell, use `npm.cmd` if execution policy blocks `npm.ps1`.

    npm test
    node scripts/smoke/realistic-3d-library.mjs --dist --encode
    npm run reference -- js/activity-kits.js

Build output is dist/. The local server serves only editor assets plus the preview shell and known 3D asset aliases. The dedicated private beta is hosted at https://3d.animationstage.com/ on VPS 2.25.19.84. It uses its own access password, not a 2D login.

`npm run deploy` builds, tests, packages and uploads only to the dedicated 3D VPS using the `stage3d` account and `~/.ssh/animationstage3d_ed25519`. It verifies checksums, activates an immutable release, runs live acceptance tests and rolls back on failure. Live tests retrieve the beta password over the dedicated root SSH connection into memory. HTTPS, private access, daily local backups, health checks and rollback are configured; see [operations and access instructions](docs/production-setup.md). The dedicated source repository is https://github.com/Dimostic/3D-animationstage.git. Off-server backups of VPS configuration and secrets are still to be configured. Leave the original 2D site and existing mixed projects intact.

New [authoring controls](docs/native-authoring.md) add transform copy/paste, clone,
edit locks, facing guides, Walk to Point, multi-object alignment/spacing, control
search, configurable help, caption style/pacing, gentler mouths, camera motion and
independent new-window preview. These changes are local until explicitly deployed.

[Camera guides, recovery and travel](docs/native-recovery-travel.md) add a visible
camera/live angles, Scene-list context menu and object recovery, stage collapse,
and explicit gait-to-point clips with linked timing and clone-safe replacement.
