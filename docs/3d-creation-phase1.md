# 3D creation and reusable animated resources

Implemented locally, 24 December 2026. These tools extend native 3D authoring;
they do not implement AI generation, mocap, dynamics or headset sessions.

## Build real 3D geometry

Open **Scene > Build 3D Shape...**. Choose soft box, ring, bottle, vase, bowl or
extruded plate. Set dimensions in metres, colour and detail. Revolved shapes use
radius/height profile pairs; an extrusion uses X/Y outline pairs and a depth.
Profiles must finish on the rotation axis. Closed outlines cannot cross themselves.
Bevels currently require a convex outline with enough clearance at every edge.
Use zero bevel for a concave shape.

**Preview 3D shape** opens an independent draft. **Add 3D shape** commits one
Undo step. New shapes rest on their base at the working-view target. Select one
later and choose **Inspector > Edit 3D construction...** to change its recipe.
Editing a duplicate creates an independent mesh and keeps the other instance.
Release contact/support/animation links before rebuilding geometry.

Select a closed drawing and click **Use selected closed drawing outline** to
extrude its local outline. Its placement, rotation, scale and parent are copied;
the original drawing remains separate. Depth follows the drawing's local normal.

The result is a self-contained embedded GLB. `.stage3d` and saved resource files
also retain the editable recipe and source hash. A raw GLB exchange contains the
built mesh, without these editor recipe controls. This is modest parametric
modelling, not vertex editing, sculpting, booleans or a solid-body simulator.

## Find characters and animals

Open **Scene > Characters & Animals...**. Search by name, species, country or
clothing; filter category and visual style. Preview first, then Add. This initial
collection contains the existing Amaka/Tunde pilots and a licensed stylised Fox
sample. It is not a completed realistic or culturally diverse character library.

**Import another 3D model** opens the existing model preparation workflow. Use
licensed GLB/glTF resources; OBJ is appropriate for static props. Review scale,
rig and clips before adding. Imported animal rigs play their own clips; native
humanoid gestures and lip sync are not automatically compatible.

Select a resource and expand **Inspector > Asset identity, clothing & source**.
Record the creator, licence/source URLs, species, design context, cultural
description and garments. Draft/Reviewed is the author's review declaration,
not a legal, cultural or realism certification. Metadata on a model asset is
shared by instances. **Download source credits** saves its description as JSON.
These labels describe existing geometry; they do not generate faces or clothes.

## Sequence embedded animations

Select an animated imported model. Expand **Inspector > Model animation clips**
and choose **Build animation sequence...**. Set the start time. Each step selects
one original clip, source range, duration per repeat and repeat count. Add more
steps; Preview first, then **Apply sequence**. Extend scene is explicit. Conflicts
with existing clips are refused rather than overwritten.

For example, Walk at two seconds per repeat × three, followed by Run for one
second, creates four normal editable timeline bars. Change their timing, delete
or Undo using existing timeline tools. Source ranges affect which frames play;
duration affects speed. This tool reuses supplied animation, without generating
gaits, automatic obstacle avoidance, foot planting or root travel. A Walk clip
may be in place: use a separate authored transform/path when translation is needed
and inspect foot sliding. Transitions remain cuts between authored clips, without
new crossfade or motion-matching behaviour.

## Keep a reusable resource

Choose **Keep selected resource in library** in the asset-description section.
It saves a complete unparented resource or group, its assets, source metadata,
construction recipe and model animation bars. Select a complete group when parent
placement or linked props must be retained. External ownership/contact links
must be resolved first. Saved-resource duration includes model clip ends.

Open **Characters & Animals > Saved browser resources** to preview or reuse it.
The browser library uses IndexedDB on the current origin, not a cloud account.
Use Production Studio's resource export/import for a portable backup; clearing
browser data can remove this local library. Previewing leaves the editor intact.

## Verification

`npm run test:creation` builds and checks geometry budgets/finite normals, floor
pivots, invalid outlines/bevels, source metadata, animation ranges/repeats/conflicts,
locks, clone isolation, Undo/Redo, independent previews, the actual animated Fox,
reverse seek, save/reopen, browser library reuse and credit downloads. Existing
asset/import, resource, production/export and tutorial suites cover integration.
Future authorized releases run the new workflow in normal local/hosted acceptance.

After building, `node scripts/smoke/native3d.mjs --creation-integration-only`
runs the focused resource/import/setup/retarget/production/creation/window/tutorial
checks together. It does not deploy anything.
