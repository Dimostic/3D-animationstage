# Tagged contact, pickup and transfer

Local implementation. Open **Editing Panels > Contact & Transfer**, the prominent
button in Object Interactions, or a **Guided contact & transfer** preset.
New Hold/Push/Pull/Carry/Stationary setup also leads to this checked workflow.

## Start simply

1. Select a character and object. The **Contact-ready objects** section can add
   a bottle, glasses, cap, biro, earpiece, handbag or football. These are simple
   self-contained 3D models with suggested grip and fitting points. Put the
   resource on its source surface before authoring an activity.
2. Open **Contact tags**. Choose the object and **Pick new point on stage**.
   Click its real surface. Suggestions raycast actual mesh parts rather than
   choosing empty points in a bounding box. Chair back, seat and legs have
   separate suggested names. Numbered markers show the selected tag in green;
   arrows show the surface direction. Drag a marker across the mesh to refine it.
3. Tag the destination object or character. For body locations choose Head,
   Face, Ear, Pocket, Shoulder, Palm or Foot and **Tag this body location**.
   Refine the suggested point with the stage picker or local metre fields.
4. Choose an activity, source grip tag, hand and grip style. Two hands need
   different grip tags. Handover/hand switching need a separate receiving tag,
   so hands do not aim at the same place. Use a side grip for hand switching.
5. Choose the destination tag and the object's fitting tag when applicable.
   Set Start and Duration. **Check contact**, then **Preview sequence**.
   **Apply checked sequence** checks again and saves only a passing draft.
   Undo restores the previous project.

Checks sample 25 poses, including hand/foot reach, body clearance, floor contact,
participant routes and other solids. Reports name the participant and time.
Grip points are also checked against actual mesh triangles, so empty bounding-box
space is rejected. Green/red markers reflect the last check. A check is sampled validation, not a
mathematical continuous collision guarantee. Review the whole preview as well.
The draft check reuses the existing renderer, restores the original scene/time/
selection/view and does not write a project, Undo checkpoint or recovery copy.

## Activities

- **Pick up and place:** approach, establish contact, lift clear, carry to the
  target, lower and release. The object's bottom is used unless a fitting tag
  is chosen. The final position follows its supporting object.
- **Pick up and wear:** use an object's fitting point and a body tag. A cap
  fits its inside centre to Head; glasses fit their bridge to Face; an earpiece
  fits its bud to an Ear. Position, local rotation and fitting rotation are
  editable. Head/face/ear attachments follow the animated head, including gaze;
  pocket and shoulder locations follow their corresponding body frame.
- **Put inside:** align the fitting point and move along the destination tag's
  direction to the chosen insertion depth. Pocket openings normally point up.
- **Hand over:** giver and receiver use different points on the object. Their
  contact overlaps before transfer, then the giver releases. The receiving hand
  continues carrying after the block. Both characters' blocks share timing.
- **Switch hands:** the same character transfers between different hands in
  front of the body. Choose suitable opposing/side grip tags.
- **Lift and support / Lift:** lift to the selected height and maintain support
  after the interval. Both-hand support needs two real contact points.
- **Carry to point:** lift and travel by the chosen XYZ offset, maintaining grip.
- **Push / Pull:** keep the object's authored height and orientation while both
  participants travel. Choose movement away from the contact face to pull;
  negative offsets allow backward travel. Backward gait cycles reverse. Side
  movement remains authored motion; it is not a dedicated motion-capture sidestep.
- **Stationary contact:** approach and maintain contact without moving the object.
- **Tilt on floor:** choose a fitting/pivot tag on the floor edge. Rotation uses
  that fixed pivot; the floor check rejects a pivot that sends the object below
  ground. This is not automatic balance, tipping or rigid-body simulation.
- **Kick to point:** approach, contact with the selected foot and send the object
  along an authored arc. Lift height controls the arc; no force is simulated.

