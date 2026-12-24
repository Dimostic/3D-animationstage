# Pose sequences: Move, Hold and repeat

Implemented locally, 24 December 2026. This is a native pose-strip
increment from the character-quality phase; it is not a complete performance
recorder or an automatic anatomical solver.

## Simple workflow

1. Select Amaka or Tunde. You can start with Neutral correction and refine its
   named joints inside the sequence. Alternatively, use **Grip & Pose Studio >
   Edit Character Pose**, save useful poses under **Reusable corrections > Save
   current grip / pose preset**, then finish the active edit.
2. Select the character on stage and click **Inspector > Build pose sequence...**.
   The same button is in Grip & Pose Studio. Choose a saved pose or Neutral
   correction and click **Add pose**. Alternatively, **Add saved correction at
   playhead** samples already saved pose keys at the current time.
3. Click **Show this pose** for an exact live-stage sample. Expand **Refine joint
   angles** to name the pose and adjust a local X/Y/Z correction without leaving
   the sequence.
   These manual axes do not solve contact or whole-body balance automatically.
   Set each pose's **Move** time (time to reach it) and **Hold** time (time to stay
   there). Choose smooth or linear movement. Earlier/Later, Duplicate, Remove
   and Reverse pose order rearrange the sequence. Moves follow the destination
   pose when reordered.
4. Set Start, Repeats and Finish. The default returns to the correction present
   at Start. Neutral removes the correction; generated actions may still move
   the body. Hold final leaves the last correction active after the sequence.
   Return time controls the final transition. Extend scene is opt-in.
5. Expand **Live stage preview** to Play on stage, scrub or step at 30 fps.
   The monitor copies the existing stage renderer; it does not create a second
   WebGL renderer. Stop / restore stage returns the saved pose, playhead, helpers
   and transform handle. Frame the subject before opening the tool.
   **Preview sequence** still opens a separate scene; press Play there. Check hands,
   skin, clothing, floor and transitions from several views. **Apply pose keys**
   commits one Undo step. Edit the resulting Pose keys in the timeline or
   Grip & Pose Studio; there is no new opaque action type or grouped sequence bar.

## Keep earlier work dependable

New sequences **append after the last saved pose key**. It refuses existing
or future pose keys at/after Start instead of changing their interpolation or
silently replacing contact clips. The default Start follows the last key when
necessary. Use existing timeline tools for replacing/retiming earlier keys.

## Reopen, change or delete an applied sequence

Open **Build pose sequence > Edit an applied sequence**. Select the latest intact
sequence and click **Edit selected sequence**. Its steps and recipe reload; Start
is fixed to preserve earlier motion. Change timing/poses, preview, then **Save
sequence changes**. The complete take is replaced in one Undo step, with its edit
record kept. Shortening the take does not automatically shorten the whole scene.

**Delete sequence and its keys** removes an intact latest take and restores the
preceding correction. Undo restores it. If keys were manually moved, changed,
split, deleted, or later keys were added, rebuilding/deletion is refused rather
than overwriting that work. A changed starting pose also invalidates the edit
record. **Keep keys, remove edit record** removes only this editing connection;
manual key editing can continue normally. You can forget any record, not only the
latest. No record is retroactively inferred for earlier projects or copied keys.

The optional per-character `poseSequenceTakes` metadata stores a compact recipe,
initial correction and preceding-key context, without duplicate animation tracks.
Expected keys are regenerated and compared exactly before replacement. Metadata
may become stale after manual edits; it does not prevent ordinary key deletion or
scene shortening. Projects, scene collections, cloned characters and complete
portable resources preserve these records. The runtime still plays ordinary keys.

Hand ownership, body-contact clips and guided interaction intervals block a
conflicting sequence. Persistent carry/support/handover ownership also counts
after the action's movement ends. Locked characters/groups are protected. Pose
layers and foot plants keep their existing priority; the tool warns about muted
layers, leg corrections, fast rotation and underlying speech/actions/chair motion.

