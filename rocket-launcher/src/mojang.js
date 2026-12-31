'use strict';
const fs = require('fs'), path = require('path');
const U = require('./util'); const { dirs, plat, UserError, cachedJson, download, pool, readJson, writeJson, safeJoin } = U;
const { Zip } = require('./zip'); const compat = require('./compat');
const MANIFEST = 'https://piston-meta.mojang.com/mc/game/version_manifest_v2.json';
const RUNTIMES = 'https://piston-meta.mojang.com/v1/products/java-runtime/2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json';
const manifestFile = path.join(dirs.meta, 'manifest.json');

async function manifest() {
  try { const m = await cachedJson(MANIFEST); writeJson(manifestFile, m); return m; }
  catch (e) { const m = readJson(manifestFile, null); if (m) return m; throw e; }
}
const vfile = (id, ext = 'json', root = dirs.meta) => path.join(root, 'versions', id, `${id}.${ext}`);
async function versionJson(id) {
  const f = vfile(id);
  if (fs.existsSync(f)) return readJson(f);
  const e = (await manifest()).versions.find(v => v.id === id);
  if (!e) throw new UserError(`Minecraft ${id} isn't in Mojang's version list.`);
  await download(e.url, f, { sha1: e.sha1 }); return readJson(f);
}
async function clientJar(id) {
  const v = await versionJson(id), c = v.downloads.client;
  const f = await download(c.url, vfile(id, 'jar'), { sha1: c.sha1 });
  learn(id, f); return f;
}
/** Exact pack number from the game itself; beats the built-in table. */
function learn(id, jar) {
  if (compat.learned.has(id)) return;
  try { const p = Zip.open(jar).json('version.json')?.pack_version; const n = typeof p === 'number' ? p : p?.resource_major ?? p?.resource; if (n) { compat.learned.set(id, n); writeJson(path.join(dirs.meta, 'formats.json'), Object.fromEntries(compat.learned)); } } catch { }
}
for (const [k, n] of Object.entries(readJson(path.join(dirs.meta, 'formats.json'), {}))) compat.learned.set(k, n);

const arch = process.arch;
function allowed(rules, feats = {}) {
  if (!rules) return true; let ok = false;
  for (const r of rules) {
    let m = true;
    if (r.os) { if (r.os.name && r.os.name !== plat) m = false; if (r.os.arch && !(r.os.arch === 'x86' ? arch === 'ia32' : r.os.arch === arch)) m = false; if (r.os.version) { try { if (!new RegExp(r.os.version).test(require('os').release())) m = false; } catch { } } }
    if (r.features) for (const [k, v] of Object.entries(r.features)) if (!!feats[k] !== v) m = false;
    if (m) ok = r.action === 'allow';
  }
  return ok;
}
function mavenPath(name) {
  const [coord, ext = 'jar'] = name.split('@'), [g, a, v, c] = coord.split(':');
  return `${g.replace(/\./g, '/')}/${a}/${v}/${a}-${v}${c ? '-' + c : ''}.${ext}`;
}
const libKey = n => { const [g, a, , c] = n.split('@')[0].split(':'); return `${g}:${a}:${c || ''}`; };

