---
type: "[[feature]]"
id: FEAT-0006
title: "The last settings come back"
status: done
phase: "[[PHASE-0001-Comic-Panels-1-0-Panels-On-One-Working-Page]]"
owner: user:owner
created: 2026-12-20
updated: 2026-12-30
source: ["Chat, 2026-12-20, answer on the ten ranked items of REF-0001"]
goal: "Border width, colour, the two gaps, the four margins, Layer or Template and Snap start from the values used last."
requirements: []
tasks: ["[[TASK-0143]]"]
release: ""
acceptance_exception: ""
acceptance: ""
design: ""
reviewed_by: ["independent-reviewer (claude-opus-5-6, fresh context, reviewer 1)", "independent-reviewer (claude-opus-5-6, fresh context, reviewer 2)"]
review_date: 2026-12-30
review_verdict: approved
review_round: 2
related: ["[[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]]", "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]", "[[ISS-0004-A-Page-Of-Panels-Cannot-Be-Used-Again]]"]
tests: ["[[TST-0001-Unit-Tests]]"]
---

# The last settings come back

Comic Panels opens with the values used last: Layer or Template, Border width, Border colour, the two gaps, the four margins and Snap ([[TASK-0143]], `src/settings.ts`). They are kept in `settings.json` in the plugin's folder.

## Narrowed on 2026-12-30
This feature was filed with two parts: remembering the values, and saving and picking named sets of them. Only the first is built. Named sets moved to [[FEAT-0013-Named-Sets-Of-Settings]], which is deferred. On 2026-12-20 item 6 of [[REF-0001-Comic-Panels-Compared-With-Clip-Studio-Paint]] was put off to a later version. The values set last were requested on 2026-12-29.

> [!note] Decided — 2026-12-20 (all items in [[FEAT-0005-Change-Panels-After-They-Are-Drawn]])
> Item 6 is kept for a later version. Another of the plugins is said to have done something like it before; see "Findings".

## Acceptance
- A value set under "New pages" on Page set-up is there again at the next opening, also after the Supernote was restarted.
- A page with panels shows its own margins, gaps, border width and colour; an opening on a page with nothing drawn starts with the values for new pages.
- A settings file that cannot be read gives the defaults.

## Verification
Run again on 2026-12-30 before closing, on the code of versionCode 60: npm test 4259 of 4259 passed in 65 s (the limit of 60 s was passed by 5 s; load of the Mac 19 at the end).

On 2026-12-30: `npm test` 4110 of 4110 passed and `npm run both-ways` 300 of 300 passed. The rules are tested in `__tests__`. Whether the values survive a restart of the Supernote has not been confirmed there; it is one of the steps left for the owner ([[TASK-0143]]).

## Review

Round 1, 2026-12-30, verdict changes-requested. Two reviewers (claude-opus-5-6, each in a fresh context) read commit 6354d0d, and their two reports are combined here: a claim one of them refuted with evidence is refuted, and a claim one of them held and the other did not check holds. Neither reviewer could try anything on a Supernote.

| Claim | Verdict | What was found, and what was done |
|---|---|---|
| A value set under "New pages" is written to the settings file and is there at the next opening. | refuted | The write holds. But when the file cannot be read once and the user then taps Snap, the defaults are written over everything saved (`changed`, `src/settings.ts`). To be mended in TASK-0177. |
| The value is still there after the Supernote was restarted. | not checked | Needs a Supernote; TASK-0143 has the step. |
| A page with panels shows its own margins, gaps, border width and colour. | holds | `__tests__/pageSettingsFromTheApp.test.tsx`. One reviewer did not check it. |
| A page with nothing drawn starts with the values for new pages. | holds |  |
| A settings file that cannot be read gives the defaults. | holds |  |
| Only the arrow button or a change under "New pages" changes the values for new pages. | holds |  |
| What a page shows is never stored in the note. | not checked |  |
| TST-0001 covers the write of the settings. | holds | With the write broken, 8 tests failed. |

### Round two

2026-12-30, verdict approved. One reviewer (claude-opus-5-6, fresh context, separate copy) checked only whether the findings of round one were fixed, at commit 18f536a, and took the most important mends away one at a time to see a test fail. Nothing was tried on a Supernote.

- **Fixed:** after a read of the settings file that failed, a change reads it again first and writes nothing when that fails too. Without the second read, 2 tests of `__tests__/settings.test.ts` fail.
- Whether the values survive a restart of the Supernote waits for [[TASK-0143-The-Last-Settings-Come-Back]].

### Closed
Round two approved the feature. The list of open points was shown first. Decided 2026-12-30 (card 1316dc26fe8d): the features are closed and 1.0.0 is released and published on GitHub, with the open points as known limits (the whole record is in [[REL-0001-v1.0.0]], "Decision record"). Device checks that were not walked ship as known limits, listed there.

## Findings
Read on 2026-12-20 in the owner's other Supernote plugins, read-only:
- **Where it was done before.** No plugin keeps screen settings between runs. The nearest is supernote-figure-guides, which keeps saved characters and poses. Each is a Supernote note file (made with `createNote` and `insertElements`), in `MyStyle/Figure Guides characters` with `Note/Figure Guides characters` as the fallback. The data is a short line on page 1 whose hidden `userData` text holds the values (at most 200 characters); the plugin reads it back with `getElements`. Its own index, `Character list.note`, sits in the plugin's folder and is rebuilt when lost. Source: supernote-figure-guides `src/supernote.ts` and its TASK-0035, TST-0010 and TST-0011.
- **What is confirmed on a tablet.** The plugin's own folder survived a new build installed over the old one (figure-guides TST-0011, step 5). A note in MyStyle was written and read back in 557 ms (TST-0010). A restart was not shown by the log.
- **What failed there.** Two builds closed when asking for the storage folder; a save took 18.7 s; `createNote` with the open page's template failed with error 802, so it uses `style_white`.
- **What else was tried.** supernote-tone-fill searched for a store (its TASK-0029) and built none: the SDK has no key-value store and no call that writes a file's contents, and AsyncStorage would be a new package.
- **The SDK.** `PluginManager.getPluginDirPath()` gives the plugin's own folder; reading and writing there needs no permission. The docs do not say whether that folder is kept on update or backed up. The answer on item 8 (2026-12-20) expects no backup of a file in that folder.
- **In this plugin.** Settings live in module memory while the plugin runs (the Split page's `wayMemory`, `gridMemory` and the main page's state). Eight values fit easily in 200 characters. Draw already asks for the FILE:WRITE permission (`ensurePermission(FILE_WRITE)` in `src/supernote.ts`), which a store in `MyStyle` would need.

## Open questions
None. The values are kept in the plugin's folder, so a backup of MyStyle does not hold them.
