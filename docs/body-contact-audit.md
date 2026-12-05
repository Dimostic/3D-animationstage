# Body contact movement audit and overhaul

Local review: 5 December 2026. This work changes Animation Stage 3D only and has
not been deployed. It preserves the existing manual pose/layer/foot-plant work.

## What was wrong

The problem was in the reach planner, not something the user needed to correct
by guessing more rotation values. A small hand-target error could coexist with
a visibly wrong shoulder/elbow pose or fingers inside the body.

| Finding | Correction |
| --- | --- |
| A broad elbow-pole search could choose an inward/cross-chest bend to reach a rear target. | Target-family elbow guides, a bounded pole search, torso-relative flexion-plane checks and a lateral/rear approach for the back of the head. |
| One hand orientation/contact shape was applied to very different body regions. | Natural contact defaults, separate finger directions, real surface normals and separate face/torso/low-reaching profiles. |
| A virtual palm anchor could be near its target while skin penetrated clothing or the chest. | Actual central palm/back-of-hand vertices, sampled finger/hand skin, arm probes and contact-distance checks against deformed body/clothing triangles. |
| A valid final pose did not establish a valid route to it. | Guided FK reach poses, IK contact fitting, checks of baked poses and saved interpolation, and small adaptive clearance corrections. |
| Per-guide timing could accelerate elbow folding; per-key smoothing caused repeated tiny stops in baked playback. | Bounded monotone front-contact hinge curves, separately coordinated rear-head wrist/elbow timing, and explicit linear sampling of the already-smoothed generated motion. |
| A bind-space quaternion twist was being treated like an anatomical shoulder measurement. | Bend-plane quality is measured in the torso frame; it is not called a clinical shoulder angle. Near-straight elbows do not receive an unstable plane-angle test. |
| Low ankle reaches inherited a conversational forearm turn, then rapidly reversed it for contact. | Forearm roll now progresses toward the final contact through the guide poses; late contact fitting settles the hand while the body finishes bending. |
| Local padding and world-space penetration were mixed under scaled parenting. | Explicit world/local conversion for padding and scaled contact-distance tolerance. Rotated/scaled parenting is covered by the UI regression. |
| Native resting fingers could already enter the thigh; an interrupted asynchronous build could overwrite a new draft. | Small resting-hand clearance correction and ownership/cancellation checks throughout baking and interpolation validation. |

These are rig-specific authoring rules for Amaka and Tunde, not a complete
anatomical simulator. They preserve limb lengths and the elbow hinge, share
shoulder elevation with collar/shoulder-girdle bones, distribute upper-arm roll,
and keep wrist fitting bounded. The shoulder skin weights have not been replaced.

## Before evidence

The original implementation reported the following critical contacts as ready.
At eight sampled movement times, actual hand/finger skin entered the body by:

| Character | Back of head | Chest | Neck |
| --- | ---: | ---: | ---: |
| Amaka | 31.45 mm | 30.71 mm | 20.26 mm |
| Tunde | 28.97 mm | 43.22 mm | 27.61 mm |

Those failures occurred despite small anchor errors. This is why checking only
whether a hand anchor reaches a landmark was inadequate. The new Natural neck
contact uses a fingertip; the older default used a palm. This is an intentional
change of contact type, not a like-for-like hand-shape comparison.

![Original accepted final poses](images/body-contact-before.png)

## Verification

The static catalogue covers all 20 targets, the matching-side hand for lateral
targets, both characters and both outfits: **80 / 80 accepted poses**. Maximum
sampled hand penetration was **1.772 mm**, below the 2 mm authoring threshold;
maximum anchor error was **6.432 mm**, and nearest contact-surface gap was
**9.976 mm** at native scale. A tolerance pass does not mean every mesh triangle
has zero intersection.

Motion verification covers reach 1 s, hold 0.5 s and return 1 s, sampled at 60 fps,
including both hands, characters and outfits for back-of-head, chest and neck.
The browser checks saved-key interpolation, actual sampled hand surfaces and
frame-to-frame joint turns. Additional waist, abdomen, ear and scalp cases are
recorded separately. All **24 / 24 critical movements** passed; maximum sampled
hand penetration was **1.648 mm**, and maximum local joint turn between 60 fps
samples was **10.849 degrees**, below the 12-degree regression ceiling. This is
a jump-detection ceiling, not a claim that this is an ideal speed for every action.
The **16 / 16 additional waist, abdomen, ear, scalp, eye and ankle movements**
also passed, with maximum sampled hand penetration **1.678 mm** and joint turn
**9.077 degrees**.

The top-of-head route uses a separate overhead timing profile and bounded
interpolation for the raised arm. Its total arm-elevation guard allows 155
degrees with collar/shoulder-girdle support, while face and rear-head routes keep
their own guards. Earlier overhead tests exposed curve overshoot and excessive
middle-phase speed; those were corrected rather than ignoring a rejected pose.

The complete movement catalogue also passed **40 / 40 cases**: all 20 targets
on both characters in outfit 0, using the matching-side limb. Those cases check
every baked pose and interpolation midpoint, eight external geometry snapshots,
and saved local joint rotations at 60 Hz. This complements the denser skin
sampling above; it is not a claim that every catalogue case has 151 mesh checks.

