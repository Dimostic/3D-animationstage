# Compact timeline and separate tool windows

Available in the production 3D workspace. The timeline now keeps Play/Start, current time,
duration, tracks and an Editing Panels heading visible. Add, Playback, Edit,
View & Range, Editing Panels, and Time & Keys are collapsed by default.
The existing timeline divider still changes the stage/timeline balance.

## Separate editing windows

Expand **Editing Panels** above the tracks, then choose a tool:

- **Clip Properties** — opens when selecting a bar; edits timing and action/shot
  settings without growing the track area.
- **Camera Studio** — Start/Finish composition, monitor, storyboard and shot preview.
  Its stage-toolbar shortcut and tutorial practice scene open the same window.
- **Camera Presets & Shots** — face/full-body/scene framing and shot composer.
  The saved-shot list is inside this window, collapsed until needed.
- **Animation Tools** — ghost poses, trails, and Dope Sheet/Graph Editor launchers.
  The detailed key editors retain their existing resizable modal dialogs.
- **Speech & Captions** — audio import/generation, speaker/caption editing and style.

The original controls are moved, not copied. IDs, handlers, draft inputs, project
data and Undo history stay the same. Selecting a clip reveals its properties;
editing camera framing in the viewport closes the overlapping properties window
and reveals the existing camera inspector. Tool search opens the appropriate
window and expands its sections before focusing the found control.

## Window controls

- Drag the title to move it. Default placement leaves project controls and tracks
  accessible. **Place → Left side / Right side / Floating** positions the overlay;
  side placement does not reserve a new column or shrink the 3D renderer.
- Drag any edge or corner to resize. The gripped bottom-right corner remains
  available. Contents scroll independently.
- **Collapse** leaves a compact title bar. Expand restores the contents.
- **Minimize** moves the window to a bottom restore tab; its draft/content stays
  alive. A minimized Camera Studio can keep its monitor/preview active.
- **Maximize / Restore** uses the available workspace or restores the prior size.
- **Close** hides the window; inputs remain in the current session. Camera Studio
  also ends its preview override when closed, as it did when its section collapsed.
- A launcher or restore tab reopens minimized/collapsed tools. **Close Tools**
  appears while any window is open and closes them together.

Focus a title and use arrow keys to move (Shift: larger steps). Focus a resize grip
and use arrows to adjust dimensions. Escape cancels a drag, or closes the focused
window; camera-frame/grip modes retain their existing Escape cancellation.
Windows stay inside the viewport on resize/mobile. Positions, sizes and side
placement are browser preferences. They open closed on a normal fresh workspace;
explicit workflows such as the practice lesson can open their relevant window.

Expand Stage hides tool windows temporarily. Restore Workspace brings back their
state. Reset Layout closes them, restores geometry and collapses advanced timeline
menus. Existing Scene/Inspector/Timeline visibility and resizing remain separate.
Tool windows are inert while a scene update is loading, like the main editor.

The main timeline no longer contains full camera, speech, animation or clip-editor
forms. Longer Camera Studio explanations are under Camera Studio help. The single
renderer, scene format, animation sampling and export behaviour do not change.

Verification: build then `node scripts/smoke/native3d.mjs --tool-windows-only`.
Regression covers initial collapsed defaults/visible tracks, every window control,
drag/resize/keyboard cancellation, search, draft retention, scene isolation,
stored geometry, mobile bounds and Reset Layout. Existing workflow tests open
their newly collapsed controls explicitly; shared test helpers close windows
between checks so one workflow's overlays do not obscure the next workflow.
