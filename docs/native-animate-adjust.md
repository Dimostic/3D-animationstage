# Animate & Adjust

Local implementation, 24 December 2026. Select an object or native character,
then **Inspector > Animate & Adjust...**, or **Editing Panels > Animate & Adjust**.
The window uses the existing drag, resize, dock, collapse and maximize controls.
Moving or resizing the owning tool window retains the draft preview.

1. Search and choose a movement, travel/chair sequence, activity, saved pose sequence or an imported
   model's embedded clip. Choosing an animation tries it on the main stage;
   Preview on stage retries with the current settings.
2. Expand Adjust to set Start and Duration. Relevant controls appear for distance,
   axis, angle, scale, object/hand, or saved-pose strength. Start after existing
   animation helps avoid a track conflict. Advanced options include explicit
   replacement for action/transform presets and scene extension.
3. Expand Inspect to scrub or step at 30 fps. For native characters, preview the
   current draft, then expand Review movement quality for sampled advisory flags.
   Click a flag to inspect that frame. The quality review is not an anatomy,
   skin-clearance, balance or continuous collision certification.
4. Apply adds the same planned draft as ordinary editable timeline clips/keys.
   One project Undo removes the complete application, including a supplied kit
   prop. Save project file downloads the portable project; Apply alone does not
   write a project file.

The state labels distinguish Unsaved draft, Preview only, Applied and Project
file downloaded. Stop, close, selection/scene changes, export and normal playback
restore preview time and remove temporary props. Previews share the existing
renderer and do not add project nodes, history or asset records.

Existing specialist tools remain available. Saved sequence drafts can be handed
to Pose Sequence with their adjusted timing/strength for per-joint refinement and
scene-only foot holds before Apply. Refine applied character joints opens Grip &
Pose Studio at the applied start. Travel to Point and Walk to Chair & Sit are now available in the same chooser.
Travel supports stage destination picking, all six existing gaits, suggested
walking duration, checked detours and a temporary route with waypoint markers.
Chair sequences expose walking duration separately from turning, Sit and optional
Stand. Apply creates linked travel keys and normal chair timing in one Undo.
Edit applied waypoints opens the existing detailed path inspector.

Guided walking stays at the authored starting floor height and supports upright,
uniformly scaled static parent groups. Body contacts, active foot holds, captured
poses requiring idle and hand/object ownership protect their intervals. A route
that remains blocked is refused. Checks use body-clearance rectangles and furniture
at arrival, rather than continuous collision prediction; review moving furniture.
Custom contact fitting still uses its dedicated inspector. Procedural actions keep authored amplitude; the strength
control is shown for saved pose sequences only. Imported models use their own
embedded clips, without implying native humanoid IK or gestures.

Implementation: `animate-plan.mjs` composes the existing preset, pose-sequence,
activity-kit and model-routine planners. `animate-travel.mjs` adds guided travel
using the existing chair and furniture-route planners; `animate-movement-ui.mjs`
provides floor picking, conditional target controls and disposable route guides. Activity contact checks run before either
preview or Apply. `stage-preview-resources.mjs` stages/disposes added props without
another renderer; the preview cleanup hook runs before source-frame restoration.
No saved format or 2D source port is introduced.

Validation: `npm run test:animate-adjust` covers planner immutability, timing and
weighted poses, contextual choices, strict conflicts, locks, frame inspection,
quality review, detailed-editor handoff, temporary props, atomic Apply/Undo/Redo,
embedded model clips, project download states and renderer reuse. Guided travel
checks cover both rigs, detours, floor height/facing, blocked targets, transformed
groups, stage picking and Escape, seat contact and optional Stand, path-editor
handoff, precise duration, Apply/Undo/Redo and guide cleanup. Existing pose
sequence, preset and tool-window checks cover shared integration. After building,
run `node scripts/smoke/native3d.mjs --animate-adjust-integration-only` for that
broader check, including tutorial links and pictures.
