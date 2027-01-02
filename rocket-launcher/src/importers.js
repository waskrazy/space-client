'use strict';
// Finds instances made in other launchers and copies them in. The originals are only ever read.
const fs = require('fs'), path = require('path'), os = require('os');
const { dirs, plat, UserError, readJson } = require('./util'); const I = require('./instances');
const isDir = p => { try { return fs.statSync(p).isDirectory(); } catch { return false; } }, ls = p => isDir(p) ? fs.readdirSync(p).map(n => path.join(p, n)).filter(isDir) : [];
const data = () => process.env.ROCKET_IMPORT || (plat === 'windows' ? process.env.APPDATA || '' : plat === 'osx' ? path.join(os.homedir(), 'Library', 'Application Support') : process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share'));
const LOADERS = ['fabric', 'quilt', 'forge', 'neoforge'], loaderOf = l => LOADERS.includes(String(l).toLowerCase()) ? String(l).toLowerCase() : 'vanilla';

/** What the game's own log says was last started. */
function fromLog(dir) {
  let t; try { const f = path.join(dir, 'logs', 'latest.log'), h = fs.openSync(f, 'r'), b = Buffer.alloc(65536), n = fs.readSync(h, b, 0, b.length, 0); fs.closeSync(h); t = b.toString('utf8', 0, n); } catch { return null; }
  let m = /Loading Minecraft (\S+) with (Fabric|Quilt) Loader (\S+)/.exec(t); if (m) return { mc: m[1], loader: m[2].toLowerCase(), loaderVersion: m[3] };
  const mc = /--fml\.mcVersion, ([^,\]\s]+)/.exec(t)?.[1], neo = /--fml\.neoForgeVersion, ([^,\]\s]+)/.exec(t)?.[1], fg = /--fml\.forgeVersion, ([^,\]\s]+)/.exec(t)?.[1];
  return mc && (neo || fg) ? { mc, loader: neo ? 'neoforge' : 'forge', loaderVersion: neo || fg } : null;
}
function modrinthDb(root) { // needs Node 22.13+; without it the logs are used
  const tmp = fs.mkdtempSync(path.join(dirs.tmp, 'mr-')); let db;
  try {
    const { DatabaseSync } = require('node:sqlite'); for (const f of ['app.db', 'app.db-wal']) if (fs.existsSync(path.join(root, f))) fs.copyFileSync(path.join(root, f), path.join(tmp, f));
    db = new DatabaseSync(path.join(tmp, 'app.db'));
    for (const q of ['select i.path, i.name, c.game_version mc, c.loader, c.loader_version lv from instances i join instance_content_sets c on c.id = i.applied_content_set_id', 'select path, name, game_version mc, mod_loader loader, mod_loader_version lv from profiles']) try { return db.prepare(q).all(); } catch { }
    return null;
  } catch { return null; } finally { try { db?.close(); } catch { } fs.rmSync(tmp, { recursive: true, force: true }); }
}
function modrinth() {
  return [path.join(data(), 'ModrinthApp'), path.join(data(), 'com.modrinth.theseus')].filter(isDir).flatMap(root => {
    const rows = modrinthDb(root), at = n => path.join(root, 'profiles', n);
    if (rows) return rows.filter(r => isDir(at(r.path))).map(r => ({ path: at(r.path), name: r.name, mc: r.mc, loader: loaderOf(r.loader), loaderVersion: loaderOf(r.loader) === 'vanilla' ? '' : r.lv || '' }));
    return ls(path.join(root, 'profiles')).map(p => { const v = fromLog(p); return v && { path: p, name: path.basename(p), ...v }; }).filter(Boolean);
  });
}
function prism() {
  const UID = { 'net.fabricmc.fabric-loader': 'fabric', 'org.quiltmc.quilt-loader': 'quilt', 'net.minecraftforge': 'forge', 'net.neoforged': 'neoforge' };
  return ['PrismLauncher', 'PolyMC', 'MultiMC'].flatMap(n => ls(path.join(data(), n, 'instances'))).map(p => {
    const c = readJson(path.join(p, 'mmc-pack.json'), null)?.components, game = ['.minecraft', 'minecraft'].map(x => path.join(p, x)).find(isDir), mc = c?.find(x => x.uid === 'net.minecraft')?.version; if (!mc || !game) return null;
    let name; try { name = /^name=(.+)$/m.exec(fs.readFileSync(path.join(p, 'instance.cfg'), 'utf8'))?.[1].trim(); } catch { } const l = c.find(x => UID[x.uid]);
    return { path: game, name: name || path.basename(p), mc, loader: l ? UID[l.uid] : 'vanilla', loaderVersion: l?.version || '' };
  }).filter(Boolean);
}
function atlauncher() {
  return ls(path.join(data(), 'ATLauncher', 'instances')).map(p => { const j = readJson(path.join(p, 'instance.json'), null); if (!j?.id) return null; const l = j.launcher?.loaderVersion, k = loaderOf(l?.type); return { path: p, name: j.launcher?.name || path.basename(p), mc: j.id, loader: k, loaderVersion: k === 'vanilla' ? '' : l.version || '' }; }).filter(Boolean);
}
/** "fabric-loader-0.19.3-26.1.2", "1.20.1-forge-47.4.0", "1.21.4" ... */
function versionId(id, latest) {
  id = String(id || ''); if (id === 'latest-release') id = latest || ''; let m;
  if ((m = /^(fabric|quilt)-loader-([^-]+(?:-beta\.\d+)?)-(\d.*)$/.exec(id))) return { mc: m[3], loader: m[1], loaderVersion: m[2] };
  if ((m = /^(\d[\d.]*)-forge-(?:\1-)?([\d.]+)$/i.exec(id))) return { mc: m[1], loader: 'forge', loaderVersion: m[2] };
  if ((m = /^neoforge-(\d+)\.(\d+)\.(\d+)(.*)$/.exec(id))) return { mc: +m[1] >= 26 ? `${m[1]}.${m[2]}${+m[3] ? '.' + m[3] : ''}` : `1.${m[1]}${+m[2] ? '.' + m[2] : ''}`, loader: 'neoforge', loaderVersion: id.slice(9) };
  return /^\d+(\.\d+)+$/.test(id) ? { mc: id, loader: 'vanilla', loaderVersion: '' } : null;
}
function official(latest) {
  const root = process.env.ROCKET_DOTMC || (plat === 'osx' ? path.join(data(), 'minecraft') : plat === 'windows' ? path.join(data(), '.minecraft') : path.join(os.homedir(), '.minecraft')), seen = new Map();
  for (const f of ['launcher_profiles.json', 'launcher_profiles_microsoft_store.json']) for (const [k, p] of Object.entries(readJson(path.join(root, f), {}).profiles || {})) {
    if (k.startsWith('rocket-') || p.type === 'latest-snapshot') continue; const v = versionId(p.lastVersionId, latest), dir = p.gameDir || root; if (!v || !isDir(dir)) continue;
    seen.set(`${dir}|${p.lastVersionId}`, { path: dir, key: p.lastVersionId, name: p.name || (p.type === 'latest-release' ? 'Latest release' : p.lastVersionId), ...v, main: path.resolve(dir) === path.resolve(root) });
  }
  return [...seen.values()];
}
/** Dawn: one folder for each profile. Its own mod and files stay behind, because they only work with Dawn. */
function dawn() {
  return ls(path.join(data(), '.dawn', 'profiles')).map(p => {
    const x = readJson(path.join(p, 'profile.json'), null)?.profile, game = path.join(p, '.minecraft'); if (!x?.minecraftVersion || !isDir(game)) return null;
    const k = loaderOf(x.loader?.kind), own = (readJson(path.join(game, 'dawn-managed-client-mods.json'), null)?.mods || []).map(m => String(m.fileName).toLowerCase());
    return { path: game, name: x.name || path.basename(p), mc: x.minecraftVersion, loader: k, loaderVersion: k === 'vanilla' ? '' : x.loader.version || '', leave: n => /^(\.?dawn.*|\.mods|feather)$/i.test(n), mod: n => own.includes(n.toLowerCase()) || /^dawn-client/i.test(n) };
  }).filter(Boolean);
}
function fastclient() {
  return (readJson(path.join(data(), 'FastClient', 'profiles.json'), null)?.profiles || []).map(x => {
    const game = path.join(data(), '.fastclient', 'profiles', String(x.id)); if (!/^\w[\w.-]*$/.test(String(x.id)) || !x.version || !isDir(game)) return null; const k = loaderOf(x.modLoader);
    return { path: game, name: x.name || 'FastClient', mc: x.version, loader: k, loaderVersion: k === 'vanilla' ? '' : x.loaderVersion || '', leave: n => /^(\.?fastclient.*|fastpulse|\.mod-health)$/i.test(n), mod: n => /^fastclient/i.test(n) };
  }).filter(Boolean);
}
/** Lunar runs on its own engine, so only the Fabric mods the player added there can come along. */
function lunar() {
  return ls(path.join(process.env.ROCKET_IMPORT || os.homedir(), '.lunarclient', 'profiles')).flatMap(p => ls(path.join(p, 'mods'))).map(d => {
    const m = /^fabric-(\d[\d.]*)$/.exec(path.basename(d)), n = m ? fs.readdirSync(d).filter(f => /\.jar$/i.test(f)).length : 0;
    return n ? { path: d, name: `Lunar ${m[1]}`, mc: m[1], loader: 'fabric', loaderVersion: '', into: 'mods', only: f => /\.jar(\.disabled)?$/i.test(f) } : null;
  }).filter(Boolean);
}
const SOURCES = { dawn: ['Dawn', dawn], lunar: ['Lunar', lunar], fastclient: ['FastClient', fastclient],  modrinth: ['Modrinth App', modrinth], curseforge: ['CurseForge app', () => I.curseList()], prism: ['Prism / MultiMC', prism], atlauncher: ['ATLauncher', atlauncher], official: ['Minecraft Launcher', official] };
function list(latest) { return Object.entries(SOURCES).flatMap(([source, [label, f]]) => { try { return f(latest).map(x => ({ source, label, ...x, id: `${source}|${x.path}|${x.key || ''}` })); } catch { return []; } }); }

