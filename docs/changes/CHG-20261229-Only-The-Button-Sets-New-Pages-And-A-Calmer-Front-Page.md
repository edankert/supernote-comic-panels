---
type: "[[change]]"
id: CHG-20261229-Only-The-Button-Sets-New-Pages-And-A-Calmer-Front-Page
title: "0.0.53: Only the button sets the values for new pages, no white after a move, and a front page that stays still"
status: merged
owner: agent:claude
created: 2026-12-29
updated: 2026-12-29
source: ["The owner, 2026-12-29, on version 0.0.52, see REF-0010"]
commit: ""
pr: ""
impacts: []
platforms: []
issues: ["[[ISS-0010-The-Working-Page-Does-Not-Fit-Sideways-Or-On-A-Nomad]]"]
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0165-A-Moved-Line-Leaves-No-White-In-A-Selected-Panel]]", "[[TASK-0166-Only-The-Button-Changes-The-Values-For-New-Pages]]", "[[TASK-0167-The-Front-Page-Lines-Up-And-Does-Not-Jump]]", "[[TASK-0168-The-Front-Page-Scrolls-On-A-Smaller-Supernote]]", "[[REF-0010-Owners-Remarks-On-0.0.52]]"]
---

# 0.0.53: new pages, moved lines and the front page

## Summary
A value set for one page no longer changes the values a new page starts with; only the button "Use for new pages" or the column "New pages" does. A moved line leaves no white in a selected panel. The front page lines up, does not jump when a message comes, and scrolls on a smaller Supernote. Version 0.0.53 with it is in `MyStyle` on the Supernote since 19:00 on 2026-12-29.

## Impact
- **New pages:** before, the last value set anywhere counted for new pages too. Now the button, between the headings "This page" and "New pages", copies the whole left column. This holds for the margins, both gaps, width, colour and "Layer" or "Template". A page on which nothing was drawn starts with "New pages" the next time.
- **Page set-up** has the row Page ("Update this page" or "Add an empty page") itself. The separate Template page is gone.
- **After a move** the old place of a line is grey like the selected panels beside it. Only the picture in the plugin changed; what Draw sends is the same.
- **Front page:** the − and + of the gaps stand above those of the rows below, the row Templates says "Save this page as a template.", and the message band always has room for two lines. The band is the same in the other plugins (`src/Look.tsx`).
- **Smaller Supernotes, upright:** on a Nomad or an A5 X everything under the band scrolls when it does not fit. Before, the rows under the picture could not be reached on a Nomad.

## Not proven
- Nobody has seen the plugin on a Nomad or an A5 X. The sizes come from the source of Supernote's own Sticker plugin, and the check was made on the Mac. Whether the pen on the picture never scrolls the page there, and what the keyboard covers, is not known.
- The greys of the border colours can show black on Page set-up until the screen draws them again. The owner sees that as an issue of the hardware.

## Checks
`npm test`: 3903 of 3903 in 149 files on 2026-12-29 at 18:55, in 68 s on a busy Mac (the limit is 60 s). tsc clean, eslint 0 errors. `npm run both-ways` was not run, since no planning code changed. A second reader found seven faults in the first version of this work; all are mended and have tests.