Seated hand activities retain their linked chair pose when **Arrange approach**
is off. Walking/push/pull/kick and moving a linked chair require standing/unlinking.

An optional **body contact tag** selects a custom palm/foot surface. Face/head
and shoulder tags support push, pull, tilt and stationary contact when the target
is at a reachable body height. They do not stretch the body or lift its feet to
make an impossible contact fit. Wearing/supporting on the head or shoulder uses
that location as the destination instead.

## Adjust and edit

**Movement and fitting** keeps grip width, lift/clearance, insertion depth, tilt,
travel offset, fitting rotation, automatic fitting-direction alignment and replacement options out of the basic flow.
Palm support, partial/full grip, hook grip and precision pinch have distinct
poses. Grip width changes curl. Precision contact uses the thumb/index end of
the hand, rather than the palm centre. One guided activity at a time is supported per character.
Finger shapes are authored approximations;
there is no automatic finger-by-finger conformance to arbitrary meshes.

Grip-established and release/transfer percentages control phase timing; the
intermediate lift/align phases adapt between them. The character's labelled
**interaction bar** appears on its normal timeline. Drag/resize or Apply Timing
retimes its object sequence, character keys and receiver block together.
**Edit Contact & Transfer** opens the saved setup. The tool's Existing sequences
section also offers Load for editing, linked timing and Delete. Applying an edited
setup replaces the sequence after checking it. Split/copy of an isolated linked
block is rejected; duplicate the complete interaction group instead.

Tags are reusable setup definitions. Editing a tag does not silently rewrite old
animation: load the saved sequence, choose/refine its tags, preview and apply the
replacement. Use a grip high enough that fingers clear a table during placement.
For a tiny object, try precision pinch. A cap brim at table height may need to
hang beyond the edge, or use its higher crown grip. Keep lift clearance modest
when reaching above the head. If a check fails, refine the tags, move the
participants/obstacles or change the clearance before applying.

A source surface link is respected before pickup and stops controlling the prop
when the sequence starts. A legacy hold can end at the new sequence's start.
Use sequential intervals to move the same object again. Support/carry and receiving
hands remain occupied until that object's next sequence, preventing conflicting
holds. Source surfaces and participant parent groups must be static while planning.
The planner bypasses the source object's footprint for a far-side approach; this
is not general automatic obstacle navigation.

## Collision and model limits

Guided interactions use posed skin slices and separate hand/foot regions rather
than exempting a whole character/prop pair. Selected hands/feet can contact the
object; forearms, torso and other regions remain protected. Wearing and insertion
permit the corresponding receiving body region. These are authored contact rules,
not arbitrary per-triangle solid masks or a physics engine.

Native outfits do not gain real pockets, ear canals, flexible cap cloth or moving
glasses hinges. Insertion is an alignment/attachment illusion unless the model
has a suitable opening. Imported geometry may require custom fit tags and rotation.
Very large/small objects, extreme poses and awkward routes can be rejected; the
editor does not promise automatic grasp planning or physically natural motion for
every model. Use individual props/models or free static prop groups for guided sequences;
save a complete interaction group when sharing a scene setup.

## Portable data and verification

Scene version 19 adds node-local `contactTags` and object-owned `interactions`;
versions 1-18 remain readable. Object motion and body contacts are sampled by the
same World seek used for playback, reverse scrubbing, isolated preview and movie
frames. Editable animation stays in `.stage3d`; GLB export remains a posed snapshot.
Reference remapping supports complete group copies/custom props. Individual clones
release guided ownership and use the current pose. Deleting any participant removes
the affected linked sequence without orphaning its bars/keys.

Build, then run `node scripts/smoke/native3d.mjs --contact-sequences-only`.
Existing `--interactions-only` and `--presets-only` cover compatible quick links
and the preset library. Additional checks cover schema migration, contacts and
transfers, timing ownership, draft isolation, collision rejection and tagged models.
