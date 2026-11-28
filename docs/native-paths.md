# Travel paths and easing

Local milestone. Add a character Travel action using **Travel to Point**, then
select the character and open **Inspector > Travel Path & Speed**.

- Choose the travel action if the character has several routes.
- Choose Constant speed, Gentle start, Gentle stop, or Gentle start and stop.
  Apply Path Settings saves these controls. Existing travel keeps its original
  behaviour until edited. Face direction is recommended for newly edited paths.
- Insert Waypoint After adds a midpoint after the selected point. Select it and
  type its world X/Y/Z, or choose Edit Path on Stage and drag its orange handle.
  Start and destination are editable; intermediate waypoints can be deleted.
- A selected handle turns green and shows its label on stage. The waypoint
  selector follows stage clicks. Dragging keeps that point on a horizontal plane;
  use numeric Y to change elevation. Scroll zooms; Escape or Finish Path Editing
  exits. Delete/Backspace deletes a selected intermediate point while editing.
- Face direction of travel aligns the body with the route. Turn smoothing blends
  the direction around corners; 0 is a sharp turn, up to 2 seconds gives broader
  turns. Route geometry remains straight segments; no spline or obstacle planner
  is included. Repeated points / vertical-only sections keep the authored facing
  where a horizontal direction cannot be determined.

Paths use distance along all segments, so constant speed does not slow down on
short segments or speed up on long ones. Gentle start/stop changes distance over
time, and the gait phase follows the same eased progress. The distance is measured
in the character parent's coordinate system. A uniformly scaled parent preserves
constant world speed; a nonuniform or animated parent can alter world speed.
Collision and linked chair/hand constraints still take priority over authored
travel. The displayed line is a route guide, not a guaranteed collision-free path.

The gait, start, duration, endpoints, waypoints and speed settings belong to one
action clip. Moving or resizing its timeline block retimes the entire route and
its linked endpoint keys. Changing a destination keeps intermediate points.
During an edited route, its position and automatic facing are controlled by the
path; edit waypoints instead of translating the character mid-route. Scale keys
and other scene tracks remain available. Routes support 32 intermediate points.

Camera shots already support movement. Select a camera clip in **Animation &
Camera Timeline**, choose **Move camera during shot**, then choose **Camera speed**
and apply. The same four presets control position, target and field of view.
Cut shots ignore easing. Existing smooth shots retain their previous smoothstep
motion; gaps retain the existing scene-camera behaviour.

Save .stage3d for editable routes. Preview-window playback and movie/PNG/static
GLB sampling use the shared native runtime. GLB remains a baked snapshot, not an
editable travel timeline. Undo/Redo, copying and custom props preserve path data.
Format v14 stores these additions; v1-v13 native projects upgrade on open. Older
app versions cannot open v14. VR sessions, game logic, spline editing and custom
Bezier easing curves remain future work.

Validation: build then run `node scripts/smoke/native3d.mjs --paths-only`.
The regression covers distance-based traversal, easing and corner-facing,
reverse seeks, timeline retiming, validation, v13 upgrade, camera sampling,
numeric and pointer waypoint edits, Undo/Redo, save/reopen and movie sampling.

The local v15 extension adds passive numbered route guides, whole-route framing,
per-leg fixed body headings and front/side/back follow-camera views. See
[travel views and direction](native-travel-views.md) for controls, priority rules
and limitations. Natural forward walking plus a follow-camera view is recommended
when the desired difference is what the audience sees.

## Upright travel rotation

Route-facing characters stay upright in parent-local space while travelling, including fixed per-leg headings. Upright XYZ Euler representations are normalized for transform interpolation so equivalent turns cannot interpolate through a sideways or upside-down pose. This also repairs playback of existing saved keys without rewriting the project. Deliberately tilted transform keys remain supported outside route-controlled facing; parent-group tilt is preserved. Path editing and retiming write upright endpoint headings.

Regression coverage in `scripts/smoke/native3d-travel-rotation.mjs` runs with the path checks locally and during hosted acceptance. It covers the reported alternate-Euler waypoint walk, post-walk return, reverse seeking, non-mutating sampling, retiming, deliberate object tilt and movie frames.

## Protected path playback

Prevent Overlap preserves horizontal movement when feet contact the floor. Protected playback sweeps through the authored waypoint corners (including eased and split source routes), rather than drawing a straight collision chord from the initial key to the current frame. Contact removes motion into a solid face while permitting movement along it. A route that enters furniture can still be blocked or slide along it; automatic route planning and stopping the gait on contact are not implemented. Author a clear approach to a linked chair. Existing keys remain unchanged.

The protected-travel regression runs with obstacle-sliding checks in local and hosted acceptance, covering floor contact for both rigs, a clear route around a wall, split corners, reverse seeks and movie samples.

## Editing duration in Travel to Point

Select the character, open Selection Tools > Travel to Point, and choose the action under Existing travel timing. Duration shows that action's saved length. Change it and click Apply Travel Duration or the main Apply Changes button. This uses the timeline retiming operation: linked movement keys move with the action; waypoints, destination, gait and route settings are preserved. Extend scene duration to fit controls whether the scene can grow. Conflicting actions or transform keys reject the edit with inline feedback and preserve the entered duration. Undo/Redo restores both action timing and keys.

Add Travel to Point remains a separate creation operation at the playhead, using the new destination and gait fields. Newly created travel is selected for subsequent duration edits. Duration suggestions for an existing action use its entire waypoint route and saved gait. Regression coverage in native3d-travel-duration.mjs runs with the timing/camera suite locally and during hosted acceptance.

## Quick waypoint editing

With the travel path visible in the editor, single-click a numbered point to select it and display its coordinates. Double-click the point to enable dragging immediately. A green editing badge identifies the active point. Quick mode finishes after two seconds without interaction and restores ordinary camera navigation. The timer never interrupts a pointer-held drag or focused coordinate entry; activity restarts the idle interval. A completed drag saves with Undo, and keeps quick mode active for another idle interval. Escape or clicking elsewhere finishes editing.

For longer work, Edit Path on Stage enables persistent editing until Finish or Escape. Hidden routes and playback do not accept quick activation; existing lock and contact restrictions also apply. Tests in native3d-waypoint-quick-edit.mjs run with the path suite locally and in hosted acceptance, covering grouped coordinates, passive selection, timeout, a drag longer than two seconds, Undo, Escape and persistent mode.
