'use strict';
// Looks, the shared orbs file, the graphics engine, game settings, mod repair and the report. Downloads are a stand-in.
const os = require('os'), fs = require('fs'), path = require('path'), test = require('node:test'), A = require('node:assert/strict');
const H = process.env.ROCKET_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-looks-')); process.env.ROCKET_DOTMC = path.join(H, 'dotmc'); process.env.ROCKET_NO_OPEN = '1';
const { makeZip } = require('../src/zip'), good = makeZip([['fabric.mod.json', JSON.stringify({ schemaVersion: 1, id: 'aaa', version: '1', name: 'Aaa', depends: { minecraft: '26.3' } })]]), old = makeZip([['fabric.mod.json', JSON.stringify({ schemaVersion: 1, id: 'bbb', version: '1', name: 'Bbb', depends: { minecraft: '1.20.1' } })]]);
let up = true; globalThis.fetch = async () => up ? new Response(good) : new Response('', { status: 404 });
const U = require('../src/util'), I = require('../src/instances'), Lk = require('../src/looks'), Em = require('../src/emotes'), Bo = require('../src/boost'), Hl = require('../src/health'), { api } = require('../src/server');
const make = (mc = '26.3') => I.create({ name: 'L ' + mc, mc, loader: 'fabric', loaderVersion: '0.20.1' }), game = (i, f) => path.join(I.gameDir(i.id), f), text = (i, f) => fs.readFileSync(game(i, f), 'utf8'), URL_ = 'https://cdn.modrinth.com/a.jar';

