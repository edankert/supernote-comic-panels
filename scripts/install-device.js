#!/usr/bin/env node
/**
 * Puts a new build on the Supernote connected by USB. Run by `npm run install:device`.
 * It raises the last number of the version (scripts/bump-version.js), builds the package, copies it to MyStyle and compares
 * the checksums. This is the only place the version changes: when no Supernote answers nothing is changed, and when a later
 * step fails the old version is put back, so a number is used only by a build that reached the Supernote.
 *
 * For a version agreed beforehand, set PLUGIN_VERSION: `PLUGIN_VERSION=1.0.0 npm run install:device`.
 */
const {spawnSync} = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const VERSION_FILES = ['PluginConfig.json', 'package.json'];

/** Runs a command. Returns {ok, out}; the output of a quiet command is returned, the rest goes to the terminal. */
function runCommand(root, command, args, quiet) {
  const res = spawnSync(command, args, {cwd: root, encoding: 'utf8', stdio: quiet ? 'pipe' : 'inherit'});
  return {ok: res.status === 0, out: quiet ? String(res.stdout || '') : ''};
}

/** Raises the version, builds and copies. Returns the new version name; throws, with the old version back, on any failure. */
function install(root, run = (command, args, quiet) => runCommand(root, command, args, quiet)) {
  const state = run('adb', ['get-state'], true);
  if (!state.ok || state.out.trim() !== 'device') {
    throw new Error('No Supernote answers on USB (or more than one device does). Nothing was changed.');
  }
  const files = VERSION_FILES.map(name => path.join(root, name));
  const before = files.map(file => fs.readFileSync(file, 'utf8'));
  const name = JSON.parse(before[1]).name;
  const built = path.join(root, 'build', 'outputs', name + '.snplg');
  const target = '/sdcard/MyStyle/' + name + '.snplg';
  const need = (ok, problem) => {
    if (!ok) {
      throw new Error(problem + ' The version is back to what it was.');
    }
  };
  try {
    need(run('node', ['scripts/bump-version.js'], false).ok, 'The version could not be raised.');
    fs.rmSync(built, {force: true});
    need(run('./buildPlugin.sh', [], false).ok && fs.existsSync(built), 'The build failed.');
    need(run('adb', ['push', built, target], false).ok, 'The package could not be copied to the Supernote.');
    const sum = crypto.createHash('md5').update(fs.readFileSync(built)).digest('hex');
    const there = run('adb', ['shell', 'md5sum', target], true);
    need(there.ok && there.out.trim().split(/\s+/)[0] === sum, 'The copy on the Supernote is not the same as the build.');
  } catch (e) {
    files.forEach((file, i) => fs.writeFileSync(file, before[i]));
    throw e;
  }
  return JSON.parse(fs.readFileSync(files[0], 'utf8')).versionName;
}

if (require.main === module) {
  // Ctrl-C ends the running command; this script then sees it as failed and puts the old version back.
  process.on('SIGINT', () => {});
  try {
    console.log('Version ' + install(path.join(__dirname, '..')) + ' is in MyStyle on the Supernote.');
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

module.exports = {install};
