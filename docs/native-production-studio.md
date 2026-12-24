# Production Studio (local)

Open **Scene > Production Studio...**. The movable, resizable window shows one
workflow at a time. Normal scene editing, Undo, saving and timeline tools remain
available after closing it. These tools are native 3D adaptations of the reviewed
2D workflows; see [port inventory](2d-parity-2026-12.md).

## Scenes

Add an empty scene or an editable **Classroom, Office, Clinic, Market stall,
Living room or Bedroom** design. These are modest 3D construction examples,
not detailed architectural asset packs. Process/cycle/organisation diagrams
create editable solid blocks, extruded text and arrows from short labels.

Open, duplicate, reorder and remove scenes. **Undo collection edit** restores
collection changes; ordinary editor Undo applies to the current scene.
**Save Collection file** downloads every scene as `.stage3dset`, deduplicating
identical embedded assets. **Save Project** in the main toolbar saves only the
open `.stage3d` scene. Save the collection before leaving the tab: it is not
included in normal single-scene recovery. Limits: 20 scenes / 128 MiB file.
Preview Collection opens an independent player with Previous/Next and optional
Play next scene. Learning questions pause progression until continued.

## Coordinate

Add a character cue, choose a native movement or travel gait, duration and delay.
Choose **Together** or **One after another**, then **Preview cues**. Apply creates
ordinary editable action/route tracks in a single Undo step. Existing occupied
ranges are protected. Travel destinations are metre-based XYZ; inspect furniture
clearance and adjust routes in Travel to Point. Use Activity Kits/Contact Studio
for prop ownership, handover and other contact sequences.

Cue recipe files contain timing and character bindings, not a full scene. Import
binds by exact ID or a unique matching name. Unresolved characters stay unselected;
choose each explicitly before preview/apply. Recipes are limited to 40 cues.

## Copy movement and asset library

Copy complete independent native actions and manual pose keys from a time range
to a free interval on another native character. Linked travel, props and body
contacts stay in their owning workflow. Source motion is unchanged. This is not
universal rig retargeting or automatic partner choreography.

The Asset library keeps scenes, props and complete cast groups in IndexedDB,
separately from project recovery. Search, filter, favorite, preview, use, export,
remove and Undo removal. Include a character's linked props in its group before
saving a cast. Browser storage can be cleared: export important items. Limits:
50 items / 64 MiB each / 256 MiB total. Storage errors never silently replace the
library with an empty one.

## Learning & clicks

One optional practice question per scene supports select-one, select-many,
true/false, short answer, rubric self-review, matching and **label 3D objects**.
For labels, choose target objects and the expected word; the learner selects a
word and clicks its object on stage. Questions appear at a chosen second or only
through a click rule. Choose feedback and optional correct/incorrect scene links.

Add click or timed rules for explanations, show/hide/toggle, play/pause, seek,
question or scene navigation. These run in scene previews and exported lesson
players, not the editing stage. Scene destinations must exist in the collection;
automatic timed scene loops are refused. Backward replay requires a click.
Visibility changes are temporary and are suspended during linear movie/GLB export.
A movie cannot retain clickable learning interactions.

Preview learning scene tests the current scene; collection routing requires
Preview Collection. Learners can retry, continue and download local practice
results. These are deliberately self-graded practice tools, not secure exams.

**Export playable HTML** packages the player, scenes, audio, images and needed
native models into one file. It runs without a server/network after download.
Imported asset rights remain the author's responsibility. **Export SCORM 1.2
lesson** packages the same player and `imsmanifest.xml`; when a compatible LMS
API initializes successfully, Finish lesson sends the current practice score
and pass/fail (80%)/completed status. Local API-mock checks do not establish
interoperability with every LMS. No hosted grading, accounts or LMS administration
service is added.

## Language editions

Generate/import a language recording in Speech & Captions, edit its captions,
then save a named soundtrack here. Switching restores its self-contained audio,
caption text/style and cast assignments. Keep saved timings or sequence clips
while retaining their gaps; preview camera/gesture alignment afterwards. Up to
12 editions are embedded in the project. This does not translate or synthesize
unavailable voices or add an external speech provider.

## Review & refine

Choose a valid From/To range, preview it, or render a short 640x360/12 fps movie
proof with sound/captions. Cancel is available; the editor time/view is restored.
Review it in the video control before downloading. Full-quality exports still use
Movie Export. Proof export is linear and does not include learning interactions.

Key reduction removes redundant independent transform/manual pose keys within
position/angle tolerances, preserving first/last keys and checking samples across
each original segment. It protects locks and generated travel/contact keys.
Preview before Apply; this sampled check is not a continuous mathematical error
bound. **Time & Keys > Auto-key transforms** optionally records moved/rotated/
scaled scene objects at the playhead and preserves an original time-zero key.
It does not record a rendered skeleton or automatically capture motion from video.

Run `npm run test:production` for data/browser/portable-player coverage.

Export reliability audit, 24 December: playable HTML and SCORM exports share a bounded 32 MiB cache of bundled player/model/licence sources within the loaded editor version. Project data is rebuilt on each export. Failed fetches are retryable, source reads time out after 60 seconds, and the Scenes status shows packaging/compression progress. This maintains existing export functionality; classroom development remains deferred. Hosted acceptance closes the completed legacy editor before native tests and explicitly foregrounds the editor after offline playback. HTML/SCORM downloads have a 90-second processing budget, matching the existing proof-render budget, while still validating archive content, licence/player inclusion and no redundant source fetches.
