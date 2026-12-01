# Camera Studio and visual tutorials

Camera Studio now opens as a separate movable/resizable tool window; it no longer
occupies the timeline scroll area. See [window controls](native-tool-windows.md).
Its longer explanations are under Camera Studio help.

Local playback improvements: the timeline's **Playback view** defaults to Auto,
which follows saved shots, draft shots and active travel cameras during Play.
Choose Working View to watch from a free editor perspective, or Scene Camera to
always use the audience view. Preview windows keep their chosen camera mode.

Shots now **Hold final view** after their bars end, until the next shot. This is
the default for projects without an explicit after-shot setting as well. Camera
Studio's **After camera shots** can restore **Return to scene / follow camera**.
An active travel-follow camera still takes priority outside explicit shot bars.
To postpone that takeover, extend the shot End and keep Move duration short.
For example, Start 0, End 10, Move duration 1 zooms for one second then holds nine.
Preview windows and scene-camera movie export use the same policy.

**Scene length** changes total timeline duration with Apply length, Enter or field
blur. A successful change updates the ruler and scrub maximum and supports Undo.
Shortening never silently deletes content. A message beside the field identifies
clips/keys extending beyond the proposed end; shorten/move them first. The
requested value remains for correction while the saved length stays unchanged.
View & Range → Set Out is a separate, non-destructive shorter preview range.

**Align with Camera** above the stage copies the current scene camera position,
direction and lens into the working perspective view. It uses the camera at the
playhead, including active Camera Studio previews and travel follow cameras.
Playback pauses; you can immediately orbit, pan, zoom and edit, then click it again
to restore alignment. This does not save or change camera shots. The working view
uses the stage's aspect ratio; Camera View / the monitor remains the reference for
exact output framing at a chosen export ratio.

Available in the production 3D workspace. Open **Camera Studio** above the stage, or select a
camera bar → **Edit Start / Finish in Camera Studio**. Existing shot composer,
timeline timing and camera-inspector controls remain available.

## Findings and resulting workflow

Previously the editor view, saved camera and captured shot destinations were easy
to confuse. Moves hid their starting framing; exact shot End switched to the next
shot/gap; there was no simultaneous audience view or visual frame strip. Older
easing/destination edits could discard an explicit starting pose.

1. Select a saved shot or **New Camera Move**. New drafts start after the last
   saved shot to avoid overlaps. Set Start, End, Move duration and Speed together.
   Time remaining after movement holds Finish. Extend scene to fit controls saving
   beyond the current duration, up to 600 seconds.
2. **Edit Start View**, then Orbit/Pan/Zoom in the stage. The monitor follows the
   editor camera. Object picking/gizmo changes are blocked during composition.
   Click **Use Current Editor View** on the Start card to capture it.
3. Repeat for Finish. Exact position/target/lens controls are under each card.
   Cut/hold shots use only Finish; switching to Move exposes Start.
4. Scrub, step at 24/30/60 fps, Play This Shot or use Large Camera View. Draft
   Finish inspection is inclusive and does not jump to the next shot.
5. To change an intermediate framing, save and scrub to it, then **Split at Preview
   Frame**. The right segment opens there; edit its Start. Keep split boundary joined
   updates the previous Finish on this save. Splits preserve motion until the
   boundary is reauthored; inspect easing/speed through the join afterward.
6. Refresh Storyboard renders five actual camera pictures; click one to inspect
   that moment. It runs explicitly to limit CPU work. Edits invalidate the strip.
7. Save Camera Move / Save Camera Changes creates/updates the purple bar with
   Undo/Redo. Preview Saved Scene clears draft/shot-only overrides; use main Play
   to check all saved transitions and gaps.

Unsaved previews are labelled **UNSAVED DRAFT** and save buttons gain an asterisk.
They are excluded from saved projects and movie export. Invalid times/overlaps
keep the inputs and saved scene. Switching shots requires Save/Discard, explained
inline. Closing ends preview and restores ordinary camera/range behaviour; the
form draft remains for reopening. Opening a new project resets the studio.

