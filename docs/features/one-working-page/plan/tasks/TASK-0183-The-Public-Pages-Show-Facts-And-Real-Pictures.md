---
type: "[[task]]"
id: TASK-0183
title: "The public pages show facts and real pictures"
status: done
phase:
owner: agent:claude
created: 2026-12-30
updated: "2026-12-30"
source: ["Chat, 2026-12-30, two messages: factual texts and real pictures; the new title picture is accepted"]
parent: "[[REL-0001-v1.0.0]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0178-What-Can-Be-Prepared-For-Publishing-Is-Ready]]", "[[REL-0001-v1.0.0]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The public pages show facts and real pictures

## What this gives
Someone who finds Comic Panels on GitHub or InkHub sees what the plugin looks like, and reads plain facts in place of slogans.

## Steps
- [x] The title picture has the subtitle "A Supernote plugin that draws comic panels in a note" and five factual lines. Accepted on 2026-12-30.
- [x] Five real pictures from the tablet stand in `docs/images/` as `2-working-page.png` to `6-help-page.png` (taken 2026-12-30, 09:20 to 09:22, on a Manta with versionCode 60; I looked at each one): the working page with panels, a selected line with its grips, Page set-up, the help page, and the note after Draw. No handwriting, no name of a private note and no other private thing is on them.
- [x] The five pictures are accepted (2026-12-30). Condition: their names are numbered, so that they sort in the right order with the title picture as number 1. Version 1.0.0 may then be published.
- [x] The six pictures are numbered, so they stand in the right order by name: `1-title-picture.png` comes first.
- [x] The README shows them, each with a text for people who cannot see it. The same five serve for InkHub, in this order: working page, slanted line, note after Draw, Page set-up, help page.
- [x] `npm ci`, which GitHub runs first, works again. `package-lock.json` said version 0.1.0 for `@istanbuljs/schema`, while its own download address says 0.1.6; found on 2026-12-30 by trying the checks in the public copy.
- [x] The public copy holds them, and its own checks pass. (2026-12-30: first commit 9b5fc27 at https://github.com/edankert/supernote-comic-panels, CI green)

## Not in this task
No change to the plugin itself: no code of the plugin, no version, no build.

## Handoff, 2026-12-30 09:25 (settled: published at 09:35)
- **Waiting for:** The owner's answer on card 95dcca658b8c: are the five pictures good, and may 1.0.0 be published with them?
- **Done:** the title picture, the five pictures, the README, the lock file. The script that saved the tablet's screens is stopped. GitHub's checks passed at 09:21 in a public copy on the Mac, made before the pictures: `npm ci` with a fresh cache, `run-tests.py --ci`, the validator and the snapshot check. The cache in `~/.npm` gave "File exists", so use `npm ci --cache <new folder>`. GitHub itself runs Linux and Node 20, which was not tried. A copy with the pictures was made at 09:23; its search found nothing private.
- **Next, after the yes:** make the public copy again from the last commit, run its checks, make the first commit there as "edankert" with the no-reply address, create `edankert/supernote-comic-panels`, push, wait for CI, tag `v1.0.0`, add the release with `ComicPanels.snplg` (md5 80476ac8320bf7f2a1531f0f01eefaa6), download it and compare. Then set REL-0001 to `released`.
- **Set aside:** a picture of the Layout page. Reported: that page looks dull and empty. Required for the next version: a grid ([[FEAT-0016-The-Layout-Page-Shows-Its-Layouts-In-A-Grid]]). The help page took its place.
