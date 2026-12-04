# Full-body and everyday character presets

Select Amaka or Tunde and open **Editing Panels → Animation Presets**. Search a
name or choose Fitness, Body & Waist, Resting, Everyday actions or Social
gestures. Click a preset to try it on stage without adding it. Choose Start and Duration,
then Apply Preset when ready; a separate preview window remains available.
Each result is an ordinary named character action bar. Timing, repeat, split,
delete, Undo, project saving, preview and movie export use the existing tools.

The 41 additions complement the 42 communication/head/arm gestures:

| Category | Added actions |
| --- | --- |
| Fitness | Squat/rise, squat hold, jump/land, star jump, jumping jacks, left/right kick, left/right lunge, left/right side stretch, gentle knee-and-waist dance |
| Body & waist | Waist bow, deep bow, forward bend, left/right waist twist |
| Resting | Kneel, floor sit, lie on back/front, sleep on side/back |
| Everyday actions | Think left/right, phone at left/right ear, raise hand towards either ear, hands on own shoulders, hands on hips, folded arms, read, drink left/right, eat, write left/right |
| Social gestures | Left/right handshake gesture, clap gesture |

These are timed movement templates, including an entry, middle movement/hold and
return to neutral. Resting actions bend the knees before reclining and reverse
the transition to rise. Increase Duration to hold longer. They preserve the scene
node's authored transform: move/rotate the character to choose where the action
happens. Jumps have a deliberate airborne phase; other body poses measure the
posed skin/shoes against the character's local floor. This is kinematic posing,
not physics, obstacle avoidance or automatic support on arbitrary beds/chairs.
Place the character's base at the intended surface height and inspect clearance.

Unlink a chair before using a full-body preset. Everyday upper-body actions can
be used on linked seated characters. Existing travel and guided contact clips
own their intervals and cannot be silently replaced. Held hands retain their
ownership. Use Grip & Pose Studio for joint/finger corrections at chosen frames.

Phone, reading, drinking, eating and writing presets animate the character;
they do not create or attach props. Attach the chosen object separately using
the established grip tools. Compatible held hands now move during these use-object
actions without changing their grips. A completed single-hand Hold/Carry bottle
kit can be followed by Drink on the same hand: start Drink at or after the kit's
end. Active transfer/interaction clips keep ownership until they finish.

Drinking/eating aim at measured lip bones, thinking at the chin, and phone/hip
poses use each rig's proportions. Empty-hand eating uses pinching fingertips.
Attached drinking uses the object's top/rim, not its palm or centre. A custom
contact tag whose ID/name includes Mouth, Rim or Opening overrides the default
top-centre contact point. Grip orientation and prop dimensions still need to
match the intended object; these templates do not open bottle caps or fit any
arbitrary prop automatically. Handshake and clap are gestures, with no automatic
two-character hand matching or physical hand collision. For a paired handshake,
position two characters facing each other and fit their hands manually.

Body-target poses use profile-specific elbow directions and a forward clearance
arc when approaching the chin, ears, shoulders or opposite arm. Wrist rotation
stays bounded; phone poses point the fingers up, folded arms use separate depths,
and clapping brings the measured palmar points together. Kneeling keeps the toe
support depth anchored during lowering/rising instead of sliding the shoes back.
These remain kinematic templates; review unusual body proportions and custom props.

Speech still drives the mouth from the original visemes. Optional speech body
motion uses a broad activity window plus a separate narrow accent detector.
Free arms use shoulder/elbow FK arcs with nearly straight wrists and separate
finger poses. Strokes follow speech accents and pauses rather than a fixed
cycle; faster delivery uses smaller, more compact beats. Custom emphasis marks
can target particular spoken words. Entry/exit blends also apply to trimmed
recordings, with held-hand protection. Authored gestures progressively
take priority over automatic arm/head motion. Gaze also blends at gesture edges.
No frame-history filter is used, so reverse scrubbing and exports agree.

Validation: `npm.cmd run build`, then
`node scripts/smoke/native3d.mjs --body-actions-only`, `--gestures-only` and
`--speech-only`. Coverage includes both rigs/outfits, actual floor contact,
seated-leg preservation, flight/waist/knee motion, neutral recovery, speech-arm
continuity and gesture priority, UI/Undo, portable files and movie samples.

`--preset-usability-only` checks deletion/Undo, unsaved on-stage previews, Stop/
Escape/export restoration, visible Nod with camera gaze, measured clap contact,
kneeling toe support and forearm/wrist probes against posed body/clothing skin.

`--preset-quality-only` additionally audits all 83 presets in standing/seated
and both-outfit cases, actual hand-feature target distances, arm continuity,
left/right attached drink rims and use after a completed bottle activity kit.

Pinned source intent and native implementation are documented in
[2D porting notes](2d-handover.md). No 2D project files were changed.


Automatic conversational speech now uses grouped preparation/stroke/hold/relaxation
phases with unequal hand timing and soft finger shapes; see
[conversational phrasing](native-character-gestures.md#conversational-phrasing).
Simple drinking kits prepare an open bottle and tip it toward the lips. The
bottle-to-mouth check samples the completed drinking hold, while approach and
return remain intentionally blended movements.
