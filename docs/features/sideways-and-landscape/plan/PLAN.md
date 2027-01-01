---
type: "[[plan]]"
title: "Sideways and landscape notes: plan"
status: done
owner: user:owner
created: 2026-12-30
updated: 2027-01-01
source: ["Chat, 2026-12-30, about mending landscape before the release"]
implements: ["[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"]
related: []
---

# Sideways and landscape notes: plan

## Delivery sequence
1. [[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]]: the pages, in `App.tsx`, `src/MainLayout.tsx` and `src/TemplatesPages.tsx`. It needs no tablet until the end.
2. [[TASK-0185-Draw-Puts-Everything-In-Its-Place-On-A-Landscape-Note]]: Draw on a landscape page. First the tests' stand-in for the Supernote learns what the tablet does, then "Layer", then "Template".
3. [[TASK-0186-The-Texts-Say-That-Sideways-Works]]: the README, the help and `CLAUDE.md`.
4. `npm run both-ways` once, the independent review of the feature, and the release note for 1.0.1 (`tools/skills/release-prep/SKILL.md`).
5. With the owner's yes, a build goes on the Manta and the owner walks [[TST-0014-Sideways-And-Landscape-Notes-On-Device]].
6. With the owner's yes, 1.0.1 is published. The upload to InkHub is the owner's own.

Tasks 1 and 2 both change `App.tsx` or the tests of the screens, so they are done one after the other.

## Dependencies
- **Hard:** a try on the Manta for "Template" on a landscape page. What the Supernote does with a sticker the plugin wrote for such a page was never seen.
- **Soft:** what the session of Drawing Guides finds for the same sticker box (its TASK-0175). Read it before starting task 2; that repo is only read, never written.

## Files shared with other repos
These must stay the same, byte for byte, in the repos that share them. They are changed in the other repo first and copied here, never edited here.

| File | Changed first in | Could this work need it? |
|---|---|---|
| `src/ListWindow.tsx` | Drawing Guides; Tone Fill has it too | Not expected. It goes by the height it gets. |
| `src/PanelPicker.tsx` | Drawing Guides | Not expected. It also holds a `ListWindow` that Layer, Layout and Clear use. Its picture page is not used here. |
| `src/DropDown.tsx` | Drawing Guides | Perhaps, when an open list does not fit in a low window. |
| `src/Look.tsx`, `src/HelpPage.tsx`, `src/geometry.ts` | Drawing Guides | Only when a measured fault lies there. |
| `src/note-file.ts` | supernote-plugins-common | Perhaps. `pixelPoint` turns stored points into page pixels, and this was never tried on a landscape page. |

When one of them has a fault, the task writes down the fault and the measured case, and the change is asked for in the repo it comes from.

## Open questions
- **How the working page is laid out in a window wider than high.** The owner is asked by card. The two choices are in [[TASK-0184-Every-Page-Works-On-A-Tablet-Held-Sideways]], "Open choice". It holds up only that layout, not the rest of the plan.
- What happens when "Template" cannot copy without a tap in the lasso menu is settled for now in [[TASK-0185-Draw-Puts-Everything-In-Its-Place-On-A-Landscape-Note]], "When the file way cannot be proven".
