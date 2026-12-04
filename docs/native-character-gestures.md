# Native character gestures

## Hand sign presets

Select Amaka or Tunde, open **Editing Panels > Animation Presets**, and choose
**Hand gestures** in Category. Click a card to preview on stage without changing
the project, set Start/Duration, then Apply Preset. The named timeline bar uses
the existing timing, copy, split, delete and Undo controls. These are explicit
animation clips and can be timed alongside a recording.

| Preset | Variants |
| --- | --- |
| Thumbs up / thumbs down | Right, left, both hands |
| Prayer: palms together | Both hands at chest level |
| Hands on top of head | Both palms cupping the upper crown, curved fingers |
| Peace / V sign | Right or left hand |
| Raised fist | Right or left hand |
| Salute | Right or left; fingertips at outer brow, palm down |

All fourteen ease into a hold and return to the prior neutral posture. Extend
Duration for a longer gesture. They work standing or with a linked seated pose,
without changing leg positions. Free both hands for the paired gestures; a hand
reserved by a held prop keeps its grip. Preview custom scales, poses or nearby
props before exporting. The gestures do not simulate force or physical contact
with another character. Existing speech hand settings remain separate.

The native rig uses explicit thumb/finger shapes, aligned flat palms, measured
head placement and fitted arm endpoints. A smooth joint-space approach avoids
IK branch flips during entry/exit. Validation measures thumb direction, palm
gap/orientation, head placement, body clearance, bounded joints, 60fps continuity,
neutral recovery and reverse seeks on both rigs, standing/seated; it also checks
catalog preview, Apply and Undo. Run `npm run build`, then
`node scripts/smoke/native3d.mjs --hand-signs-only`.

Prayer and head contact use the actual central palm skin rather than the generic
prop-support envelope. Prayer brings those surfaces together; the head pose fits
the palms around upper-crown surface points with curved fingers. Salute aligns
the index/middle fingertips with the brow and keeps the wrist outside the face.
Its temporary fingertip target does not move the public grip away from the palm.
Checks independently sample deformed palm skin for prayer/head proximity and
measure fingertip-to-brow distance, alongside the existing motion checks.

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
instead of dropping each arm between every point. Hands stay gently open during the complete forward and return stroke; wrists remain bounded, and a small upper-chest turn supports the gesture
without shifting the feet. Palms face mostly laterally for explanation; Open
palms and Weigh options retain their intentional upward-facing poses.

Automatic speech uses the same arm vocabulary, timed to detected voiced phrases
and prominent sound-energy accents. It no longer repeats on a fixed five-second
cycle. Preparation leads the accent slightly, a short hold follows, and the hand
relaxes more slowly. Short gaps keep a ready pose; long pauses relax the arms.
Faster delivery uses smaller, more compact strokes, with a minimum interval
between selected accents so the arms do not chase every syllable. The supporting
hand follows with a small delay. Visemes still drive the mouth independently.
Held hands and explicit gesture clips keep priority. Reverse seeking and movie
frames use the same stateless samples.

For exact word emphasis, open **Editing Panels > Speech & Captions**, expand the
recording, choose **Lip sync & gentle gestures**, then expand **Gesture rhythm &
emphasis**. Play and pause on the intended word, click **Mark emphasis at
playhead**, then **Apply Speech**. Repeat to add more marks. You can also type
comma-separated seconds in **Custom emphasis times**. These refer to the original
audio, so moving the clip preserves their relationship to the words; trimming
hides times outside the retained range. **Use automatic rhythm**, then Apply,
restores detected accents. Marking/editing is a draft until Apply and supports
the usual Undo and portable project save/reopen.

The same section includes **Arm pattern**: Natural lead + supporting hand,
One arm at a time alternating, Right arm only, Left arm only, or Both arms
together. **Return position** chooses the body sides, front of the body, or
partly extended arms. Expand **Swing amount & speed** for forward reach
(0-150%), return amount (0-100%), and approach/recovery speed (0.5-1.5x).
0% forward disables arm movement. 0% return keeps the arm extended; 100% reaches
the chosen return position between sufficiently spaced beats. Closely spaced
accents blend before a full return. Speed changes stroke width, preserving its
speech-relative emphasis time. **Reset gesture controls** restores gentle
defaults; Apply Speech saves all settings for this recording. Custom timing
marks are separate and remain available. Hands already holding objects keep
priority. The runtime checks both rigs standing/seated, including maximum swing.

