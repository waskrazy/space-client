'use strict';
// A shelf of skins kept on this computer, and wearing one of them.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const U = require('./util'); const { dirs, UserError, readJson, writeJson } = U;
const DIR = path.join(dirs.home, 'skins'), ID = /^[a-z0-9_]{1,40}-[0-9a-f]{6}$/;
const at = (id, ext) => { if (!ID.test(String(id))) throw new UserError('Unknown skin.'); return path.join(DIR, `${id}.${ext}`); };
const url = b => `data:image/png;base64,${b.toString('base64')}`;
/** Minecraft skins are PNG pictures of exactly 64x64 (or the old 64x32). */
function check(b) {
  if (b.length < 33 || b.toString('latin1', 0, 8) !== '\x89PNG\r\n\x1a\n' || b.toString('latin1', 12, 16) !== 'IHDR') throw new UserError('A skin has to be a PNG picture.');
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20); if (w !== 64 || (h !== 64 && h !== 32)) throw new UserError(`A skin has to be 64 by 64 pixels. This picture is ${w} by ${h}.`);
  if (b.length > 200e3) throw new UserError('That skin file is too large.'); return b;
}
const get = id => { const m = readJson(at(id, 'json'), null); if (!m || !fs.existsSync(at(id, 'png'))) throw new UserError('That skin is gone.'); return { ...m, id, buf: fs.readFileSync(at(id, 'png')) }; };
const arms = v => v === 'slim' ? 'slim' : 'classic';
const list = () => !fs.existsSync(DIR) ? [] : fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => { try { const { buf, ...s } = get(f.slice(0, -5)); return { ...s, png: url(buf) }; } catch { return null; } }).filter(Boolean).sort((a, b) => b.added - a.added);
function add({ name, png, variant }) {
  const buf = check(Buffer.isBuffer(png) ? png : Buffer.from(String(png || ''), 'base64')), n = String(name || '').trim().slice(0, 40) || 'My skin', id = `${U.slug(n)}-${crypto.randomBytes(3).toString('hex')}`;
  fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(at(id, 'png'), buf); writeJson(at(id, 'json'), { name: n, variant: arms(variant), added: Date.now() }); return { id, name: n };
}
function update(id, p) { const { buf, id: _, ...m } = get(id); if ('variant' in p) m.variant = arms(p.variant); if (String(p.name || '').trim()) m.name = String(p.name).trim().slice(0, 40); writeJson(at(id, 'json'), m); return m; }
function remove(id) { for (const e of ['png', 'json']) fs.rmSync(at(id, e), { force: true }); }

/** The skin a player wears now. Mojang publishes these for every player. */
async function worn(name) {
  if (!/^\w{2,16}$/.test(String(name || ''))) throw new UserError('A player name has 2 to 16 letters, numbers or underscores.');
  let p; try { p = await U.getJson(`https://api.mojang.com/users/profiles/minecraft/${name}`); } catch (e) { if (e.status === 404) throw new UserError(`There is no Java player called ${name}.`); throw e; }
  const s = await U.getJson(`https://sessionserver.mojang.com/session/minecraft/profile/${encodeURIComponent(p.id)}`);
  const v = s.properties?.find(x => x.name === 'textures')?.value, t = v && JSON.parse(Buffer.from(v, 'base64').toString('utf8')).textures?.SKIN; if (!t?.url) return { name: p.name, png: null, variant: 'classic' };
  const u = new URL(t.url); if (u.hostname !== 'textures.minecraft.net') throw new UserError('Refused a skin from an unexpected site.'); u.protocol = 'https:';
  const r = await U.request(u.href); if (!r.ok) throw new UserError("Mojang's skin site didn't answer. Try again.");
  return { name: p.name, buf: check(Buffer.from(await r.arrayBuffer())), variant: arms(t.metadata?.model) };
}
async function copyFrom(name) { const w = await worn(name); if (!w.buf) throw new UserError(`${w.name} wears one of Minecraft's default skins, so there is nothing to copy.`); return add({ name: w.name, png: w.buf, variant: w.variant }); }

/** Put a skin on. When signed in inside the app this is instant; otherwise the file is laid out for Mojang's own skin page. */
async function wear(id, direct) {
  const s = get(id);
  if (!direct) { const f = path.join(dirs.exports, `Skin ${U.safeName(s.name)}.png`); fs.writeFileSync(f, s.buf); return { done: false, file: path.basename(f), variant: s.variant }; }
  const a = await require('./auth').account(), f = new FormData(); f.append('variant', s.variant); f.append('file', new Blob([s.buf], { type: 'image/png' }), 'skin.png');
  const r = await U.request('https://api.minecraftservices.com/minecraft/profile/skins', { method: 'POST', headers: { Authorization: `Bearer ${a.token}` }, body: f });
  if (!r.ok) throw new UserError(r.status === 401 ? 'Your sign-in expired. Sign in again.' : `Mojang didn't accept the skin (error ${r.status}).`); return { done: true };
}
module.exports = { list, add, update, remove, worn, copyFrom, wear, check, url };
