'use strict';
// New ways to make an instance: Dawn, Lunar, FastClient, .dawnpack files, copies, and updates that keep the version.
const os = require('os'), fs = require('fs'), path = require('path'), test = require('node:test'), A = require('node:assert/strict');
const H = process.env.ROCKET_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-ways-')), O = process.env.ROCKET_IMPORT = path.join(H, 'other'); process.env.ROCKET_DOTMC = path.join(H, 'dotmc'); process.env.ROCKET_CURSE = path.join(H, 'curse'); process.env.ROCKET_NO_OPEN = '1';
const U = require('../src/util'), { makeZip, Zip } = require('../src/zip'), C = require('../src/compat'), I = require('../src/instances'), Im = require('../src/importers'), R = require('../src/modrinth');
const jar = (id, v = '1') => makeZip([['fabric.mod.json', JSON.stringify({ id, name: id, version: v, depends: { minecraft: '26.3' } })]]), put = (f, b) => { f = path.join(O, f); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof b === 'object' && !Buffer.isBuffer(b) ? JSON.stringify(b) : b); };
const oldJar = jar('alpha', '1'), newJar = jar('alpha', '2'), pack = makeZip([['pack.mcmeta', '{"pack":{"pack_format":46}}'], ['assets/a', '']]), beta = jar('beta', '9');
const ver = (id, pid, buf, name, date, type = 'release') => ({ id, project_id: pid, version_number: id, version_type: type, date_published: date, game_versions: ['26.3'], loaders: ['fabric'], dependencies: [], files: [{ primary: true, filename: name, url: `https://cdn.modrinth.com/${id}/${name}`, hashes: { sha1: U.hash(buf) } }], buf });
const V = [ver('a1', 'alpha', oldJar, 'alpha-1.jar', '2026-01-01'), ver('a2', 'alpha', newJar, 'alpha-2.jar', '2026-02-01'), ver('p1', 'pretty', pack, 'pretty.zip', '2026-01-01'), ver('b9', 'beta', beta, 'beta-9.jar', '2026-05-01', 'beta'), ver('b1', 'beta', jar('beta', '1'), 'beta-1.jar', '2026-01-01')];
const out = ({ buf, ...v }) => v, proj = id => ({ id, slug: id, title: id, project_type: id === 'pretty' ? 'resourcepack' : 'mod', icon_url: null });
globalThis.fetch = async (url, o = {}) => {
  const u = new URL(String(url)), js = x => Response.json(x), p = u.pathname.split('/');
  if (u.host === 'cdn.modrinth.com') return new Response(V.find(v => v.id === p[1]).buf); if (u.host === 'meta.fabricmc.net') return js([{ loader: { version: '0.20.1', stable: true } }]); if (u.host !== 'api.modrinth.com') return new Response('{}', { status: 404 });
  if (p[2] === 'version_files') { const hs = JSON.parse(o.body).hashes; return js(Object.fromEntries(V.filter(v => hs.includes(v.files[0].hashes.sha1)).map(v => [v.files[0].hashes.sha1, out(v)]))); }
  if (p[2] === 'projects') return js(JSON.parse(u.searchParams.get('ids')).map(proj)); if (p[2] === 'version') return js(out(V.find(v => v.id === p[3])));
  if (p[2] === 'project' && p[4] === 'version') return js(V.filter(v => v.project_id === p[3]).sort((a, b) => b.date_published.localeCompare(a.date_published)).map(out)); // newest first, like the real site
  if (p[2] === 'project') return js(proj(p[3])); return new Response('{}', { status: 404 });
};
const say = () => { }, files = id => fs.readdirSync(path.join(I.gameDir(id), 'mods')).sort();

const D = '.dawn/profiles/abc/';
put(D + 'profile.json', { schemaVersion: 4, profile: { id: 'abc', name: 'My Dawn', minecraftVersion: '26.3', loader: { kind: 'Fabric', version: '0.20.1' } } });
put(D + '.minecraft/mods/alpha-1.jar', oldJar); put(D + '.minecraft/mods/dawn-client.jar', jar('dawn')); put(D + '.minecraft/mods/extra-own.jar', jar('own')); put(D + '.minecraft/dawn-managed-client-mods.json', { mods: [{ fileName: 'extra-own.jar' }] });
put(D + '.minecraft/options.txt', 'fov:1'); put(D + '.minecraft/accounts.local.json', { secret: 1 }); put(D + '.minecraft/dawn/x.txt', 'x'); put(D + '.minecraft/saves/World/level.dat', 'w'); put('.dawn/profiles/broken/profile.json', '{');
put('FastClient/profiles.json', { profiles: [{ id: 'Fast-26.3', name: 'Fast', version: '26.3', modLoader: 'fabric', loaderVersion: '0.20.1' }, { id: '../../x', name: 'Bad', version: '26.3' }, { id: '..', name: 'Bad', version: '26.3' }] }); put('.fastclient/profiles/Fast-26.3/mods/fastclient-hud-1.jar', jar('fc')); put('.fastclient/profiles/Fast-26.3/mods/beta-9.jar', beta); put('.fastclient/profiles/Fast-26.3/mods/fastclient-hud-0.jar.disabled', jar('fc')); put('.fastclient/profiles/Fast-26.3/.fastclient/x.txt', 'x'); put('FastClient/accounts.json', { secret: 1 });
put('.lunarclient/profiles/26/mods/fabric-26.3/alpha-1.jar', oldJar); put('.lunarclient/profiles/26/mods/fabric-26.3/lunar.mrpack', 'x'); put('.lunarclient/profiles/1.8/mods/fabric-1.8/readme.txt', 'x');
const find = l => Im.list('26.3').find(x => x.label === l);

