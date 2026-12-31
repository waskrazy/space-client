'use strict';
// Signing in before playing Java, and profiles staying on their version.
const os = require('os'), fs = require('fs'), path = require('path'), test = require('node:test'), A = require('node:assert/strict');
const H = process.env.ROCKET_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-login-')), D = process.env.ROCKET_DOTMC = path.join(H, 'dotmc'); process.env.ROCKET_NO_OPEN = '1'; process.env.ROCKET_IMPORT = path.join(H, 'none'); process.env.ROCKET_CURSE = path.join(H, 'none');
let newest = '1.21.4';
globalThis.fetch = async u => String(u).includes('version_manifest') ? Response.json({ latest: { release: newest, snapshot: newest }, versions: [...new Set([newest, '1.21.4'])].map(id => ({ id, type: 'release', url: 'https://piston-meta.mojang.com/x', sha1: 'x' })) }) : new Response('{}', { status: 404 });
const P = require('../src/launch'), I = require('../src/instances'), { api } = require('../src/server'), U = require('../src/util');
let tick = Date.now() / 1000 - 1000; const put = (n, v) => { fs.mkdirSync(D, { recursive: true }); const f = path.join(D, n); fs.writeFileSync(f, typeof v === 'string' ? v : JSON.stringify(v)); tick += 5; fs.utimesSync(f, tick, tick); };
const acc = (name, active = 'a') => ({ activeAccountLocalId: active, mojangClientToken: 'SECRET1', accounts: { a: { accessToken: 'SECRET2', username: 'me@example.com', remoteId: 'SECRET3', minecraftProfile: name ? { id: 'SECRET4', name } : {} } } });

test('nobody signed in: Play is refused', async () => { A.deepEqual(P.login(), { signedIn: false, name: null }); const i = I.create({ name: 'x', mc: '1.21.4' }); await A.rejects(P.play(i.id, () => { }), e => e.code === 'login' && /Sign in first/.test(e.message)); });
test('signing in is noticed, and only the name is passed on', () => { put('launcher_accounts_microsoft_store.json', acc('Steve')); A.deepEqual(P.login(), { signedIn: true, name: 'Steve' }); const s = JSON.stringify([api['GET /state'](), api['GET /tick']()]); A.ok(s.includes('Steve')); A.ok(!/SECRET|example\.com/.test(s)); });
test('signing out is noticed', () => { put('launcher_accounts_microsoft_store.json', acc('Steve', '')); A.equal(P.login().name, null); });
test('an account without Java is told so', async () => { put('launcher_accounts_microsoft_store.json', acc(null)); A.deepEqual(P.login(), { signedIn: true, name: null }); await A.rejects(P.play(I.list()[0].id, () => { }), /no Minecraft: Java Edition/); });
test('either launcher works, and a half-written file is read again', () => { put('launcher_accounts.json', acc('Alex')); A.equal(P.login().name, 'Alex'); fs.rmSync(path.join(D, 'launcher_accounts.json')); put('launcher_accounts_microsoft_store.json', '{"acc'); A.equal(P.login().name, null); const f = path.join(D, 'launcher_accounts_microsoft_store.json'), t = fs.statSync(f).mtime; fs.writeFileSync(f, JSON.stringify(acc('Steve'))); fs.utimesSync(f, t, t); A.equal(P.login().name, 'Steve'); });
test('a new Minecraft version never moves a profile', async () => {
  const i = I.create({ name: 'Stay', mc: '1.21.4', loader: 'fabric', loaderVersion: '0.17.0' }), before = fs.readFileSync(path.join(I.dir(i.id), 'profile.json'), 'utf8');
  U.settings.set({ seenRelease: '1.21.4' }); newest = '99.1'; const M = require('../src/mojang'); fs.rmSync(path.join(H, 'cache'), { recursive: true, force: true });
  await M.manifest().catch(() => { }); const news = await api['GET /news'](); A.equal(news.release, '99.1'); await api['POST /news/seen'](); api['GET /state']();
  A.equal(fs.readFileSync(path.join(I.dir(i.id), 'profile.json'), 'utf8'), before); A.equal(U.settings.get().seenRelease, '99.1');
});
