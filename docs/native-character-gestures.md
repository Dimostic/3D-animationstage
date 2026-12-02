# Native character gestures

The library also includes **41 full-body and everyday actions**: legs, waist,
floor resting, phone/thinking and social gestures. See
[full-body presets](native-body-actions.md) for categories, timing and limits.
The original 42 gestures below now use gentler entry/exit and fewer repeated
beats. Automatic speech arm/head motion blends out while an authored gesture
takes priority and returns smoothly at its end.

Select Amaka or Tunde, open **Editing Panels → Animation Presets**, then choose
a category. Set Start and Duration, preview the draft, then Apply. The normal
character timeline shows a named bar: move/resize it, edit timing, copy, repeat,
split or delete using the existing timeline controls. Split clips preserve the
original motion phase. Existing overlapping actions are protected unless you
explicitly choose replacement. Linked interaction actions cannot be replaced
independently of their owning contact.

The 42 additions are grouped as follows:

| Category | Motions |
| --- | --- |
| Communication | Explain right/left/both/alternating; speaking beats; introduce yourself; reassure; decline; weigh options; welcome; request a turn; thank you; invite response; clarify; small greeting; acknowledge/respond; calm down |
| Head & attention | Listen/agree; shake head; look around/left/right/up/down; curious head tilt; small bow of greeting |
| Gestures | Point forward right/left; point sideways right/left; point up right/left; beckon; stop right/left |
| Character poses | Raise both hands; open palms; present right/left |
| Reactions | Celebrate with raised arms; unsure/open palms; surprised/raised palms |

All are timed upper-body actions that ease in and return to neutral. They keep
the root and legs stationary, use real 3D joints, and work with a linked seated
pose. Alternating gestures use consecutive right/left beats. Pose-style entries
hold for the middle of the clip; they are not permanent body transformations.
Extend the clip to hold longer. For custom saved corrections, use Grip & Pose
Studio and its pose keys.

These templates do not create speech, lip sync, facial expressions, held props
or automatic interactions with nearby objects. Head actions temporarily control
head orientation instead of gaze aiming. A hand already reserved by an ordinary
held prop is left alone. Guided Contact & Transfer sequences keep their own
action/hand ownership. Raised arms are not jumping; the small bow is a restrained
head inclination, not a full torso bow. Exact touch, handshakes, clapping and
hand-to-face actions need separate contact fitting and are not new presets here.

Source intent/timing: pinned 2D armature catalog, documented in
[porting notes](2d-handover.md). Runtime, constraints and geometry are native 3D.
Checks: build, then `node scripts/smoke/native3d.mjs --gestures-only`.


## Conversational phrasing

Explain and measured speaking beats use a preparation, two distinct strokes with
short holds, then a slower relaxation. The hands have different heights/depths
and a small timing offset. Alternating explain keeps a ready pose between beats
instead of dropping each arm between every point. Fingers use unequal relaxed
curls, wrists remain bounded, and a small upper-chest turn supports the gesture
without shifting the feet. Palms face mostly laterally for explanation; Open
palms and Weigh options retain their intentional upward-facing poses.

Automatic speech uses the same grouped phrase vocabulary with smoothed audio
energy, alternating the leading hand over longer units. Visemes still drive only
the mouth. It does not infer word meanings, emotions or the stressed word from
text; use an authored gesture bar for a deliberately timed emphasis. Held hands
and explicit gesture clips keep priority. Reverse seeking and movie frames use
the same stateless samples.

Design references: Animation Mentor's [dialogue-hand tutorial](https://www.animationmentor.com/blog/tutorial-how-to-animate-hand-gestures/)
for asymmetric timing, hand shapes and body support; Michael Neff's
[conversational gesture synthesis chapter](https://www.cs.ucdavis.edu/~neff/papers/HandGestureSynthesisForConversationalCharacters_PREPRINT.pdf)
for grouped preparation/stroke/hold/retraction phases. These are native procedural
motions, not a claim of motion-capture or semantic speech generation.
