# Share grip and pose corrections

Open **Editing Panels > Grip & Pose Studio > Reusable corrections**. Custom
corrections are stored in the current project. This section now has search and
portable `.stage3dpreset` files for moving a correction between projects.

1. Adjust a grip or pose, name it, then **Save current grip / pose preset**.
   Saving a reusable correction does not apply it to a contact or frame.
2. Search by name or by `grip` / `pose`, choose the saved entry and click
   **Export preset file**. Export uses the saved entry, preserving the scene and
   any unsaved preview. Cancel the browser file picker to leave everything as-is.
3. Open another project and choose **Import preset file**. The correction is
   added to the project's list and selected, without changing any character.
   Duplicate names receive `(2)`, `(3)`, etc. Existing entries are retained.
4. Choose a character and, for a grip, a saved single-hand contact. Click
   **Preview preset** and inspect it. **Apply grip** or **Save pose key** keeps
   the correction on that character. Cancel discards the preview.

![Actual app: search, export, import and preview](../assets/studio3d/tutorials/pictures/correction-files.png)

Import supports Undo/Redo. Save the project to retain its imported library. Files
can also be imported before adding a character. Locked characters may receive
library entries, but preview/application still requires unlocking the character
and relevant contact object. Search changes the list only; no matching result
does not delete an entry. Clear search to see all saved corrections.

These files contain a **single grip correction or pose snapshot**, with local
joint rotations in radians and hand offsets in metres. They contain no timeline,
character model, held object, contact ownership, key strength or contact target.
Use the full project file for an animated reach/hold/return or activity kit.

The supported native Amaka/Tunde rigs share joint names. Reusing the same angles
on a different build, outfit or underlying action can change the contact point;
inspect and refine it before saving. This is not arbitrary imported-rig
retargeting, a guaranteed fitted contact, or learned motion.

Files use `animationstage3d-correction`, version 1, rig
`native-amaka-tunde-v1`, and `metres-radians` units. Values use the existing
joint/grip bounds. Unsupported versions, rigs, units, unknown fields and files
over 64 KiB are refused. Each project supports 100 corrections per kind.
Invalid files and full libraries leave existing scene data and editing previews
unchanged. A project switched during file reading cannot receive a late import.
The project format remains v26: the library uses existing `posePresets` and
`gripPresets` entries.

Run `npm run test:correction-files` for data validation and browser checks.
Coverage includes real downloads, cross-project imports, pose and bottle-grip
application, search/no-results, distinct names, Undo/Redo, invalid/large
file draft isolation, replacement-project protection and project reopening.
