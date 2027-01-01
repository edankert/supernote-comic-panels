---
type: "[[risk]]"
id: RISK-0015
title: "The tag of the shape mark is a stored format that later versions must keep reading"
status: open
owner: user:owner
created: 2026-12-28
updated: 2027-01-01
source: ["Risk scan of part 2 of TASK-0117, 2026-12-28: the plugin now stores data on the note"]
likelihood: low
impact: medium
mitigation: ["[[TASK-0117-A-Panel-Without-A-Border-Keeps-Its-Exact-Shape]]"]
related: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
---

# The tag of the shape mark is a stored format that later versions must keep reading

## Description
Draw puts a white mark on the note whose tag holds the shape of every panel without a border (`src/shapeMark.ts`). Notes keep that tag for as long as they exist. A later version that writes or reads it differently loses the shapes of older notes, and an older version meets tags it does not know.

The tag is `cp1|<id>|s1|<counter>|<width>x<height>|<shapes>|<check>`. The shapes are separated by `;`, each as the x and y of the top left, top right, bottom right and bottom left corner and then the top, right, bottom and left border width, all in page pixels with at most one decimal. The check is FNV-1a, 8 hex digits, over `<counter>|<width>x<height>|<shapes>`. The tag is at most 2000 characters; the oldest shapes are left out first.

Since TASK-0211 there is a second place with the same format. A Draw with "Template" keeps the shapes in a `tEXt` block of the background PNG, under the keyword `ComicPanels shapes`, right after the first block. Its text is `s1|` and then the settings of the tag, `<counter>|<width>x<height>|<shapes>|<check>`, with every shape, since a picture has no limit of 2000 characters. A mark on a layer wins over the block. Both are read by `src/shapeMark.ts`, and a further format needs its own version letters in both places. It was tried on a Manta with 1.0.10 (2027-01-01, [[TASK-0211-Template-Keeps-The-Shape-Of-Panels-Without-A-Border-In-The-Picture]]): the panel without a border was still there when the page was opened again.

## Mitigation
- The part `s1` carries the version. TASK-0131 added the part `s2`: the same fields, and it says that the mark's layer holds every border of the page, so the page opens with only that layer ticked. The reader reads both. A further format takes `s3` and keeps the readers of `s1` and `s2`. Versions 0.0.39 to 0.0.42 do not know `s2`: they count past it and lose the shapes it holds.
- The counter is the fourth field in every version, so a version that cannot read a newer mark still counts past it.
- A tag that is damaged, of an unknown version or for another page size is ignored, and the plugin finds the place from the page as before. Tests cover this.
- The mark is no border and no white mark, so a version that does not know it draws and finds panels as before. Versions 0.0.38 and older would take it for a white mark of this plugin: their Start again deletes it.
- A later line with this plugin's tag, such as the white gap lines of TASK-0121, needs a part letter other than `s`, `b` and `w`, or must be handled by every reader of `w`.

## Triggers
- A panel without a border comes back in another place after an update.
- A change to the shape of `KeptShape`, or to the tag.
