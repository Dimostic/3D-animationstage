# Model import and GLB preparation

Use **Import 3D Model** in the Scene panel. The editor accepts:

- Self-contained, uncompressed GLB files.
- glTF 2.0 JSON with base64-embedded buffers and textures.
- A folder or ZIP containing a glTF and its referenced buffers/textures.
- OBJ polygon props, alone or in a folder/ZIP with MTL libraries and textures.

Choose **model / ZIP**, or **Choose folder** for a complete directory. ZIP folders
and escaped filenames are resolved relative to the selected glTF. Packages with
multiple models ask which one to prepare. Unrelated Finder metadata files are
not offered as models. Missing resources stop preparation with the missing path;
the importer does not fetch external URLs or substitute missing textures.

Preparation stays in the browser. It combines buffers with aligned offsets and
embeds PNG/JPEG/WebP textures into a GLB. Existing mesh/accessor data, skeletons,
morphs, animation channels and materials are retained without an exporter
round-trip. Buffer-level labels/metadata are not retained when buffers are
combined; a warning identifies that case. Unknown optional extensions receive a
warning, while unsupported required extensions stop preparation. This is not a
universal DCC converter, shader baker or rig retargeter. Keep the original source
package on your computer for further authoring.

## Review before adding

The review shows meshes, geometry triangles, bones, embedded clips and file size.
Set **Object name**, **Uniform scale** and XYZ placement. glTF uses metres and
Y-up; imported coordinates are retained. Unusual bounds prompt a size check.
Scale affects the scene object; **Download prepared GLB** keeps source scale.

**Preview in new window** opens an independent scene containing the prepared
model and a light. Use Play and the time slider to inspect its animation. Allow
popups for this site if required. Closing or cancelling the import does not
automatically close an already opened preview window.

![Actual app: review prepared model](../assets/studio3d/tutorials/pictures/model-import-review.png)

Only **Add to Scene** stores the embedded GLB and creates a model object. Cancel
or Escape discards preparation without adding an object. Cancel remains available
during preparation; late results cannot overwrite another import or a replacement
scene. Add supports Undo/Redo. Save/reopen, independent playback and exports use
the same self-contained GLB. The editable project stays `.stage3d`, format v26.

Imported rigs can play their embedded clips. They do not gain native Amaka/Tunde
presets, lip sync or body-contact behaviour automatically. Use
[model inspection](native-model-review.md) after import to review bones, morph
channels and clips.

## Initial limits

Packages support up to 256 entries, 64 MiB of expanded data, and 32 MiB per resource
or ZIP input. The final GLB, including JSON, must fit within 32 MiB. The importer
checks archive directory bounds, resource checksums and streamed expansion limits.
Ambiguous/case-conflicting paths, traversal, symbolic links, encrypted/multi-volume
ZIPs and missing/corrupt resources are refused. ZIP64 and other archive formats
are not supported in this first increment. Nothing is extracted onto a server.

Draco, Meshopt and KTX2/Basis compressed resources need decoder support that is
not enabled here. Export an uncompressed glTF/GLB instead. FBX/USD/Blender
conversion is not implemented.

## Checks

Run `npm run test:model-import`. Coverage includes multiple buffers, texture
embedding and decoding, retained skeleton/morph/animation data, real folder and
ZIP selection, independent textured/skinned preview, prepared-file download,
placement/scale, Add/cancel, Undo/Redo/reopen, multiple model choice, missing/remote
resources without network escape, archive bounds/checksums/limits, cancellation,
scene replacement and mobile dialog bounds. Fixtures are original generated assets.

## OBJ static props

Choose the OBJ, or its complete folder/ZIP including referenced MTL files and
textures. Paths resolve relative to each referencing file. Standalone OBJ files
without MTL use a neutral material. OBJ does not contain a skeleton or animation;
use glTF/GLB for animated characters.

Review **OBJ source orientation**: keep the source orientation, or convert a Z-up
source to Y-up. Then set **Uniform scale**, preview and Add. OBJ has no standard
metre unit: a centimetre-based prop usually needs scale 0.01. The downloaded GLB
includes the orientation correction; the scale field affects scene placement only.

MTL diffuse/emissive RGB, opacity, shininess and Pr/Pm are approximated with PBR
materials. Diffuse, emissive and normal PNG/JPEG/WebP maps support UV scale/offset
and clamp options. Other MTL properties (including bump/displacement/alpha maps)
are listed as unconverted; unsupported texture flags stop preparation. Textures
above 4096 pixels are reduced. Preview before adding; keep your original files.
Polygon faces are triangulated; triangulate complex concave faces in your source
modeller for predictable results. Lines/points are omitted. The initial limit is
2 million expanded vertices and 1000 mesh parts, within the shared package limits.

![Actual app: OBJ orientation review](../assets/studio3d/tutorials/pictures/model-import-obj.png)

Run `npm run test:obj-import` for MTL parsing, triangulation, packaged textures,
Z-up correction, portable GLB, independent preview, explicit Add, Undo/Redo/reopen,
and missing/remote resource refusal. Fixtures are original generated assets.

## Import workflow refinements

Preview supports dragging to orbit and wheel zoom with its own initial framing.
Changing OBJ source orientation preserves your object name, scale and placement.
Importing the exact same prepared GLB again reuses the project's embedded asset;
scene objects still have independent names/transforms, and existing asset setup
metadata is retained. Undo removes the new object without removing a shared asset.

OBJ preparation skips unused MTL materials (including their missing textures).
Used materials with the same texture path, UV settings and colour space reuse
the prepared texture instead of decoding and embedding it repeatedly.