Saved ankle reaches were replayed independently at 60 fps with ordinary project
keys, including reverse seeks and movie sampling. Maximum supporting-foot drift
was **0.915 mm** and foot rotation **0.023 degrees**. This checks ankle anchors,
not a new floor-physics or whole-body balance system.

The [machine-readable results](body-contact-audit-results.json) retain each case,
contact gap, sample count and measured maximums. These are native-rig tests,
not an exhaustive proof for every edited pose, outfit or surrounding prop.

![Reviewed reaches at six times from rest to contact](images/body-contact-after.png)

![Separate overhead reach review](images/body-contact-overhead.png)

The UI regression covers the full static catalogue under translated, yawed and
uniformly scaled parenting; preview isolation; early and late Cancel; low-reach
supporting feet; pose plus root-key application; linear-sampling metadata;
conflict protection; Undo; project reopen; reverse seeks; and movie agreement.
Manual reach, pose authoring, layers, foot plants, Pose Studio and tutorials have
separate focused checks. Analytic geometry tests use closed boxes with known
inside/outside distances, deformed BVH refitting, scaled parents and immutable
cached snapshots. Partial-bone cache results are compared with full re-skinning.
Curve tests check hinge bounds, speed continuity and clipboard/retiming metadata.

## How to use the correction

1. Open **Editing Panels > Grip & Pose Studio > Body contact presets**.
2. Start with **Natural contact (recommended)** and the matching-side hand.
3. Use **Preview pose** for placement, or expand **Reach, hold and return** and
   use **Preview movement**. Rotate the stage to review the whole route.
4. Apply when satisfied. The result remains editable as ordinary pose diamonds.
   Low reaches also save body-position keys; retime/delete both tracks together.

Older saved keys keep their original values. Save a project copy, remove the old
contact interval's pose keys (and matching body-position keys for a low reach),
then recreate the contact to use this overhaul. Ordinary manual keys retain their
existing smooth easing. Generated contact keys preserve their sampled mode when
retimed or copied in the timeline.

New saves use **v25** to preserve the generated keys' interpolation semantics.
v1-v24 projects remain readable, with their original manual smoothing. Older
apps reject v25 files instead of silently playing them with different easing.
Keep a prior copy for a site that has not yet been updated.

## Limits that remain

- Natural defaults are the primary supported route. Explicit palm/back/knuckle
  contacts and cross-body reaches are accepted only when the checks pass; a
  mechanically unsuitable combination is refused without saving a forced pose.
- Hand collision checks sample deformed skin vertices; arm clearance uses probes.
  They are not continuous, triangle-exact collision for the entire character.
  Hair is a placement/distance surface, not a closed collision volume.
- These are baked corrections. Changes to underlying motion, clothing, dimensions
  or keys require another review. They are not persistent body-contact constraints.
- Sole/toe contacts retain the existing bounded leg solver and chair gate for the
  higher knee target. Shoe contact offsets remain approximate. No whole-body
  balance, weight transfer, cloth simulation or new physics is claimed.
- Artistic manual joint edits can introduce intersections. Review edited movement
  from several views, including its approach and return.

## Reproduce and inspect

```
npm run test:body-contacts
node scripts/audit-body-contacts.mjs --label catalogue --static --verify
node scripts/audit-body-contacts.mjs --label rear --focus --target back-head --dense --verify
```

Build first when running an audit script directly. Audits host the built app on a
private ephemeral localhost port and never publish it. Reports, pose snapshots
and actual app screenshots are written to `tmp/body-contact-audit-<label>/`.
Full browser audits can take many minutes with software rendering; use a single
`--target` case while iterating.
`node scripts/render-body-contact-audit.mjs <label>` makes a contact-frame sheet
from saved audit pose snapshots. Use `--all` to include both sides/outfits.

Main implementation: [reach planner](../js/native3d/body-contact-presets.mjs),
[mechanical profiles](../js/native3d/body-contact-mechanics.mjs),
[joint curves](../js/native3d/body-contact-fk.mjs),
[surface checks](../js/native3d/body-contact-clearance.mjs), and
[pose sampling](../js/native3d/pose-data.mjs).

The design uses separate shoulder/roll joints as described in Autodesk's
[HumanIK character structure](https://help.autodesk.com/cloudhelp/2026/ENU/Maya-CharacterAnimation/files/GUID-5DEFC6E5-033C-45D5-9A0E-224E7A35131B.htm),
separates free joint motion from contact fitting in line with the distinction
between [IK and FK solutions](https://help.autodesk.com/cloudhelp/2022/ENU/Maya-CharacterAnimation/files/GUID-D5AB39F5-4677-4C5A-8A4B-BFD31BA00D6C.htm),
and uses preferred bend directions and limited degrees of freedom as described
in [joint attributes](https://help.autodesk.com/cloudhelp/2022/ENU/Maya-CharacterAnimation/files/GUID-5A8BB621-96E0-4CE8-9792-085EC8F07164.htm).
The exact native profiles and tolerances are our implementation choices;
Animation Stage does not embed or claim equivalence to HumanIK.

## Later editor grouping

The measurements above audit the v25 solver and baked motion. Format v26 adds
editor ownership for grouped contact clips, without changing those solver curves.
`npm run test:contact-clips` separately checks linked retiming, rendered normalized
poses, deletion/Undo, save/reopen, locks and ungrouping.
