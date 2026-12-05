# Body contact presets (local)

Open **Editing Panels > Grip & Pose Studio > Body contact presets**. Choose a
native character, a left/right hand or foot, its body target and contact surface.
**Preview pose** is temporary; **Apply pose at playhead** saves an editable pose
key. Cancel, Escape, closing the Studio or changing characters restores the saved
scene. Apply or Cancel before playing/exporting or using another pose tool.

Twenty hand targets cover left/right eye, forehead, scalp, back of head, ears,
nose, mouth, front of neck, central and left/right chest (nipple area), abdomen,
left/right waist, knees and ankles. Targets project onto the visible posed skin,
hair or outfit surface; they are outside the eye and clothing, not inside the
body or a precise medical landmark. **Natural contact (recommended)** chooses a fingertip for eyes, ears, nose, mouth,
neck and ankles, and a palm for other hand targets. Explicit palm, fingertip,
back-of-hand and knuckle choices remain available. Some limb/shape combinations are unreachable: a visible
gap/clearance warning blocks Apply instead of forcing a distorted pose.

Feet offer sole/toe contact points toward the opposite ankle or lower leg.
Opposite-knee contact requires a linked chair and a fully seated playhead frame.
Foot offsets approximate the native shoe dimensions. These are reachable contact
poses, not acrobatic foot-to-face poses, balance simulation or a gait controller.
Disable an existing plant on the moving foot first. Supporting feet remain
unchanged for these foot presets.

## Reviewed reach mechanics

Back-of-head reaches first lift the upper arm beside the shoulder, flex the
elbow, and bring the hand around the side into a clear rear approach. They do
not reach across the chest to get behind the head. Other targets use separate
face, torso and low-reaching guides. Waist targets use the anterolateral waist,
rather than a point behind the hip. Finger direction follows the relevant body
frame; knee/ankle contacts retain a downward world-facing approach while bending.

Broad movement follows guided joint poses with quaternion interpolation. The
overhead route has its own gradual timing and bounded raised-arm interpolation;
it does not reuse the front-chest timing. IK fits
the final contact. Collar/shoulder elevation, elbow flexion, forearm rotation and
wrist orientation have separate jobs; target error cannot justify a distorted
elbow plane. The authored comfort bounds are specific to these native rigs,
not clinical joint measurements. Contact fitting bounds elbow flexion at 145
degrees, wrist rotation at 40 degrees (55 for fingertip placement), and distributes
upper-arm roll through the twist bone. Near-straight elbows are not assigned an
unstable axial-plane angle.

The guard checks sampled actual palm/finger vertices against posed body and
clothing triangles, plus upper-arm/forearm probes. A palm anchor alone is not
sufficient. Hair supplies a nearest contact surface but is not treated as a closed
solid. Default surface clearance is 6 mm at native scale; significant hand penetration above
2 mm or arm-probe penetration above 3 mm blocks application. Closed-body inside
queries use a refitted triangle BVH; this is an authoring guard, not general
physics or a guarantee that every mesh triangle is collision-free.

Saved interpolation is checked between baked keys. Small clearance corrections
may add keys, followed by neighbouring-interval checks. A failed reach is refused
before preview or Apply, with a reason. No forced, distorted fallback pose is
saved. The [audit report](body-contact-audit.md) records evidence and limits.

## Shoulders and lower reaches

High reaches share elevation between the clavicle and shoulder girdle. Humeral
roll is distributed to the upper-arm twist bone, rather than being concentrated
at the shoulder skin/sleeve. A manual target measures the actual palm surface; a small, bounded wrist bend
can resolve a close face/ear reach without forcing extra shoulder rotation.
The elbow retains its hinge and forearm twist remains
separate. The manual hand target uses the same shoulder treatment, and its ear
shortcut now uses facial landmarks instead of the older generic high head socket.
Existing saved poses retain their old joint values; re-edit/recreate a reach to
use the improved solver. This does not replace the native skin weights or add
cloth simulation, arbitrary rig retargeting or anatomical guarantees for every pose.

**Help the body bend for lower targets** adds waist bending and body lowering
for knee/ankle hand contacts, with ankle IK to preserve both supporting feet.
The unused arm relaxes downward when clearance permits. Ankle reaches pre-orient
forearm roll toward the final pose rather than borrowing a talking-pose twist;
a short final IK blend settles contact as the bend finishes. A far-side waist reach
can include a gentle torso turn/lean. Lower reaches require a stationary,
unseated character without transform keys or action clips. A moving/occupied
hand, conflicting foot plant, nonuniform scale or locked actor gives guidance.
Saved pose corrections and the affected body-part strengths must be enabled at
100% so a preview and applied contact agree. Afterwards artistic strength edits
remain possible and can intentionally move the hand away from its target.

## Reach, hold and return

Expand **Reach, hold and return**, set Start, Reach, Hold and Return in seconds,
then choose **Preview movement**. Preview moves through the main stage and
does not add project keys. Cancel/Escape restores the earlier playhead and pose.
**Apply movement** creates sampled pose diamonds in a free interval. Generated
keys use linear quaternion sampling along the already-smoothed reach curve, so
playback does not ease to a stop at every diamond. Retiming and timeline copying
retain that sampling mode; ordinary manual pose keys keep their smooth easing. Existing
pose keys in the interval are protected; choose another time or move them first.
The last snapshot returns to the underlying animation, with a small hand-clearance
correction when the native resting fingers intersect the thigh. Existing key strengths
are sampled into the starting/return snapshots; newly applied keys use 100%.

### Edit one linked clip

