# Start with simple activities

**Simple Activity Kits** provides matching props and prepared hand placements.
Use **Preview**, then **Apply activity**. Custom contact cards stay under a
collapsed advanced heading until searched or selected by category. See
[the simple workflow](native-activity-kits.md).

# Animation Presets

**Guided contact & transfer** now includes tagged pickup/place, wear, insert,
handover, hand switching, support, carry, stationary contact, push/pull, tilt
and kick. Setup opens Contact & Transfer; a passing contact check is required before applying. See [the guide](native-contact-transfer.md).

Open **Editing Panels > Animation Presets** above the timeline. The panel is movable, resizable and collapsible. Select a character or object, search by name or choose a category, then select a preset. Inapplicable cards explain their selection requirement on hover.

## First library

- **Gestures:** Wave, Nod and Turn in place.
- **Character movement:** Natural walk, walk, stroll, strut, jog and run to a point/path. These open Travel to Point for destination picking and native waypoint editing.
- **Chair sequences:** Walk to chair & sit opens the guided chair approach and timing tool.
- **Object motion:** Move/slide, lift, lower, spin, swing, float and scale pulse. Object motion cards also apply to editable groups; linked or locked subtrees require their existing ownership controls.

Character actions become ordinary action timeline clips. Object presets generate ordinary transform keys; **Open Dope Sheet / Graph Editor** exposes them for precise editing, retiming and deletion. They do not introduce a separate object clip type. Turn on a character stays on Y to keep it upright. Object axes are in parent-group space, or scene space without a parent. Spin uses intermediate keys and constant speed to preserve complete revolutions; swing is limited to 90 degrees each way. Cyclic float, swing and pulse return to the original transform. Move, lift, lower and turn hold their resulting transform after the last key, subject to any later authored keys.

## Preview and apply

Set Start and Duration. Choose axis/distance, angle or scale multiplier when relevant. **Preview in new window** opens a draft snapshot from the editor view; press Play there to loop the preset interval. The preview does not apply changes to the editor or its recovery copy. Close it and use **Apply Preset** when ready. Undo restores the previous project. Saved projects and movie frames use the existing native sampler.

Travel and chair cards require their dedicated destination or chair setup before previewing/creating. Start/Duration transfer to walking setup; for the chair tool they define the walking start and arrival. The chair setup then adds its turn and sitting duration.

Overlapping actions or transform keys are rejected unless Replace is enabled. Replacement removes conflicting independent actions or keys in the interval; neighbouring transform interpolation can also change. Travel ownership, linked contacts and locks cannot be overridden by this checkbox. Extend scene to fit controls whether the scene may grow. This library supplies authored motion; automatic obstacle routing, physical simulation, advanced activity gestures and particle effects are not added.

Source port attribution and coverage: [2D handover](2d-handover.md#native-animation-preset-library). Run `node scripts/smoke/native3d.mjs --presets-only` after building.

## Try a preset directly on stage

Click a character-action or object-motion card to play a temporary draft on the
main stage. It does not add timeline clips/keys, change the playhead, save,
autosave or create an Undo entry. The draft may temporarily replace overlapping
ordinary actions for viewing; **Apply Preset** still checks the saved scene and
requires explicit replacement where applicable. Travel, chair and contact cards
need their destination/object setup first.

A stage banner labels the draft and offers **Stop preview**. **Preview on stage**
replays your current Start/Duration settings without reselecting a card.
**Stop stage preview**, Escape, another selection, timeline scrubbing or editing
restore the saved pose. The preview also restores it at the end. Camera navigation
remains available during preview. **Preview in new window** is still available.
Exports stop the temporary preview and use saved animation only. Press **Apply
Preset** to add the chosen animation and make it editable on the timeline.

Deleting a travel bar removes its generated movement keys and restores its start
position when no independent transform keys remain. Shared endpoints and other
authored keys are retained. Undo restores the deleted movement.

## Expanded library

The library also includes:

- **Character sequences:** Greet (wave then nod), Wave twice, and Acknowledge (nod then idle). Total duration is divided into separate editable action clips; each part needs at least 0.1 seconds.
- **Character cycles:** Walk, Natural walk, Jog and Run cycles without adding travel keys. Any existing transform movement still applies.
- **Object motion:** Move out and return, Hop, Bounce and settle, Reverse spin, and Rise and spin.
- **Object emphasis:** Shake, Wobble and settle, Grow and hold, and Shrink and hold.
- **Object paths:** Circular orbit, Figure-eight and Zigzag travel.

New cards load appropriate starting values: small distances for shake, a small wobble angle, and a 0.5 multiplier for shrink. Grow requires a multiplier of at least 1; Shrink uses at most 1. Hop/bounce height and orbit/figure-eight radius must be positive. Orbit and figure-eight use Axis as the plane normal (Y means the X/Z plane). An orbit starts at the current position with its centre offset by one radius, and returns there; it does not attach to another object. Figure-eight is centred on the starting point. These paths are sampled into editable keys and maintain object orientation.

Shake, wobble, float, move-return, hop, bounce and complete paths return to their starting transform. Zigzag advances by Distance with sideways deviations at 20% of that distance. Rise and spin holds its new height after one revolution. Hop/bounce are authored upward keyframe arcs, not gravity or rigid-body simulation. Conservative collision protection may alter their visible path; preview before applying.

Expanded regressions sample decreasing bounce peaks, path extrema/endpoints, reverse rotation, combined rise/spin, scale changes, sequence segmentation, minimum durations, UI defaults and setup handoffs.

## Object interaction cards

Hold, Carry, Push, Pull/Drag, Hands on stationary object and Release open the shared **Object Interactions** setup tool. They require a character/prop pair and contact preview before applying. See [Object Interactions](native-object-interactions.md) for timing, hand support, collision behaviour and release limitations.

## Native communication catalog

42 new character motions appear in Communication, Head & attention, Gestures,
Character poses and Reactions. They use normal editable action clips and work
standing or on linked chairs. See [gesture names and limits](native-character-gestures.md).
