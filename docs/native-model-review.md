# Inspect an imported GLB (local)

Import a self-contained, uncompressed GLB, select it in the Scene list, then open
**Inspect imported model** in the Inspector. The review runs when this panel is
opened; selecting a model with the panel collapsed does not scan every vertex.
Use its **Float** button to move/resize the review beside the stage; **Dock**
returns it to the Inspector. Nested sections remain independently scrollable.

The summary shows mesh, triangle, material, texture, bone and skinned-mesh counts.
World-axis bounds describe the current pose with model and parent transforms.
They include hidden mesh parts, rather than only the pixels visible on stage.
Pause and choose a frame, then **Refresh review** after changing animation,
scale or parenting. The reviewed time remains visible until the next refresh.

**Show skeleton on stage** draws the imported bone hierarchy over the model.
It follows embedded animation. Closing the panel, selecting another object or
loading a project turns it off and disposes its resources. Camera view, PNG,
movie and GLB exports exclude this editor overlay. **Show model on stage** frames
the selected model using the existing editor navigation.

Expand **Skeleton** to search bones and their parents. Duplicate names remain
separate indexed bones in the report. The on-screen table shows up to 100 matching
bones at a time. **Embedded animation clips** lists each clip's source duration
and track count. To choose playback, use the model's existing **Animation clip**
setting and **Apply Changes**. Inspection does not select a different clip.

**Morph channels and mesh parts** lists the loaded parts and named morph channels.
The screen lists are bounded; **Export model report** contains the full hierarchy,
mesh/morph lists, clip information, reviewed frame, bounds and summary in JSON.
It exports the last review, not an unreviewed later pose or the model itself.

![Actual app: model review using an original two-bone example rig](../assets/studio3d/tutorials/pictures/model-review.png)

Triangle/vertex totals include instances, hidden parts and loaded LOD levels.
Geometry-array storage is an approximation excluding texture images, renderer
buffers and other runtime memory. These measurements do not establish device
frame rates or headset readiness. No new physics or VR session support is added.

An imported skeleton or morph list does **not** enable native Amaka/Tunde actions,
body-contact presets, manual native-joint editing or automatic lip sync. Bone-role
mapping and source-rest review are available in Character Setup. Basic calibrated Idle/Walk/Wave retargeting is available separately through
Character Setup. Arbitrary rest-pose conversion and viseme mapping remain future work.
This review is a foundation for assessing additional realistic/stylised character
assets before promising compatibility. It changes no rig, skin weights, mesh,
animation. The current project schema is v27; see [retargeting](native-retargeting.md).

Run `npm run test:model-review`. The original fixture contains one skinned
triangle, two bones, one named morph and one animation. Checks cover parent-scaled
bounds, bone search, animated overlay, report download, scene isolation,
PNG/movie/GLB exclusion and resource cleanup on selection/close/project loading.

For explicit role mapping and rest/joint checks, use
[Set up imported character](native-character-setup.md). Mapping does not enable native presets.
