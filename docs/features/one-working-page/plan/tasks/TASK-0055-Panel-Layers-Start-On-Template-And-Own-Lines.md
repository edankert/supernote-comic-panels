---
type: "[[task]]"
id: TASK-0055
title: "Panel layers start on the template and layers with this plugin's lines"
status: done
phase:
owner: unassigned
created: 2026-12-22
updated: 2026-12-30
source: ["Chat, 2026-12-22, two messages: the start ticks are the template and the layers with panels, and the user can change them; the place of the layer rows on the main page"]
parent: "[[FEAT-0009-One-Working-Page-For-Every-Panel-Change]]"
effort: "S"
due: ""
depends: []
blocks: []
related: ["[[FEAT-0004-One-Main-Page-With-Split-And-Merge]]", "[[TASK-0051-Clean-Up-Settings-On-The-Main-Page]]"]
tests: ["[[TST-0001-Unit-Tests]]", "[[TST-0010-One-Working-Page-On-Device]]"]
---

# Panel layers start on the template and layers with this plugin's lines

After this task, a page opens with the template (Background Layer) and every layer that holds this plugin's lines ticked under Panel layers. Main Layer is no longer ticked unless this plugin drew on it. Panel layers are the layers the plugin reads panel borders from; the user can still tick any of them.

## Where the change goes
- `startingSources` in `src/panels.ts` ticks Main Layer. That file is shared byte for byte with supernote-composition-guides and supernote-perspective-guides, and both still want Main Layer ticked. So the shared file stays as it is.
- `firstTicks` in `App.tsx` calls `startingSources` and adds the layers with this plugin's lines. Move `firstTicks` to `src/plan.ts` as a pure function, and build its answer from `{template: true, layers: []}` with `hasOwnPanels`, without calling `startingSources`.
- `sourcesAfterRemember` stays: ticks the user set while the plugin runs still win over the start ticks.

## Assumptions the owner can overrule
- A layer that is only named "Panels", with none of this plugin's lines on it, is no longer ticked. `startingSources` ticks it by name today.

## Definition of Done
- [x] Unit tests in `__tests__/plan.test.ts`: Main Layer without this plugin's lines is not ticked; with them it is; a layer named "Panels" without them is not; two layers with them are both ticked; a page with none starts on the template alone.
- [x] Screen test: a page with the user's own box on Main Layer opens with only Background Layer ticked, and ticking Main Layer finds the box.
- [x] `src/panels.ts` is unchanged by this task.
- [x] README names the new start ticks.
- [x] `npm test`, `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` pass; `cmp` finds the six shared files identical with supernote-composition-guides.

## Notes
- Files: `src/plan.ts`, `App.tsx`, tests, `README.md`.
- [[TASK-0051-Clean-Up-Settings-On-The-Main-Page]] starts its clean-up on every layer that is not a Panel layer. With this task that includes Main Layer on most pages.
- No trigger of the risk scan applies: no new package, path, setting, environment variable or exposure.

## Outcome
A page now opens with only Background Layer and the layers that hold this plugin's lines ticked. The user's own drawing on Main Layer cuts no panel until the user ticks that layer.

- **The rule** is `firstTicks` in `src/plan.ts`. `App.tsx` calls it where the old function of that name stood. `src/panels.ts` is unchanged; its `startingSources` stays there for the other plugins, and this app no longer calls it.
- **What stays:** ticks the user changed while the plugin runs win over the start ticks, on every page (`sourcesAfterRemember`). So after one change of a tick, a layer with this plugin's lines on another page starts ticked only when a layer of that name was ticked before.
- **Tests:** five new cases in `__tests__/plan.test.ts` and one new screen test in `__tests__/screen.test.tsx`. The other screen tests use the user's own boxes on Main Layer, so their `open` helper now ticks Main Layer once, before the first of them. What those tests expect did not change.
- **Results on 2026-12-22:** `npm test` ran 31 suites, 809 passed, 0 failed. `npx tsc --noEmit` and `npx eslint src __tests__ App.tsx index.js` reported nothing. `cmp` found the six shared files identical with supernote-composition-guides.
- **Not checked:** nothing has been tried on the Supernote. That is step 11 of [[TST-0010-One-Working-Page-On-Device]]. The task stays at `doing` until that check is walked, like [[TASK-0054-Thin-Straight-Lines-On-Layers-Are-Not-Borders]].
- **Carried into [[TASK-0056-A-New-Page-Is-A-Page-With-No-Closed-Panel]]:** a layer with this plugin's lines must start ticked at every opening, also over remembered ticks.