test('every look has its own id, a fair price, a picture and fits the game texture', () => {
  const ids = [...Lk.ALL, ...Em.ALL].map(l => l.id); A.equal(new Set(ids).size, ids.length); for (const l of Lk.ALL) { A.ok(Lk.KINDS[l.kind], l.id); A.ok(l.price >= 50 && l.price <= 1000, l.id); A.ok(Lk.picture(l).length > 200); for (const g of l.groups) for (const b of g.boxes) A.equal(b.length, 7, l.id); }
  const taken = l => { const s = new Set(); for (const g of l.groups) for (const [, , , w, h, d, , x, y] of g.boxes) for (let i = 0; i < Math.ceil(2 * (w + d)); i++) for (let j = 0; j < Math.ceil(h + d); j++) { const k = (x + i) + ',' + (y + j); A.ok(!s.has(k), l.id + ' overlaps'); A.ok(x + i < 128 && y + j < 128, l.id); s.add(k); } }; Lk.forGame().forEach(taken);
});
test('buying and wearing: costs orbs, one of a kind at a time, only your own', () => {
  A.throws(() => Em.wear('hat', 'crown'), /first/); A.throws(() => Em.wear('shoe', 'x'), /Unknown/); let s = Em.buy('cat-ears'); A.equal(s.orbs, 350); s = Em.wear('hat', 'cat-ears'); A.equal(s.wear.hat, 'cat-ears'); A.throws(() => Em.wear('back', 'cat-ears'), /Unknown/);
  A.equal(Em.wear('hat', '').wear.hat, ''); Em.wear('hat', 'cat-ears'); A.throws(() => Em.buy('dragon'), /costs 800/); A.equal(JSON.parse(fs.readFileSync(Em.FILE)).wear.hat, 'cat-ears'); Em.played(); A.equal(Em.purse().wear.hat, 'cat-ears', 'daily orbs leave looks alone');
});
test('the game is told where the orbs are, and about fullscreen', async () => {
  const i = make(); fs.writeFileSync(game(i, 'options.txt'), 'version:1\nfullscreen:false\nlang:en_us\n'); api['POST /settings']({}, { fullscreen: 'on' }); await Bo.ready(i.id, () => A.fail());
  const l = text(i, 'config/space-client-menu.properties'); A.ok(l.includes('orbs.file=' + Em.FILE.replace(/\\/g, '/'))); A.ok(!l.includes('\\')); A.equal(text(i, 'options.txt'), 'version:1\nfullscreen:true\nlang:en_us\n'); api['POST /settings']({}, { fullscreen: '' });
  const v = I.create({ name: 'V', mc: '1.21.4' }); await Bo.ready(v.id, () => A.fail()); A.equal(fs.existsSync(game(v, 'config')), false);
});
test('the boost switches the engine and puts it back', async () => {
  const K = 'preferredGraphicsBackend:', i = make(); fs.writeFileSync(game(i, 'options.txt'), K + '"default"\nfov:0.0\n'); api['POST /settings']({}, { boost: 'max' }); await Bo.ready(i.id, async () => { }); A.equal(text(i, 'options.txt'), K + '"vulkan"\nfov:0.0\n');
  fs.writeFileSync(game(i, 'options.txt'), K + '"opengl"\n'); await Bo.ready(i.id, () => A.fail()); A.equal(text(i, 'options.txt'), K + '"opengl"\n', 'a choice made in the game stays');
  const s = make(); fs.writeFileSync(game(s, 'options.txt'), K + '"default"\n'); fs.mkdirSync(game(s, 'config'), { recursive: true }); fs.writeFileSync(game(s, 'config/iris.properties'), 'enableShaders=true\nshaderPack=x.zip\n'); await Bo.ready(s.id, async () => { }); A.match(text(s, 'options.txt'), /default/, 'shaders need the old engine');
  const n = make(); await Bo.ready(n.id, async () => { }); A.equal(fs.existsSync(game(n, 'options.txt')), false); fs.writeFileSync(game(n, 'options.txt'), K + '"default"\n'); await Bo.ready(n.id, () => A.fail()); A.match(text(n, 'options.txt'), /vulkan/, 'done after the first start');
  api['POST /settings']({}, { boost: '' }); await Bo.ready(n.id, () => A.fail()); A.match(text(n, 'options.txt'), /default/); await Bo.ready(i.id, () => A.fail()); A.match(text(i, 'options.txt'), /opengl/);
});
test('a boost from an older Space Client gets the new parts once, and stays off if it was turned off in the game', async () => {
  const i = make(); api['POST /settings']({}, { boost: 'max' }); I.update(i.id, { boostSet: 'max' }); fs.mkdirSync(game(i, 'config'), { recursive: true }); fs.writeFileSync(game(i, 'config/space-client-menu.properties'), 'boost=off\n'); let got = 0; await Bo.ready(i.id, async () => { got++; }); A.equal(got, 1); A.match(text(i, 'config/space-client-menu.properties'), /^boost=off$/m); await Bo.ready(i.id, () => A.fail()); api['POST /settings']({}, { boost: '' });
});
test('mod repair finds, mends and undoes', async () => {
  const i = make(), meta = { url: URL_, sha1: U.hash(good), title: 'Aaa' }; I.add(i.id, 'mod', 'a.jar', good, meta); I.add(i.id, 'mod', 'gone.jar', good, meta); I.add(i.id, 'mod', 'b.jar', old); A.deepEqual(Hl.check(i.id).problems.map(p => p.rel), ['mods/b.jar']);
  fs.writeFileSync(game(i, 'mods/a.jar'), 'broken'); fs.rmSync(game(i, 'mods/gone.jar')); const p = Hl.check(i.id).problems; A.deepEqual(p.map(x => [x.rel, x.fix]).sort(), [['mods/a.jar', 'download'], ['mods/b.jar', 'off'], ['mods/gone.jar', 'download']]);
  const r = await Hl.repair(i.id, p.map(x => x.rel)); A.equal(r.failed.length, 0); A.equal(r.done.length, 3); A.ok(fs.readFileSync(game(i, 'mods/a.jar')).equals(good)); A.ok(fs.existsSync(game(i, 'mods/gone.jar'))); A.ok(fs.existsSync(game(i, 'mods/b.jar.disabled'))); A.equal(Hl.check(i.id).problems.length, 0); A.equal(Hl.check(i.id).canUndo, true);
  A.equal(Hl.undo(i.id).undone, 3); A.equal(text(i, 'mods/a.jar'), 'broken'); A.ok(!fs.existsSync(game(i, 'mods/gone.jar'))); A.ok(fs.existsSync(game(i, 'mods/b.jar'))); A.throws(() => Hl.undo(i.id), /no repair/);
  up = false; const q = await Hl.repair(i.id, ['mods/a.jar']); A.equal(q.failed.length, 1); A.equal(text(i, 'mods/a.jar'), 'broken', 'kept when the download fails'); up = true;
});
test('the report hides names, home folders and emails', () => {
  const i = make(); fs.mkdirSync(game(i, 'logs')); fs.writeFileSync(game(i, 'logs/latest.log'), `[12:00:00] [Render thread/ERROR]: Bobby ${os.homedir()}/x bob@example.com\n[12:00:00] [main/INFO]: fine\n`); const t = Hl.report(i.id, ['Bobby']); A.match(t, /\(name\) \(home\)\/x \(email\)/); A.ok(!t.includes('Bobby') && !t.includes(os.homedir()) && !t.includes('fine')); A.match(Hl.report(''), /Memory/);
});
test('clearing takes only old half-finished downloads; reset keeps keys', () => {
  const d = U.dirs.meta, a = path.join(d, 'x.jar.0a1b2c3d.part'), b = path.join(d, 'y.jar.0a1b2c3e.part'), c = path.join(d, 'z.part'); for (const f of [a, b, c]) fs.writeFileSync(f, 'x'); fs.utimesSync(a, 1e9, 1e9); fs.utimesSync(c, 1e9, 1e9); A.equal(Hl.tidy().files, 1); A.ok(!fs.existsSync(a) && fs.existsSync(b) && fs.existsSync(c));
  U.settings.set({ curseKey: 'k', memory: 9000, sized: true }); const s = api['POST /health/reset'](); A.equal(s.memory, 4096); A.equal(s.sized, false); A.equal(U.settings.get().curseKey, 'k'); A.ok(api['GET /state']().advice.memory >= 2048);
});
test('fewer downloads at once when asked', async () => { api['POST /settings']({}, { downloads: 2 }); let now = 0, most = 0; await U.pool([...Array(9)], 8, async () => { most = Math.max(most, ++now); await U.sleep(5); now--; }); A.equal(most, 2); api['POST /settings']({}, { downloads: 0 }); });
test('an FPS instance: light, same version and controls, the first one untouched', async () => {
  const i = make(); I.add(i.id, 'mod', 'a.jar', good); fs.writeFileSync(game(i, 'options.txt'), 'fov:0.5\nresourcePacks:["file/x.zip"]\n'); fs.mkdirSync(game(i, 'saves/w'), { recursive: true }); const before = JSON.stringify(I.get(i.id)); let got = ''; const n = await Bo.light(i.id, async id => { got = id; });
  A.equal(got, n.id); A.equal(n.mc, '26.3'); A.match(n.name, / FPS$/); A.equal(text(n, 'options.txt'), 'fov:0.5\nresourcePacks:[]\n'); A.equal(fs.readdirSync(game(n, 'mods')).length, 0); A.ok(!fs.existsSync(game(n, 'saves'))); A.equal(JSON.stringify(I.get(i.id)), before); A.equal(U.settings.get().boost, 'max');
  const c = I.list().length; await A.rejects(Bo.light(i.id, async () => { throw new Error('offline'); })); A.equal(I.list().length, c, 'nothing half-made stays'); await A.rejects(Bo.light(I.create({ name: 'V', mc: '1.21.4' }).id, () => { }), /Fabric/);
});
test('emotes bought in the game go in at Play, where Emotecraft is', async () => { const w = Em.purse(); U.writeJson(Em.FILE, { ...w, owned: [...w.owned, 'wave'] }); const i = make(); await Bo.ready(i.id, async () => { }); A.ok(!fs.existsSync(game(i, 'emotes'))); I.add(i.id, 'mod', 'e.jar', good, { projectId: 'pZ2wrerK', url: URL_ }); await Bo.ready(i.id, async () => { }); A.deepEqual(fs.readdirSync(game(i, 'emotes')), ['space-client-wave.json']); });
