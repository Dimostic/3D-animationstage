# Grip & Pose Studio

Open **Timeline → Editing Panels → Grip & Pose Studio**. The window can be
dragged, resized, collapsed and placed on either side. Simple Activity Kits also
has an **Adjust a saved grip / pose** shortcut.

## Correct a grip

1. Pause playback. Choose the character and its saved single-hand contact.
2. Click any hand position / rotation field, or **Adjust this grip**. Fields now
   activate the matching preview automatically; the status names the active mode.
   Starting a grip preview seeks to the middle of the contact. Switching modes
   cancels the current unapplied preview, so save wanted edits first.
3. Use **Show contact / zoom to hand** to inspect the actual hand mesh. Orbit
   around the object to check the far side as well.
4. Drag the position arrows or enter hand contact-axis offsets (centimetres).
   Use the rotation fields for hand orientation. Expand **Individual finger
   joints** for thumb/index/middle/ring/little base, middle and tip bend changes.
5. **Apply grip to this contact** saves the correction. **Cancel / finish
   editing**, Escape or closing the window discards an unapplied preview.

Hand position is limited to ±10 cm per axis, orientation to ±90°, and finger
corrections to ±60°. Fitted finger flex is clamped to 0–95°. The thumb's bend can
be adjusted, but independent thumb opposition/spread controls are future work.
The object keeps its authored path; the hand is fitted to it. Large corrections
may exceed arm reach or introduce contact problems: inspect the entire motion.
Two-hand, receiving-hand and foot correction are not yet exposed in this editor.
Existing paper **Grip Placement** remains separate and unchanged.

Bottle and bag cylinder fitting now measures the palm independently of curled
fingers, then fits finger closure around the actual cylinder after arm IK. This
is bounded geometric fitting, not friction or force simulation. Arbitrary model
shapes still need their authored contact points and manual review.

## Edit a character pose

Choose **Edit Character Pose** and a joint, then click a rotation field or
**Edit joint at playhead**. Rotate
the local-axis rings on stage or enter X/Y/Z angle corrections. Selecting another
joint keeps the other unsaved joint changes in the same preview. The gold marker
identifies the selected joint. Rotations are additive to the action/contact pose,
limited to ±90° per axis; no bone positions or lengths are changed.

Click **Save pose key at playhead**. Keys store complete correction snapshots,
blend using shortest-path quaternion interpolation and smooth timing, and remain
editable in the saved-key list. Missing joints mean neutral correction. Before
the first key no correction applies; the last key holds. To limit a change, save
neutral keys before and after it. Previous/Next frame steps by 1/30 second and
discards unsaved changes; save the key before stepping. Delete a key in this
panel; Undo restores it. Pose keys do not yet have their own timeline lane.

This first pose editor provides joint rotation, not drag-to-target whole-body
IK, automatic balance, ground locking or collision-safe pose authoring. A manual
arm correction can intentionally move a hand away from a contact. Gaze does not
overwrite manually corrected head/neck joints. Attached props follow corrected
hand frames, while guided contact props retain their authored path.

For objects, continue using the stage Move/Rotate/Scale tools, transform keys,
Graph Editor, Dope Sheet and frame stepping. This panel does not replace them.

## Reuse and portability

During a grip or pose preview, expand **Reusable corrections**, name it, and save
a preset. Saving a preset stores the correction for reuse; it does not apply it
to the current contact or create a pose key. Select a saved preset and click
**Preview preset**, then Apply grip / Save pose key. Names must be unique within
their type. These are saved corrections, not machine learning. They target the
native Amaka/Tunde rig; custom imported skeletons are not editable here.

Project format 20 stores `gripAdjustment` on a contact, `poseKeys` on a character,
and `gripPresets` / `posePresets` on the project. Earlier native formats upgrade
without adding corrections. Saved corrections run through the shared runtime in
the editor, independent preview and movie frames. Playback/export requires
applying or cancelling the active Studio preview first. Saving/reopening a scene
does not store an unapplied preview. Undo/Redo covers applied changes.

Coverage: `node scripts/smoke/native3d.mjs --pose-studio-only` after build checks
preview isolation/cancellation, applying grips, portable presets, neutral/pose
keys, interpolation, reverse seeking, nonaccumulation, save/reopen, movie frames,
key deletion/Undo and window cleanup. Cylinder quality checks cover both rigs.

## Copy and symmetry

Each position, rotation and finger-joint row has **Copy** and **Paste**. This is
an editor clipboard; it does not replace your system clipboard. Paste into a
matching row on another joint, contact or character, then save the preview.

For a left/right joint, **Mirror joint to opposite side** copies the selected
correction to its counterpart and selects that counterpart. **Mirror this whole
side** copies all corrected left/right limb joints on the selected side. The
source remains unchanged. Save the pose key to keep both sides. Mirroring
reflects rotations across the character's centre plane; it is different from
pasting the same X/Y/Z numbers.

**Copy whole grip**, **Paste grip** and **Paste mirrored grip** include hand
position, rotation and all finger corrections. Choose the destination saved
contact first; mirroring does not switch which hand owns an object or relocate
its authored contact tag. Inspect the result on the destination prop.

For prepared communication motions, open **Animation Presets** and choose
Communication, Head & attention, Gestures, Character poses or Reactions. See
[native gestures](native-character-gestures.md).
