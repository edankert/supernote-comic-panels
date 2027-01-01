---
type: "[[change]]"
id: CHG-20261223-Taps-On-The-Working-Page-Answer-Faster
title: "Taps on the working page answer faster, and each tap is timed in the device log"
status: merged
owner: unassigned
created: 2026-12-23
updated: 2026-12-23
source: ["The owner, 2026-12-22; his words are quoted in TASK-0076."]
commit: ""
pr: ""
impacts: []
platforms: []
issues: []
features: ["[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"]
reviewed_by: ""
review_date: ""
review_verdict: ""
related: ["[[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]", "[[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Taps on the working page answer faster, and each tap is timed in the device log

## Summary
Every tap on the plugin's working page now takes half to a third of the time it took on the Mac, and nothing that is planned or drawn changed. Each tap and each device read at opening now writes its time to the device log. The change is not on the Supernote yet.

## Impact
No `SUR-*` surface notes exist in this repo, so the screens are named here.
- **Main page, picture.** Selecting a border of the page takes about a third of the time it took. Moving an older line, and a pick in Border width or Border colour with lines planned, take less than half.
- **Main page, picture.** A tap where the plugin already knows the answer, such as the same tap outside every panel again, no longer shows "Looking for the panel…" first. The page then repaints once instead of twice.
- **Main page, selection row.** Undo answers at once when it goes back to a plan that was shown before.

## What became faster, on the Mac
The numbers are medians in ms from `npm run speed`, on a page of 10 panels and 400 pen strokes with 15 planned requests. The Supernote runs this code roughly 10 to 20 times slower.

| Tap | Before | After |
| --- | --- | --- |
| Select a border of the page | 115 | 44 |
| Move the oldest planned line | 274 | 106 |
| Border width, nothing selected | 277 | 103 |
| Border colour, one panel selected | 218 | 81 |
| Select a panel | 27 | 16 |
| Undo | 4.9 | 0.4 |
| Opening the plugin, calculation only | 12.8 | 2.8 |

## Contracts
- New files: `src/fastWalls.ts` paints level and upright lines into the walls as rectangles; `src/openSpaces.ts` remembers the spaces that reach every edge of the page; `src/tapClock.ts` collects the times of one tap.
- New device log lines: "CPTIME tap time: …" once per tap, "CPTIME open: <read> N ms" once per device read at opening, and "CPTIME open: usable after N ms". The existing "CPTIME replay" lines are unchanged.
- `npm run speed` runs the measurement in `__tests__/speed/`; `npm test` leaves it out. `testing/tapPage.ts` builds its page.
- Draw and `src/supernote.ts` are unchanged; no device call was added, removed or moved. The shared files are unchanged.

## Migration
None.

## Verification
- `npm test` on 2026-12-23: 42 suites, 1199 tests passed (38 suites and 1170 tests before; no existing test changed).
- `npx tsc --noEmit` and eslint were clean, and `cmp` finds the shared files identical.
- Not run on the Supernote: [[TST-0010-One-Working-Page-On-Device]].

## Documentation Coverage (All Types Considered)
- features: not-applicable
- requirements: not-applicable
- tasks: updated
- issues: not-applicable
- tests: not-applicable
- workflows: not-applicable
- decisions: not-applicable
- risks: deferred
- changes: new
- snapshot: deferred

## Follow-ups
- [ ] Install on the Supernote and read the `CPTIME` lines with `adb logcat -d -s ReactNativeJS | grep CPTIME`; put the times in [[RISK-0009-Working-The-Plan-Out-Again-May-Be-Slow-On-The-Supernote]].
- [ ] Moving an older line still works every later request out again (F3 in [[TASK-0076-The-Working-Page-Answers-A-Tap-Quickly]]).