The initial weighted correction is preserved. Move/Hold durations compile into
ordinary full-strength correction snapshots, with explicit arrival/hold keys.
Existing region/overall pose-layer strength still applies. Pose keys use native
quaternion interpolation. These timing checks do **not** prove anatomical limits,
skin clearance, balance or naturally moving clothing.

## Recipes and portability

Expand **Save and reuse sequence recipes** to save a uniquely named recipe in
the project, load/delete it, or export/import `.stage3dposes` JSON. Saving a recipe
does not apply motion. Deleting a recipe leaves applied keys unchanged; Undo
restores the recipe. Import loads a draft first. Files are limited to 1 MiB;
projects keep at most 30 recipes, each with 1–40 poses and 1–10 repeats.

Projects/scene collections retain optional `poseSequences` metadata in v27.
Applied keys remain ordinary pose keys and portable character/group resources
retain those keys. Resource files do not automatically copy the project's whole
recipe library; export a recipe separately when needed. Recipes contain native
joint corrections, without a character's identity, clothing, root travel or object
contact ownership. They are for the current native rigs, not arbitrary imported
human/animal skeletons. Fit a reused correction to its actual character/outfit.

Captured corrections are **not a snapshot of a generated action**, facial/lip
sync performance, root movement or unsaved preview. Recording generated actions
as editable joint animation, editable foot-pin steps and dense contact-quality
inspection remain future pose-strip increments. Pictures do not change that boundary.

## Visual pose strip and in-betweens

The **Visual pose strip** shows a card for each step. Frame the subject before
opening the tool, then click **Refresh pictures**. It samples the actual stage,
outfit and first repeat with the existing renderer. Click a card to inspect its
arrival pose, highlight its editable row and show the live monitor. Left/Right
and Home/End navigate cards. Drag a card to reorder it; keyboard users can expand
**Step editing tools** and use the Earlier/Later buttons.

Pictures are editor-only and are not embedded in project or recipe files. Refresh
after edits, changes of view or reopening. **Stop capture**, editing the draft or
closing the window cancels generation and restores the stage. No new WebGL
renderer is created and capture does not save the scene or move its playhead.

Under **Step editing tools**, choose 1–5 **In-betweens** and click **Insert before
chosen pose**. This divides the incoming Move into sampled linear steps; each new
pose remains manually editable. Total move time and the destination's Hold stay
the same. The first step uses the starting correction as its preceding pose.
Every new move must last at least 0.1 seconds, and the complete recipe remains
limited to 40 poses.

Linear moves retain their quaternion path. Smooth moves become a piecewise-linear
approximation of their original curve; this is not an exact smooth-curve split.
Preview the change and inspect contacts before Apply. It does not solve balance,
skin clearance, new foot contacts or generated actions automatically.

**Undo step edit / Redo step edit** keeps up to 20 draft changes to step order,
names, joint values, Move/Hold, easing and in-between generation. It leaves the
sequence's Start, Repeats, ending and project history alone. Loading a recipe or
an applied take starts a fresh step-edit history. Cancel discards the draft;
Apply/Save sequence changes still commits one project Undo step.

## Debugging included in this increment

- Incomplete profile coordinates such as `1,` or `1,,2` now fail clearly instead
  of silently becoming zero; empty numeric construction fields are refused.
- Switching construction type installs a valid matching example, including
  compatible profile points and detail limits.
- Construction source hashes must be strings, rather than arrays coerced by a
  regular expression.

## Source and validation

Design reference: 2D commit `9f4cbf8bddeac2ef1385d91758916f6785f74229`,
`joint-live-pose.js`, `joint-live-strip.js`, `joint-live-motion.js`. Native modules
`pose-sequence-data`, `pose-sequence` and `pose-sequence-ui` reuse this repository's
joint correction schema and renderer, without SVG angles, 2D runtime imports or
classroom work.

