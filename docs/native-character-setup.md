# Imported character setup (local)

Select an imported GLB model, then **Inspector → Set up imported character**.
The setup now supports the [basic retargeting milestone](native-retargeting.md):
Idle, Walk and Wave. It does not enable the full set of
native Amaka/Tunde presets, IK, body contacts or lip sync on an imported rig.
Embedded clips continue to work through the existing model animation setting.

## 1. Size and facing

The wizard separately loads the source without playing its embedded animations.
It reads the GLB's default local bone transforms, rather than capturing a frame
from the current scene. This is the source rest pose; it is not a T-pose converter
and does not change inverse bind matrices.

Set uniform scale and facing correction. **Preview rest pose** opens an independent
scene from the +Z side so you can check which way the face points, size and floor
contact against the floor reference. Drag to orbit and use the wheel to zoom,
so you can inspect the back and sides too. Check the confirmation only after reviewing. Previews stay open until
you close them; cancelling setup does not change an already-open preview.

![Size and facing controls](../assets/studio3d/tutorials/pictures/character-setup-fit.png)

## 2. Bone roles

Suggestions recognize common Mixamo and simple humanoid names. They do not guess
roles from geometry or silently choose between ambiguous names. Left/right refer
to the character's own sides. Each dropdown shows a stable source bone index,
name and nearest bone parent; unnamed bones remain selectable by index.

Map hips, spine, head, upper/lower arms, hands, thighs, shins and feet. Chest,
neck, shoulders and toes are optional. One bone cannot fill two roles. Missing
roles and chain ancestry problems appear under Check & save. Incomplete profiles
can be saved as drafts; a complete map is not certification of anatomical motion.

![Bone role controls](../assets/studio3d/tutorials/pictures/character-setup-roles.png)

## 3. Joint checks and saving

Expand **Small joint-motion test**, choose a mapped role, a local X/Y/Z axis and
a turn of up to 45 degrees. Start small. **Preview joint test** creates a separate
three-second animation: rest, turn, return. Play or scrub to inspect deformation.
This does not solve limb constraints, prevent self-intersections or generate a
natural gesture. Test both sides and relevant axes before confirming review.

**Save setup to model** stores metadata on the shared embedded asset, so instances
of that asset share the setup. It supports Undo/Redo and project save/reopen.
By default it does not change scene transforms or the chosen embedded clip.

Optionally check **Also apply scale/facing and floor placement**. This replaces
the object's scale and rotation, adjusts its Y position to put the source rest
bounds on the floor, preserves X/Z, and selects **No animation**. It is restricted
to unlocked, unparented models without keys or contact/support dependencies and
with Prevent Overlap off. Save metadata only when those guards apply; use existing
transform tools for animated or linked objects. Placement is not a collision solve.

![Check and save controls](../assets/studio3d/tutorials/pictures/character-setup-check.png)

## Reuse and boundaries

Export/import a JSON profile, or keep up to 12 profiles in this browser's library.
Profiles contain bone rest transforms, roles, review flags and fit settings; they
do not include the model or animations. Browser storage can be cleared, so export
important profiles. Loading a profile only changes the wizard draft until Save.

Source GLB SHA-256 and rest-skeleton identity must match. Re-exporting or editing
the source requires a fresh setup; cross-rig transfer is intentionally refused.
The limit is 512 bones and 256 KiB per profile. Static props need no character
setup. Setup metadata alone is additive; derived animation tracks now use project v27.
Version 1 profiles are still readable; calibrated profiles use version 2.

Run `npm run test:character-setup`. Data and browser checks cover a distinct,
original generated 21-bone humanoid and a two-bone non-humanoid, actual popup
motion/reverse seeking, source isolation, exact matching, duplicate mappings,
files/library, Save/Undo/Redo/reopen, optional fit, stale selection and mobile.

The basic retargeting workflow has now been checked against a generated humanoid,
CesiumMan and imported Amaka. See [controls, provenance and limitations](native-retargeting.md).
This does not add a realistic character pack, full native IK, physics or VR.

## Usability and efficiency audit

Reset to suggested roles works even when a draft currently has duplicate mappings.
The wizard shows required-role progress and labels incomplete work **Save setup
draft**. Bad profile names/scales identify Step 1. Source rest dimensions are
measured when the facing direction changes and reused for scale/floor changes; changing
bone assignments does not rescan the full mesh.

Preview windows are reserved during the click, before GLB preparation, to avoid
losing the browser's popup permission during long conversions. Cancelling during
preparation closes the unfinished preview. A successfully opened preview remains
independent. Profile file reads disable competing draft actions until they finish.

Browser library entries use stable source/name identities, so reordering or
removing entries in another tab cannot cause the wrong entry to be deleted.
Unreadable storage is preserved and cannot be silently overwritten as an empty
library. Profile-file import/export remains available independently of storage.

Run `npm run test:assets` to check inspection, glTF/OBJ import and character setup
together, including the audit regressions.
