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
