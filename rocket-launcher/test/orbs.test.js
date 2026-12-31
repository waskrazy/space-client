'use strict';
// Servers, screenshots, orbs and emotes (Modrinth is a stand-in).
const os = require('os'), fs = require('fs'), path = require('path'), test = require('node:test'), A = require('node:assert/strict');
const H = process.env.ROCKET_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-orbs-')), D = process.env.ROCKET_DOTMC = path.join(H, 'dotmc'); process.env.ROCKET_NO_OPEN = '1';
const hit = (name, address, x = {}) => ({ project_id: name, name, summary: 's', icon_url: null, follows: 3, game_versions: ['1.21.1'], minecraft_java_server: { address, content: { kind: 'vanilla', supported_game_versions: ['1.21.4'], recommended_game_version: '1.21.4' }, ping: { data: { players_online: 9 } }, verified_plays_2w: 7, ...x } });
let asked = ''; globalThis.fetch = async u => { asked = String(u); return asked.includes('/v3/search') ? Response.json({ hits: [hit('Good', 'play.good.net'), hit('Copy', 'PLAY.good.net'), hit('Bad', 'evil.net/x?y'), hit('Port', 'a.b:25566', { ping: null }), hit('Pack', 'pack.net', { content: { kind: 'modpack', project_id: 'P', version_id: 'V', project_name: 'The pack' } }), { project_id: 'none', name: 'none' }] }) : new Response('{}', { status: 404 }); };
const Sv = require('../src/servers'), Sh = require('../src/shots'), Em = require('../src/emotes'), I = require('../src/instances'), { api } = require('../src/server');
const text = f => { const s = Sv.read(fs.readFileSync(f)).v.find(e => e.name.toString() === 'servers').v.items; return s.map(x => Object.fromEntries(x.filter(e => e.t === 8).map(e => [e.name.toString(), e.v.toString()]))); };

test('server list: ranked by joins, no doubles, no odd addresses', async () => {
  const l = await Sv.list('played'); A.match(asked, /verified_plays_2w/); A.deepEqual(l.map(x => x.name), ['Good', 'Port', 'Pack']); A.equal(l[1].online, null); A.deepEqual(l[2].pack, { id: 'P', version: 'V', name: 'The pack' });
  await Sv.list('liked'); A.match(asked, /index=follows/); await A.rejects(Sv.list('constructor'), /Unknown/);
});
test('a server goes in the game list and what was there stays', () => {
  const i = I.create({ name: 'S', mc: '1.21.4' }), f = path.join(I.gameDir(i.id), 'servers.dat');
  A.deepEqual(Sv.add(i.id, 'Good \u{1f600} één', 'play.good.net'), { added: true }); A.deepEqual(text(f), [{ ip: 'play.good.net', name: 'Good één' }]); A.deepEqual(Sv.add(i.id, 'x', 'Play.Good.net'), { added: false });
  // a list as the game writes it, with an extra field
  const s = v => { const b = Buffer.from(v), n = Buffer.alloc(2); n.writeUInt16BE(b.length); return Buffer.concat([n, b]); }, B = (...x) => Buffer.from(x);
  const own = Buffer.concat([B(10), s(''), B(9), s('servers'), B(10, 0, 0, 0, 1), B(1), s('acceptTextures'), B(1), B(8), s('ip'), s('mine.net'), B(8), s('name'), s('Mine'), B(0, 0)]);
  fs.writeFileSync(f, own); Sv.add(i.id, 'Good', 'play.good.net'); const now = fs.readFileSync(f); A.ok(now.includes(own.subarray(own.indexOf('acceptTextures'), own.length - 1))); A.deepEqual(text(f).map(x => x.name), ['Mine', 'Good']);
  fs.writeFileSync(f, 'junk'); A.throws(() => Sv.add(i.id, 'Good', 'play.good.net'), /left alone/); A.equal(fs.readFileSync(f, 'utf8'), 'junk');
  for (const bad of ['a b', 'x/y', '', '-a.net', 'a.net:123456']) A.throws(() => Sv.add(i.id, 'n', bad), /can't be used/);
});
test('screenshots: all places, newest first, nothing else readable', () => {
  const i = I.create({ name: 'Shots', mc: '1.21.4' }), a = path.join(I.gameDir(i.id), 'screenshots'), b = path.join(D, 'screenshots'); for (const d of [a, b]) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(a, 'one.png'), 'A'); fs.writeFileSync(path.join(b, 'two.png'), 'B'); fs.writeFileSync(path.join(b, 'no.txt'), 'C'); fs.utimesSync(path.join(a, 'one.png'), 1e9, 1e9);
  A.deepEqual(Sh.list().map(x => [x.name, x.file]), [['Minecraft Launcher', 'two.png'], ['Shots', 'one.png']]); A.equal(Sh.image(i.id, 'one.png').toString(), 'A');
  for (const f of ['../profile.json', '..\\x.png', 'no.txt', 'gone.png']) A.throws(() => Sh.image('official', f), /gone/); A.throws(() => Sh.image('../x', 'a.png'), /Unknown/);
});
test('orbs: 500 once, 50 a day, and emotes cost them', () => {
  A.equal(api['GET /state']().orbs, 500); A.equal(api['GET /state']().orbs, 500); A.equal(Em.played(), 50); A.equal(Em.played(), 0); A.equal(Em.purse().orbs, 550);
  Em.buy('disco'); A.equal(Em.purse().orbs, 150); A.throws(() => Em.buy('disco'), /already have/); A.throws(() => Em.buy('robot'), /costs 300 orbs and you have 150/); A.throws(() => Em.buy('nope'), /Unknown/);
  A.equal(Em.purse().orbs, 150); A.deepEqual(Em.state().list.filter(x => x.owned).map(x => x.id), ['disco']);
});
test('emotes: only owned ones go in, as files the mod can read', () => {
  const i = I.create({ name: 'E', mc: '1.21.4' }), parts = ['head', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg']; A.deepEqual(Em.put(i.id), { added: 1 }); A.deepEqual(fs.readdirSync(path.join(I.gameDir(i.id), 'emotes')), ['space-client-disco.json']);
  for (const e of Em.ALL) {
    const j = Em.file(e), m = j.emote; A.ok(j.name && m.endTick > 0 && m.stopTick > m.endTick && m.returnTick <= m.endTick && m.moves.length);
    for (const v of m.moves) { const p = Object.keys(v).filter(k => !['tick', 'easing', 'turn'].includes(k)); A.equal(p.length, 1); A.ok(parts.includes(p[0])); A.ok(v.tick >= 0 && v.tick <= m.endTick); for (const [k, x] of Object.entries(v[p[0]])) { A.ok(['pitch', 'yaw', 'roll'].includes(k)); A.ok(Number.isFinite(x)); } }
    if (e.loop) A.deepEqual(e.moves[0][1], e.moves.at(-1)[1], `${e.name} should loop smoothly`);
  }
});
