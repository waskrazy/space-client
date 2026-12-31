'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const U = require('./util'); const { dirs, UserError, readJson, writeJson, slug, safeName, safeJoin } = U;
const { Zip, makeZip } = require('./zip'); const C = require('./compat'), M = require('./mojang'), I = require('./instances');
const root = path.join(dirs.creations); const KIND = { pack: 1, mod: 1 };
const pdir = (k, id) => { if (!KIND[k] || !/^[a-z0-9_-]+$/.test(String(id))) throw new UserError('Unknown project.'); return path.join(root, k, id); };
const load = (k, id) => { const j = readJson(path.join(pdir(k, id), 'project.json'), null); if (!j) throw new UserError('That project no longer exists.'); return j; };
const save = (k, p) => { p.edited = Date.now(); writeJson(path.join(pdir(k, p.id), 'project.json'), p); return p; };
const list = () => Object.keys(KIND).flatMap(k => { const d = path.join(root, k); return fs.existsSync(d) ? fs.readdirSync(d).map(i => { const p = readJson(path.join(d, i, 'project.json'), null); return p && { ...p, kind: k, count: k === 'pack' ? edited(i).length : (p.recipes || []).length }; }).filter(Boolean) : []; }).sort((a, b) => b.edited - a.edited);
const remove = (k, id) => fs.rmSync(pdir(k, id), { recursive: true, force: true });
function create(k, { name, mc, description = '' }) {
  name = String(name || '').trim().slice(0, 60); if (!name) throw new UserError('Give it a name.');
  if (k === 'mod' && (!C.isRelease(mc) || C.cmp(mc, '1.14') < 0)) throw new UserError('The mod maker works with Minecraft 1.14 and newer releases.');
  const id = `${slug(name)}-${crypto.randomBytes(3).toString('hex')}`; return save(k, { id, name, mc, description: String(description).slice(0, 200), ...(k === 'mod' ? { modId: slug(name).replace(/^[^a-z]+/, '') || 'my_mod', version: '1.0.0', recipes: [], load: '', tick: '' } : {}) });
}
// ---------- resource packs
const TEX = /^assets\/minecraft\/textures\/(.+)\.png$/;
const texPath = t => { if (!/^[a-z0-9_\-./]+$/.test(t)) throw new UserError('Unknown texture.'); return `assets/minecraft/textures/${t}.png`; };
const jars = new Map();
async function jar(mc) { if (!jars.has(mc)) { if (jars.size > 2) jars.clear(); jars.set(mc, Zip.open(await M.clientJar(mc))); } return jars.get(mc); }
function edited(id) { const b = path.join(pdir('pack', id), 'pack', 'assets', 'minecraft', 'textures'), out = []; if (fs.existsSync(b)) (function w(d, p) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? w(path.join(d, e.name), p + e.name + '/') : e.name.endsWith('.png') && out.push(p + e.name.slice(0, -4)); })(b, ''); return out; }
async function textures(id) { const p = load('pack', id), z = await jar(p.mc), e = edited(id), all = z.names().map(n => TEX.exec(n)?.[1]).filter(Boolean); return { all: [...new Set([...all, ...e])].sort(), edited: e, orphans: e.filter(x => !z.has(texPath(x))) }; }
async function texture(id, t, original) { const p = load('pack', id), f = safeJoin(path.join(pdir('pack', id), 'pack'), texPath(t)); if (!original && fs.existsSync(f)) return fs.readFileSync(f); const b = (await jar(p.mc)).read(texPath(t)); if (!b) throw new UserError('That texture is not in this version.'); return b; }
function putTexture(id, t, buf) {
  const p = load('pack', id), f = safeJoin(path.join(pdir('pack', id), 'pack'), texPath(t));
  if (!buf) { fs.rmSync(f, { force: true }); } else { if (buf.length > 8e6 || buf.readUInt32BE(0) !== 0x89504e47) throw new UserError('Use a PNG image under 8 MB.'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf); } save('pack', p);
}
const mcmeta = (mc, description) => { const f = C.formatOf(mc); if (f == null) throw new UserError(`Space Client doesn't know the pack format for ${mc} yet. Open a texture first so it can read it from the game.`); const n = Math.floor(f); return { pack: n > 64 ? { description, min_format: n, max_format: n } : { pack_format: n, description } }; };
async function buildPack(id) {
  const p = load('pack', id), z = await jar(p.mc), base = path.join(pdir('pack', id), 'pack'), files = [['pack.mcmeta', JSON.stringify(mcmeta(p.mc, p.description || `${p.name}, made with Space Client`), null, 2)]], ed = edited(id);
  if (!ed.length) throw new UserError('This pack has no changed textures yet. Paint one first.');
  for (const t of ed) { files.push([texPath(t), fs.readFileSync(path.join(base, texPath(t)))]); const m = z.read(texPath(t) + '.mcmeta'); if (m) files.push([texPath(t) + '.mcmeta', m]); }
  return { name: `${safeName(p.name)}.zip`, buf: makeZip(files), kind: 'resourcepack', mc: p.mc };
}
/** Copy a pack to another version and report textures that version doesn't use. */
async function convertPack(id, mc) {
  const p = load('pack', id), z = await jar(mc), n = create('pack', { name: `${p.name} (${mc})`, mc, description: p.description }); const s = path.join(pdir('pack', id), 'pack'), d = path.join(pdir('pack', n.id), 'pack'); if (fs.existsSync(s)) fs.cpSync(s, d, { recursive: true });
  const moved = [], missing = [], names = z.names().map(x => TEX.exec(x)?.[1]).filter(Boolean);
  for (const t of edited(n.id)) if (!z.has(texPath(t))) { // blocks/ <-> block/ rename in 1.13, otherwise a unique same-named file
    const swap = t.replace(/^(block|item)(s?)\//, (m, a, b) => b ? `${a}/` : `${a}s/`), base = t.split('/').pop(), same = names.filter(x => x.split('/').pop() === base), to = names.includes(swap) ? swap : same.length === 1 ? same[0] : null;
    const from = path.join(d, texPath(t)); if (to) { const o = path.join(d, texPath(to)); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.renameSync(from, o); moved.push(t); } else missing.push(t);
  }
  return { project: n, moved, missing };
}
// ---------- no-code mods
async function items(mc) {
  const z = await jar(mc), l = z.json('assets/minecraft/lang/en_us.json') || {}, o = {};
  for (const [k, v] of Object.entries(l)) { const m = /^(?:item|block)\.minecraft\.([a-z0-9_]+)$/.exec(k); if (m) o[m[1]] = v; } return Object.entries(o).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
}
const itemId = s => { s = String(s || '').trim().toLowerCase(); if (!s) return null; const tag = s[0] === '#'; if (tag) s = s.slice(1); if (!s.includes(':')) s = 'minecraft:' + s; if (!/^[a-z0-9_.-]+:[a-z0-9_./-]+$/.test(s)) throw new UserError(`"${s}" isn't a valid item name.`); return { id: s, tag }; };
function recipe(r, mc) {
  const modern = C.cmp(mc, '1.21.2') >= 0, comps = C.cmp(mc, '1.20.5') >= 0;
  const ing = x => modern ? (x.tag ? '#' : '') + x.id : { [x.tag ? 'tag' : 'item']: x.id };
  const res = itemId(r.result); if (!res || res.tag) throw new UserError('Every recipe needs a result item.');
  const count = Math.min(99, Math.max(1, parseInt(r.count, 10) || 1)), grid = (r.grid || []).slice(0, 9).map(itemId), used = grid.filter(Boolean); if (!used.length) throw new UserError(`The recipe for ${res.id} has no ingredients.`);
  if (r.type === 'smelting') return { type: 'minecraft:smelting', ingredient: ing(used[0]), result: comps ? { id: res.id } : res.id, experience: 0.1, cookingtime: 200 };
  const result = { [comps ? 'id' : 'item']: res.id, count };
  if (r.type === 'shapeless') return { type: 'minecraft:crafting_shapeless', ingredients: used.map(ing), result };
  const key = {}, sym = new Map(); let rows = [0, 1, 2].map(y => [0, 1, 2].map(x => { const c = grid[y * 3 + x]; if (!c) return ' '; const k = (c.tag ? '#' : '') + c.id; if (!sym.has(k)) { const s = 'ABCDEFGHI'[sym.size]; sym.set(k, s); key[s] = ing(c); } return sym.get(k); }).join(''));
  while (!rows[0].trim()) rows.shift(); while (!rows[rows.length - 1].trim()) rows.pop();
  while (rows.every(s => s[0] === ' ')) rows = rows.map(s => s.slice(1)); while (rows.every(s => s.endsWith(' '))) rows = rows.map(s => s.slice(0, -1));
  return { type: 'minecraft:crafting_shaped', pattern: rows, key, result };
}
function buildMod(p) {
  const v21 = C.cmp(p.mc, '1.21') >= 0, id = p.modId, files = []; if (!/^[a-z][a-z0-9_-]{1,63}$/.test(id)) throw new UserError('The mod ID needs 2+ characters: lowercase letters, numbers, - or _, starting with a letter.');
  if (!/^\d+\.\d+\.\d+$/.test(p.version)) throw new UserError('Write the version like 1.0.0.');
  const cmds = s => String(s || '').split('\n').map(l => l.trim().replace(/^\//, '')).filter(Boolean);
  if (!p.recipes.length && !cmds(p.load).length && !cmds(p.tick).length) throw new UserError('This mod is empty. Add a recipe or a command first.');
  files.push(['fabric.mod.json', JSON.stringify({ schemaVersion: 1, id, version: p.version, name: p.name, description: p.description || '', environment: '*', depends: { fabricloader: '>=0.12.0', 'fabric-api': '*', minecraft: p.mc } , suggests: undefined }, null, 2).replace('"fabric-api"', C.cmp(p.mc, '1.19') < 0 ? '"fabric-resource-loader-v0"' : '"fabric-api"')]);
  p.recipes.forEach((r, i) => files.push([`data/${id}/${v21 ? 'recipe' : 'recipes'}/recipe_${i + 1}.json`, JSON.stringify(recipe(r, p.mc), null, 2)]));
  for (const k of ['load', 'tick']) { const c = cmds(p[k]); if (!c.length) continue; const f = v21 ? 'function' : 'functions'; files.push([`data/${id}/${f}/${k}.mcfunction`, c.join('\n') + '\n'], [`data/minecraft/tags/${f}/${k}.json`, JSON.stringify({ values: [`${id}:${k}`] })]); }
  return { name: `${id}-${p.version}+${p.mc}.jar`, buf: makeZip(files), kind: 'mod', mc: p.mc };
}
const build = async (k, id) => k === 'pack' ? buildPack(id) : buildMod(load('mod', id));
function saveMod(id, d) { const p = load('mod', id); for (const k of ['name', 'description', 'modId', 'version', 'load', 'tick', 'mc']) if (k in d) p[k] = String(d[k]).slice(0, 8000); if (Array.isArray(d.recipes)) p.recipes = d.recipes.slice(0, 200).map(r => ({ type: ['shaped', 'shapeless', 'smelting'].includes(r.type) ? r.type : 'shaped', grid: (r.grid || []).slice(0, 9).map(String), result: String(r.result || ''), count: Number(r.count) || 1 })); return save('mod', p); }
async function exportFile(k, id) { const b = await build(k, id), f = path.join(dirs.exports, b.name); fs.writeFileSync(f, b.buf); return { path: f, name: b.name }; }
module.exports = { list, load, create, remove, textures, texture, putTexture, convertPack, items, saveMod, build, exportFile, recipe, mcmeta };
