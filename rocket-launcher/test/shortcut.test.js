'use strict';
// The desktop icon of one instance has to point at a program that exists. Windows only.
const { test } = require('node:test'), A = require('node:assert'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const dir = process.env.ROCKET_HOME = process.env.SC_DESKTOP = fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-icon-'));
process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));

test('a desktop icon starts its instance', { skip: process.platform !== 'win32' }, () => {
  require('../src/shortcut').make({ name: 'My survival', id: 'abc-1', mc: '26.3' });
  const read = execFileSync('powershell.exe', ['-NoProfile', '-Command', '$l = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $env:SC_DESKTOP "My survival.lnk")); $l.TargetPath; $l.Arguments; $l.IconLocation'], { encoding: 'utf8' }).trim().split(/\r?\n/);
  A.ok(fs.existsSync(read[0]), read[0]);
  A.match(read[1], /^\/c ""(.+)" --play abc-1"$/);
  A.ok(fs.existsSync(/""(.+?)"/.exec(read[1])[1]));
  A.ok(fs.existsSync(read[2].replace(/,0$/, '')));
});