New movements appear in the character's **Body contacts** lane. Click the bar
for Clip Properties; change **Start** / **Length** and **Save contact timing**, drag its middle to
move it, or drag either edge to stretch the whole movement. Reach, hold and
return keep their proportions. Phase markers divide the bar; changing Length
changes all three phases, rather than cutting the movement short. Supporting
body-position keys move with the pose keys. Conflicting keys and locked
characters are protected. **Extend scene to fit** permits a longer clip.

Expand **Reach, hold and return timing** to change those durations independently.
The **Length** field updates to their sum. One **Save contact timing** button
applies Start and all three durations; there is no second save step. Editing
Length instead scales the current phases together. A longer Hold keeps the
existing Reach/Return speeds. Review fast movements after shortening a phase.

The **Start**, **Contact**, **Release** and **Finish** buttons pause and seek to
the saved phase boundaries. Their labels show absolute scene seconds. They do
not preview unapplied field edits. After saving, their times and the bar's phase
markers update. Undo restores timing and all linked keys; save/reopen preserves it.

Hold may be zero. Removing a constant hold merges its duplicate snapshots;
adding a hold back repeats the contact snapshot. If an artist has changed poses,
strength or body position during the hold, zero is refused to protect those
changes: use a short positive hold or Ungroup and edit the transition yourself.
A clip missing its generated phase-boundary keys must be recreated or ungrouped
before editing phases. Independent phase timing uses the existing v26 format.

![Actual app: independent phase timing](../assets/studio3d/tutorials/pictures/body-contact-phase-timing.png)

Right-click the bar and choose **Delete whole body contact**, or use the Delete
button in Clip Properties. Undo restores every linked key. To refine a joint,
place the playhead near the required frame and choose **Edit nearest pose key**.
This opens the nearest saved snapshot in Grip & Pose Studio; save the correction
there. Generated pose diamonds are hidden by default to keep the timeline clear.
**View & Range > Show contact pose keys (advanced)** reveals them for selection
and strength editing. Their individual timing and deletion stay locked together.

**Ungroup and keep keys** releases that protection without changing playback.
It is reversible with Undo. After ungrouping, timing, copying and deletion are
independent; edit both pose and body-position tracks together for a low reach.
Split, duplicate and repeat are unavailable while grouped. A whole-character
clone retains its own contact clips.

![Actual app: linked contact bar and Clip Properties](../assets/studio3d/tutorials/pictures/body-contact-timeline.png)

Existing v25 and earlier movement keys are preserved as independent keys;
there is no automatic grouping based on guessed ownership. A static lower pose
also saves a separate body-position key, preserving the prior position until
just before that pose. Review the whole movement after any manual changes.

Contacts are baked against the character's current animation. Changing the
underlying movement, dimensions or outfit later can change contact; regenerate
or manually refine the pose. Body guards are authoring checks rather than
continuous whole-scene collision or physics. Review intermediate frames and
neighbouring props. Scene furniture avoidance/balance is separate.

## Portability and checks

Local format **v26** adds contact clip ownership and timing; v25 introduced
sampled pose interpolation and v24 added editable clavicle/shoulder-girdle
corrections. Older v1–v25 files open; older apps cannot open v26 saves. Retain an older project copy
for a live site that has not been updated. New work is not deployed automatically.

After `npm run build`, run:

```
npm run test:contact-clips
node scripts/smoke/native3d.mjs --body-contacts-only
node scripts/smoke/native3d.mjs --manual-reach-only
```

The contact-clip regression checks actual rendered high/low reaches on both native
rigs before and after grouped retiming and reopening. It also covers drag resizing,
keyboard moves, advanced key visibility, joint/strength ownership, grouped deletion,
Undo, ungrouped playback, conflict refusal and inherited locks.

Coverage exercises both native rigs/outfits, the 20 hand targets (with matching-side
limbs), refusal of unsafe combinations, sole/toe lower contacts, transformed
parenting, bounded shoulder motion, supported lower reaches,
preview isolation/Cancel, timed key application, conflict protection, Undo,
save/reopen and reverse/movie agreement. Manual reaches additionally check
joint continuity, hinge behaviour and independently sampled deformed torso skin.

Existing saved contact keys retain their old motion. Save a copy, remove the old
contact interval's pose keys (and its body-position keys for a low reach), then
recreate the contact to use this overhaul. Editing the underlying animation,
outfit or these keys afterwards requires a fresh visual review.

The explicit pole direction follows standard
[IK/pole-target practice](https://docs.blender.org/manual/en/5.0/animation/constraints/tracking/ik_solver.html).
The native rig uses separate twist bones to spread roll, consistent with
[split-bone IK rigging](https://docs.blender.org/manual/en/5.0/animation/armatures/posing/bone_constraints/inverse_kinematics/introduction.html).

Separate shoulder/roll bones follow Autodesk's [HumanIK structure guidance](https://help.autodesk.com/cloudhelp/2026/ENU/Maya-CharacterAnimation/files/GUID-5DEFC6E5-033C-45D5-9A0E-224E7A35131B.htm).
The staged joint-space reach and endpoint fitting are an application-specific
use of [IK/FK blending](https://help.autodesk.com/cloudhelp/2022/ENU/Maya-CharacterAnimation/files/GUID-D5AB39F5-4677-4C5A-8A4B-BFD31BA00D6C.htm),
with explicit [joint limits](https://help.autodesk.com/cloudhelp/2022/ENU/Maya-CharacterAnimation/files/GUID-5A8BB621-96E0-4CE8-9792-085EC8F07164.htm).
These references inform the design; Animation Stage does not implement HumanIK.
