---
type: security
id: SECURITY
status: active
owner: group:maintainers
created: 2026-01-26
updated: 2026-12-30
tags: [security]
---

# Security

The plugin runs on the user's Supernote with access to the open note. It asks for three permissions in `PluginConfig.json`:

- `plugin.permission.FILE:READ`: to read the open page, its layers and its template, and the saved templates.
- `plugin.permission.FILE:WRITE`: to draw on the open page, to remove drawing the user chose to clear, to add or replace a page, and to save templates in `MyStyle/Comic Panels`.
- `plugin.permission.FILE:DELETE`: to delete or rename a saved template when the user asks. Only `.png` files directly in `MyStyle/Comic Panels` are touched, and Delete asks first. The plugin also deletes a copy it was writing itself when that did not arrive whole. See [[RISK-0014-The-Plugin-May-Delete-Files-In-MyStyle]].

It keeps its settings and its working files in its own folder on the Supernote. `PluginConfig.json` asks for no internet access. Keep it that way unless a feature needs more, and record that need in a `RISK-*` note.

Guidelines:
- Do not commit secrets, credentials, or proprietary tool binaries.
- Treat build outputs and logs as generated artifacts; keep them out of version control.
- Avoid embedding absolute internal paths into documentation; prefer environment variables or repo-relative paths.
