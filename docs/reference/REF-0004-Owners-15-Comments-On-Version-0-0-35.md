---
type: "[[reference]]"
id: REF-0004
title: "The owner's 15 comments on version 0.0.35, and where each one went"
status: active
owner: user:owner
created: 2026-12-27
updated: 2026-12-27
scope: "project"
source: ["The owner, handwritten on pages 16, 17 and 19 of his test note EventProbe-20261222-141125-cut.note, read 2026-12-27", "The owner, 2026-12-27, after reading the review of the comments"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[FEAT-0007-Panels-Become-The-Page-Template]]", "[[FEAT-0012-The-Screens-Look-Like-Supernotes-Own-Plugin]]"]
---

# The owner's 15 comments on version 0.0.35, and where each one went

## Purpose
The owner tried version 0.0.35 and wrote 15 comments by hand. This note says what each comment reported or required, as far as the handwriting could be read, and which task or issue it became. It also keeps the pictures of the pages.

## His answer to the review
The main session reviewed the comments and suggested what to do about each. The answer came on 2026-12-27:

> [!note] Decided — 2026-12-27
> - The suggestions are agreed. The changes to functions and to the design of the pages come first in this project. Template saving and drawing on a new layer are looked into in the probe project at the same time.
> - The icons are to be redesigned, and their order and layout are open. New icons may be added. What other applications use for each of these icons is to be reviewed.
> - New or clear page: the icon looks out of place, perhaps because it is a file icon.
> - Select all and deselect all: the icons are not good enough.
> - Clear panel: the icon is a general eraser and does not show that it is for a panel.
> - Snap: the icon does not work. A magnet may be right, but it can be drawn better.

## The comments
### Page 16
| Comment | What it says | Where it went |
| --- | --- | --- |
| 1 | Saving a template has a fault to repair | Not here. The owner measures it in the probe project; recorded in [[TASK-0096-The-Clean-Up-After-A-Failed-Page-Replacement-Finds-The-Added-Page-Only-By-Its-Position]] |
| 2 | The buttons do not work well: other icons and another grouping are needed | [[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]] |
| 3 | The first save has to go to the Panels layer | Not here. The owner measures it in the probe project; recorded in [[TASK-0089-Draw-Checks-That-Its-Lines-Landed-On-The-Chosen-Layer]] |
| 4 | "Select all" and "Deselect all" can both be used when only some panels are selected | [[TASK-0101-Select-All-And-Deselect-All-Are-Two-Buttons]] |
| 5 | How do selected panels and cuts belong together? | [[TASK-0106-A-New-Line-Cuts-Every-Panel-When-None-Is-Selected]] |
| 6 | A deleted panel leaves a gap that nothing can fill | [[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]] |
| 7 | No template name is needed when the template is not saved in MyStyle | [[TASK-0102-No-Template-Name-Shows-When-The-Template-Is-Not-Saved]] |
| 8 | A line was left over; this is to be repaired | [[ISS-0006-A-Line-Was-Left-Over-After-A-Draw]] |

### Page 17
| Comment | What it says | Where it went |
| --- | --- | --- |
| 9 | A sketch of twelve icons in three rows of four: horizontal line, vertical line, grid, layout; deselect all, select all (underlined), merge, remove; snap, undo, clear, start again. | [[TASK-0111-The-Toolbar-Gets-Redesigned-Icons-And-A-New-Order]], and the order of the second row in [[TASK-0101-Select-All-And-Deselect-All-Are-Two-Buttons]] |
| 10 | A panel cannot be removed, only its border can be turned off. Open: whether single borders (top, left, bottom, right) can be turned off | [[TASK-0108-A-Panel-Without-A-Border-Can-Still-Be-Used]] and [[TASK-0109-A-Row-Sides-Turns-Single-Borders-On-And-Off]] |
| 11 | A new layout can always be chosen, and it replaces the whole page | [[TASK-0103-Layout-Can-Always-Be-Used-And-Replaces-The-Page]] |
| 12 | Lines snap to the lines beside them | [[TASK-0104-Snap-Puts-A-Line-In-Line-With-A-Border-Of-Another-Panel]] |
| 13 | Only lines of selected panels move, or all when none is selected | [[TASK-0107-A-Moved-Border-Takes-The-Borders-In-Line-With-It-Along]] |
| 14 | The outer sides of the panels can be dragged and selected too | [[TASK-0105-An-Outer-Border-Can-Be-Slanted-And-A-Slanted-One-Moved]] and [[TASK-0107-A-Moved-Border-Takes-The-Borders-In-Line-With-It-Along]] |

### Page 19
| Comment | What it says | Where it went |
| --- | --- | --- |
| 15 | The first guide is not on the Guides layer; this is to be repaired | Not here. It is about Drawing Guides and has the same cause as comment 3; recorded in [[TASK-0089-Draw-Checks-That-Its-Lines-Landed-On-The-Chosen-Layer]] |

## What the note file and the tablet showed (2026-12-27)
- No page of the note has a panels picture as its template: every page reads `style_white_a5x2` or the ruled style. So no "Update this page" has finished on this note.
- Pages 18 and 20 are empty and were made on 2026-12-25 at 23:43 and 23:37. Whether the owner added them is not known.
- Page 16 holds 20 lines of this plugin, `cp1|w6ewse|b1` to `b19` and `b21`, 6 px wide. `b20` is not in the file.
- The tablet restarted at 08:13 on 2026-12-27, so its log held nothing of the test.

## Maintenance
This is a record of one day and does not change. What is true now stands in the tasks.
