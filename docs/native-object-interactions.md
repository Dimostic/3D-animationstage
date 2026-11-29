# Object Interactions

For tagged, checked interaction planning use **Contact & Transfer**. New
Hold/Push/Pull/Carry/Stationary creation redirects there. See the
[contact and transfer guide](native-contact-transfer.md). Existing quick Hold/Release
links and surface-contact adjustments below remain compatible; their saved
semantics are described here for older projects.

Open **Editing Panels > Object Interactions**, or choose an Object interactions card in **Animation Presets**. Choose a character, object, start time, duration and hand. The movable tool window supports preview, Apply and Undo.

## Activities

- **Hold object:** snaps an individual prop/model to the selected hand grip at Start. Existing character movement/actions continue; when there are no actions, a labelled Hold interval is added. Choose Palm support for paper or Edge hold for gripping. Holding remains active after the displayed interval until a timed Release or explicit unlink.
- **Carry object:** combines the same grip with a native Natural Walk over a chosen X/Z distance. One-handed holding/carrying uses the established native attachment contract and grip adjustment tools.
- **Push object:** arranges the character behind the prop and creates coordinated character travel, object keys and object-surface hand contacts. Choose one hand or both.
- **Pull / drag object:** arranges the character ahead of the prop and moves both in the chosen ground direction, with the selected hands reaching behind to the prop. The gait faces the travel direction rather than walking backwards.
- **Hands on stationary object:** keeps the prop still and reaches to its surface, without walking. Suitable for bracing/contact poses. It does not simulate exerted force.
- **Release at current pose:** seek to the desired release time, choose the held/contact object and apply. The earlier contact binding is retained, and the object is keyed at the release pose. As with ordinary transform-key edits, preceding interpolation can change for a moving prop; review the result. A released push/pull prop stops its authored movement for the remainder of that interaction interval. Character travel is not removed automatically.

**Arrange character at Start** may move the character and creates its start pose; uncheck it to use a manually arranged pose. Preview the start and the complete motion. X/Z distances are world-space metres; negative distance reverses direction. Moving interactions currently require static parent groups. Free prop groups support push/pull/stationary contact, but not Hold/Carry; choose an individual child or imported model to hold. Surface-contact models should have their embedded animation disabled.

## Contact and collision behaviour

Surface contacts use bounded arm-joint rotation without stretching bones. Contact points are conservative points on the object's local bounds; this is not arbitrary mesh grasp planning. Hand reach warnings name the prop when a target cannot be reached. Small/low props, extreme sizes, character proportions or a manually changed pose may require repositioning. Holding and surface contact cannot overlap on one character; the existing one-held-object-per-character limit remains.

During push/pull contact, the paired character/prop are excluded from blocking one another, like other owned contacts. The arranged body pose keeps them separated. Other solids still block the interaction when Prevent Overlap is enabled. After the interval, a stopped pair stays coordinated while both authored poses remain frozen; a later movement or explicit Release restores independent solid behaviour. A blocked participant limits both partners' forward movement so the character does not continue through its prop. This is coordinated authored movement using conservative collision bounds, not rigid-body physics, force, weight or automatic obstacle navigation. Enable appropriate Auto/Move playback response for protected moving participants.

Stationary contact does not animate the object's transform. Hand contact ends at its configured interval; limbs return to ordinary action posing outside it. Movement/action keys and contact times must remain coordinated when manually edited. Grips can be adjusted with the existing Hold / Attach inspector controls. For surface contacts, expand **Adjust contact points**, edit the object-local hand points and preview the adjusted draft before applying. This lets you fit a handle or a specific surface more precisely.

## Editing and portability

A timed Release preserves contact history. **Clear Contact Link (whole scene)** is a separate advanced operation: it removes this object's earlier link and movement keys, retaining its current pose. Undo restores it. Each object currently has one hold/contact interval; use Clear deliberately to rebuild that binding, or use another prop for subsequent interactions.

Version 18 adds `node.handContact` with character ID, mode, hands, interval, local anchors and normal. Versions 1-17 remain readable. Native action labels identify Hold/Carry/Push/Pull/Stationary contact. The shared world evaluates these contacts for ordinary playback, reverse seeks, independent preview and movie samples. GLB remains a posed snapshot; editable animation is saved in `.stage3d`.

Group duplication and custom prop files remap contact character IDs. Include the character with its contact prop when saving/copying a group. Independent prop duplicates release the link; deleting the character removes orphan contacts. Locks, contact capacity, scene limits and missing references are validated.

Tests: `node scripts/smoke/native3d.mjs --interactions-only` after building. Coverage includes both rigs/outfits/hands, non-stretching arm lengths and movie frames, protected push/pull/stationary poses, wall stops, prop groups, carrying/release, reverse seeks, upgrades, reference remapping, isolated preview and Undo.
