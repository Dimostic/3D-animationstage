# Simple Activity Kits

Open **Editing Panels > Simple Activity Kits**, or choose a kit in **Animation
Presets > Simple Activity Kits**. Object Interactions also offers **Start simple**.

1. Choose an activity and character.
2. Choose **Add matching object**, or a compatible object already on stage.
3. Preview, then Apply. Timing and movement are optional, collapsed settings.

The collection has twelve prepared examples:

| Activity | Prepared result |
| --- | --- |
| Pull travel bag | Walk forward with the bag beside and behind the character |
| Hold travel bag beside you | Grip and lift the handle without travel |
| Carry travel bag | Lift the bag and walk while keeping the grip |
| Push chair / Push box | Upright two-hand contact and coordinated travel |
| Hands on chair | Stationary two-hand backrest contact |
| Hold bottle / Carry bottle | Establish a grip, then hold or walk |
| Hold bottle, then drink | Establish the grip, bring the rim to the mouth, lower it |
| Carry bottle, stop and drink | Travel first, then use the bottle at the destination |
| Hold bottle and explain | Hold with the selected hand; explain with the free hand |
| Hold bottle and think | Hold with the selected hand; bring the free hand to the chin |

The panel shows the steps before applying. Single-hand activities offer Left or
Right; furniture uses both hands. New examples with a follow-up action default to
8?10 seconds and need at least 4 seconds. The first 45% establishes contact/travel;
the remaining time performs the follow-up. Each phase has its own editable bar,
and one Undo removes the whole application. Changing one phase later does not
automatically retime the other; preserve their order when editing.

A matching prop comes with prepared contact points and grip style. Native
chair/box geometry uses calibrated surface points; bottle and travel-bag models
include authored grips. Custom imported models use advanced contact setup.
Both native characters are supported.

Pull travel bag now walks forward with the bag beside and slightly behind the
character. Its taller handle and side spacing avoid a forced crouch and leg contact.
Existing saved activities retain their authored route: delete/recreate an old
Pull travel bag activity to use the new forward-travel arrangement. Carry/hold bottle starts from a prepared hand-height position; it
does not simulate picking up a bottle from a floor/table. New props appear at
their prepared position from the beginning of the scene. Existing props keep
their starting placement; the character approaches them. Clear the route first.

Each application checks actual reach, contact surfaces, floor and body clearance
in the existing scene. A blocked or unreachable draft is rejected without changing
the project. Preview opens an independent window; Apply is a single Undo step.
The labelled contact timeline bar controls its start/duration, including
linked object motion. Follow-up actions remain separately editable. Precise fitting stays in **Advanced Contact & Transfer**.
Kits do not enable gravity, force simulation or general grasp planning.

The Animation Presets library keeps custom contact cards inside a collapsed
advanced section by default. Searching or deliberately choosing their category
reveals them. Existing advanced controls and saved scenes remain available.

## Scope and direction

This adapts the 2D activity-kit concept: named scenarios, matching props, prepared
poses/hand placement, preview and editable saved animation. It uses native 3D
bone contacts and metre-based geometry rather than SVG armature angles or layers.
It is the first curated collection, not a complete port of all 2D poses. More
daily-life kits can be added after they pass the same contact tests. Bespoke
pickup, wearing, insertion and handover remain advanced for now.

Regression: build, then `node scripts/smoke/native3d.mjs --activity-kits-only`.


## Contact pose correction

Guided contacts start from the relaxed native pose, with grip strength fading in.
They no longer reserve the paper-holding arm pose. Selected fingers curl about
anatomical hinge axes with bounded angles; the thumb is not forced through the
paper-pinching solver for ordinary grips. Two-bone arm IK uses a stable elbow
plane and a bounded wrist rotation. Body lowering is based on actual reach,
rather than a fixed height rule. Contact approach lifts over the grip surface.
Metacarpal bones belong to the hand collision region, not the torso.

`scripts/smoke/native3d-contact-quality.mjs` checks relaxed onset, finger/wrist
limits, frame-to-frame wrist continuity, body drop and contact gap on both rigs.
Run `node scripts/smoke/native3d.mjs --contact-quality-only` after building.


## Standing contact and grasp profiles

The standing kits explicitly disable automatic body lowering. Chair/box contact
height and approach spacing are calibrated for an upright reach; pushing uses
short steps. New bottle props are placed within reach at Start, so holding does
not add approach travel. Carrying follows the actor during the carrying phase,
with no extra step in the stationary grip/release portions.

The contact compiler stores optional `posture`, `keepFacing` and cylindrical
`grasp` (local radius/axis) metadata alongside the editable sequence. Simple bag
and bottle kits use authored wrap poses and thumb opposition, rather than a
flat palm against the object. Palms used for pushing are kept outside the
contact plane using measured hand samples. The elbow solver uses a deterministic
hinge bend and controlled forearm roll instead of accumulating free rotations.
Pronation uses the forearm twist bone, leaving the elbow as a hinge; repeated
contact-plane corrections always reuse the neutral twist reference.
Approach/release blends the solved pose once; it no longer blends the target
and the joint rotations independently.

The original contact-quality check runs the six foundational activities on both rigs, sampling
stationary leg changes, incidental movement, elbow bend, wrist continuity,
palm alignment/penetration and cylindrical grip opposition. It also saves whole
scene and close hand views under `tmp/` for visual review. These remain authored
animation templates, not a general force-based grasp or body simulation.

Saved activities retain their original prop positions and authored paths. Runtime
joint fixes apply to existing contacts, but to use the revised kit placement and
grasp profiles, remove the old activity and reapply it with Add matching object.
Existing object placement is deliberately preserved when reusing a scene prop.

## Manual refinement

Open **Editing Panels ? Grip & Pose Studio** (or **Adjust a saved grip / pose**
in Simple Activity Kits) to refine a saved single-hand grip and store reusable
corrections. The inspector also offers **Edit grip / character joints**. See
[manual fitting and pose keys](native-pose-studio.md).


The activity-kit regression also checks all twelve examples on both characters,
left/right grips where applicable, checked follow-up timing, bottle-rim contact,
portable project validation, existing-object reuse, rejected locked participants
and atomic Undo. New kits use existing native props and ordinary saved action
clips; they do not add hidden runtime dependencies or simulate unscrewing a cap.

Drinking examples add a bottle with an open rim, and tilt it toward the lips during
the Drink step. They do not animate removing a cap or simulate liquid. Reusing
an existing bottle preserves its geometry; use Add matching object for the
prepared open version. Arbitrary hand attachments keep their authored grip
orientation; the prepared bottle's tilt applies to its tagged resource.