Unchanged split shots retain their original easing source range. Endpoint/easing
reauthoring uses the visible Start/Finish. The older numeric camera inspector,
scene form and Replace Framing preserve the move's explicit start when updating
Finish; unrelated scene setting edits preserve split sources.

## Monitor, exact framing and limits

The monitor is another render pass from the **existing WebGL renderer**, not a
new graphics context. It renders the scene camera without editor helpers, then
draws captions. View-dependent character gaze is evaluated for the shot camera
with the editor pose restored after the extra pass. Choose landscape 16:9, portrait 9:16 or square 1:1. Large Camera
View letterboxes the same ratio; a thirds grid helps composition. Monitor width
adapts to stage height. Studio opening gives the stage usable space while keeping
the draggable divider and saved size preference. Disable the monitor to avoid its
extra render pass on slower computers.

Match movie export ratio and choose **Scene camera**, then save first. Preview
resolution, antialiasing and lighting quality can differ from final export.
Optional path guides connect camera endpoints (gold) and targets (blue); these
are helper geometry, not scene objects or collision-aware routes.

The scene format stays v17: motion source/destination, easing range and move
duration already exist. Camera shots interpolate position, target and field of
view. Targets are world-space snapshots, not automatic character tracking.
Travel-follow cameras remain separate. Curved camera splines, camera roll,
optical depth of field and camera collision avoidance are not implemented.

## Visual tutorials and safe practice

**Tutorials** opens `/assets/studio3d/tutorials/index.html`: plain text, an original
SVG infographic, actual rendered practice-frame PNGs, a workspace screenshot,
interactive schematic and troubleshooting. No audio or external service is used.
The page supports keyboard interaction and mobile layouts.

The practice link opens `index.html?lesson=camera-basics` in a separate tab:
wide hold 0–2 s, move closer 2–5 s, hold 5–7 s, return 7–10 s. Shot 2 opens in the
studio. Recovery reads and autosave writes are disabled in that tab; the ordinary
workspace and recovery copy are preserved. Manual project saving remains usable.
It is a real rendered 3D example, separate from the labelled schematic.

## Verification

Build, then `node scripts/smoke/native3d.mjs --camera-studio-only`. Included in
full native and future authorized hosted checks. Covers source-preserving edits,
split ranges, inclusive End, scrubbing/steps, protected composition, monitor
pixels versus captured camera frames, draft/export separation, storyboard,
aspect/history, shot playback, new-shot extension, overlap/close cleanup,
tutorial behaviour and practice recovery isolation. The native and codec suites
also check renderer/export integration. Test screenshots go to `tmp/`; selected
tutorial PNGs are checked into `assets/studio3d/tutorials/` and copied by build.

## Camera review and checklist

Open **Camera review & project checklist** inside Camera Studio. It starts collapsed. Check camera joins and gaps to find changes in position, viewing direction and lens; intentional cuts can be left alone. Inspect jumps on the saved timeline. For an adjoining moving shot, **Match previous Finish to this Start** updates only its draft Start; save to keep it, or discard.

Choose a subject and check head or whole-body framing through 17 evenly spaced shot samples at the selected movie ratio. Inspect any reported time. These checks use evaluated poses and bounding boxes, do not test occlusion, and can miss movement between samples. Head checks use an approximate head envelope; deliberate close-up crops may be flagged. Playback is paused and the original preview is restored.

**Compare saved & draft at playhead** captures both views at the same time and ratio using the existing renderer. Refresh after edits. Saved framing includes travel-follow cameras where applicable. Comparisons past the saved scene end require saving/extending first. The project checklist reports missing referenced assets, action/camera overlaps and muted speech; it is advisory and never blocks export. Check actual camera, aspect, range, audio and caption choices in the export dialog.
