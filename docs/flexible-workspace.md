# Arrange the workspace

Available in the production 3D workspace. See [all tutorials](../assets/studio3d/tutorials/index.html#lessons).

## Timeline beside the stage

Use **Timeline > Place** to choose **Bottom**, **Left of stage**, **Right of
stage**, or **Floating**. Left and right reserve a column beside the stage;
they do not cover the camera view. Drag the divider to change the balance.
The divider also accepts arrow keys (Shift makes larger steps), double-click
to reset, and Escape to cancel a drag.

Drag the Timeline heading to detach it into a floating panel. Its content,
playhead, tracks, selected clips and editing handlers stay in the same DOM.
The existing Workspace Timeline button hides/restores it. Collapse Stage gives
the timeline the workspace; Expand Stage temporarily hides it. Reset Layout
returns it to the bottom.

On phones, or when the central workspace is too narrow for two useful columns,
side docking temporarily displays at the bottom. The placement choice is kept
and restored when there is room. Floating stays available on small displays.

## Panels, sections and menus

- Scene and Inspector have **Float / Dock** controls in their headings.
- Inspector sections, timeline menus, navigation/snap settings and nested tool
  or dialog sections have the same control beside their disclosure heading.
  Hover or focus a heading to reveal its Float button; touch displays show it.
  Normal heading clicks continue to expand/collapse; dragging the heading floats
  the section. Dock returns it to its original form/location.
- Existing editing windows retain Place, Collapse, Minimize, Maximize and Close.
- App dialogs, search results and scene/timeline context menus gain a
  **Move window / Move menu** strip. Context menus rebuild normally on each
  invocation and keep their actions.

Floating panels, app dialogs and menus resize from **all four edges and all four
corners**. Hover an edge to see the resize cursor, then drag. Focus an edge and
use arrow keys for precise adjustment; Shift changes the step from 10 to 40 pixels.
Focus a heading to move with arrows. Escape cancels an active drag; window blur
or pointer cancellation also cancels. Content remains scrollable when smaller.

Docked Scene/Inspector keep their existing width dividers (height on phones),
and a bottom timeline keeps its height divider. Float a panel when you want to
change both its width and its height independently. Detachment is within the
editor tab; this is not a separate browser window. Browser-owned select lists,
file pickers and system confirmation dialogs use the operating system controls.

Scene/Inspector floating geometry and timeline placement/size are saved in this
browser. Editing window geometry keeps its existing preferences. Section/menu
adjustments last for the current workspace session. **Reset Layout** docks the
main panels, returns sections, closes editing windows and restores timeline
placement without editing the project.

## Implementation and verification

`flexible-workspace.mjs` manages layout, `window-geometry.mjs` supplies shared
edge geometry and pointer/keyboard behavior, and existing tool windows reuse
the same eight-edge resize math. Floating uses CSS positioning without moving
inspector controls out of their forms. A single world/canvas renderer continues
to resize with the stage. Scene schema, animation sampling and export are unchanged.

Run `npm.cmd run build`, then
`node scripts/smoke/native3d.mjs --flexible-layout-only`.
Coverage includes side docking/dividers, floating, directional resizing, drag
cancellation, browser persistence, form ancestry, normal disclosures, existing
editing windows, dynamic modal/context menus, renderer count, scene isolation,
stage collapse/focus, mobile bounds and reset. Existing `--layout-only`,
`--tool-windows-only`, `--timeline-toolbar-only` and `--camera-studio-only`
checks cover interactions with the established workspace.
