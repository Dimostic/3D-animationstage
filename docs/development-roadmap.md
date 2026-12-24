# Capability checklist and development gates

Reviewed against the native runtime on 24 December 2026. This is the current
planning index. Older milestone documents describe the narrower state at their
original date; their "missing" and "local only" labels are not a release inventory.
Deployment status is independent of implementation: new work remains local until
an explicit deployment request.

## Product contract

Animation Stage 3D is a standalone, approachable 3D companion to Animation Stage
2D. Aim for equivalent creative outcomes, with native depth, cameras, lighting,
rigs and geometry. Share portable assets and documented exchange where possible;
do not copy every 2D menu or promise lossless project conversion.

Normal workflow: **Add > Place > Animate > Adjust > Preview > Export**. Show simple
presets first, contextual editing next and advanced fitting only on request.
Manual corrections, reversible previews and Undo are core features. Keep the
editor separate from the scene player, retain metre/Y-up scenes and record asset
provenance. This roadmap does not authorize deployment or paid asset purchases.

## Workflow parity checklist

Reference baseline: explicitly reviewed 2D commit
`9f4cbf8bddeac2ef1385d91758916f6785f74229`, as recorded in
[2D handover](2d-handover.md). This is a workflow checklist, not a claim of complete
parity with the latest 2D repository. See the [latest review and phased creation plan](2d-parity-2026-12-24.md) for implemented adaptations and remaining gates.

| Creative task | Native 3D status | Next acceptance gate |
| --- | --- | --- |
| Compose scenes, group, duplicate, lock, align and recover objects | Implemented; local Scene Check resource inventory, largest-item selection and silent stage timing sample | Four-character inventory regression added; physical integrated-graphics/GPU and target-device performance measurements remain an acceptance gate |
| Draw and refine paths/shapes | Implemented as planar mesh drawing | Keep distinct from volumetric mesh editing |
| Animate object transforms and paths | Implemented; Dope Sheet and Graph Editor | Independent channel timing/tangents remain future work |
| Apply character movements and activity kits | Implemented for Amaka/Tunde | Visually approved motions across standing/seated, outfits and proportions |
| Manually correct joints and grips | Implemented; pose keys, mirroring and corrections | Local hand/foot targeting uses shoulder support, anatomical hinges and skin clearance; body-contact presets and supported low reaches added locally; whole-body balance remains planned |
| Edit pose timing directly | Pose-key timeline lanes, local key strength and Move/Hold/repeat pose sequences with project/portable recipes, intact-take reediting, live frame review, thumbnail cards, sampled in-betweens, animated joint capture on an idle base and timed advisory quality review, plus draft foot holds saved with poses in one Apply | Drag, precise time, copy/paste, neutral return, Delete/Undo and lock checks |
| Speech, lip sync, gestures and captions | Implemented; locally generated/imported audio | Acoustic rhythm is heuristic; semantic word-aligned gestures are not implemented |
| Camera shots, transitions and preview | Implemented | Continue checking stage/new-window/movie agreement |
| Reusable props and scenes | Custom-prop files, IndexedDB library, scene collections and editable native scene packs implemented | Larger reviewed resource packs and asset budgets |
| Multiple character identities and animation reuse | Two native rigs; imported clip timeline/sequences; animated Fox workflow sample; calibrated Idle/Walk/Wave bake and original-source profiles | More real-rig visual review, facial mapping and broader retargeted motion before catalogue expansion |
| Nigerian/African realistic and stylised characters | Pilot assets only | Reviewed varied ages, builds, hair, clothing and professions; licensed, age-appropriate assets |
| Surface placement and collision protection | Implemented authoring guards | These are not gravity, friction, force or soft-body simulation |
| Physics | Planned | Rigid-body drop/stack/roll/push, fixed/animated/simulated modes, timeline baking |
| Modest modelling | Primitive dimensions, materials, grouped construction, imported meshes and editable GLB construction recipes (soft box, ring, revolve, extrusion/convex bevel) | Direct profile handles and component editing with dependency/topology checks |
| Movie and static 3D export | Implemented | Imported/retargeted model GLBs retain embedded clips; whole-scene snapshot does not preserve procedural clips |
| VR | Viewer start saved; no headset sessions | First walkthrough with headset, teleport, controller selection and target-device performance |
| Simple games | Clickable lesson player/rules implemented; no game engine | Player controls, collision/game-state rules and actual device testing |

