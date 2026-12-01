# Full-body and everyday character presets

Select Amaka or Tunde and open **Editing Panels → Animation Presets**. Search a
name or choose Fitness, Body & Waist, Resting, Everyday actions or Social
gestures. Choose Start and Duration, Preview in a new window, then Apply Preset.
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
the established grip tools. Handshake and clap are gestures, with no automatic
two-character hand matching or physical hand collision. For a paired handshake,
position two characters facing each other and fit their hands manually.

Speech still drives the mouth from the original visemes. Optional speech body
motion now uses a smoothed 360 ms energy window, slower/shallower arm beats, and
entry/exit blending even for trimmed recordings. Authored gestures progressively
take priority over automatic arm/head motion. Gaze also blends at gesture edges.
No frame-history filter is used, so reverse scrubbing and exports agree.

Validation: `npm.cmd run build`, then
`node scripts/smoke/native3d.mjs --body-actions-only`, `--gestures-only` and
`--speech-only`. Coverage includes both rigs/outfits, actual floor contact,
seated-leg preservation, flight/waist/knee motion, neutral recovery, speech-arm
continuity and gesture priority, UI/Undo, portable files and movie samples.

Pinned source intent and native implementation are documented in
[2D porting notes](2d-handover.md). No 2D project files were changed.