test('Dawn, Lunar and FastClient are found, and odd entries are skipped', () => { const l = Im.list('26.3'); A.deepEqual(l.map(x => [x.label, x.name, x.mc, x.loader]), [['Dawn', 'My Dawn', '26.3', 'fabric'], ['Lunar', 'Lunar 26.3', '26.3', 'fabric'], ['FastClient', 'Fast', '26.3', 'fabric']]); A.doesNotMatch(JSON.stringify(l), /secret/); });
test('Dawn: everything of the player comes along, nothing of Dawn, no sign-in', async () => { const i = await Im.copy(find('Dawn').id, '26.3'), g = I.gameDir(i.id); A.deepEqual(files(i.id), ['alpha-1.jar']); A.deepEqual(fs.readdirSync(g).sort(), ['mods', 'options.txt', 'resourcepacks', 'saves', 'shaderpacks']); A.equal(fs.readFileSync(path.join(g, 'saves/World/level.dat'), 'utf8'), 'w'); A.ok(fs.existsSync(path.join(O, D, '.minecraft/mods/dawn-client.jar'))); });
test('FastClient and Lunar: only the mods of the player', async () => { const f = await Im.copy(find('FastClient').id, '26.3'); A.deepEqual(files(f.id), ['beta-9.jar']); A.ok(!fs.existsSync(path.join(I.gameDir(f.id), '.fastclient'))); A.deepEqual(files((await Im.copy(find('Lunar').id, '26.3')).id), ['alpha-1.jar']); });

const ref = (type, fileName, buf, enabled = true) => ({ type, fileName, hashes: { sha1: U.hash(buf) }, enabled });
const dawn = (refs, ...more) => new Zip(makeZip([['dawnpack.json', JSON.stringify({ schemaVersion: 1, profile: { name: 'Shared', minecraftVersion: '26.3', loader: { kind: 'Fabric', version: '0.20.1' } }, contentReferences: refs })], ...more]));
test('.dawnpack: files by checksum, switched-off ones stay off, unknown ones are named', async () => {
  const z = dawn([ref('Mod', 'alpha-1.jar', oldJar), ref('Mod', 'beta-9.jar', beta, false), ref('ResourcePack', 'pretty.zip', pack), ref('Mod', 'dawn-client-3.jar', jar('dawn')), ref('Mod', 'lost.jar', jar('lost')), ref('Mod', 'packed.jar', jar('packed'))], ['overrides/options.txt', 'fov:2'], ['overrides/mods/packed.jar', jar('packed')], ['overrides/dawn/a.txt', 'x']);
  A.equal(C.inspect(z, 'x.dawnpack').kind, 'modpack'); const i = await R.installPack(z, { say }); A.equal(i.name, 'Shared'); A.deepEqual(files(i.id), ['alpha-1.jar', 'beta-9.jar.disabled', 'packed.jar']); A.deepEqual(i.missing, ['lost.jar']);
  A.ok(fs.existsSync(path.join(I.gameDir(i.id), 'resourcepacks/pretty.zip'))); A.ok(!fs.existsSync(path.join(I.gameDir(i.id), 'dawn'))); A.equal(I.content(i.id).find(c => c.rel === 'mods/alpha-1.jar').title, 'alpha');
});
test('.dawnpack: a path that leaves the folder is refused and nothing stays', async () => { const n = I.list().length; await A.rejects(R.installPack(dawn([], ['overrides/../../evil.txt', 'x']), { say })); A.equal(I.list().length, n); });

test('updates: newer files only, never an older one, and the version stays', async () => {
  const i = I.create({ name: 'u', mc: '26.3', loader: 'fabric', loaderVersion: '0.20.1' }); I.add(i.id, 'mod', 'alpha-1.jar', oldJar); I.add(i.id, 'mod', 'beta-9.jar', beta);
  const l = await R.updates(i.id); A.deepEqual(l.map(u => [u.title, u.to]), [['alpha', 'a2']]); A.deepEqual(await R.applyUpdates(i.id, say), { done: ['alpha'], failed: [] }); A.deepEqual(files(i.id), ['alpha-2.jar', 'beta-9.jar']); A.equal(I.get(i.id).mc, '26.3'); A.deepEqual(await R.updates(i.id), []);
});
test('a copy has everything, and the two stay apart', async () => {
  const i = I.create({ name: 'one', mc: '26.3', loader: 'fabric', loaderVersion: '0.20.1' }); I.add(i.id, 'mod', 'alpha-1.jar', oldJar); I.update(i.id, { memory: 4096 }); const cf = path.join(I.gameDir(i.id), 'config'); fs.mkdirSync(cf); fs.writeFileSync(path.join(cf, 'space-client-playtime.txt'), '7300'); A.equal(I.minutes(i.id), 121);
  const c = await I.duplicate(i.id, 'two'); A.notEqual(c.id, i.id); A.equal(c.name, 'two'); A.equal(c.memory, 4096); A.deepEqual(files(c.id), ['alpha-1.jar']); A.equal(I.minutes(c.id), 0); I.drop(c.id, 'mods/alpha-1.jar'); A.deepEqual(files(i.id), ['alpha-1.jar']);
});
test.after(() => fs.rmSync(H, { recursive: true, force: true }));
