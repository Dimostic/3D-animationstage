# Pose correction strength (local)

Open **Editing Panels > Grip & Pose Studio > Pose correction strength**.
This controls the existing manual pose-correction layer on the chosen character.
It does not change action-clip, speech, grip-adjustment or foot-plant strength.
Imported GLB skeletons are not supported by the native pose editor.

## Adjust a character

Use **Overall strength** from 0 to 100%. Expand **Body-part strength** for Head &
neck, Body/spine, Left/Right arm & hand and Left/Right leg & foot. Fingers follow
their arm and toes follow their leg. Disabling **Enable saved pose corrections**
temporarily mutes the layer while retaining its original angles and settings.

Choose **Preview layer settings** to see the result without changing the saved
project. Sliders and the enable checkbox update an active preview immediately.
**Apply layer settings** saves it; **Cancel layer preview**, Escape, closing the
panel or switching characters restores saved settings. Reset layer controls
restores enabled/100% controls; Apply saves the reset. Keys remain intact.
Undo/Redo applies to saved changes. Locked characters and parent groups are
protected. Apply or cancel before playing or exporting. Independent new-window
preview always uses saved project settings, not an unapplied layer preview.

## Fade a particular pose

Select a gold diamond in the character's **Pose keys** timeline lane. For a grouped
body contact, first enable **View & Range > Show contact pose keys (advanced)**.
Strength edits retain the key's ownership; use the Body contacts bar for timing. In Clip
Properties, change **Key strength (%)** and choose **Save pose changes**. Time
and strength save together. A 0% key retains its angles but contributes a neutral
correction; the last key holds. Existing keys without a strength use 100%.

For a gentle change, keep a corrected pose at 100%, copy that key to a later
playhead time, then set the copied key to 0%. The shared quaternion sampler
smoothly blends the weighted snapshots, taking the shortest rotation path.
This scales corrections toward the underlying generated animation, not toward
a character's bind/T-pose. Old neutral keys still work. Muted keys/layers are grey;
the key tooltip shows its percentage. Key timing, copying, deletion and Undo
retain the saved strength. Copying a whole pose key includes its strength;
copying individual joint fields copies angles only. A destination character
retains its own overall and body-part settings.

At a key, effective influence is key strength × overall strength × body-part
strength. For example, 50% × 80% × 50% gives a 20% correction on that body part.
Between keys, weighted orientations interpolate; avoid treating Euler numbers
as independently scaled channels. Strengths are artistic controls, not forces.

## Edit without losing the original pose

Edit Character Pose and hand/foot target editing show the full original joint
correction while editing. They bypass the saved strengths so a muted pose can
still be refined. Saving preserves that key's strength; playback then applies
the character settings. Pose presets continue storing joint angles only.

Foot plants run after weighted corrections and keep their own enable/timing
controls. Muting a leg correction therefore does not release a planted foot.
Pose-edit drafts temporarily release plants as before; disable a plant if it
should not constrain a saved leg correction. This update does not add a stack
of arbitrary animation layers, automatic balance or physics.

Introduced in native format v22, the layer stores optional `poseLayer` on characters and `strength` on
pose keys. Existing v1-v21 projects open at their previous full strength. Older
apps reject newer formats: current saves use v27 (including sampled pose interpolation, model clips and
expanded limb correction storage). Keep an old copy for a site not yet updated.
No deployment is implied by local implementation.

Verification: build, then `node scripts/smoke/native3d.mjs --pose-layers-only`.
Checks measured bone rotations at 0/50/100%, per-part masks, raw editing, key
weighting/retiming/copying, validation, draft isolation/cleanup, locking,
Apply/Undo, active foot plants, reverse seeking, save/reopen, movie sampling,
and group/custom-prop portability on both native characters.


Release cancellation fix, 24 December 2026: closing Grip & Pose Studio now clears
transient previews synchronously, before its window is hidden. This covers Escape,
the window Close button, Close Tools and Reset Layout. Browser details-toggle
notifications can be delayed; they are no longer the only cleanup trigger.
Saved corrections and project history remain unchanged. The regression asserts
immediate cleanup in the same close event for both rigs, including joint drafts.
