'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const U = require('./util'); const { dirs, UserError, readJson, writeJson, safeName, slug, hash } = U;
const { Zip, makeZip } = require('./zip'); const C = require('./compat');
const FOLDER = { mod: 'mods', resourcepack: 'resourcepacks', shader: 'shaderpacks' };
const dir = id => { if (!/^[a-z0-9_-]+$/.test(String(id))) throw new UserError('Unknown instance.'); return path.join(dirs.instances, id); };
const gameDir = id => path.join(dir(id), 'game'), file = id => path.join(dir(id), 'profile.json');
const get = id => { const f = file(id); if (!fs.existsSync(f)) throw new UserError('That instance no longer exists.'); return readJson(f); };
const list = () => fs.readdirSync(dirs.instances).filter(d => fs.existsSync(path.join(dirs.instances, d, 'profile.json'))).map(d => readJson(path.join(dirs.instances, d, 'profile.json'), null)).filter(Boolean).sort((a, b) => (b.lastPlayed || b.created) - (a.lastPlayed || a.created));
const cleanName = n => { n = String(n || '').trim().slice(0, 60); if (!n) throw new UserError('Give the instance a name.'); return n; };
function create({ name, mc, loader = 'vanilla', loaderVersion = '' }) {
  if (!mc) throw new UserError('Pick a Minecraft version.');
  const id = `${slug(name)}-${crypto.randomBytes(3).toString('hex')}`, i = { id, name: cleanName(name), mc, loader, loaderVersion, memory: 0, javaArgs: '', created: Date.now(), lastPlayed: 0, files: {} };
  for (const f of Object.values(FOLDER)) fs.mkdirSync(path.join(gameDir(id), f), { recursive: true });
  writeJson(file(id), i); return i;
}
function update(id, p) { const i = { ...get(id), ...p }; if ('name' in p) i.name = cleanName(p.name); writeJson(file(id), i); return i; }
const setFile = (id, rel, meta) => { const i = get(id); if (meta) i.files[rel] = meta; else delete i.files[rel]; writeJson(file(id), i); };
/** Minutes played, counted by the mod inside the game. */
const minutes = id => { try { return Math.floor(Math.max(0, parseInt(fs.readFileSync(path.join(gameDir(id), 'config', 'space-client-playtime.txt'), 'utf8'), 10) || 0) / 60); } catch { return 0; } };
/** A second instance with everything in it, worlds too. */
async function duplicate(id, name, say = () => { }) {
  const from = get(id), to = create({ name: cleanName(name).slice(0, 60), mc: from.mc, loader: from.loader, loaderVersion: from.loaderVersion });
  try {
    const names = fs.readdirSync(gameDir(id)).filter(n => !/^(logs|crash-reports)$/i.test(n)); let n = 0;
    for (const f of names) { say(`Copying ${f}`, n++, names.length); await fs.promises.cp(path.join(gameDir(id), f), path.join(gameDir(to.id), f), { recursive: true }); }
    fs.rmSync(path.join(gameDir(to.id), 'config', 'space-client-playtime.txt'), { force: true });
    const { id: a, name: b, created: c, lastPlayed: d, ...rest } = from; return update(to.id, rest);
  } catch (e) { remove(to.id); throw e.user ? e : new UserError(/EBUSY|EPERM|EACCES/.test(e.code) ? 'A file is in use. Close Minecraft and try again.' : `Couldn't copy ${from.name}: ${e.message}`); }
}
/** Windows keeps the files of a running game locked. Better to stop before the first change than halfway. */
function unlocked(id, rels) { for (const rel of rels) { const f = real(id, rel); if (f) try { fs.renameSync(f, f + '.try'); fs.renameSync(f + '.try', f); } catch { throw new UserError('Close Minecraft first, then update again.'); } } }
function remove(id) { fs.rmSync(dir(id), { recursive: true, force: true }); }

