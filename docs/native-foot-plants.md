# Keep feet planted

Open **Editing Panels > Grip & Pose Studio > Keep feet planted**. Pause at the
start of a hold, choose left/right/both feet, Hold for and Blend in/out, then click
**Plant feet from playhead**. The current ankle position and foot orientation are
captured. The enabled hold applies on [start, end), with smooth entry/exit ramps.
Zero blend gives an immediate hold/release. The last frame outside the hold uses
the underlying animation. Capture at a suitable supported pose first.

The character's **Foot plants** timeline lane lets you drag, trim, delete or enter
exact Start/Length. Editing duration clamps blend to half the new length. The
Studio list can disable a plant without deleting it, re-enable it, delete it or
jump to its start. Undo/Redo restores applied edits; locked characters/parents
remain protected. Enabled holds cannot overlap on the same foot; independent
left/right holds may overlap. Split/repeat/copy clip operations are unavailable.

Anchors are stored in the character parent's coordinates, not screen pixels.
Moving the entire parent group moves its anchors; the legs compensate for
reachable character movement inside that group. Group/ungroup, group copies,
character duplicates and portable grouped props preserve this relationship.
Character and ancestor scales must be uniform for the solver.

The solver runs after procedural actions and manual pose corrections in the
shared player. A pose-preview draft temporarily releases that actor's plants;
disable a saved plant if manual leg keys should take full control in playback.
Applied plants keep bone lengths and limit corrections. If a target is beyond
reach, a warning appears in this panel; reduce movement, shorten the hold or
disable it. The root is never pulled into place automatically.

This is a kinematic ankle/foot hold, not gravity, whole-body balance, collision,
automatic terrain adaptation or a walking gait planner. Toe joints can still
animate; inspect the sole and clothing from multiple angles. Do not plant both
feet through a long walk, jump or chair transition. Short stationary gestures
and modest body adjustments are suitable first cases. Moving platforms require
putting the actor and relevant scene content in the same parent group.

Introduced in format v21, `footPlants` is saved on native characters. Old v1-v20 projects upgrade
without adding plants. Older apps reject v21 rather than silently losing them.
Local/new-window playback, reverse scrubbing and movie frames use the same solver.
Sites still running v20 must be updated before opening v21 projects; keep a copy
of your old project when moving work between sites with different app versions.

Validation: build, then `node scripts/smoke/native3d.mjs --foot-plants-only`.
Covers both rigs, actual ankle retention through root movement, release, disabled
holds, overlap rejection, unreachable bounds, timeline timing/Undo, grouping,
save/reopen and movie consistency. Manual target/pose regressions remain separate.

Pose correction strength (v22, local) can mute or reduce manual leg corrections.
The plant solver reads those weighted corrections and still runs afterward; mute
or disable the plant separately if it should yield control to the animation.
