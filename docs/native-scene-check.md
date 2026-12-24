# Scene Check

Local implementation. Open **Scene > Check Scene...** or **Editing Panels >
Scene Check**. The normal tool-window controls support moving, resizing, docking,
minimizing and maximizing the panel. Moving/resizing its floating window keeps
the sample running; changing the actual stage viewport size cancels it.

**Check scene resources** reads loaded content without changing objects or keys.
It reports node/mesh counts, native and imported character resources, geometric
triangle instances, unique geometries/materials/material textures, geometry array
storage and embedded project assets. Hidden ancestors affect visible counts;
hidden resources remain loaded. Mesh, line and point geometry is inventoried.
Nested children belong to their nearest actual scene-entry root, rather than
being counted again on a parent or trusting imported node-ID extras.

**Largest items** can rank triangle instances, geometry arrays or estimated base
texture storage. Per-row texture counts and estimates are shown alongside triangles.
Select/frame opens the normal Inspector and frames visible items. Selecting hidden
items leaves visibility unchanged. The tool does not automatically delete,
simplify, resize textures, merge materials or change asset provenance.

Expand **Try a short stage sample**, choose a start and 1-5 seconds, then Run.
It uses the current stage view and existing renderer, with a 0.4-second warmup.
Results include observed animation-frame pacing, CPU-side scene update/render
submission and renderer-reported draws/triangles. No extra WebGL context, audio,
history entry or animation keys are created. The source playhead, selected object,
helpers and poses are restored. An interrupted or insufficient sample does not
produce a timing result. Close, Cancel, scene/view/quality/size changes, a hidden
tab and a time/frame budget stop the sample. Active pose/camera/path/drawing edits,
another preview, playback, loading or export must finish first.

**Use Draft quality** delegates to the existing viewport-quality control. It leaves
geometry and saved scene settings unchanged. **Restore previous quality** reverses
that viewport choice. Refresh/resample before comparing a changed scene; download
each report if you want to retain before/after measurements.

**Download report** exports only summary numbers, item names/IDs and optional
timings/environment. It includes the view, physical render size, quality, renderer
description, editor framing and first sampled camera pose; embedded asset content
is excluded. Reports are files downloaded in the browser, without uploads.

## Interpretation and limits

- Geometry bytes merge overlapping index/attribute/morph typed-array ranges;
  instance matrices, skeleton buffers, render targets and driver storage are not
  counted. This is not total CPU or GPU memory.
- Texture storage is a base-level RGBA8 equivalent, without mipmaps. Compressed
  formats, shared sources, unknown dimensions and driver allocation can differ.
- Geometric triangle counts include hidden/out-of-frustum content and ignore
  material-group visibility. Sample renderer counts depend on the actual view.
- Per-item resources can be shared; scene totals deduplicate resource objects and
  array ranges. Embedded asset size counts each project asset once, including
  unused entries, and excludes built-in native character downloads and speech.
- Frame pacing is not a GPU timer. CPU-side submission may include driver waits;
  it does not identify a CPU/GPU bottleneck. The silent stage sample excludes full
  audio/timeline/camera-monitor/editor-helper work. Movie export can differ.
- Compare the same project interval, camera, quality and render resolution on
  each computer. Browser refresh rate, other work and hardware affect results.
  Automated checks use software WebGL; they do not certify integrated graphics,
  a physical GPU, VR or headset performance.

Implementation: `scene-check.mjs`, `scene-check-ui.mjs`, optional preview timing
and completion callbacks in `world.mjs`. Saved project formats and the 2D project
are unchanged. No upstream feature port or new service/provider is introduced.

Run `npm run test:scene-check`. Coverage includes shared buffers/resources, nested
ownership, hidden ancestry, line geometry, immutable inventory/statistics, four
native characters plus props/imported content, a real silent frame sample,
report contents, source restoration, renderer reuse, cancellation, Draft restore,
ranked selection and mobile/Escape behavior.