const cache = new Map();
function describe(f) { // {info, sha1}, cached until the file changes
  const s = fs.statSync(f), k = `${s.mtimeMs}:${s.size}`, c = cache.get(f); if (c?.k === k) return c.v;
  const buf = fs.readFileSync(f), v = { sha1: hash(buf) };
  try { v.info = C.inspect(new Zip(buf), path.basename(f).replace(/\.disabled$/, '')); } catch (e) { v.error = e.message; }
  cache.set(f, { k, v }); return v;
}
function content(id) {
  const inst = get(id), out = [];
  for (const [kind, folder] of Object.entries(FOLDER)) {
    const d = path.join(gameDir(id), folder); if (!fs.existsSync(d)) continue;
    for (const n of fs.readdirSync(d)) {
      const f = path.join(d, n); if (!/\.(jar|zip)(\.disabled)?$/i.test(n) || !fs.statSync(f).isFile()) continue;
      const rel = `${folder}/${n.replace(/\.disabled$/, '')}`, x = describe(f), meta = inst.files[rel], known = meta && meta.sha1 === x.sha1 ? meta : null;
      const info = x.info && x.info.kind === kind ? x.info : null;
      out.push({ rel, kind, enabled: !n.endsWith('.disabled'), title: known?.title || info?.name || n, version: known?.versionNumber || info?.version || '', icon: known?.icon || null, projectId: known?.projectId || null, sha1: x.sha1, modId: info?.id, size: fs.statSync(f).size,
        compat: info ? C.check(info, inst, known) : { status: 'wrong', title: "This file doesn't belong here", detail: x.error || `This is a ${x.info?.kind}, not a ${kind}.` } });
    }
  }
  return out.sort((a, b) => a.title.localeCompare(b.title));
}
/** Mods the player turned off inside the game. Windows keeps them locked until Minecraft closes, so it happens here. Gives back what is still locked. */
const LATER = id => path.join(gameDir(id), 'config', 'space-client-off.json');
const later = id => { const l = readJson(LATER(id), []); return Array.isArray(l) ? [...new Set(l.filter(n => typeof n === 'string' && /^[^/\\]+\.jar$/i.test(n)))] : []; };
const setLater = (id, l) => { if (l.length) writeJson(LATER(id), l); else fs.rmSync(LATER(id), { force: true }); };
function applyOff(id) {
  if (!fs.existsSync(LATER(id))) return []; let l = []; try { l = later(id); } catch { /* a damaged list: nothing to do */ }
  const left = l.filter(n => { const f = U.safeJoin(gameDir(id), 'mods/' + n); if (!fs.existsSync(f)) return false; try { fs.renameSync(f, f + '.disabled'); return false; } catch { return true; } });
  setLater(id, left); return left;
}
const forget = (id, rel) => { if (!rel.startsWith('mods/') || !fs.existsSync(LATER(id))) return; try { setLater(id, later(id).filter(n => n !== rel.slice(5))); } catch { } };
const real = (id, rel) => { if (!/^(mods|resourcepacks|shaderpacks)\/[^/\\]+$/.test(rel)) throw new UserError('Unknown file.'); const f = U.safeJoin(gameDir(id), rel); return fs.existsSync(f) ? f : fs.existsSync(f + '.disabled') ? f + '.disabled' : null; };
function toggle(id, rel, on) { const f = real(id, rel); if (!f) throw new UserError('That file is gone. Refresh the list.'); const base = f.replace(/\.disabled$/, ''); const to = on ? base : base + '.disabled'; if (f !== to) fs.renameSync(f, to); forget(id, rel); }
function drop(id, rel) { const f = real(id, rel); if (f) fs.rmSync(f); setFile(id, rel, null); }
function add(id, kind, filename, buf, meta) {
  if (!FOLDER[kind]) throw new UserError(`Space Client can't add a ${kind} to an instance.`);
  const n = safeName(filename.replace(/\.disabled$/, '')), rel = `${FOLDER[kind]}/${n}`, f = U.safeJoin(gameDir(id), rel);
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, buf); fs.rmSync(f + '.disabled', { force: true }); forget(id, rel);
  setFile(id, rel, meta ? { ...meta, sha1: hash(buf) } : null); return rel;
}

