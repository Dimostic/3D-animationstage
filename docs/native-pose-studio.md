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
panel or its timeline lane; Undo restores it. See the direct timeline controls below.

The editor provides joint rotations and local hand/foot reach editing. It does
not provide whole-body balance, persistent ground locking or collision-safe pose authoring. A manual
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

## Move a hand or foot directly (local)

In **Edit Character Pose**, expand **Move a hand or foot**, select Left/Right hand
or foot and click **Move limb at playhead**. Drag the world-axis arrows, or enter
Target X/Y/Z in metres. Hands target their current palm grip point; feet target
the ankle joint. Character and ancestor scale must be uniform.

The arm now uses an anatomical elbow hinge (5-145 degrees flexion), with forearm twist
separate from the elbow. By default, the hand follows the forearm instead of
holding an awkward starting world orientation. The actual palm surface is targeted rather than the prop-support frame. The
palm endpoint is solved directly, including its offset from the wrist. Bounded
wrist flex can resolve close face/ear reaches without forcing extra shoulder
rotation. Very close, unreachable targets
are guided around the shoulder's minimum reach rather than flipping the arm.
Small target drags retain a bounded, continuous shoulder/elbow turn.

Expand **Natural limb movement** to adjust **Elbow / knee direction**. For a hand,
**Keep hand orientation (within wrist limits)** optionally retains its starting
world orientation, with bounded wrist movement (about 65 degrees) and forearm twist.
The automatic alignment default is recommended for reaching the face. Knees use
a forward-bending hinge, with maximum 145 degrees flexion, while feet retain their
starting orientation. Timed foot plants keep their separate existing solver.

**Move hand to same-side ear** sets a near-ear palm target for the chosen hand.
This positions the limb; it does not shape the fingers into a phone or grasp,
wrap the palm around the head, or create a persistent head attachment. Use the
joint/finger tools for a particular hand shape and inspect from several angles.

A lightweight torso envelope from the posed native body/outfit rejects blocked
reaches and retains the previous safe pose. The visible target gap explains
when the body or reach limit prevents placement. Move the target outward/front
of the body before bringing it closer. This approximate authoring guard is not
full skin/cloth collision, head/finger collision, whole-scene physics or an
animation path planner. It checks the edited pose, not every interpolated frame.

Click **Save pose key at playhead** to keep the result. This bakes additive joint
rotations into the existing portable pose key, rather than creating a persistent
IK target. Subsequent movement can move the limb away from that world position.
Timed ankle/foot holds are now available under Keep feet planted; see [foot plants](native-foot-plants.md). Automatic whole-body balance remains future work. The
arrows do not infer a grip shape or prevent skin/garment intersections.

Switching the Joint field returns to rotation rings while keeping the preview's
corrections. Switching limbs keeps unsaved joint corrections so both arms can be posed
together. Switching to grip mode or moving the playhead discards an unsaved
preview; save first. Cancel restores the saved animation. Unreachable previews
never stretch bones or save automatically. Existing saved pose keys retain their original angles; the improved solver is
used when making a new reach edit. Local files save as v26 (limb corrections
can exceed the former +/-90-degree storage bound); v1-v25 files remain readable. Keep an
older copy for sites that have not yet been updated.

## Pose keys on the main timeline (local)

Characters with saved corrections show a **Pose keys** lane of gold diamonds.
Click to select and seek; double-click to open that pose in Grip & Pose Studio.
Drag to retime (0.1 s, Alt: 0.01 s), or use arrow keys (Shift: 1 s). Escape cancels
an active drag. Clip Properties offers exact Time, Edit pose on stage, Copy pose,
Paste pose at playhead, Add neutral at playhead and Delete pose key. The toolbar
Copy/Paste uses the same clipboard. Choose another character to paste a correction
there. Existing keys are protected from accidental overwriting.

Keys are points in time, so Split, duration trimming and end-to-end repetition do
not apply. Neutral keys contain no joint correction and return to the underlying
generated animation. The first correction starts at its key, the last holds and
intermediate keys blend smoothly. Locked characters and locked parent groups
cannot be edited. Undo/Redo, save/reopen, reverse seeks and movie export share the
same pose sampler. Joint curves are not yet in the transform Graph Editor.

Regression: `node scripts/smoke/native3d.mjs --pose-authoring-only` after build.
It checks actual hand/foot positions on both rigs under rotated/scaled parenting,
finite bounded unreachable results, viewport handles, isolated drafts, timeline
retiming/conflicts, copy/paste, locking, deletion/Undo, edit-on-stage, reverse
seeking, project roundtrip and movie-frame consistency.

The [editable practice scene](../assets/studio3d/tutorials/pose-practice.stage3d)
contains Amaka/Tunde with neutral keys and a hand correction. Save your current
work, open the downloaded file, select the 2-second diamond and try retiming,
direct hand/foot edits, copying to Tunde and returning to neutral at 4 seconds.

## Pose correction strength (local)

The **Pose correction strength** section now controls the overall layer and six
body regions, with enable/mute, Preview/Apply/Cancel and Reset. Each pose diamond's
Clip Properties also has **Key strength (%)**. These scale the saved correction
without deleting its joint angles. Joint/target editing shows the original
full-strength correction; playback uses saved strengths. Foot plants remain
independent and run afterward. See [the layer workflow](native-pose-layers.md)
for fading, copy behaviour and v22 compatibility.


Manual-reach regression: after build, run
`node scripts/smoke/native3d.mjs --manual-reach-only`. This checks both rigs,
both outfits/arms, transformed parenting, an ear-reaching drag trajectory,
elbow hinge/continuity, fixed lengths, untouched unrelated joints/fingers,
independent deformed-torso skin probes, blocked-target recovery and saved poses.
The pole-direction approach follows standard [IK/pole target practice](https://docs.blender.org/manual/en/dev/animation/constraints/tracking/ik_solver.html).


## Body contact presets and shoulder support (local)

See [body contact presets](native-body-contacts.md) for the target catalogue,
contact surfaces and timed reach/hold/return. Manual high reaches now use
clavicle and shoulder-girdle elevation plus distributed upper-arm roll. These
joints are also directly editable and follow the arm's layer-strength mask.
Format v24 adds their portable corrections; recreate older distorted keys to
use the improved solver.

### Grouped contact movements (local)

Applied body-contact movements have one **Body contacts** bar. Its move, resize
and Delete controls keep pose and supporting body-position keys together. Use
**Edit nearest pose key** in Clip Properties for joint changes. Generated diamonds
stay hidden until **View & Range > Show contact pose keys (advanced)** is enabled;
their strength and joint values remain editable, but independent timing and
deletion require **Ungroup and keep keys**. Earlier independent keys are unchanged.
See [body contact editing](native-body-contacts.md#edit-one-linked-clip).

Expand **Reach, hold and return timing** in the saved contact's Clip Properties
to edit durations independently. **Save contact timing** applies the phase fields
and Start together; changing Length scales all three. Saved phase inspection
buttons seek to Start/Contact/Release/Finish. See the linked body-contact workflow
for zero-hold protection and advanced limits.

## Reuse corrections across projects (local)

**Reusable corrections** has a search field and `.stage3dpreset` export/import.
Import adds a named library entry with Undo, preserving existing entries and the
character's saved animation. Preview it, then Apply grip or Save pose key.
See [correction files](native-correction-files.md) for the workflow and rig limits.
