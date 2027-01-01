---
type: "[[task]]"
id: TASK-0192
title: "Update this page is quicker on a page with many strokes"
status: superseded
superseded_by: "[[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]]"
phase:
owner: agent:claude
created: 2026-12-30
updated: "2027-01-01"
source: ["Walk with 1.0.1, step 8, 2026-12-30"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "M"
due: ""
depends: ["[[TASK-0191-Update-This-Page-Works-However-The-Tablet-Is-Held]]"]
blocks: []
related: ["[[TASK-0159]]"]
tests: ["[[TST-0014-Sideways-And-Landscape-Notes-On-Device]]"]
---

# Update this page is quicker on a page with many strokes

Replacing a page with many strokes takes much less time. On 2026-12-30 a page with 862 strokes took 229 seconds.

> [!note] Reported — 2026-12-30
> The template update on this page took far too long, probably because of the many checks. Dropping the checks is being considered: they raise too many false alarms, and they take very long on pages with many lines or dots.

## Where the 229 seconds went (log of 13:55:19 to 13:59:09)
| Part | Time |
|---|---|
| Reading every point of every stroke, three times (31.5 s each) | 95 s |
| Between those reads and the comparison of the pictures: no log line; most likely the comparison of the strokes | about 52 s |
| Reading the items of the pages again and again (2.7 s for this page, 1.3 s for the page before) | about 45 s |
| Making and comparing the two pictures | about 7 s |
| The rest: the small note, the stickers, saving, waiting | about 30 s |

The checks of this run found nothing wrong: 0 pixels missing, 0 new.

## Which checks stay
Decided 2026-12-30: three checks stay, namely the comparison of the pictures, the number of items on each layer and the proof of the right page; the point-by-point comparison of strokes and the repeated reading go. See "Decision record".

## Definition of Done
- [x] The checks that stay are the ones decided on.
- [x] The log says how long each part took, so that no 50 seconds are missing again.
- [ ] The time on the same page is measured again on the Manta. (2027-01-01: not done. The Draws of 4.7 s and 8.8 s with 1.0.13 were on the page with nine panels, not on the page with 862 strokes. [[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]] has since replaced the copying of the page.)

**2027-01-01:** replaced by [[TASK-0194-Update-This-Page-Changes-The-Background-In-The-Note-File]], which takes the copying of the page out. The time on the page with 862 strokes was never measured again.

## Outcome

The plugin no longer reads the points of pen strokes, and no longer reads a page again when nothing was written since it was read. Added up from the times in the log of the 229-second run, what went away is about 164 seconds, so that page would take about 65 seconds. That is worked out, not measured.

The reads of a page's items that are left, with their time in that log: the open page at the start (5.0 s), the page after it (0.1 s) and before it (1.3 s), the open page once more before anything is written on the new page (4.7 s), the pages before and after it again in the proof made then (1.4 s), the new page with its counts (4.7 s), the proof right before the removal (open 2.8 s, before 1.3 s, after 0.1 s, new 2.7 s), and the three pages read after the removal (4.2 s).

What stays and what each protects: the count of items per layer (an item that did not come over); the plain fields and the order of the items (a copy with another pen, width, colour, box or place in the pile); the byte compare of a layer the plugin copied itself (a changed record); the picture comparison (ink that is missing or lies elsewhere, more than 1 px); the second read of the open page (ink added or changed while the page was added); the proof right before the removal (another page than the one meant); the key word count; and the refusal of a page with an item the plugin cannot copy, which rests on the two counts of each stroke.

What is no longer noticed: a copy whose points, pressures, pen angles or outline differ without a picture showing it more than 1 px away; and a stroke partly erased on the old page during the run, after the last read with the counts. Where a copy lies wrong enough for the pictures to show it, both pages now stay, where the point comparison used to take the new page away again.

Each part of a run now logs `template: part "…": N ms`, and the parts add up to the run.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2026-12-30 (user:owner)
> Which checks stay before the old page is removed? The page with 862 strokes took 229 seconds. About 145 of them went into the comparison of every stroke point by point, and about 7 into that of the two pictures. A removed page cannot be brought back with undo.
> Decided: three checks stay, namely the comparison of the pictures, the number of items on each layer and the proof of the right page. The comparison of points and the repeated reading go. Estimate of the agent: about 1 to 1.5 minutes for the same page.