const KEEP = ['mods', 'config', 'resourcepacks', 'shaderpacks', 'saves', 'screenshots', 'defaultconfigs', 'datapacks', 'options.txt', 'servers.dat'];
const LEAVE = /^(logs|crash-reports|debug|downloads|natives|\.cache|\.fabric|\.mixin\.out|\.quilt|usercache\.json|launcher_.*|instance\.json|minecraftinstance\.json|hs_err_.*|.*\.log)$/i;
const ACCOUNT = /^(accounts.*|launcher_accounts.*)\.json$/i; // sign-ins never come along
async function copy(id, latest, say = () => { }) {
  const x = list(latest).find(i => i.id === id); if (!x) throw new UserError("That instance isn't there any more.");
  const inst = I.create({ name: String(x.name).slice(0, 60), mc: x.mc, loader: x.loader, loaderVersion: x.loaderVersion }), to = I.gameDir(inst.id);
  try {
    const names = fs.readdirSync(x.path).filter(n => x.main ? KEEP.includes(n) : !LEAVE.test(n) && !ACCOUNT.test(n) && !x.leave?.(n) && (!x.only || x.only(n))), mods = path.join(x.path, 'mods'), own = s => { s = s.replace(/^\\\\\?\\/, ''); return x.mod && path.dirname(s) === mods && x.mod(path.basename(s)); }; let n = 0;
    for (const f of names) { say(`Copying ${f}`, n++, names.length); await fs.promises.cp(path.join(x.path, f), path.join(to, x.into || '', f), { recursive: true, dereference: true, filter: s => !own(s) }); }
    return inst;
  } catch (e) { I.remove(inst.id); throw e.user ? e : new UserError(`Couldn't copy ${x.name}: ${e.code === 'EBUSY' || e.code === 'EPERM' ? 'a file is in use. Close the game and try again.' : e.message}`); }
}
module.exports = { list, copy, versionId, fromLog };