const SKIP = /^(saves|logs|crash-reports|screenshots|resources|\.fabric|\.mixin\.out|backups|server-resource-packs|downloads|journeymap|xaero|usercache\.json|rocket-.*|realms_persistence\.json|essential|command_history\.txt|voicechat_recordings|servers\..*)/i, SECRET = /token|account|session|credential/i;
/** Export as .mrpack so any Modrinth-compatible launcher can open it. */
function exportPack(id, { version = '1.0.0', summary = '' } = {}) {
  const inst = get(id), root = gameDir(id), files = [], over = [];
  (function walk(d, pre) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const rel = pre + e.name; if (!pre && SKIP.test(e.name) || SECRET.test(e.name) && !/^(mods|resourcepacks|shaderpacks)\/$/.test(pre)) continue; const f = path.join(d, e.name);
      if (e.isDirectory()) { walk(f, rel + '/'); continue; } if (!e.isFile() || rel.endsWith('.disabled') || /^mods\/space-client-(icon|menu)\.jar$/.test(rel)) continue;
      const b = fs.readFileSync(f), m = inst.files[rel];
      if (m?.url?.startsWith('https://cdn.modrinth.com/') && m.sha1 === hash(b)) files.push({ path: rel, hashes: { sha1: m.sha1, sha512: hash(b, 'sha512') }, env: { client: 'required', server: rel.startsWith('mods/') ? 'required' : 'unsupported' }, downloads: [m.url], fileSize: b.length });
      else over.push([`overrides/${rel}`, b]);
    }
  })(root, '');
  const key = { fabric: 'fabric-loader', quilt: 'quilt-loader', forge: 'forge', neoforge: 'neoforge' }[inst.loader];
  const index = { formatVersion: 1, game: 'minecraft', versionId: String(version), name: inst.name, summary: summary || undefined, files, dependencies: { minecraft: inst.mc, ...(key ? { [key]: inst.loaderVersion } : {}) } };
  const out = path.join(dirs.exports, `${safeName(inst.name)} ${safeName(version)}.mrpack`);
  fs.writeFileSync(out, makeZip([['modrinth.index.json', JSON.stringify(index, null, 2)], ...over])); return { path: out, name: path.basename(out), linked: files.length, bundled: over.length };
}

/** Profiles from the CurseForge app that can be copied in. */
function curseRoots() { const h = require('os').homedir(); return process.env.ROCKET_CURSE ? [process.env.ROCKET_CURSE] : [path.join(h, 'curseforge', 'minecraft', 'Instances'), path.join(h, 'Documents', 'curseforge', 'minecraft', 'Instances')]; }
function curseList() {
  return curseRoots().filter(fs.existsSync).flatMap(r => fs.readdirSync(r).map(n => {
    const p = path.join(r, n), j = readJson(path.join(p, 'minecraftinstance.json'), null); if (!j) return null;
    const m = /^(neoforge|forge|fabric|quilt)-(.+)$/.exec(j.baseModLoader?.name || ''), mc = j.gameVersion || j.baseModLoader?.minecraftVersion; if (!mc) return null;
    let v = m ? m[2] : ''; if (v.endsWith(`-${mc}`)) v = v.slice(0, -mc.length - 1);
    return { path: p, name: j.name || n, mc, loader: m ? m[1] : 'vanilla', loaderVersion: v };
  }).filter(Boolean));
}
function curseImport(p) {
  const c = curseList().find(x => x.path === p); if (!c) throw new UserError("That CurseForge instance isn't there any more.");
  const i = create(c);
  for (const n of ['mods', 'config', 'resourcepacks', 'shaderpacks', 'saves', 'defaultconfigs', 'kubejs', 'scripts', 'options.txt', 'servers.dat']) { const s = path.join(p, n); if (fs.existsSync(s)) fs.cpSync(s, path.join(gameDir(i.id), n), { recursive: true }); }
  return i;
}
module.exports = { minutes, duplicate, unlocked, FOLDER, dir, gameDir, get, list, create, update, remove, setFile, content, toggle, applyOff, drop, add, describe, exportPack, curseList, curseImport };
