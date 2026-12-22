# Imported-character animation milestone (local)

Open **Inspector > Set up imported character**, complete size/facing and bone roles,
then **3. Check & save > Use basic animations**. Test the source rest pose and
small joint rotations first. Both review checks must be ticked before Apply.

1. Expand **Rest pose & joint calibration** if necessary. Forward is inferred
   from the mapped thighs; confirm the face visually. Joint roll corrects the
   mapped shoulder/upper arm/forearm/hand about its own longitudinal axis.
   Changing calibration invalidates the review checks.
2. Choose **Gentle idle**, **Walk cycle**, or **Simple wave**, and a free start/time
   interval. Walk is in place; position keys can move the scene object separately.
3. **Preview movement** opens an independent, fitted model. Press Play, scrub,
   and inspect front, side and back. Preview does not alter the editor or source.
4. Tick the rest and joint review confirmations after checking. Preview uses the
   reviewed fit; tick **Also apply scale/facing and floor placement** below the
   motion controls if you want that placement applied with the animation. This
   needs an unparented model without transform keys/dependent contacts and Prevent
   Overlap off; otherwise the current scene transform is preserved. **Add animation to
   timeline** saves a derived, embedded GLB and a **Model animation** timeline bar.
   The original GLB and its setup are retained. Undo restores the prior asset.
5. Drag the bar or its ends for timing. Right-click offers the normal supported
   clip operations, including split, duplicate and delete. Source ranges preserve
   the sampled motion when split. Removing the last retargeted bar restores the
   source model with embedded autoplay off.
6. **Inspector > Model animation clips** schedules existing named embedded clips,
   including clips already provided by animated animal/prop models. **Download
   animated GLB** exports the current model and embedded clips. Save `.stage3d`
   for scene timing, cameras, speech and source/profile metadata.

The bake samples at 30 fps, preserves source bone lengths, solves bounded leg
chains, and checks ankle height and sampled foot skin against the source rest
floor. Mesh samples are not a collision or whole-body balance certificate. Hair,
clothes, unusual bind poses, twist chains and fingers need visual review. No
facial retargeting, native body-contact IK, all-preset transfer, automatic root
motion matching, animal gait generation or physics is enabled on arbitrary rigs.
Only upright Y-up humanoids with correctly mapped chains are supported here.

Profiles are version 2 when calibration is present; version 1 profiles remain
readable. Profiles still match the exact original GLB/rest skeleton. Project
format is now v27, with model clip/source ranges and optional lesson/language
metadata; v1-v26 projects migrate. Older app versions cannot open v27 projects.

## Validation and fixture provenance

`npm run test:retarget` checks generated 21-bone, CesiumMan and imported Amaka rigs:
all three motions, appending clips, timeline lanes, Undo/Redo, portable saves,
reverse seeking, finite rotations, source restoration, explicit preview/review gates,
clip timing/split/delete, source preservation during unrelated deletion, animated
GLB download and movie frames. Repeated bakes keep roll corrections stable;
scaled/90-degree fitted placement does not change source-axis calibration. The checks establish
bounded supported behaviour, not approval of every rig or motion appearance.

The distinct external test rig is **CesiumMan**, Copyright 2017 Cesium, CC BY 4.0. It is
used only as a benchmark fixture, not an Animation Stage character pack. The logo
retains Cesium's mark terms. See `scripts/fixtures/cesium-man-attribution.md` and
https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CesiumMan.
The 438044-byte GLB is pinned by SHA-256
`b7001eaeea8254bd44773bcd247e78696d94169388fbb2a1800fc69434e777d9`.
