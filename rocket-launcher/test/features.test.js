'use strict';
// Names and pictures, skins, and starting the game without the official launcher (Mojang, Microsoft and Java are stand-ins).
const os = require('os'), fs = require('fs'), path = require('path'), cp = require('child_process'), test = require('node:test'), A = require('node:assert/strict');
const H = process.env.ROCKET_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-feat-')), D = process.env.ROCKET_DOTMC = path.join(H, 'dotmc'); process.env.ROCKET_NO_OPEN = '1'; process.env.ROCKET_APP_ID = '11111111-2222-3333-4444-555555555555';
const started = [], spawn = cp.spawn; cp.spawn = (c, a, o) => { started.push({ c, a, o }); return spawn(process.execPath, ['-e', ''], o); };
const { makeZip } = require('../src/zip'), U = require('../src/util');
const png = (w, h) => { const b = Buffer.alloc(60); b.write('\x89PNG\r\n\x1a\n', 0, 'latin1'); b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'latin1'); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return b; };
const files = new Map(), put = (url, b) => { b = Buffer.isBuffer(b) ? b : Buffer.from(JSON.stringify(b)); files.set(url, b); return { url, sha1: U.hash(b), size: b.length }; };
const obj = Buffer.from('sound'), oh = U.hash(obj); put(`https://resources.download.minecraft.net/${oh.slice(0, 2)}/${oh}`, obj);
const os_ = { win32: 'windows', darwin: 'osx' }[process.platform] || 'linux', other = os_ === 'windows' ? 'osx' : 'windows';
const v = put('https://piston-meta.mojang.com/v.json', { id: '1.21.4', type: 'release', mainClass: 'net.minecraft.client.main.Main', assets: '17', assetIndex: { id: '17', ...put('https://piston-meta.mojang.com/ix.json', { objects: { 'a.ogg': { hash: oh, size: 5 } } }) }, downloads: { client: put('https://piston-data.mojang.com/c.jar', makeZip([['version.json', '{"pack_version":{"resource":46}}']])) },
  libraries: [{ name: 'a:b:1', rules: [{ action: 'allow', os: { name: os_ } }], downloads: { artifact: { path: 'a/b/1/b-1.jar', ...put('https://libraries.minecraft.net/b.jar', makeZip([['x', 'y']])) } } }, { name: 'a:c:1', rules: [{ action: 'allow', os: { name: other } }], downloads: { artifact: { path: 'nope.jar', url: 'https://nope/' } } }],
  arguments: { game: ['--username', '${auth_player_name}', '--uuid', '${auth_uuid}', '--accessToken', '${auth_access_token}', '--gameDir', '${game_directory}'], jvm: ['-cp', '${classpath}'] } });
put('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', { latest: { release: '1.21.4' }, versions: [{ id: '1.21.4', type: 'release', ...v }] });
put('https://api.mojang.com/users/profiles/minecraft/Steve', { id: 'abc', name: 'Steve' }); put('https://textures.minecraft.net/texture/1', png(64, 64)); let skinUrl = 'http://textures.minecraft.net/texture/1';
const sent = []; globalThis.fetch = async (url, o = {}) => { url = String(url); if (url.startsWith('https://sessionserver.mojang.com/')) return Response.json({ properties: [{ name: 'textures', value: Buffer.from(JSON.stringify({ textures: { SKIN: { url: skinUrl, metadata: { model: 'slim' } } } })).toString('base64') }] }); if (url.startsWith('https://api.minecraftservices.com/')) { sent.push({ url, o }); return Response.json({}); } return files.has(url) ? new Response(files.get(url)) : new Response('{}', { status: 404 }); };
const I = require('../src/instances'), P = require('../src/launch'), Sk = require('../src/skins'), { api } = require('../src/server');
const pic = `data:image/png;base64,${png(128, 128).toString('base64')}`, signedIn = () => U.writeJson(path.join(H, 'account.json'), { name: 'Steve', uuid: 'abc', token: 'TOK', expires: Date.now() + 1e7 });

