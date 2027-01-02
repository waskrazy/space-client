'use strict';
// Works out which Minecraft version and loader a file was made for, and whether it suits an instance.
const { UserError } = require('./util');

// Resource pack format -> first release using it.
const FORMATS = [[1, '1.6.1', '1.8.9'], [2, '1.9', '1.10.2'], [3, '1.11', '1.12.2'], [4, '1.13', '1.14.4'], [5, '1.15', '1.16.1'], [6, '1.16.2', '1.16.5'], [7, '1.17', '1.17.1'], [8, '1.18', '1.18.2'], [9, '1.19', '1.19.2'], [12, '1.19.3', '1.19.3'], [13, '1.19.4', '1.19.4'], [15, '1.20', '1.20.1'], [18, '1.20.2', '1.20.2'], [22, '1.20.3', '1.20.4'], [32, '1.20.5', '1.20.6'], [34, '1.21', '1.21.1'], [42, '1.21.2', '1.21.3'], [46, '1.21.4', '1.21.4'], [55, '1.21.5', '1.21.5'], [63, '1.21.6', '1.21.6'], [64, '1.21.7', '1.21.8'], [69, '1.21.9', '1.21.10'], [75, '1.21.11', '1.21.11'], [84, '26.1', '26.1.99'], [88, '26.2', '26.2.99'], [97, '26.3', '26.3.99'], [104, '26.4', '26.4.99']];
const learned = new Map(); // exact numbers read out of real game jars

function parse(v) {
  const m = /^v?(\d+(?:\.(?:\d+))*)(?:-([^+]*))?(?:\+.*)?$/.exec(String(v).trim());
  return m && { n: m[1].split('.').map(Number), pre: m[2] };
}
function cmp(a, b) {
  const x = parse(a), y = parse(b); if (!x || !y) return NaN;
  for (let i = 0; i < Math.max(x.n.length, y.n.length); i++) { const d = (x.n[i] || 0) - (y.n[i] || 0); if (d) return d; }
  if (x.pre === y.pre) return 0;
  if (x.pre === undefined) return 1; if (y.pre === undefined) return -1;
  return x.pre.localeCompare(y.pre, 'en', { numeric: true });
}
const isRelease = v => /^\d+(\.\d+)+$/.test(v);

/** Fabric/Quilt predicate, e.g. ">=1.20 <1.21", "~1.20.1", "1.20.x". null = can't tell */
function semver(pred, v) {
  if (!parse(v)) return null;
  for (const t of String(pred).trim().replace(/([<>=~^]+)\s+/g, '$1').split(/[\s,]+/).filter(Boolean)) {
    if (t === '*') continue;
    const m = /^(>=|<=|>|<|=|~|\^)?(.+)$/.exec(t); const op = m[1] || '=', ref = m[2];
    if (/[.](x|\*)$/i.test(ref)) {
      const base = ref.replace(/([.](x|\*))+$/i, '').split('.').map(Number), pv = parse(v).n;
      if (!base.every((n, i) => n === (pv[i] || 0))) return false; continue;
    }
    const c = cmp(v, ref); if (Number.isNaN(c)) return null;
    if (op === '~' || op === '^') {
      const r = parse(ref).n, up = op === '~' ? [r[0], (r[1] || 0) + 1] : [r[0] + 1];
      if (c < 0 || cmp(v, up.join('.') + '-') >= 0) return false;
    } else if (!({ '>=': c >= 0, '<=': c <= 0, '>': c > 0, '<': c < 0, '=': c === 0 })[op]) return false;
  }
  return true;
}
/** Maven range used by Forge/NeoForge, e.g. "[1.20.1,1.21)" */
function maven(range, v) {
  const s = String(range).replace(/\s/g, ''); if (!parse(v)) return null;
  if (!s || s === '*') return true;
  if (!/[\[(]/.test(s)) { const c = cmp(v, s); return Number.isNaN(c) ? null : c >= 0; }
  let any = false;
  for (const m of s.matchAll(/([\[(])([^,\])]*)(,?)([^\])]*)([\])])/g)) {
    any = true; const [, o, lo, comma, hi, c] = m;
    if (!comma) { if (cmp(v, lo) === 0) return true; continue; }
    const a = lo ? cmp(v, lo) : 1, b = hi ? cmp(v, hi) : -1;
    if (Number.isNaN(a) || Number.isNaN(b)) return null;
    if ((o === '[' ? a >= 0 : a > 0) && (c === ']' ? b <= 0 : b < 0)) return true;
  }
  return any ? false : null;
}
const pretty = p => { // human text for a predicate
  const list = (Array.isArray(p) ? p : [p]).map(x => {
    let s = String(x).trim(); if (s === '*' || s === '') return 'any version';
    const r = /^\[([^,\])]+),([^\])]*)([\])])$/.exec(s);
    if (r) return r[2] ? (r[3] === ')' ? `${r[1]} up to (not including) ${r[2].replace(/-$/, '')}` : `${r[1]} to ${r[2]}`) : `${r[1]} or newer`;
    s = s.replace(/^\[([^,]+)\]$/, '$1');
    let m = /^>=\s*([\w.]+)-?$/.exec(s) || /^>=\s*([\w.-]+)$/.exec(s); if (m) return `${m[1].replace(/-$/, '')} or newer`;
    m = /^>=\s*([\w.]+)-?\s+<\s*([\w.]+)-?$/.exec(s); if (m) return `${m[1]} up to (not including) ${m[2]}`;
    m = /^~\s*([\w.]+)-?$/.exec(s); if (m) return m[1].split('.').length > 2 ? `${m[1]} (or later ${m[1].split('.').slice(0, 2).join('.')}.x)` : `${m[1]}.x`;
    return s.replace(/^=/, '');
  });
  return list.join(' or ');
};

