# LLM Brief

## Project Identity
- Name: supernote-comic-panels
- Purpose: Supernote plugin that draws comic panel borders on a note page, splits a panel in two and clears the drawing inside a panel
- Canonical runtime state: `SNAPSHOT.yaml`

## Read Order
1. `CONTEXT.md`
2. `docs/INDEX.md`
3. `SNAPSHOT.yaml`
4. `docs/ARCHITECTURE.md`
5. `docs/workflows/`

## High-Value Paths
- Core implementation entrypoints: `index.js` (the toolbar button "Comic panels" and the lasso button "Panel"), `App.tsx` (the two screens), `src/layouts.ts` (the layouts and the split), `src/clear.ts` (sorting what Clear removes), `src/plan.ts` (the screens' rules and texts), `src/pixels.ts` (finding a panel from the template), `src/supernote.ts` (device calls)
- Operational tooling: `tools/`
- Optional non-lifecycle reference/source material: `docs/reference/`
- Codex adapter: `tools/adapters/codex/ADAPTER.md`
- Optional docs cockpit: `tools/cockpit/run.sh docs --bind 127.0.0.1 --port 8765`
- Documentation templates: `docs/__templates__/`

## Invariants
- `SNAPSHOT.yaml` is canonical for active work state.
- Keep traceability links coherent between features, tasks, issues, tests, workflows, and changes.
- Prefer repo-relative paths in docs and logs.
- Do not introduce secrets or proprietary binaries.
- Never change `pluginID` in `PluginConfig.json`: the Supernote would see a different plugin.
- Only `src/supernote.ts` calls `sn-plugin-lib`, apart from registering the buttons in `index.js` and the button listener in `App.tsx`.
- Replace and Split remove only lines that carry this plugin's tag, after the new ones are found on the page. Clear deletes only what its screen showed, and never this plugin's lines, white strokes, pictures, text, headings or links.
- Other plugins are named only under `docs/`.

## Typical Commands
- Unit tests: `npm test`
- Build a package, with the version as it is: `npm run build:plugin`
- Raise the version, build and copy to the Supernote on USB: `npm run install:device`
- Read the plugin's log lines: `adb logcat -d -s ReactNativeJS | grep CPTIME`
- Bootstrap context: `bash tools/agents/bootstrap.sh`
- Scaffold a change note, due at close-out when behaviour changes: `bash tools/agents/start-change.sh "<short title>"`
- Validate docs-first gate: `bash tools/agents/check-docs-first.sh`
- Validate docs invariants (snapshot/notes/links/verification): `bash tools/scripts/validate-docs.sh`
- Browse docs cockpit: `bash tools/cockpit/run.sh docs --bind 127.0.0.1 --port 8765`
- Generate native adapters: `python3 tools/scripts/generate-adapters.py --install-hooks`
- Verify Codex adapter: `bash tools/scripts/test-codex-adapter.sh`
- Sync Codex adapter guidance: read `tools/skills/adapter-sync/SKILL.md`

## External Dependencies (Common)
- Node 18+, JDK 19+, Android SDK 35 for builds; `sn-plugin-lib` 0.2.5 (pinned); a Supernote to test on.

## Fast Failure Checks
- Run `bash tools/agents/bootstrap.sh` and inspect alerts.
- Confirm required paths exist before running project workflows.
- Keep `SNAPSHOT.yaml` and notes aligned after every functional change.