Expand **Position, height & pauses** to move the gesture from the body sides,
through front/side positions, toward the center, and from thigh through belly
to lower/upper chest. These controls change real shoulder/elbow poses; the
center position keeps a small gap between the hands. **Alternating hands at
chest** sets a starting combination for a centered conversation. Adjust the
sliders and Apply Speech to save. Height is approximate and depends on body
proportions, seated posture, forward swing and the current animation phase.

**During speech pauses** chooses rest or keeping the arms ready. Hold bridges
detected silent gaps with a relaxed ready pose, rather than continuing to make
talking beats. Clip boundaries and authored-action/held-hand priority still
apply. Very short gaps blend with their phrase rather than forcing a rushed
return. The default **Hand shape > Gentle open hand** restores a steady open hand
throughout active movement, including the entire return stroke. Finger closing
is no longer tied to speech accents or stroke direction. Earlier saved `closed`
and `return` settings also use this corrected open default.

For occasional closure, choose **Close only when resting beside thigh** and Apply
Speech. It requires a fully stationary side rest, a settling delay, and enough
time to reopen before the next movement. A runtime position check also requires
the wrist beside the thigh and a hanging forearm. The hand stays open throughout
both strokes, when held in front, during short gaps, and while seated. This is an
optional relaxed rest pose, not an instruction to make a fist on every word.
The closed endpoint keeps the thumb outside the fingers. Held-object grips and
authored gestures retain priority. Timing remains stateless for reverse seeks.

For authored silence, see [speech pauses](speech-pauses.md).

New characters and characters with no saved mouth-strength setting default to
**0.4**. The existing **Selection Tools > Mouth strength** control still allows
individual adjustment; explicitly saved values remain in effect.

Custom times replace automatic accents. Marks in silence have no gesture effect.
Detection estimates rhythmic emphasis from existing sound cues; it does not
recognize words, infer meanings or use pitch tracking/forced alignment. Caption
text is not treated as accurately timed individual words. Use custom times or
an authored gesture clip when the intended emphasis differs from the recording's
energy peaks. A sustained sound without clear accents gets one restrained stroke
and a ready pose rather than an invented repeating beat.

Free conversational arms now use direct shoulder rotation and a single elbow
hinge (FK), with a nearly straight wrist and limited forearm roll. Finger shapes
are applied separately. This avoids making a free hand chase an artificial
contact target. Actual prop contact continues to use its separate IK solver.
Speech activity is independent of jaw opening: closed-mouth consonants still
count, brief pauses retain the ready pose, and longer silence relaxes the arms.
The leading hand is stronger than the supporting hand. Clip entry/exit and
authored-action priority have independent smooth fades.

This follows Autodesk's distinction between [free joint animation and
goal-directed reaching](https://help.autodesk.com/cloudhelp/2022/ENU/Maya-CharacterAnimation/files/GUID-360A07B4-9C74-4996-92EC-3BF4E9045DA3.htm)
and iClone's separate [hand gesture tracks](https://manual.reallusion.com/iClone-8/Content/ENU/8.0/51-Animation-Timeline-Editing/Hands_Track.htm).
The local review also replayed audio from the reported abnormal-gesture video;
that private recording stays outside shipped assets. Regression checks measure
visible wrist lift/reach, wrist alignment, arm/body clearance, 60fps continuity,
stationary legs, reverse seeks and movie agreement on both rigs, standing and
seated, including quiet closed-mouth cues. Run
`node scripts/smoke/native3d.mjs --body-actions-only` after building.

Timing reference: Neff's [conversational gesture synthesis chapter](https://www.cs.ucdavis.edu/~neff/papers/HandGestureSynthesisForConversationalCharacters_PREPRINT.pdf)
describes preparation, stroke/hold/retraction and coordination with speech.
This implementation uses local acoustic timing and manual marks, without a
learned motion model or semantic gesture generation. Additional regression:
`node scripts/smoke/speech-rhythm.mjs` checks shifted accents, delivery speed,
pauses, manual timing and trimmed/moved clips.

Design references: Animation Mentor's [dialogue-hand tutorial](https://www.animationmentor.com/blog/tutorial-how-to-animate-hand-gestures/)
for asymmetric timing, hand shapes and body support; Michael Neff's
[conversational gesture synthesis chapter](https://www.cs.ucdavis.edu/~neff/papers/HandGestureSynthesisForConversationalCharacters_PREPRINT.pdf)
for grouped preparation/stroke/hold/retraction phases. These are native procedural
motions, not a claim of motion-capture or semantic speech generation.