function formatOf(mc) {
  if (learned.has(mc)) return learned.get(mc);
  if (!isRelease(mc)) return null;
  const f = FORMATS.find(([, a, b]) => cmp(mc, a) >= 0 && cmp(mc, b) <= 0);
  return f ? f[0] : null;
}
function formatName(f) {
  f = Math.floor(f); const e = FORMATS.find(x => x[0] === f);
  if (e) return e[1] === e[2] ? e[1] : e[2].endsWith('.99') ? `${e[1]}.x` : `${e[1]}–${e[2]}`;
  for (const [mc, n] of learned) if (Math.floor(n) === f) return mc;
  const lo = FORMATS.filter(x => x[0] < f).pop(), hi = FORMATS.find(x => x[0] > f);
  return lo && hi ? `a snapshot between ${lo[2].replace('.99', '.x')} and ${hi[1]}` : lo ? `newer than ${lo[1]}` : `format ${f}`;
}
const num = x => Array.isArray(x) ? Number(x[0]) : Number(x);
function packRange(p) {
  const v = [];
  if (p.pack_format != null) v.push(num(p.pack_format));
  const s = p.supported_formats;
  if (typeof s === 'number') v.push(s); else if (Array.isArray(s)) v.push(...s.map(Number)); else if (s) v.push(num(s.min_inclusive), num(s.max_inclusive));
  if (p.min_format != null) v.push(num(p.min_format)); if (p.max_format != null) v.push(num(p.max_format));
  const g = v.filter(Number.isFinite); return g.length ? [Math.min(...g), Math.max(...g)] : null;
}

const strip = s => typeof s === 'string' ? s.replace(/§./g, '') : Array.isArray(s) ? s.map(strip).join('') : s && typeof s === 'object' ? strip(s.text || '') + strip(s.extra || '') : '';
function toml(text) {
  const g = k => { const m = new RegExp(`^\\s*${k}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'm').exec(text); return m && (m[1] ?? m[2]); };
  const deps = {};
  for (const b of text.split(/^\s*\[\[?/m).filter(x => /^dependencies[.\]]/.test(x))) {
    const q = k => { const m = new RegExp(`^\\s*"?${k}"?\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'm').exec(b); return m && (m[1] ?? m[2]); };
    if (q('modId')) deps[q('modId')] = q('versionRange') ?? '*';
  }
  return { id: g('modId'), name: g('displayName') || g('modId'), version: g('version'), deps };
}

