---
type: "[[task]]"
id: TASK-0213
title: "Greys stay grey when a number field is on the page"
status: done
phase:
owner: agent:claude
created: 2027-01-01
updated: "2027-01-01"
source: ["Chat, 2027-01-01, on 1.0.8"]
parent: "[[FEAT-0017-Comic-Panels-Works-Sideways-And-In-A-Landscape-Note]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[TASK-0212-Panel-Layers-And-Backup-On-The-Main-Page-And-Page-Set-Up-In-Sections]]", "[[TASK-0166-Only-The-Button-Changes-The-Values-For-New-Pages]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# Greys stay grey when a number field is on the page

Every grey of the plugin could turn black on the Supernote, and a refresh did not help. The plugin's own text boxes set this off. A number is now plain text until it is tapped, so no text box is on the page while nobody types.

## What was seen

Reported 2027-01-01 on 1.0.8: every grey on the screen could turn black, and a refresh did not bring the greys back. It had happened before.

## Cause

- **The plugin paints the right greys.** The screenshot of 08:41 has them. So the black comes from how the e-ink shows the picture.
- **The Supernote has a fast way to show a text box, with black and white only.** In that way everything darker than grey 216 becomes black. It switches a text box to it when the cursor stands behind the first character with nothing selected, also when nobody types (`TextView.onSelectionChanged`, `mAutoDuWhenInput`, read in the tablet's `framework.jar`).
- **Every filled-in text box is switched to it** each time a page with number fields is built. The tablet's full log of 2027-01-01 shows it at 08:16:21 (the opening), 08:17:12, 08:17:21, 08:18:39 (ten fields, Page set-up), 08:18:56, 08:30:17 and 08:50:10.
- **Mostly only the boxes are then shown in black and white.** At 08:50:44 the tablet's report held two `DataRect` areas as large as a number field. At 08:41:45, with the greys black, it held one `DataRect [0,0-1920,2560], dataMode=1, gate=216`, as large as the whole window. The owner's two refreshes at 08:40:09 and 08:40:11 (`EPD_FULL`) did not help.
- **Not known:** what makes the black-and-white way take the whole window. The tablet had slept, woken and been turned before it, which was not tested.
- **What this change does:** with no text box on the page, this source of the black-and-white way is gone. Whether greys then always stay grey can only be seen on the Manta.
- **More:** REF-0008 of supernote-plugins-common, "Greys that turn black: a text box on the page".
- **The three black squares of 2026-12-29** (TASK-0166) were on Page set-up, which has number fields too. They were put down as a hardware issue. This cause fits them better; the log of that day does not hold these lines.

## What changes

- `src/NumberField.tsx` shows its number as plain text, in the same place, size and weight. A tap on it puts a text box there with the cursor in it and the keyboard open; when the typing ends, the plain text is back.
- The other text boxes (the name on New Template, the rename on Templates, the name of a new layer) do the same: plain text, or their hint, until tapped.
- While somebody types, the Supernote may still show greys as black. That ends with the typing.

## Acceptance

- [x] No `TextInput` is on any page while nobody types, tested for the main page, Page set-up, New Template, Templates and Layer.
- [x] A tap on a number opens the keyboard with the whole number selected (passed on the Manta, 1.0.10; one tap goes to the next number); typing, "done", closing the keyboard, leaving the page, − and + work as before.
- [x] The keyboard never covers the field typed in (`src/KeyboardLift.tsx`), upright and sideways (passed on the Manta, 1.0.10, held sideways with a low number).
- [x] Every page stands where it stood (`__tests__/uprightPlaces`), except for the kind of element.
- [x] A screen reader still hears the name and the value of each field.
- [x] On the Manta (1.0.10, 2027-01-01: every step passed, also step 9, after sleep and after turning): go back from each page to the main page; greys stay grey. Type a gap and a margin; greys are back when the keyboard closes. Also after sleep and wake, and after turning the tablet. Check with `adb shell dumpsys SurfaceFlinger` and then `adb logcat -d | grep DataRect`.

## Outcome

Built on 2027-01-01, not yet installed or tried on a Supernote. Every text box of the plugin is now `src/TapToType.tsx`: plain text until tapped, a text box while typed in. Every page stands where it stood (the hashes in `__tests__/uprightPlaces` are unchanged).

- The box on "Rename" is open from the start, as before, and is plain text once its keyboard closes.
- The plain text is registered with React Native as a text box (`TextInputState.registerInput`, not a public call). Without that, a list with the keyboard open keeps the tap, and going from one number to the next on Page set-up would take two taps.
- A "keyboard closed" within 0.5 s of a tap, with no "keyboard shown" in between, is taken to be about the box before.
- Two boxes are unticked because only a Supernote can show them: that the keyboard opens with the number selected, that one tap goes from one number to the next, and that the keyboard does not cover the box (the code of `src/KeyboardLift.tsx` is unchanged, and its tests pass).

## Handoff, 2027-01-01 09:03

- **Done:** 1.0.9 (versionCode 69) is in `MyStyle` on the Manta since 09:03, after the owner's yes. The sha256 is the same on the Mac and the tablet (8ba2f821…).
- **Tried in 1.0.10, 2027-01-01, passed:** greys stay grey after going back from Page set-up, Templates and Layer; the keyboard opens with the number selected and one tap goes to the next number; greys are grey after the keyboard closes.
- **Nothing is left to try:** greys stay grey after sleep and wake and after turning the tablet too.
- **If greys turn black again:** leave the page open, read the log and the `DataRect` lines first, then consider `setAutoDuWhenInputText(false)` below.

## Set aside

- `EditText.setAutoDuWhenInputText(false)`, the Supernote's own switch for this. It is not documented, and the plugin would have to reach every text box from Kotlin. Kept in reserve, in case greys turn black while typing and that is in the way.
- Setting the cursor to the start with `selection`: it depends on the order in which React Native sets text and cursor.

## Decision record

> [!note] Answered in the bar, asked by agent:claude — 2027-01-01 (user:owner)
> Is 1.0.9 installed on the Manta? Numbers and names are plain text until they are tapped, which is its only change since 1.0.8. The tests on the Mac pass; whether greys stay grey can be seen only on the Manta.
> Decided: install 1.0.9.
