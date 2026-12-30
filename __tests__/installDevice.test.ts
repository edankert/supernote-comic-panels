/**
 * npm run install:device on a fake Supernote: the version rises only when the build reached it.
 */
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {install} = require('../scripts/install-device');
const {nextVersion} = require('../scripts/bump-version');

let root = '';
const read = (name: string) => fs.readFileSync(path.join(root, name), 'utf8');

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'install-'));
  fs.mkdirSync(path.join(root, 'build', 'outputs'), {recursive: true});
  fs.writeFileSync(path.join(root, 'PluginConfig.json'), '{"versionName": "0.1.4", "versionCode": "4"}');
  fs.writeFileSync(path.join(root, 'package.json'), '{"name": "Demo", "version": "0.1.4"}');
  fs.writeFileSync(path.join(root, 'build', 'outputs', 'Demo.snplg'), 'an older build');
});
afterEach(() => fs.rmSync(root, {recursive: true, force: true}));

/** A fake machine: each step works unless it is the one named in `fails`. */
function fake(fails: string) {
  const calls: string[] = [];
  const run = (command: string, args: string[]) => {
    const step = command === 'adb' ? args[0] : command === 'node' ? 'bump' : 'build';
    calls.push(step);
    if (step === 'get-state') {
      return fails === step ? {ok: false, out: ''} : {ok: true, out: 'device\n'};
    }
    if (step === 'bump') {
      const cfg = JSON.parse(read('PluginConfig.json'));
      const next = nextVersion(cfg.versionName, cfg.versionCode, undefined);
      fs.writeFileSync(path.join(root, 'PluginConfig.json'), JSON.stringify(next));
      fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({name: 'Demo', version: next.versionName}));
    }
    if (step === 'build' && fails !== 'build' && fails !== 'no package') {
      fs.writeFileSync(path.join(root, 'build', 'outputs', 'Demo.snplg'), 'the new build');
    }
    if (step === 'shell') {
      const text = fails === 'shell' ? 'something else' : 'the new build';
      return {ok: true, out: crypto.createHash('md5').update(text).digest('hex') + '  /sdcard/MyStyle/Demo.snplg\n'};
    }
    return {ok: fails !== step, out: ''};
  };
  return {run, calls};
}

describe('install:device', () => {
  it('raises the last number when the build reached the Supernote', () => {
    const f = fake('');
    expect(install(root, f.run)).toBe('0.1.5');
    expect(f.calls).toEqual(['get-state', 'bump', 'build', 'push', 'shell']);
    expect(JSON.parse(read('package.json')).version).toBe('0.1.5');
  });

  it('changes nothing when no Supernote answers', () => {
    const f = fake('get-state');
    expect(() => install(root, f.run)).toThrow(/No Supernote/);
    expect(f.calls).toEqual(['get-state']);
    expect(read('PluginConfig.json')).toBe('{"versionName": "0.1.4", "versionCode": "4"}');
  });

  it.each(['bump', 'build', 'no package', 'push', 'shell'])('puts the old version back when this step fails: %s', step => {
    expect(() => install(root, fake(step).run)).toThrow(/back to what it was/);
    expect(read('PluginConfig.json')).toBe('{"versionName": "0.1.4", "versionCode": "4"}');
    expect(read('package.json')).toBe('{"name": "Demo", "version": "0.1.4"}');
  });
});

export {};
