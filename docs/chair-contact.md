# Contact chair: first furniture constraint

Each character can own one 3D chair at a fixed stage floor point. The chair and
its character render in the same depth pass, replacing the reference scene's
illustrative rectangles. Models, gait curves and existing projects are preserved.

## Use

1. Place Amaka or Tunde and open **3D Appearance and Actions**.
2. Choose the saved Sit action. Under **Chair contact**, choose **Contact chair**
   or click **Place chair behind this action** to use its standing point/facing.
3. Adjust **Chair floor X/Y**, **Chair facing** and **Chair height**, then use
   **Apply Appearance**. Previewing fields does not change the saved chair.
4. Use the existing Sit and Stand actions. Sit aligns the body with the seat and
   corrects the shoes to the same ground plane. Stand releases contact; the chair
   stays in place. None removes the chair.

Coordinates are stage pixels, independent of the current walking frame. Moving
the chair repositions a fully seated actor without modifying its stored route,
speech or captions. Large position/facing edits require adjusting the approach
and turn before Sit; the builder warns about that mismatch. Automatic approach
steps are not generated. Height is bounded to 90–110% of the measured lower leg
and sole offset. A chair is edited through its owning character.

## Contact contract

`realistic3D.chair = none | standard`; `chairX`, `chairY`, `chairYaw` and
`chairHeight` persist in appearance. Old projects default to none.
`chairPlacement` projects a chair behind the standing footprints using the pilot's
leg dimensions and the existing ground projection. During Sit/Stand, sampled
garment regions at both hips blend toward the seat. The existing leg IK aims
the ankles; deformed tread vertices provide the final sole correction. Default
Tunde's footprints remain fixed through the transition. Amaka's knees and shoes
draw together smoothly while sitting, with shoe-mesh clearance, then return
while standing. The knee direction is solved separately from the ankle target
to avoid spreading the thighs. Skirt topology, skinning weights and textures
are unchanged. Backwards seeks recompute poses deterministically.

A bounded dimension cache and a single solved-pose cache avoid repeated mesh
work for an unchanged seated pose. Chair resources are disposed on LRU eviction.
The offscreen projection expands to include the fixed chair during an approach;
texture dimensions remain capped at 2048. Actors without chairs keep their
original pose/rendering behavior, except Amaka's standalone Sit also uses the
closed-leg posture. Zero-size/nonpositive-scale actors cannot
provide a valid chair placement.

## Verification

Run `npm run test:chairs` (`npm.cmd` on Windows). The 228 contact cases cover both
actors/outfits, three builds, eight views, three heights and reverse Sit/Stand
seeks. Tests check sampled clothing contact, deformed sole height, fixed Tunde
footprints, reversible Amaka foot repositioning, a stationary chair during actor movement, moved-chair binding,
save/reopen, non-mutating field preview, Apply Appearance, popup lifecycle and
MP4 video/audio. `sampleChairContact` and `sampleWalkPose` expose the measurements.

Evidence is under `examples/teacher-colleague/evidence/chair-*`.
`chair-before.png`/`.mp4` retain the old proxy scene; `chair-after` uses real chairs
with the same voices, arrival, captions and document. `reference.animstage` is
updated. The face/gait/library suite and authenticated live checks are required
before deployment.

## Limits and next phase

This is an owned chair/character constraint, not a general furniture catalogue or
rigid-body world. Different actors and stage props still follow object ordering
across separate render passes. The hip contact is a sampled garment region,
not full cloth collision. Arbitrary meshes, armrests, tabletops, obstacles,
reach/pickup collisions and automatic approach steps are not implemented.
Use the placement button and review edited approaches.

Named gaze targets (chosen scene character, document, camera) are now available;
see [gaze-targets.md](gaze-targets.md). Retain these chair/document contact
regressions while extending timed target switching and general prop interaction.

## Guided Walk to Chair & Sit

Native chairs can keep their **Link to Surface** connection to a floor or native
support while a character uses them. Preview samples the actual supported chair
position at the chosen arrival time. Supported furniture is evaluated before
Sit/Seated/Stand, so the seated character follows an upright moving support
without a one-frame lag. The link is preserved through Create, Undo and saving.
The same applies to supported furniture groups containing a chair, without
characters inside the supported group.

Surface-linked chairs still cannot have their own transform keys or hand
attachments, and chair contact must stay upright. Animate the support to move a
linked chair. If you change the support motion after creating the walk, preview
and recreate the approach as needed; its travel endpoint is authored at creation.

Select a character and expand **Walk to Chair & Sit** in its inspector. Choose a Chair object, gait, walk start and arrival time. Set Sit duration and an optional Stand time (blank stays seated). Approach settings control the short turn before Sit, distance in front of the chair, and Stand duration. Optional world-space waypoint rows guide the approach around furniture.

**Preview approach & check route** draws a green route and a gold final-facing arrow without changing the project. Conservative body bounds flag current solid furniture along each route segment, including when Prevent Overlap is off. The check uses current obstacle positions; it does not plan a route or guarantee moving-obstacle clearance. Adjust the waypoints, clearance or furniture, or explicitly acknowledge a flagged approach when intentional. Preview guides stay out of scene exports and clear on editing, playback, selection/project changes or Clear Preview.

**Create Walk & Sit** adds one linked travel action, a short turn interval, chair Sit/Seated timing and optional Stand. One Undo restores the previous project. Existing chair ownership, locks, transform keys and timing conflicts are checked; replacing an existing chair link and overlapping walking animation requires the labelled checkbox. A character already seated at the chosen start must first stand, or the sequence must start before the existing Sit. No furniture is moved and collision protection is not enabled automatically.

During protected playback, **Movement blocked/limited by [object]** names a solid that limits horizontal travel. **Show blocker** stops playback and frames that object. Floor-height correction alone does not trigger this warning. Walking cycles are not automatically paused when blocked.

Regression coverage in `scripts/smoke/native3d-chair-sequence.mjs` runs with timing/camera checks locally and during hosted acceptance. It covers non-mutating previews, linked bars, turn/facing, actual chair contact, reverse sampling, Undo/Redo, grouped/rotated placement, occupied/locked chairs, timing validation, obstacle warnings and the live blocker message.
