---
type: "[[task]]"
id: TASK-0221
title: "The notes state decisions without quotes"
status: done
phase: "[[PHASE-0002]]"
owner: agent:claude
created: 2027-01-01
updated: 2027-01-01
source: ["ISS-0012"]
parent: "[[ISS-0012-The-Public-Notes-Hold-The-Owners-Words]]"
effort: "M"
due: ""
depends: []
blocks: []
related: ["[[REL-0003-v1.1.1]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The notes state decisions without quotes

Someone who reads the public notes sees what was decided and when, and no words of the owner. The notes keep every fact, number and date.

## Definition of Done
- [x] No note, no line of `CLAUDE.md` or `SNAPSHOT.yaml` and no comment in the code holds a direct quote of the owner, or says that the owner said or asked something.
- [x] What a quote decided stands there in plain words, with its date. No decision, number or limit was lost or changed.
- [x] Screen texts, log lines and file names in quotation marks stay as they are.
- [x] `the copy script` stops and names the place when such a quote is left, and a test shows that it does.
- [x] The public copy was also compared with the owner's own chat messages, and no sentence of them is in it.

## Outcome
357 notes, `CLAUDE.md`, `SNAPSHOT.yaml` and the comments in the code state decisions and reports in plain words, with their dates. Numbers, dates and ids of the old and new text were compared, and the doubtful passages were read side by side. A search for runs of nine or more words that also stand in the chat leaves about 150 lines; those read are screen texts, names, technical wording and questions the agent wrote.

`the copy script` looks for the owner followed by a quotation, for the owner with a verb of saying or wishing, and for a "[!quote]" callout. It prints file, line and reason and ends with an error. A copy made from this commit passed. `publicCopy.test.js` shows the refusals with invented quotes.

Still open in [[ISS-0012]]: the older versions on GitHub, and what else a public note may say about a person.