/** Merge a loader version onto the vanilla version it inherits from. */
async function resolve(id) {
  const v = readJson(vfile(id), null) || await versionJson(id);
  if (!v.inheritsFrom) return { ...v, chain: [id], base: id };
  const p = await resolve(v.inheritsFrom), mine = new Set((v.libraries || []).map(l => libKey(l.name)));
  const arr = (a, b) => [...(a || []), ...(b || [])];
  return { ...p, ...v, libraries: [...(v.libraries || []), ...p.libraries.filter(l => !mine.has(libKey(l.name)) || l.natives)],
    arguments: p.arguments || v.arguments ? { game: arr(p.arguments?.game, v.arguments?.game), jvm: arr(p.arguments?.jvm, v.arguments?.jvm) } : undefined,
    minecraftArguments: v.minecraftArguments || p.minecraftArguments, downloads: p.downloads, assetIndex: v.assetIndex || p.assetIndex, assets: p.assets,
    javaVersion: v.javaVersion || p.javaVersion, logging: v.logging || p.logging, chain: [id, ...p.chain], base: p.base };
}
const FALLBACK_REPOS = ['https://libraries.minecraft.net/', 'https://maven.minecraftforge.net/', 'https://repo1.maven.org/maven2/'];
async function libraries(v, natives, prog) {
  const cp = [], root = path.join(dirs.meta, 'libraries'), jobs = [], nat = [];
  for (const l of v.libraries) {
    if (!allowed(l.rules) || l.clientreq === false) continue;
    const a = l.downloads?.artifact;
    if (a || !l.downloads) if (!(l.natives && !a)) {
      const rel = a?.path || mavenPath(l.name), dest = safeJoin(root, rel); cp.push(dest);
      if (a) { if (a.url) jobs.push(() => download(a.url, dest, { sha1: a.sha1 })); else jobs.push(async () => { if (!fs.existsSync(dest)) throw new UserError(`The loader install is incomplete (${path.basename(dest)} is missing). Use "Reinstall loader" in the Version tab.`); }); }
      else jobs.push(async () => {
        const repos = [...new Set([(l.url || FALLBACK_REPOS[0]).replace(/^http:/, 'https:').replace('files.minecraftforge.net/maven', 'maven.minecraftforge.net').replace(/([^/])$/, '$1/'), ...FALLBACK_REPOS])]; let err;
        if (fs.existsSync(dest)) return;
        for (const r of repos) try { return await download(r + rel, dest, { sha1: l.sha1 }); } catch (e) { err = e; }
        throw err;
      });
    }
    const c = l.natives?.[plat]?.replace('${arch}', arch === 'ia32' ? '32' : '64');
    if (c) { const n = l.downloads?.classifiers?.[c], rel = n?.path || mavenPath(`${l.name}:${c}`), d = safeJoin(root, rel); nat.push({ d, ex: l.extract?.exclude || [] }); jobs.push(() => download(n?.url || FALLBACK_REPOS[0] + rel, d, { sha1: n?.sha1 })); }
  }
  let n = 0; await pool(jobs, 8, async j => { await j(); prog?.(++n, jobs.length); });
  fs.mkdirSync(natives, { recursive: true });
  for (const { d, ex } of nat) { const z = Zip.open(d); for (const f of z.names()) if (!f.endsWith('/') && !f.startsWith('META-INF/') && !ex.some(x => f.startsWith(x))) { const o = safeJoin(natives, f); fs.mkdirSync(path.dirname(o), { recursive: true }); try { fs.writeFileSync(o, z.read(f)); } catch { /* in use by a running game */ } } }
  return [...new Set(cp)];
}
async function assets(v, gameDir, prog) {
  const root = path.join(dirs.meta, 'assets'), ix = v.assetIndex, f = path.join(root, 'indexes', `${ix.id}.json`);
  await download(ix.url, f, { sha1: ix.sha1 });
  const index = readJson(f), list = Object.entries(index.objects), uniq = [...new Map(list.map(([, o]) => [o.hash, o])).values()]; let n = 0;
  const obj = h => path.join(root, 'objects', h.slice(0, 2), h);
  await pool(uniq, 16, async o => { const p = obj(o.hash); if (!(fs.existsSync(p) && fs.statSync(p).size === o.size)) await download(`https://resources.download.minecraft.net/${o.hash.slice(0, 2)}/${o.hash}`, p, { sha1: o.hash }); if (++n % 50 === 0 || n === uniq.length) prog?.(n, uniq.length); });
  let legacy = path.join(root, 'virtual', 'legacy');
  if (index.virtual || index.map_to_resources) { if (index.map_to_resources) legacy = path.join(gameDir, 'resources'); for (const [k, o] of list) { const d = safeJoin(legacy, k); if (!fs.existsSync(d)) { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(obj(o.hash), d); } } }
  return { root, legacy, id: ix.id };
}
/** Mojang's own Java build for this game version. */
async function java(v, prog) {
  const custom = U.settings.get().javaPath; if (custom) { if (!fs.existsSync(custom)) throw new UserError(`The Java path in Settings doesn't exist: ${custom}`); return custom; }
  const comp = v.javaVersion?.component || 'jre-legacy';
  const all = await cachedJson(RUNTIMES, 6 * 3600e3);
  const keys = plat === 'windows' ? (arch === 'arm64' ? ['windows-arm64', 'windows-x64'] : arch === 'ia32' ? ['windows-x86'] : ['windows-x64']) : plat === 'osx' ? (arch === 'arm64' ? ['mac-os-arm64', 'mac-os'] : ['mac-os']) : ['linux'];
  const key = keys.find(k => all[k]?.[comp]?.length); if (!key) throw new UserError(`Mojang doesn't provide Java "${comp}" for this computer. Set a Java path in Settings.`);
  const root = path.join(dirs.runtime, `${comp}-${key}`), rel = plat === 'windows' ? 'bin/java.exe' : plat === 'osx' ? 'jre.bundle/Contents/Home/bin/java' : 'bin/java', exe = path.join(root, rel);
  const e = all[key][comp][0], stamp = path.join(root, '.rocket-version');
  if (fs.existsSync(exe) && fs.existsSync(stamp) && fs.readFileSync(stamp, 'utf8') === e.manifest.sha1) return exe;
  const m = await U.getJson(e.manifest.url), files = Object.entries(m.files); let n = 0; const todo = files.filter(([, x]) => x.type === 'file');
  for (const [p, x] of files) if (x.type === 'directory') fs.mkdirSync(safeJoin(root, p), { recursive: true });
  await pool(todo, 12, async ([p, x]) => { const d = safeJoin(root, p); await download(x.downloads.raw.url, d, { sha1: x.downloads.raw.sha1 }); if (x.executable && plat !== 'windows') fs.chmodSync(d, 0o755); prog?.(++n, todo.length); });
  for (const [p, x] of files) if (x.type === 'link' && plat !== 'windows') { const d = safeJoin(root, p), t = path.resolve(path.dirname(d), x.target); if (t.startsWith(root + path.sep) && !fs.existsSync(d)) { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.symlinkSync(x.target, d); } }
  fs.writeFileSync(stamp, e.manifest.sha1); return exe;
}
module.exports = { manifest, versionJson, clientJar, resolve, libraries, assets, java, allowed, mavenPath, vfile, learn };