/** Read what a zip/jar says about itself. */
function inspect(zip, filename = '') {
  const names = zip.names();
  if (zip.has('modrinth.index.json')) {
    const i = zip.json('modrinth.index.json'); if (!i || !i.dependencies) throw new UserError('This modpack has a damaged index file.');
    const d = i.dependencies, L = { 'fabric-loader': 'fabric', 'quilt-loader': 'quilt', forge: 'forge', neoforge: 'neoforge' }, k = Object.keys(L).find(x => d[x]);
    return { kind: 'modpack', name: i.name, version: i.versionId, targets: [{ loader: k ? L[k] : 'vanilla', loaderVersion: k && d[k], mc: d.minecraft }], madeFor: d.minecraft };
  }
  if (zip.has('dawnpack.json')) {
    const p = zip.json('dawnpack.json')?.profile; if (!p?.minecraftVersion) throw new UserError('This Dawn pack is damaged.'); const k = String(p.loader?.kind || '').toLowerCase(), l = ['fabric', 'quilt', 'forge', 'neoforge'].includes(k) ? k : 'vanilla';
    return { kind: 'modpack', format: 'dawn', name: p.name || filename, madeFor: p.minecraftVersion, targets: [{ loader: l, loaderVersion: l === 'vanilla' ? '' : p.loader.version || '', mc: p.minecraftVersion }] };
  }
  if (zip.has('manifest.json') && zip.json('manifest.json')?.manifestType === 'minecraftModpack') {
    const m = zip.json('manifest.json'), l = m.minecraft?.modLoaders || [], x = /^(neoforge|forge|fabric|quilt)-(.+)$/.exec((l.find(y => y.primary) || l[0])?.id || '');
    return { kind: 'modpack', format: 'curseforge', name: m.name, version: m.version, madeFor: m.minecraft?.version, targets: [{ loader: x ? x[1] : 'vanilla', loaderVersion: x ? x[2] : '', mc: m.minecraft?.version }] };
  }
  const targets = []; let name, id, version;
  const f = zip.json('fabric.mod.json');
  if (f && f.id) { const p = f.depends?.minecraft ?? null; targets.push({ loader: 'fabric', pred: p, type: 'semver' }); name = f.name || f.id; id = f.id; version = f.version; }
  const q = zip.json('quilt.mod.json')?.quilt_loader;
  if (q) { const d = (q.depends || []).find(x => (x.id || x) === 'minecraft'); let p = d?.versions ?? null; if (p && !Array.isArray(p) && typeof p === 'object') p = p.any || (p.all && p.all.join(' ')) || null; targets.push({ loader: 'quilt', pred: p, type: 'semver' }); name = name || q.metadata?.name || q.id; id = id || q.id; version = version || q.version; }
  for (const file of ['META-INF/neoforge.mods.toml', 'META-INF/mods.toml']) if (zip.has(file)) {
    const t = toml(zip.text(file)); targets.push({ loader: file.includes('neoforge') || t.deps.neoforge ? 'neoforge' : 'forge', pred: t.deps.minecraft ?? null, type: 'maven' });
    name = name || t.name; id = id || t.id; version = version || (/\$\{/.test(t.version || '') ? undefined : t.version);
  }
  if (!targets.length && zip.has('mcmod.info')) {
    let m = zip.json('mcmod.info'); m = Array.isArray(m) ? m[0] : m?.modList?.[0]; const v = m?.mcversion;
    targets.push({ loader: 'forge', pred: v && /^\d/.test(v) ? `[${v}]` : null, type: 'maven' }); name = m?.name; id = m?.modid; version = m?.version;
  }
  if (targets.length) {
    const seen = [...new Set(targets.filter(t => t.pred != null).map(t => pretty(t.pred)))];
    return { kind: 'mod', id, name: name || filename, version, targets, loaders: [...new Set(targets.map(t => t.loader))], madeFor: seen.join(' / ') || null };
  }
  const base = filename.replace(/\.(zip|jar)$/i, '');
  if (names.some(n => /^shaders\//.test(n) || /^[^/]+\/shaders\//.test(n) && !n.startsWith('assets/'))) return { kind: 'shader', name: base, targets: [], madeFor: null };
  if (zip.has('pack.mcmeta')) {
    const p = zip.json('pack.mcmeta')?.pack, r = p && packRange(p);
    if (!names.some(n => n.startsWith('assets/')) && names.some(n => n.startsWith('data/'))) return { kind: 'datapack', name: base, targets: [] };
    return { kind: 'resourcepack', name: base, description: strip(p?.description), range: r, targets: [], madeFor: r ? (formatName(r[0]) === formatName(r[1]) ? formatName(r[0]) : `${formatName(r[0])} to ${formatName(r[1])}`) : null };
  }
  const nested = names.find(n => /^[^/]+\/pack\.mcmeta$/.test(n));
  if (nested) throw new UserError(`This pack is zipped inside an extra folder ("${nested.split('/')[0]}"), so Minecraft can't see it. Unzip it, then zip the files inside that folder.`);
  if (/\.jar$/i.test(filename)) return { kind: 'mod', name: base, targets: [], loaders: [], madeFor: null };
  throw new UserError("This doesn't look like a mod, resource pack, shader or modpack.");
}

const LOADER = { fabric: 'Fabric', quilt: 'Quilt', forge: 'Forge', neoforge: 'NeoForge', vanilla: 'no mod loader' };
const accepts = l => l === 'quilt' ? ['quilt', 'fabric'] : [l];

/**
 * status: ok | wrong | maybe | unknown.  online = Modrinth version record for this exact file, if known.
 */
function check(info, inst, online) {
  const mc = inst.mc, out = (status, title, detail, problem) => ({ status, title, detail, problem, madeFor, loaders: info.loaders || online?.loaders || [] });
  let madeFor = info.madeFor;
  const listed = online?.game_versions;
  if (listed?.length) madeFor = listed.length > 3 ? `${listed[0]}–${listed[listed.length - 1]}` : listed.join(', ');
  const what = { mod: 'mod', resourcepack: 'resource pack', shader: 'shader', modpack: 'modpack' }[info.kind] || 'file';
  if (info.kind === 'mod') {
    if (inst.loader === 'vanilla') return out('wrong', 'This instance has no mod loader', `Mods need a loader. ${info.name} runs on ${(info.loaders || []).map(l => LOADER[l]).join(' or ') || 'a mod loader'}, but this instance is plain Minecraft.`, 'loader');
    if (info.targets.length) {
      const mine = info.targets.filter(t => accepts(inst.loader).includes(t.loader));
      if (!mine.length) return out('wrong', 'Made for a different mod loader', `${info.name} is a ${info.loaders.map(l => LOADER[l]).join('/')} mod${madeFor ? ` for Minecraft ${madeFor}` : ''}. This instance uses ${LOADER[inst.loader]} ${mc}.`, 'loader');
      const res = mine.map(t => t.pred == null ? null : (Array.isArray(t.pred) ? t.pred : [t.pred]).reduce((a, p) => { const r = (t.type === 'maven' ? maven : semver)(p, mc); return a === true || r === true ? true : a === null || r === null ? null : false; }, false));
      if (res.includes(true)) return listed && !listed.includes(mc) ? out('maybe', 'Not tested on this version', `Its author lists Minecraft ${madeFor}, not ${mc}, but the mod itself allows ${mc}. It may work.`) : out('ok');
      if (res.every(r => r === false)) return listed?.includes(mc) ? out('ok') : out('wrong', 'Made for a different Minecraft version', `${info.name} is for Minecraft ${madeFor}. This instance is ${mc}. The game will most likely refuse to start with it.`, 'version');
    }
    if (listed) {
      if (online.loaders?.length && !online.loaders.some(l => accepts(inst.loader).includes(l))) return out('wrong', 'Made for a different mod loader', `${info.name} is for ${online.loaders.map(l => LOADER[l] || l).join('/')}. This instance uses ${LOADER[inst.loader]}.`, 'loader');
      return listed.includes(mc) ? out('ok') : out('wrong', 'Made for a different Minecraft version', `${info.name} is for Minecraft ${madeFor}. This instance is ${mc}.`, 'version');
    }
    return out('unknown', 'No version information', `${info.name} doesn't say which Minecraft version it needs, so Space Client can't confirm it works on ${mc}.`);
  }
  if (info.kind === 'resourcepack') {
    const f = formatOf(mc);
    if (listed?.includes(mc)) return out('ok');
    if (info.range && f != null) return f >= Math.floor(info.range[0]) && Math.floor(f) <= info.range[1] ? out('ok')
      : out('wrong', 'Made for a different Minecraft version', `${info.name} is for Minecraft ${madeFor}. This instance is ${mc}. It will load, but some textures may be missing or purple.`, 'version');
    if (listed) return out('wrong', 'Made for a different Minecraft version', `${info.name} is for Minecraft ${madeFor}. This instance is ${mc}.`, 'version');
    return out('unknown', 'No version information', `Space Client can't confirm this pack matches Minecraft ${mc}.`);
  }
  if (listed) return listed.includes(mc) ? out('ok') : out('wrong', 'Made for a different Minecraft version', `${info.name} is listed for Minecraft ${madeFor}. This instance is ${mc}. This ${what} may show glitches or fail to load.`, 'version');
  return out('unknown', 'No version information', `Shader files don't record a Minecraft version, and this one isn't listed online, so Space Client can't confirm it works on ${mc}.`);
}
module.exports = { FORMATS, learned, cmp, semver, maven, pretty, formatOf, formatName, packRange, inspect, check, isRelease, accepts, LOADER };