Run `npm run test:pose-sequence`. Data/browser regressions cover Move/Hold/repeats,
weighted initial recovery, prior-frame preservation, immutable compilation,
conflicts/locks/hand ownership, recipe validation/roundtrips, ordering, independent
preview, Apply/Undo/Redo, actual head motion and reverse seek, project reopening,
movie-frame rendering and mobile/Escape. Creation and existing native pose-authoring
regressions cover the input fixes and hand/foot editing integration.

Additional regressions `pose-sequence-edit.mjs` and
`native3d-pose-sequence-edit.mjs` check record integrity, earlier-frame preservation,
replacement/deletion/Undo, manual-key protection, stale records, portable resources,
inline refinement, actual renderer pixels, scrubbing/frame steps, stage restoration
and mobile layout. Existing preset-usability tests protect shared stage-preview
behaviour. Live sampling stays silent, like the existing preset preview.

`pose-sequence-strip.mjs` and `native3d-pose-sequence-strip.mjs` check numerical
linear-path preservation, bounded sampled smooth error, duration/holds, limits,
portable recipe/take integrity, distinct actual rendered pictures, unchanged
project/view/time/context count, card click/keyboard/drag, step Undo/Redo,
in-betweens, cancellation, Apply/reopen and mobile layout.

Independent scene previews start from an empty scene before installing the requested snapshot. They do not download and build the classroom first. The preview regression checks that an Amaka-only sequence never requests Tunde, allows the same 60-second initialization budget as workspace startup, and reports preview state if initialization fails.

## Capture a generated joint pose

Select a native character and pause at the desired frame. Open **Inspector >
Build pose sequence > Capture from an animation**. Capture time defaults to the
saved playhead. **Show animation frame** shows that saved-scene sample in the
live monitor. **Capture animated joint pose** adds the supported visible joint
rotations, including existing corrections, as an editable draft step. It does
not save or replace the original action. Refine its joints, Move/Hold and name;
use Save new recipe or Export recipe file to reuse it.

Captured rotations are measured against the same character's neutral joint
pose. Apply them in an **idle interval without chair, speech or gaze**, with the
pose layer and region strengths at 100 percent. The tool refuses conflicting
application rather than adding the generated action twice. Choose Start after
the source action, or load the recipe on a separate idle character. Existing foot
plants retain priority. Fit reused poses to the target character and outfit.

This is joint-pose capture, not complete performance recording: root travel,
internal whole-body lift/tilt, facial expression, clothes, props and contact
ownership are not captured. A crouch/jump/lying action can depend on those missing
channels, so its joint snapshot does not reproduce that complete posture. Use
its original full-body preset and manual corrections instead. Captures that
exceed the existing joint-correction bounds are refused, never silently clamped.

## Review movement quality before Apply

Expand **Review movement quality**, choose a From/To range inside the sequence
(up to 60 seconds), and click **Review sequence**. It evaluates the actual native
character at 30 fps plus pose-key boundaries, reusing the existing scene entries
without a second renderer. The scene, playhead, camera and saved keys are restored
after each sample. Long work yields to the UI; Cancel review, changing an input,
closing the panel or Escape discards the running review. Editing invalidates
old results. Review further ranges for a longer take.

Flags report fast joint rotation (default 200 degrees/s), abrupt speed changes,
possible low-foot sliding (over 0.08 m/s near the lowest sampled ankle height),
and missed reported contact targets/foot plants (over 3 cm). **Review settings**
changes the joint-speed threshold. The report keeps the worst measured instance
per issue/joint, with its time. Click **Inspect** to see that frame and highlight
the associated sequence step; a supported joint is selected in Refine joint
angles. Adjust joints, easing or Move time and rerun the review.

The report is advisory, not a physical/anatomical certification. Deliberate
shuffles, travel or moving supports can flag sliding; skin intersections,
whole-body balance and arbitrary surface contact are not automatically audited.
No flags means no configured threshold violations in the sampled range, not a
claim of natural movement. View front, side and three-quarter angles as well.

