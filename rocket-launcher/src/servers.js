'use strict';
// Public Java servers from Modrinth, and putting one in an instance's own server list (servers.dat).
const fs = require('fs'), path = require('path'), U = require('./util'), I = require('./instances'); const { UserError, cachedJson } = U;
const API = 'https://api.modrinth.com/v3/search', TYPE = encodeURIComponent('[["project_types:minecraft_java_server"]]');
// "played" counts real joins over two weeks. The number of players online comes from the server itself, so it is shown but never ranked by.
const SORT = { played: 'minecraft_java_server.verified_plays_2w', liked: 'follows' };
const okAddress = a => typeof a === 'string' && a.length <= 200 && /^[a-z0-9]([a-z0-9._-]*[a-z0-9])?(:\d{1,5})?$/i.test(a);
const count = v => Number.isFinite(v) && v >= 0 ? v : 0;
async function list(sort) {
  if (!Object.hasOwn(SORT, sort)) throw new UserError('Unknown list.');
  const r = await cachedJson(`${API}?limit=30&facets=${TYPE}&index=${SORT[sort]}`, 5 * 60e3), seen = new Set(), out = [];
  for (const h of r.hits || []) {
    const s = h.minecraft_java_server, a = s?.address; if (!okAddress(a) || seen.has(a.toLowerCase())) continue; seen.add(a.toLowerCase());
    const c = s.content || {}, pack = c.kind === 'modpack', d = s.ping?.data;
    out.push({ id: h.project_id, name: String(h.name).slice(0, 80), text: String(h.summary || '').slice(0, 240), icon: h.icon_url || null, address: a, online: d ? count(d.players_online) : null, plays: count(s.verified_plays_2w), likes: count(h.follows), pack: pack && c.project_id ? { id: c.project_id, version: c.version_id || null, name: c.project_name || h.name } : null, needsPack: pack, versions: pack ? h.game_versions || [] : c.supported_game_versions || [], best: pack ? null : c.recommended_game_version || null });
    if (out.length === 20) break;
  }
  return out;
}

// ---- servers.dat is NBT, Minecraft's own file format, without compression
const T = { END: 0, STRING: 8, LIST: 9, COMPOUND: 10 }, SIZE = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 4, 6: 8 }, ARRAY = { 7: 1, 11: 4, 12: 8 };
function read(buf) {
  let p = 0; const str = () => { const n = buf.readUInt16BE(p); p += 2; if (p + n > buf.length) throw new Error('short'); const b = buf.subarray(p, p + n); p += n; return b; };
  const take = n => { if (n < 0 || p + n > buf.length) throw new Error('short'); const b = buf.subarray(p, p + n); p += n; return b; };
  const val = (t, deep) => {
    if (deep > 40) throw new Error('deep'); if (SIZE[t]) return take(SIZE[t]); if (ARRAY[t]) { const n = buf.readInt32BE(p); return take(4 + n * ARRAY[t]); }
    if (t === T.STRING) return str(); if (t === T.LIST) { const of = buf[p++], n = buf.readInt32BE(p); p += 4; const items = []; for (let i = 0; i < n; i++) items.push(val(of, deep + 1)); return { of, items }; }
    if (t === T.COMPOUND) { const l = []; for (;;) { if (p >= buf.length) throw new Error('short'); const k = buf[p++]; if (!k) return l; const name = str(); l.push({ t: k, name, v: val(k, deep + 1) }); } }
    throw new Error('type');
  };
  if (buf[p++] !== T.COMPOUND) throw new Error('root'); const name = str(); return { name, v: val(T.COMPOUND, 0) };
}
function write(root) {
  const out = [], str = b => { const n = Buffer.alloc(2); n.writeUInt16BE(b.length); out.push(n, b); };
  const val = (t, v) => { if (t === T.STRING) str(v); else if (t === T.LIST) { const n = Buffer.alloc(5); n[0] = v.of; n.writeInt32BE(v.items.length, 1); out.push(n); for (const x of v.items) val(v.of, x); } else if (t === T.COMPOUND) { for (const e of v) { out.push(Buffer.from([e.t])); str(e.name); val(e.t, e.v); } out.push(Buffer.from([0])); } else out.push(v); };
  out.push(Buffer.from([T.COMPOUND])); str(root.name); val(T.COMPOUND, root.v); return Buffer.concat(out);
}
const at = (l, k) => l.find(e => e.name.toString() === k);
/** Characters outside the basic plane are stored differently by Java, so leave them out of names. */
const plain = s => String(s).replace(/[\u{10000}-\u{10ffff}\0]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 60);
/** Add a server to the instance's multiplayer list. Everything already in the list is kept. */
function add(id, name, address) {
  I.get(id); if (!okAddress(address)) throw new UserError("That server address can't be used."); const f = path.join(I.gameDir(id), 'servers.dat');
  let root = { name: Buffer.alloc(0), v: [] }; if (fs.existsSync(f)) try { root = read(fs.readFileSync(f)); } catch { throw new UserError("This instance's server list can't be read, so it was left alone."); }
  let l = at(root.v, 'servers'); if (!l) root.v.push(l = { t: T.LIST, name: Buffer.from('servers'), v: { of: T.COMPOUND, items: [] } }); if (l.t !== T.LIST || l.v.items.length && l.v.of !== T.COMPOUND) throw new UserError("This instance's server list can't be read, so it was left alone.");
  if (l.v.items.some(s => String(at(s, 'ip')?.v || '').toLowerCase() === address.toLowerCase())) return { added: false };
  l.v.of = T.COMPOUND; l.v.items.push([{ t: T.STRING, name: Buffer.from('ip'), v: Buffer.from(address) }, { t: T.STRING, name: Buffer.from('name'), v: Buffer.from(plain(name) || address) }]);
  const tmp = `${f}.new`; fs.writeFileSync(tmp, write(root)); fs.renameSync(tmp, f); return { added: true };
}
module.exports = { list, add, read, okAddress };