test('profiles can be renamed and get a picture', async () => {
  const i = I.create({ name: 'Old', mc: '1.21.4' }), up = b => api['POST /instances/update']({}, { id: i.id, ...b }); up({ name: 'New name', icon: pic }); let j = I.get(i.id); A.equal(j.name, 'New name'); A.equal(j.icon, pic); A.equal(j.mc, '1.21.4');
  up({ icon: 'pix:c' }); A.equal(I.get(i.id).icon, 'pix:c'); for (const bad of ['https://evil.com/x.png', 'data:image/svg+xml;base64,AAAA', 'data:image/png;base64,AAAA', 'pix:"><b>', 5]) A.throws(() => up({ icon: bad }), /can't be used/); A.throws(() => up({ name: '  ' }), /name/);
});
test('the picture shows in the official launcher too', async () => {
  U.settings.set({ instant: false }); A.equal(P.isDirect(), false); fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(path.join(D, 'launcher_profiles.json'), '{"profiles":{}}'); fs.writeFileSync(path.join(D, 'launcher_accounts.json'), JSON.stringify({ activeAccountLocalId: 'a', accounts: { a: { minecraftProfile: { name: 'Steve' } } } }));
  const i = I.create({ name: 'P', mc: '1.21.4' }), at = () => U.readJson(path.join(D, 'launcher_profiles.json')).profiles[`rocket-${i.id}`].icon; I.update(i.id, { icon: pic }); const r = await P.play(i.id, () => { }).catch(e => e); if (r.code === 'launcher-open') return; A.equal(at(), pic); I.update(i.id, { icon: 'pix:a' }); await P.play(i.id, () => { }); A.equal(at(), 'Crafting_Table'); U.settings.set({ instant: true });
});
test('with an approved app ID, Play starts Java itself', async () => {
  U.settings.set({ instant: true, javaPath: process.execPath }); A.equal(P.isDirect(), true); const i = I.create({ name: 'Direct', mc: '1.21.4' }); await A.rejects(P.play(i.id, () => { }), e => e.code === 'login'); signedIn(); started.length = 0;
  const r = await P.play(i.id, () => { }); A.equal(r.mode, 'direct'); A.equal(started.length, 1); const { a, o } = started[0], after = k => a[a.indexOf(k) + 1]; A.equal(after('--username'), 'Steve'); A.equal(after('--accessToken'), 'TOK'); A.equal(after('--gameDir'), I.gameDir(i.id)); A.equal(o.cwd, I.gameDir(i.id)); A.ok(a.includes('net.minecraft.client.main.Main')); A.match(a[0], /^-Xmx4096M$/);
  const parts = after('-cp').split(path.delimiter); A.equal(parts.length, 2); for (const p of parts) A.ok(fs.existsSync(p), p); A.ok(!a.some(x => x.includes('${'))); for (let k = 0; k < 40 && P.running.has(i.id); k++) await U.sleep(100); A.equal(P.lastExit[i.id].code, 0);
});
test('background: color, photo, back to normal', () => {
  const set = b => api['POST /background']({}, b); A.equal(set({ color: '#FF8800' }).background, '#ff8800'); const jpg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200)]); A.match(set({ photo: jpg.toString('base64') }).background, /^photo:\d+$/); A.ok(api['GET /background']().photo.startsWith('data:image/jpeg;base64,/9j/'));
  for (const bad of [{ color: 'red;x' }, { color: 5 }, {}, { photo: 'AAAA' }]) A.throws(() => set(bad)); A.equal(set({ color: '' }).background, ''); A.equal(api['GET /background']().photo, null);
});
test('skins: add, change arms, remove, refuse other pictures', () => {
  const s = Sk.add({ name: 'My <skin>', png: png(64, 64).toString('base64'), variant: 'slim' }); A.equal(Sk.list()[0].variant, 'slim'); Sk.update(s.id, { variant: 'classic' }); A.equal(Sk.list()[0].variant, 'classic'); Sk.add({ name: 'old', png: png(64, 32) });
  A.throws(() => Sk.add({ png: png(128, 128) }), /64 by 64.*128 by 128/); A.throws(() => Sk.add({ png: Buffer.from('hello'.repeat(20)) }), /PNG/); A.throws(() => Sk.remove('../settings'), /Unknown/); Sk.remove(s.id); A.equal(Sk.list().length, 1);
});
test('skins: copy a player, only from Mojang', async () => { const r = await Sk.copyFrom('Steve'); A.equal(r.name, 'Steve'); A.equal(Sk.list().find(x => x.id === r.id).variant, 'slim'); await A.rejects(Sk.copyFrom('Nobody_1'), /no Java player/); await A.rejects(Sk.copyFrom('../x'), /2 to 16/); skinUrl = 'http://evil.com/a'; await A.rejects(Sk.copyFrom('Steve'), /unexpected site/); });
test('skins: wearing one', async () => {
  const s = Sk.add({ name: 'Cape: day', png: png(64, 64), variant: 'slim' }), m = await Sk.wear(s.id, false); A.equal(m.done, false); A.ok(fs.existsSync(path.join(U.dirs.exports, m.file))); A.equal(sent.length, 0);
  signedIn(); A.deepEqual(await Sk.wear(s.id, true), { done: true }); A.equal(sent[0].url, 'https://api.minecraftservices.com/minecraft/profile/skins'); A.equal(sent[0].o.headers.Authorization, 'Bearer TOK'); A.equal(sent[0].o.body.get('variant'), 'slim'); A.equal(sent[0].o.body.get('file').size, 60);
});