Modules: `pose-sampling`, `pose-quality`, `pose-quality-ui`; integration uses
ordinary correction keys and optional captured-source metadata, keeping format
v27. Current versions preserve the idle-base safeguard through recipe files,
applied take records and inserted in-betweens. Older editors may not enforce the
new authoring safeguard; use the current editor for captured recipes.

Regression: `scripts/smoke/pose-quality.mjs` and `native3d-pose-review.mjs`, included
in `npm run test:pose-sequence` and full local/future authorized hosted checks.
They cover measured positives/negatives, timed inspection, both native rigs,
actual captured walk joint rotations, unchanged source bones/time/view, overlay
refusal, cancellation/Escape, recipe/project roundtrips and movie rendering.

## Foot holds inside Pose Sequence

Expand **Foot holds** after adding at least one pose. Choose Left, Right or Both
feet and set Start, End and Blend in/out. The initial range follows the sequence;
a new hold must fit inside it, last at least 0.1 seconds, and blend for at most
half its duration. **Add foot hold to draft** captures the chosen feet from the
actual sequence draft at Start, including its pose corrections. It creates no
project change until the main **Apply pose keys** / **Save sequence changes**.
Poses and foot edits are committed together as one Undo step. If you entered
foot values without adding/updating them, Apply asks you to add or discard them.

Use **Inspect** to see the hold midpoint in the live stage preview. Scrub or step
the monitor to inspect other frames. The Foot holds status reports whether
active foot anchors are reachable; run Review movement quality to find timed
misses as well. Check floor, skin clearance and balance from multiple angles.
The system compensates reachable limb motion; it does not balance the body,
choose terrain contacts automatically or simulate physics. Non-uniform character
or parent scale is refused when capturing anchors.

**Edit timing** then **Update foot hold in draft** keeps the existing anchor.
Changing the foot choice or clicking **Recapture** samples a new anchor at the
hold's Start, with that hold temporarily excluded so it cannot capture its own
IK result. **New hold** starts another hold. Same-foot enabled overlaps are
refused before changing the draft. **Disable/Enable** and **Remove** also remain
draft changes until Apply. **Discard foot-hold edits** restores all saved holds;
Cancel/Escape discards all unapplied pose and foot edits. Step Undo/Redo remains
specific to pose steps, not foot-hold edits.

Applied holds use the existing **Foot plants** timeline bars and Grip & Pose
Studio controls. They remain independent scene clips: changing pose timing,
repeats, return or deleting a pose sequence does not silently retime/delete saved
foot holds. Revisit their Start/End when changing sequence timing. Saved holds
outside the current sequence are listed and inspectable; edit those through their
existing timeline/Grip & Pose Studio controls or choose a sequence interval that
contains them. Anchors follow the parent group's coordinate system.

Foot anchors stay in the `.stage3d` scene (and complete resource packaging), not
`.stage3dposes` recipes. Saving/exporting a recipe does not apply pending foot
holds. Reused recipes need anchors fitted to their new character and scene.
No new runtime channel or project format is added. Native modules
`pose-sequence-feet.mjs` and `pose-sequence-feet-ui.mjs` integrate existing foot
plants with the pose-sequence preview and atomic project history.

Regression: `scripts/smoke/pose-sequence-feet.mjs` and
`native3d-sequence-feet.mjs`, included in `npm run test:pose-sequence`, full native
and future authorized hosted checks. Both rigs are tested under transformed
parents, with actual root motion and measured foot positions, capture/recapture,
preserved anchors on timing edits, source isolation, overlap/scale/lock guards,
reach feedback, draft cancellation, project roundtrip, movie samples, atomic
Undo/Redo and mobile bounds.

Release audit: Recapture uses the currently entered Start/End when the hold is already selected. Hold final on a captured pose requires the remaining scene to stay idle, since its last correction continues after the sequence end; use a neutral/initial return before later actions.
