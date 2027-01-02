'use strict';
// The FPS Boost switch and the Space Mods profile.
const os = require('os'), fs = require('fs'), path = require('path'), test = require('node:test'), A = require('node:assert/strict');
const H = process.env.ROCKET_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-boost-')); process.env.ROCKET_DOTMC = path.join(H, 'dotmc'); process.env.ROCKET_NO_OPEN = '1';
const I = require('../src/instances'), Bo = require('../src/boost'), { api } = require('../src/server');
const make = (mc = '26.3', loader = 'fabric') => I.create({ name: 'B ' + mc, mc, loader, loaderVersion: loader === 'fabric' ? '0.20.1' : '' }), conf = (i, f) => path.join(I.gameDir(i.id), 'config', f), put = (i, f, t) => { fs.mkdirSync(path.dirname(conf(i, f)), { recursive: true }); fs.writeFileSync(conf(i, f), t); };
const menu = i => fs.readFileSync(conf(i, 'space-client-menu.properties'), 'utf8'), sodium = i => JSON.parse(fs.readFileSync(conf(i, 'sodium-options.json'))), pick = l => api['POST /settings']({}, { boost: l });

test('off to begin with, and nothing is touched', async () => { const i = make(); await Bo.ready(i.id, () => A.fail()); A.doesNotMatch(menu(i), /^boost/m); A.equal(fs.existsSync(conf(i, 'sodium-options.json')), false); });
test('on: the game is told, Sodium gets quick settings, other settings stay; off puts them back', async () => {
  const i = make(); let got = 0; put(i, 'space-client-menu.properties', '#Mon\nprofile=2\nicon=x=y\n'); put(i, 'sodium-options.json', JSON.stringify({ quality: { a: 1 }, performance: { use_entity_culling: false, chunk_builder_threads: 3 } }));
  A.equal(pick('max').boost, 'max'); await Bo.ready(i.id, async () => { got++; }); A.equal(got, 1); A.match(menu(i), /^boost=on$/m); A.match(menu(i), /^boost\.level=2$/m); A.match(menu(i), /^profile=2$/m); A.match(menu(i), /^icon=x=y$/m);
  A.equal(sodium(i).performance.use_entity_culling, true); A.equal(sodium(i).performance.chunk_builder_threads, 3); A.equal(sodium(i).quality.a, 1);
  put(i, 'space-client-menu.properties', 'boost=off\n'); await Bo.ready(i.id, () => A.fail()); A.match(menu(i), /^boost=off$/m, 'a choice made in the game stays');
  pick('high'); await Bo.ready(i.id, async () => { }); A.match(menu(i), /^boost\.level=1$/m); pick(''); await Bo.ready(i.id, () => A.fail()); A.match(menu(i), /^boost=off$/m); A.deepEqual(sodium(i).performance, { use_entity_culling: false, chunk_builder_threads: 3 });
});
test('plain Minecraft and damaged files are left alone', async () => {
  pick('max'); const v = make('1.21.4', 'vanilla'); await Bo.ready(v.id, () => A.fail()); A.equal(fs.existsSync(conf(v, 'sodium-options.json')), false);
  const d = make(); put(d, 'sodium-options.json', '{oops'); await Bo.ready(d.id, async () => { }); A.equal(fs.readFileSync(conf(d, 'sodium-options.json'), 'utf8'), '{oops'); pick('');
});
test('the picked instance is remembered', () => { const i = make(); A.equal(api['POST /settings']({}, { current: i.id }).current, i.id); A.throws(() => api['POST /settings']({}, { current: 'nope' })); });
test('no connection: tried again next time', async () => { pick('high'); const i = make(); await A.rejects(Bo.ready(i.id, async () => { throw new Error('offline'); })); let got = 0; await Bo.ready(i.id, async () => { got++; }); A.equal(got, 1); pick(''); });
test('the profile is read and changed, and only where the menu fits', () => {
  const i = make('26.4'); const st = () => api['GET /state']().instances.find(x => x.id === i.id); A.equal(st().gameProfile, 0); A.equal(api['POST /game-profile']({}, { id: i.id, n: 1 }).gameProfile, 1); A.equal(st().gameProfile, 1);
  A.throws(() => Bo.setProfile(i.id, 7)); A.throws(() => Bo.setProfile(make('1.21.4').id, 1)); A.equal(Bo.profile(make('26.2')), null); A.equal('sodiumWas' in st() && st().sodiumWas !== undefined, false);
});
test('only speed mods: the others are turned off, not deleted, and the same ones come back', async () => {
  const i = make(), d = path.join(I.gameDir(i.id), 'mods'), names = () => fs.readdirSync(d).sort(), opt = path.join(I.gameDir(i.id), 'options.txt'); for (const n of ['sodium-fabric-1.jar', 'fabric-api-1.jar', 'space-client-menu.jar', 'sodium-extra-1.jar', 'Essential.jar', 'old.jar.disabled']) fs.writeFileSync(path.join(d, n), n);
  fs.writeFileSync(opt, 'renderDistance:12\nenableVsync:true\nresourcePacks:["vanilla","file/a b.zip"]\n'); const before = names(), s = api['GET /fps']({ id: i.id }); A.equal(s.others, 2); A.equal(s.packs, 1); A.equal(s.speed, 1); A.equal(s.vsync, true); A.equal(s.far, 12); A.equal(s.lean, null);
  let got = 0; const r = await Bo.lean(i.id, true, async () => { got++; }); A.equal(got, 1); A.equal(r.others, 0); A.equal(r.lean, 2); A.equal(r.packs, 0); A.deepEqual(names(), ['Essential.jar.disabled', 'fabric-api-1.jar', 'old.jar.disabled', 'sodium-extra-1.jar.disabled', 'sodium-fabric-1.jar', 'space-client-menu.jar'].sort());
  await Bo.lean(i.id, true, () => A.fail()); const e = await Bo.lean(i.id, false, () => A.fail()); A.deepEqual(names(), before); A.equal(e.lean, null); A.match(fs.readFileSync(opt, 'utf8'), /resourcePacks:\["vanilla","file\/a b\.zip"\]/); A.match(fs.readFileSync(opt, 'utf8'), /renderDistance:12/);
  A.equal(Bo.far(i.id, 5).far, 5); A.throws(() => Bo.far(i.id, 7)); A.throws(() => Bo.far(make().id, 5)); await A.rejects(Bo.lean(make('1.21.4', 'vanilla').id, true, () => A.fail())); A.equal('leanWas' in JSON.parse(JSON.stringify(api['GET /state']().instances[0])), false);
});
