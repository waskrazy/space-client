'use strict';
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const { dirs, UserError, cachedJson, getJson, download, writeJson, readJson, safeJoin } = require('./util');
const M = require('./mojang'); const { Zip } = require('./zip'); const { cmp } = require('./compat');

const neoPrefix = mc => { const p = mc.split('.').map(Number); return p[0] === 1 ? `${p[1]}.${p[2] || 0}.` : `${p[0]}.${p[1] || 0}.${p[2] || 0}.`; };
const src = {
  fabric: async mc => (await cachedJson(`https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(mc)}`)).map(x => ({ version: x.loader.version, stable: x.loader.stable })),
  quilt: async mc => (await cachedJson(`https://meta.quiltmc.org/v3/versions/loader/${encodeURIComponent(mc)}`)).map(x => ({ version: x.loader.version, stable: !/beta|alpha|pre/.test(x.loader.version) })),
  forge: async mc => { const p = (await cachedJson('https://files.minecraftforge.net/net/minecraftforge/forge/promotions_slim.json')).promos; const r = p[`${mc}-recommended`], l = p[`${mc}-latest`]; return [...new Set([r, l].filter(Boolean))].map(v => ({ version: v, stable: v === r || !r })); },
  neoforge: async mc => { if (!/^[\d.]+$/.test(mc)) return []; const v = (await cachedJson('https://maven.neoforged.net/api/maven/versions/releases/net/neoforged/neoforge')).versions, pre = neoPrefix(mc); return v.filter(x => x.startsWith(pre) && !x.includes('+')).sort((a, b) => cmp(b, a)).slice(0, 40).map(x => ({ version: x, stable: !/beta|alpha/.test(x) })); },
};
async function available(mc) {
  const out = { vanilla: [{ version: '', stable: true }] }, errors = {};
  await Promise.all(Object.entries(src).map(async ([k, f]) => { try { out[k] = await f(mc); } catch (e) { out[k] = []; if (![400, 404].includes(e.status)) errors[k] = e.message; } }));
  return { loaders: out, errors };
}
async function pick(loader, mc, want) {
  if (loader === 'vanilla') return '';
  if (!src[loader]) throw new UserError('Unknown mod loader.');
  let l; try { l = await src[loader](mc); } catch (e) { if (![400, 404].includes(e.status)) throw e; l = []; }
  if (want) return want;
  if (!l.length) throw new UserError(`${require('./compat').LOADER[loader]} isn't available for Minecraft ${mc} yet.`);
  return (l.find(x => x.stable) || l[0]).version;
}
/** Put the loader's version file into `root` (Space Client's folder or .minecraft). Returns the version id to launch. */
async function install(inst, root, say = () => { }) {
  const { mc, loader, loaderVersion: lv } = inst;
  if (loader === 'vanilla') { return mc; }
  if (loader === 'fabric' || loader === 'quilt') {
    const base = loader === 'fabric' ? 'https://meta.fabricmc.net/v2' : 'https://meta.quiltmc.org/v3';
    const id = `${loader}-loader-${lv}-${mc}`, f = M.vfile(id, 'json', root);
    if (!fs.existsSync(f)) { say(`Installing ${loader} ${lv}`); const j = await getJson(`${base}/versions/loader/${encodeURIComponent(mc)}/${encodeURIComponent(lv)}/profile/json`); j.id = id; writeJson(f, j); }
    return id;
  }
  const mark = path.join(root, 'versions', `.rocket-${loader}-${mc}-${lv}.json`), done = readJson(mark, null);
  if (done && fs.existsSync(M.vfile(done.id, 'json', root))) return done.id;
  say(`Downloading ${loader} ${lv}`);
  const cand = loader === 'neoforge' ? [`https://maven.neoforged.net/releases/net/neoforged/neoforge/${lv}/neoforge-${lv}-installer.jar`]
    : [`${mc}-${lv}`, `${mc}-${lv}-${mc}`].map(v => `https://maven.minecraftforge.net/net/minecraftforge/forge/${v}/forge-${v}-installer.jar`);
  const jar = path.join(dirs.meta, 'installers', `${loader}-${mc}-${lv}.jar`); let err;
  for (const u of cand) try { await download(u, jar); err = null; break; } catch (e) { err = e; }
  if (err) throw err.status === 404 ? new UserError(`${loader} ${lv} has no installer for Minecraft ${mc}.`) : err;
  const z = Zip.open(jar), prof = z.json('install_profile.json'); if (!prof) throw new UserError('That loader installer is damaged. Try again.');
  let id;
  if (prof.versionInfo) { // Forge for 1.12 and older: no command-line installer, so place its files directly
    id = prof.versionInfo.id; writeJson(M.vfile(id, 'json', root), { inheritsFrom: mc, ...prof.versionInfo, jar: undefined });
    const d = safeJoin(path.join(root, 'libraries'), M.mavenPath(prof.install.path)); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, z.read(prof.install.filePath));
  } else {
    id = z.json('version.json')?.id || prof.version;
    const lp = path.join(root, 'launcher_profiles.json'); if (!fs.existsSync(lp)) writeJson(lp, { profiles: {}, settings: {}, version: 3 });
    say('Getting Java'); const v = await M.versionJson(mc), java = await M.java(v, (a, b) => say('Getting Java', a, b));
    say(`Running the ${loader} installer (this can take a few minutes)`);
    await new Promise((ok, no) => {
      const p = spawn(java, ['-jar', jar, loader === 'neoforge' ? '--install-client' : '--installClient', root], { cwd: dirs.tmp, windowsHide: true }); let log = '';
      const add = d => { log = (log + d).slice(-6000); }; p.stdout.on('data', add); p.stderr.on('data', add); p.on('error', no);
      p.on('exit', c => c === 0 ? ok() : no(new UserError(`The ${loader} installer failed. Last message: ${log.trim().split('\n').pop()}`)));
    });
  }
  if (!fs.existsSync(M.vfile(id, 'json', root))) throw new UserError(`The ${loader} installer finished but didn't create "${id}".`);
  writeJson(mark, { id }); return id;
}
module.exports = { available, pick, install, neoPrefix };
