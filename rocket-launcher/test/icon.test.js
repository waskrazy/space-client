'use strict';
// The icon mod in instances, the settings for it, languages and desktop icons.
const os = require('os'), fs = require('fs'), path = require('path'), test = require('node:test'), A = require('node:assert/strict');
const H = process.env.ROCKET_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-icon-')); process.env.ROCKET_DOTMC = path.join(H, 'dotmc'); process.env.ROCKET_NO_OPEN = '1';
const I = require('../src/instances'), B = require('../src/badge'), U = require('../src/util'), { makeZip, Zip } = require('../src/zip'), { api } = require('../src/server');
const fab = (mc, lv = '0.20.1') => I.create({ name: 'F ' + mc, mc, loader: 'fabric', loaderVersion: lv }), jar = i => path.join(I.gameDir(i.id), B.REL), conf = i => path.join(I.gameDir(i.id), 'config', 'space-client-icon.properties');
const addApi = i => async () => I.add(i.id, 'mod', 'fabric-api.jar', makeZip([['fabric.mod.json', JSON.stringify({ schemaVersion: 1, id: 'fabric-api', version: '1', name: 'Fabric API' })]]));

test('goes only where it fits', () => {
  for (const v of ['26.1.2', '26.2', '26.3', '26.4', '26.4.1']) A.equal(B.fits(fab(v)), true, v); for (const v of ['26.1', '26.1.1', '26.5', '27.1', '1.21.11', '26.4-rc-1']) A.equal(B.fits(fab(v)), false, v);
  A.equal(B.fits(fab('26.3', '0.18.1')), false); A.equal(B.fits(I.create({ name: 'V', mc: '26.3' })), false);
});
test('is added with Fabric API, matches the instance, and says on', async () => {
  const i = fab('26.4.1'); A.equal(await B.ready(i.id, addApi(i)), true); const c = I.content(i.id).find(x => x.rel === B.REL); A.equal(c.modId, 'space-client-icon'); A.equal(c.compat.status, 'ok', JSON.stringify(c.compat)); A.equal(fs.readFileSync(conf(i), 'utf8'), 'icon=on\n');
  fs.writeFileSync(conf(i), 'icon=off\n'); await B.ready(i.id, () => A.fail()); A.equal(fs.readFileSync(conf(i), 'utf8'), 'icon=off\n', 'a choice made in the game stays');
});
test('without Fabric API nothing is added, so the game still starts', async () => { const i = fab('26.3'); A.equal(await B.ready(i.id, async () => { throw new Error('offline'); }), false); A.equal(fs.existsSync(jar(i)), false); });
test('removed or turned off by the player stays that way; another version cleans up', async () => {
  const a = fab('26.3'); await B.ready(a.id, addApi(a)); I.drop(a.id, B.REL); A.equal(await B.ready(a.id, addApi(a)), false); A.equal(fs.existsSync(jar(a)), false);
  const b = fab('26.3'); await B.ready(b.id, addApi(b)); I.toggle(b.id, B.REL, false); A.equal(await B.ready(b.id, addApi(b)), false); A.equal(fs.existsSync(jar(b)), false);
  const c = fab('26.3'); await B.ready(c.id, addApi(c)); I.update(c.id, { mc: '1.21.4' }); await B.ready(c.id, addApi(c)); A.equal(fs.existsSync(jar(c)), false);
});
test('the menu goes in 26.3 and 26.4, each with its own build, and brings the servers', async () => {
  const menu = i => path.join(I.gameDir(i.id), B.MENU), ver = i => JSON.parse(Zip.open(menu(i)).read('fabric.mod.json')).version, list = i => path.join(I.gameDir(i.id), 'config', 'space-client-servers.json'), S = [{ name: 'Good', address: 'a.test', text: 'Hi', needsPack: false, versions: [] }, { name: 'Pack', address: 'b.test', text: '', needsPack: true, versions: [] }, { name: 'Old', address: 'c.test', text: '', needsPack: false, versions: ['1.8.9'] }];
  const a = fab('26.3'); await B.ready(a.id, addApi(a), async () => S); A.match(ver(a), /26\.3$/); A.deepEqual(JSON.parse(fs.readFileSync(list(a))), [{ name: 'Good', address: 'a.test', text: 'Hi' }]); A.equal(I.content(a.id).find(x => x.rel === B.MENU).compat.status, 'ok');
  await B.ready(a.id, () => A.fail(), async () => { throw new Error('offline'); }); A.equal(JSON.parse(fs.readFileSync(list(a))).length, 1, 'the old list stays');
  I.update(a.id, { mc: '26.4.1' }); await B.ready(a.id, addApi(a)); A.match(ver(a), /26\.4$/, 'a new version gets its own build'); I.drop(a.id, B.MENU); await B.ready(a.id, addApi(a)); A.equal(fs.existsSync(menu(a)), false, 'removed stays removed');
  const b = fab('26.2'); await B.ready(b.id, addApi(b)); A.equal(fs.existsSync(menu(b)), false); A.equal(fs.existsSync(jar(b)), true); A.equal(B.menuFor({ loader: 'fabric', mc: '26.40', loaderVersion: '0.20.1' }), '');
});
test('the switch in Settings covers every instance and new ones', async () => {
  const i = fab('26.3'); await B.ready(i.id, addApi(i)); A.equal(api['POST /settings']({}, { nameIcon: false }).nameIcon, false); A.equal(fs.readFileSync(conf(i), 'utf8'), 'icon=off\n');
  const n = fab('26.3'); await B.ready(n.id, addApi(n)); A.equal(fs.readFileSync(conf(n), 'utf8'), 'icon=off\n'); api['POST /settings']({}, { nameIcon: true });
});
test('exported modpacks leave the icon out', async () => { const i = fab('26.3'); await B.ready(i.id, addApi(i)); const r = I.exportPack(i.id), l = Zip.open(r.path); A.equal(l.has('overrides/' + B.REL), false); A.equal(l.has('overrides/' + B.MENU), false); A.equal(l.has('overrides/mods/fabric-api.jar'), true); });
test('languages: every line is complete, matches the app, and keeps its blanks', () => {
  globalThis.document = { documentElement: {} }; Object.defineProperty(globalThis, 'navigator', { value: { languages: ['xx-YY', 'de-DE'] }, configurable: true }); const L = require('../ui/lang.js'), src = ['app.js', 'extra.js', 'more.js', 'player.js', 'space.js', 'home.js', 'plus.js', 'index.html'].map(f => fs.readFileSync(path.join(__dirname, '..', 'ui', f), 'utf8')).join('\n').replace(/\\'/g, "'") + fs.readFileSync(path.join(__dirname, '../src/server.js'), 'utf8') + fs.readFileSync(path.join(__dirname, '../src/modrinth.js'), 'utf8');
  const seen = new Set(), KN = ['Mods', 'Resource packs', 'Shaders', 'Modpacks']; for (const l of L.WORDS.trim().split('\n')) { const p = l.split(' | '); A.equal(p.length, 6, l); A.ok(p.every(x => x.trim()), l); A.ok(!seen.has(p[0]), 'twice: ' + p[0]); seen.add(p[0]); const b = s => (s.match(/\{\d\}/g) || []).sort().join(); for (const x of p) A.equal(b(x), b(p[0]), l);
    const bits = p[0].split(/\{\d\}/).map(s => s.trim()).filter(s => s.length > 1), made = /^(No|Find|Search) (mods|resource packs|shaders|modpacks)( yet)?$/.test(p[0]) || p[0] === '{0} results that work on {1}'; // the app joins these from pieces
    if (!made) for (const s of bits) A.ok(src.includes(s) || src.includes(s.replace(/ \($/, '')) , 'not in the app: ' + s); }
  L.setLang(''); A.equal(L.tr('Play'), 'Spielen'); L.setLang('es'); A.equal(L.tr('Signed in as Bob'), 'Sesión iniciada como Bob'); A.equal(L.tr('1,234 results that work on 26.3 Fabric'), '1,234 resultados que funcionan en 26.3 Fabric'); A.equal(L.tr('Something else'), 'Something else'); L.setLang('ar'); A.equal(document.documentElement.dir, 'rtl'); L.setLang('en'); A.equal(L.tr('Play'), 'Play'); A.equal(document.documentElement.dir, 'ltr');
  A.equal(api['POST /settings']({}, { lang: 'fr' }).lang, 'fr'); api['POST /settings']({}, { lang: '../x' }); A.equal(U.settings.get().lang, 'fr');
});