The current [24 December phased plan](2d-parity-2026-12-24.md) prioritises
creation, character/animal assets, pose authoring and later physics/capture/VR.
**Animation classroom development is deferred.** Existing examples and player
features do not change this priority. The historical milestones below provide
context; follow the newer phase gates for new work.

## Ordered milestones

1. **Animation reliability and manual refinement.** Visible pose-key tracks and
   draggable hand/foot targets are the first delivered increment. Timed parent-space foot planting is now implemented locally with blending and
   reach warnings. Pose-correction layer influence is now implemented locally: overall/body-part
   strength, mute, reversible previews and per-key strength. Grouped body-contact
   clips now keep pose/body-position timing and deletion together, with optional
   ungrouping for advanced edits. Local phase editing now offers independent
   Reach/Hold/Return timing and saved-boundary inspection. Local correction files
   now share individual grips/poses between projects with search, explicit preview
   and Apply. Continue with broader
   contact constraints and unified skeletal key editing. Current targets save bounded joint rotations;
   they are not persistent IK locks and do not automatically balance a body.
2. **Character and asset pipeline.** Standard skeleton roles, per-character rest
   data, retargeting, facial maps, clothing checks and performance budgets. Local imported-model inspection now reports geometry, bones, morphs and clips,
   with a skeleton overlay and an exportable assessment. It does not map roles
   or retarget a rig. Local Character Setup now adds exact-source profiles, editable
   humanoid roles, rest/size/facing review and isolated joint-axis tests. Basic Idle/Walk/Wave retargeting is now baked and checked on generated, CesiumMan
   and imported Amaka rigs; broader native IK/lip sync remains unsupported on imports. Local glTF folder/ZIP import now packs resources into a
   self-contained GLB with preview and explicit Add. OBJ/MTL static prop conversion now shares that review workflow; FBX/USD/Blender conversion
   remain future work. Review one additional distinct rig before multiplying characters. Prepare realistic
   and stylised Nigerian/African packs with cultural and anatomical review, not
   just colour/outfit variants. Children need appropriate assets and movement.
3. **Physics.** Evaluate an isolated rigid-body adapter, choose simple object
   modes and expose weight/friction/bounce progressively. Separate deliberate
   animated contact from simulation; bake results so reverse seeking and movie
   frames agree. Character ragdolls and cloth simulation are later scope.
4. **Practical modelling and scene packs.** Add modest mesh editing and reviewed
   market, home, office and healthcare resources. Preserve simple
   dimensions/materials and library import for users who do not want to model.
5. **Interactive playback.** Add VR walkthrough first, then selection/grabbing
   and approachable rules for optional small games. Reuse the portable world and
   keep editor UI out of runtime scenes. Headset/GPU testing is a release gate.

## Animation quality benchmark

`npm run test:animation-quality` builds once and runs the native pose, body-action,
gesture, contact-quality and activity-kit regressions in one browser. It is also
part of the full native suite through its constituent checks. The tests exercise
the current two rigs, not arbitrary humanoids. Maintain defect-revealing scenes:

| Scenario | Required review |
| --- | --- |
| Walk, turn, stop and sit | Feet/ground, upright turns, furniture route and seat alignment |
| Conversation | Smooth asymmetric arms, rest/return behaviour, speech priority and mouth strength |
| Drink and carry bottle | Palm/finger contact, rim at mouth, shoulder/elbow clearance |
| Bag/chair/box activities | Reach without squatting, stable elbow bend and object clearance |
| Prayer, salute and hands on head | Actual palm/fingertip skin contact, not only helper-anchor proximity |
| Manual limb refinement | Both hands/feet, world transforms, reach bounds, draft/cancel and saved keys |
| Handover and placement | Clear ownership transitions, supported object and explicit contact warnings |

For changes to motion, inspect front, side and three-quarter views as well as
numeric checks. Review standing/seated and clothing variants where applicable.
Saved project, repeated/reverse seek, independent preview and movie frames must
agree. Numeric tests alone do not certify natural movement or cultural accuracy.
