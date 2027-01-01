---
type: "[[issue]]"
id: ISS-0012
title: "The public notes hold the owner's words as quotes"
status: open
phase: "[[PHASE-0002-Comic-Panels-1-1-Sideways-Landscape-And-Quicker-Changes]]"
owner: agent:claude
created: 2027-01-01
updated: "2027-01-01"
source: ["Request of 2027-01-01, during the publishing of 1.1.1"]
reported_by: "user:owner"
question: ""
severity: medium
component: "docs, the copy script"
parent: ""
related: ["[[REL-0003-v1.1.1]]", "[[TASK-0221-The-Notes-State-Decisions-Without-Quotes]]"]
tests: []
tasks: ["[[TASK-0221]]"]
---

# The public notes hold the owner's words as quotes

## Problem
Anyone who opens the repository on GitHub can read what the owner wrote in the chat, word for word, in the project notes. The public copy turns the first name into "the owner", but it leaves the quotes. About 800 lines in 345 files have one, and about 160 more say that the owner said or asked something.

## Expected
The notes stay public. They say what was decided and when, in plain words of their own. They hold no direct quote of the owner and no "said" or "asked". The full name may stay in LICENSE, README.md and the author field of `PluginConfig.json` (decided 2027-01-01).

## Actual
The quotes have been public since 1.0.0. The files of 1.1.1 were pushed on 2027-01-01 with quotes in them, about a minute before the request. The release page and the download of 1.1.1 wait for the cleaned notes.

## Evidence
- The notes template, the playbooks `issue-intake` and `ad-hoc-intake`, and the decision record the cockpit writes all ask for literal words, so new quotes keep coming until those change. They belong to project-os and the cockpit, not to this repository.
- A count on 2027-01-01 found about 4,800 lines with such quotes in the nine public repositories that use project-os.

## Next Actions
- [x] [[TASK-0221-The-Notes-State-Decisions-Without-Quotes]]: clean the notes here, and let the public copy refuse a quote.
- [ ] The same rule for the other public repositories and for project-os itself: agreed 2027-01-01, after the rule is discussed.
- [ ] The older versions on GitHub still show the quotes. Overwriting them is agreed (2027-01-01) and follows once the cleaned notes are in.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> May the older versions on GitHub be overwritten once the cleaned notes are ready?
> Decided: yes, the older versions are overwritten too. The downloads and release pages stay.

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> Do the other public repositories follow the same rule?
> Decided: yes. First the rule goes into project-os, then each repository is cleaned in its own session. Before that, the rule itself is discussed: what it means for new notes, what it means for everything already public, and what can be deduced about a person from it.
