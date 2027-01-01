---
type: "[[task]]"
id: TASK-0143
title: "The last settings come back"
status: done
phase:
owner: agent:claude
created: 2026-12-28
updated: 2026-12-30
source: ["Chat, 2026-12-28, on version 0.0.45, see REF-0006"]
parent: "[[FEAT-0006-Remember-Settings-Between-Runs]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REF-0006-Owners-List-Of-Fixes-2026-12-28]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# The last settings come back

After this task, Comic Panels opens with the settings used last, and with the last choice between a layer and a template.

> [!note] Requested — 2026-12-28
> The settings are saved. Remark 8: this must include the choice between layer and template, since each person prefers one of the two.

## What changes
- Kept: layer or template, Border width, Border colour, the gaps, the margins and Snap (assumption: these are all the settings of the working page that are not about one page).
- Not kept: the ticks under Panel layers and the layer to draw on, because they belong to one note.
- Named sets come later.

## To find out first
Where to keep them. sn-plugin-lib has no store for values (FEAT-0006, "Findings"). The plugin has a Kotlin module of its own, which could write a small file in the plugin's folder; that folder survived a new build in Figure Guides. Settings that cannot be read must never stop the plugin from opening.

## Definition of Done
- [x] Failing tests first: kept and read back; a missing or broken file gives the defaults; a value from an older version that no longer exists gives its default.
- [x] The settings are still there after the Supernote restarts and after a new version is installed. 2026-12-30, test 1, after installing 1.0.0 (versionCode 58) and a restart. Passed, with a typed margin.
- [x] Help page, README and a change note are right, and `npm test`, tsc and eslint pass. (2026-12-28: `npm test` 3075 of 3075, tsc clean, eslint 0 errors.)

## Outcome
The plugin writes the settings to `settings.json` in its own folder and takes them up again, without any tap waiting for it.

The folder stayed when a new build was installed over the old one: supernote-figure-guides TST-0011, step 5, 2026-12-14, on a Nomad. It has not been seen on the A5 X2.

A file of another version keeps each value that still exists and gives the default for the others.

## Handoff
Left to do: the check on the Supernote after a restart and a new install, and a full `npm test` once the other tasks of REF-0006 are in.
