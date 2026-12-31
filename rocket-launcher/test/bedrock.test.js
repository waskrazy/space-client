'use strict';
const os = require('os'), fs = require('fs'), path = require('path'), test = require('node:test'), A = require('node:assert/strict');
process.env.ROCKET_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-bed-')); process.env.ROCKET_BEDROCK = path.join(process.env.ROCKET_HOME, 'com.mojang');
process.env.ROCKET_BEDROCK_VERSION = '1.26.7101.0'; process.env.ROCKET_NO_OPEN = '1'; fs.mkdirSync(process.env.ROCKET_BEDROCK);
const B = require('../src/bedrock'), { Zip, makeZip } = require('../src/zip');
const man = (name, type, min, uuid = name, v = [1, 0, 0]) => JSON.stringify({ format_version: 2, header: { name, description: 'd', uuid, version: v, min_engine_version: min }, modules: [{ type, uuid: 'm', version: [1, 0, 0] }] });
const have = B.gameVersion('1.26.7101.0');

test('versions, old and new numbering', () => {
  A.deepEqual(have, [26, 71, 1]); A.deepEqual(B.gameVersion('1.21.9401.0'), [21, 94, 1]); A.equal(B.show(have), '26.71.1'); A.equal(B.show(B.needs([1, 21, 80])), '1.21.80');
  const s = m => B.check({ needs: B.needs(m) }, have).status;
  A.equal(s([1, 21, 80]), 'ok'); A.equal(s([26, 71, 0]), 'ok'); A.equal(s([1, 26, 80]), 'wrong'); A.equal(s('26.90.0'), 'wrong'); A.equal(s(undefined), 'ok');
});
test('add-on with two folders, then an update replaces instead of duplicating', () => {
  const z = v => B.read(new Zip(makeZip([['RP/manifest.json', man('pack.name', 'resources', [1, 21, 0], 'r', v)], ['RP/texts/en_US.lang', 'pack.name=§aNice Pack\r\n'], ['RP/textures/a.png', 'x'], ['BP/manifest.json', man('Beh', 'data', [1, 21, 0], 'b', v)]])));
  let r = B.add(z([1, 0, 0])); A.deepEqual(r.map(x => x.updated), [false, false]);
  let l = B.installed(have); A.deepEqual(l.map(x => [x.kind, x.name]), [['resource', 'Nice Pack'], ['behavior', 'Beh']]);
  r = B.add(z([1, 1, 0])); A.ok(r.every(x => x.updated)); l = B.installed(have); A.equal(l.length, 2); A.equal(l[0].version, '1.1.0');
  B.remove('resource', l[0].folder); A.equal(B.installed(have).length, 1); A.throws(() => B.remove('behavior', '..'), /already gone/);
});
test('packs zipped inside an add-on', () => { A.equal(B.read(new Zip(makeZip([['a.mcpack', makeZip([['manifest.json', man('In', 'resources', [1, 20, 0])]])]])))[0].name, 'In'); });
test('unsafe paths are refused and leave nothing', () => { const n = B.installed(have).length; A.throws(() => B.add(B.read(new Zip(makeZip([['manifest.json', man('Evil', 'resources', [1, 20, 0])], ['../../x.txt', 'x']])))), /unsafe/); A.equal(B.installed(have).length, n); });
test('Java files are refused', () => { const f = path.join(process.env.ROCKET_HOME, 'j.zip'); fs.writeFileSync(f, makeZip([['pack.mcmeta', '{}']])); A.throws(() => B.open(f), /No Bedrock pack/); });
test('server links', () => {
  A.equal(B.serverLink('play.example.com', ''), 'minecraft://connect/?serverUrl=play.example.com&serverPort=19132'); A.match(B.serverLink('1.2.3.4:20000'), /1\.2\.3\.4&serverPort=20000$/);
  for (const h of ['', 'a b', 'x&y=1', '"calc"', '-a']) A.throws(() => B.serverLink(h)); A.throws(() => B.serverLink('a.b', '99999'));
});
