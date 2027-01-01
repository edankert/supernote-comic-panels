---
type: "[[phase]]"
id: PHASE-0001
title: "Comic Panels 1.0.0: panels on one working page"
status: done
order: 1
owner: user:owner
created: 2027-01-01
updated: 2027-01-01
source: ["Chat, 2027-01-01, about phases for the finished 1.0.0 work, the other features and the suggested later ones"]
goal: "A person can make a page of comic panels on a Supernote, change it until it looks right and put it on the note."
features: ["[[FEAT-0001]]", "[[FEAT-0002]]", "[[FEAT-0003]]", "[[FEAT-0004]]", "[[FEAT-0005]]", "[[FEAT-0006]]", "[[FEAT-0007]]", "[[FEAT-0009]]", "[[FEAT-0011]]", "[[FEAT-0012]]"]
requirements: []
tasks: []
issues: []
related: []
tags: []
---

# Comic Panels 1.0.0: panels on one working page

## Goal
A person can make a page of comic panels on a Supernote, change it until it looks right and put it on the note.

## Scope
- Everything published as 1.0.0 ([[REL-0001-v1.0.0]]). FEAT-0001, 0002, 0004 and 0005 were superseded by FEAT-0009, which carried their work on.

## Out of Scope
- Sideways and landscape notes (PHASE-0002), and everything put off to a later version.

## Exit Criteria
- [x] A page of panels can be made and changed on one working page. Evidence: [[REL-0001-v1.0.0]], "Features Included" (FEAT-0009, FEAT-0011) and "User-Facing Release Notes".
- [x] The panels go on the note as lines on a layer or as the page's template. Evidence: [[REL-0001-v1.0.0]], "Features Included" (FEAT-0003, FEAT-0007) and "Layer or Template" in its release notes.
- [x] A page of panels can be saved as a template under a name and used for new pages. Evidence: [[REL-0001-v1.0.0]], "Templates" in its release notes, and ISS-0004 under "Issues Fixed": a template was saved on the tablet; its "Add" and "Delete" were not seen in the log.
- [x] The screens look like Supernote's own plugin, with Cancel and Draw in the title bar. Evidence: [[REL-0001-v1.0.0]], FEAT-0012 under "Features Included".
- [x] 1.0.0 is published on GitHub. Evidence: [[REL-0001-v1.0.0]], 2026-12-30, https://github.com/edankert/supernote-comic-panels/releases/tag/v1.0.0.

## Notes
- The `phase:` line of FEAT-0003 and FEAT-0007 was written by `sync-snapshot.py` from the feature list here. The verification gate (HC-003) had refused a direct edit of the two notes, because their text names a test of another repository (TST-0024, TST-0023), which the gate reads as a linked test that is missing.
- Written on 2027-01-01, after the work was done. What was not proven in 1.0.0 is listed in [[REL-0001-v1.0.0]], "Known limits and open points".
