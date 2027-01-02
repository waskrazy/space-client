'use strict';
const fs = require('fs'), path = require('path');
const U = require('./util'); const { dirs, UserError, cachedJson, getJson, download, hash } = U;
const I = require('./instances'), C = require('./compat'), L = require('./loaders'), CF = require('./curseforge'); const { Zip } = require('./zip');
const API = 'https://api.modrinth.com/v2', J = x => encodeURIComponent(JSON.stringify(x));
const TYPE = { mod: 'mod', resourcepack: 'resourcepack', shader: 'shader', modpack: 'modpack' };
const loadersFor = (kind, inst) => kind === 'mod' ? C.accepts(inst.loader) : null;

async function search({ kind, q = '', inst, all, sort = 'relevance', offset = 0, source }) {
  if (source === 'curseforge') return CF.search({ kind, q, inst, all, sort, offset });
  if (!TYPE[kind]) throw new UserError('Unknown content type.');
  const f = [[`project_type:${kind}`]]; if (inst && !all && kind !== 'modpack') { f.push([`versions:${inst.mc}`]); if (kind === 'mod' && inst.loader !== 'vanilla') f.push(loadersFor(kind, inst).map(l => `categories:${l}`)); }
  const r = await cachedJson(`${API}/search?query=${encodeURIComponent(q)}&limit=24&offset=${+offset || 0}&index=${encodeURIComponent(sort)}&facets=${J(f)}`, 120e3);
  return { total: r.total_hits, hits: r.hits.map(h => {
    const vs = h.versions || [], rel = vs.filter(C.isRelease).sort(C.cmp), okV = !inst || kind === 'modpack' || vs.includes(inst.mc), okL = !inst || kind !== 'mod' || inst.loader === 'vanilla' || loadersFor(kind, inst).some(l => h.categories.includes(l));
    return { id: h.project_id, slug: h.slug, title: h.title, description: h.description, icon: h.icon_url, author: h.author, downloads: h.downloads, latest: rel[rel.length - 1] || vs[vs.length - 1], fits: okV && okL, why: !okV ? 'version' : !okL ? 'loader' : null, loaders: h.categories.filter(c => C.LOADER[c]) };
  }) };
}
const versions = (pid, { loaders, mc } = {}) => CF.is(pid) ? CF.versions(pid, { loaders, mc }) : cachedJson(`${API}/project/${encodeURIComponent(pid)}/version?include_changelog=false${loaders ? `&loaders=${J(loaders)}` : ''}${mc ? `&game_versions=${J([mc])}` : ''}`, 5 * 60e3);
const version = id => CF.is(id) ? CF.version(id) : cachedJson(`${API}/version/${encodeURIComponent(id)}`);
const project = pid => CF.is(pid) ? CF.project(pid) : cachedJson(`${API}/project/${encodeURIComponent(pid)}`);
const best = l => l.find(v => v.version_type === 'release') || l.find(v => v.version_type === 'beta') || l[0] || null;
async function match(pid, inst, kind) { try { return best(await versions(pid, { loaders: loadersFor(kind, inst), mc: inst.mc })); } catch (e) { if (e.status === 404) return null; throw e; } }
/** What the project does support, for the "different version" message. */
async function supports(pid, kind) {
  if (CF.is(pid)) return CF.supports(pid, kind);
  const v = await versions(pid), m = new Map();
  for (const x of v) for (const g of x.game_versions) if (C.isRelease(g)) for (const l of kind === 'mod' ? x.loaders.filter(l => C.LOADER[l]) : ['']) { const k = `${g}|${l}`; if (!m.has(k)) m.set(k, { mc: g, loader: l }); }
  return [...m.values()].sort((a, b) => C.cmp(b.mc, a.mc));
}
const primary = v => v.files.find(f => f.primary) || v.files[0];
const cdn = u => { const h = new URL(u); if (h.protocol !== 'https:' || h.host !== 'cdn.modrinth.com') throw new UserError('Refused a download from an unexpected site.'); return u; };
const metaOf = (v, f, p) => ({ projectId: v.project_id, versionId: v.id, versionNumber: v.version_number, title: p?.title, icon: p?.icon_url || null, url: f.url, game_versions: v.game_versions, loaders: v.loaders });
async function fetchFile(f, p) { const t = path.join(dirs.tmp, f.hashes.sha1 || require('crypto').randomBytes(12).toString('hex')); await download(CF.is(p?.id) ? CF.url(f, p) : cdn(f.url), t, { sha1: f.hashes.sha1 }); const b = fs.readFileSync(t); fs.rmSync(t, { force: true }); return b; }

/** Install one project plus everything it requires. */
async function install(instId, kind, pid, { versionId, say = () => { }, seen = new Set(), replace } = {}) {
  const inst = I.get(instId), p = await project(pid); if (seen.has(p.id)) return []; seen.add(p.id);
  kind = kind || p.project_type; if (kind === 'mod' && inst.loader === 'vanilla') throw new UserError('This instance has no mod loader. Add Fabric, Forge or NeoForge in the Version tab first.', { code: 'no-loader' });
  const v = versionId ? await version(versionId) : await match(p.id, inst, kind);
  if (v && v.project_id !== p.id) throw new UserError('That version belongs to a different project.');
  if (!v) { const s = await supports(p.id, kind); const near = [...new Set(s.map(x => x.mc))].slice(0, 6); throw new UserError(`${p.title} has no version for Minecraft ${inst.mc}${kind === 'mod' ? ` on ${C.LOADER[inst.loader]}` : ''}. ${near.length ? `It supports ${near.join(', ')}.` : ''}`, { code: 'mismatch', title: p.title, supports: s, mc: inst.mc, loader: inst.loader }); }
  const f = primary(v), added = [], old = Object.entries(inst.files).filter(([r, m]) => m.projectId === p.id).map(([r]) => r);
  say(`Downloading ${p.title}`); const buf = await fetchFile(f, p);
  if (kind === 'mod') { // the same mod may already be here from the other site; two copies can stop the game
    let id; try { id = C.inspect(new Zip(buf), f.filename).id; } catch { } const twin = id ? I.content(instId).filter(c => c.kind === 'mod' && c.modId === id && c.projectId !== p.id) : [];
    if (twin.some(c => c.enabled) && seen.size > 1) return []; old.push(...twin.map(c => c.rel));
  }
  const rel = I.add(instId, kind, f.filename, buf, metaOf(v, f, p));
  for (const r of [...old, ...(replace ? [replace] : [])]) if (r !== rel) I.drop(instId, r);
  added.push(p.title);
  if (kind === 'mod') for (const d of v.dependencies || []) {
    if (d.dependency_type !== 'required' || !d.project_id || seen.has(d.project_id)) continue;
    if (I.content(instId).some(c => c.projectId === d.project_id && c.enabled)) continue;
    try { added.push(...await install(instId, 'mod', d.project_id, { say, seen })); } catch (e) { if (e.code === 'blocked') { added.push(`(also needs ${(await project(d.project_id)).title}, which you have to download from CurseForge's website)`); continue; } if (e.code !== 'mismatch') throw e; added.push(`(needs ${e.title}, which has no ${inst.mc} version)`); }
  }
  return added;
}
async function byHash(sha1s) {
  if (!sha1s.length) return {};
  const r = await getJson(`${API}/version_files`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hashes: sha1s, algorithm: 'sha1' }) }); return r || {};
}
async function projects(ids) { ids = [...new Set(ids)]; const out = {}; for (let i = 0; i < ids.length; i += 100) for (const p of await getJson(`${API}/projects?ids=${J(ids.slice(i, i + 100))}`)) out[p.id] = p; return out; }
/** Look up unrecognised files on Modrinth so they get names, icons and update support. */
async function identify(instId) {
  const un = I.content(instId).filter(c => !c.projectId); if (!un.length) return 0;
  const r = await byHash(un.map(c => c.sha1)), ps = await projects(Object.values(r).map(v => v.project_id)); let n = 0;
  for (const c of un) { const v = r[c.sha1]; if (!v) continue; const f = v.files.find(x => x.hashes.sha1 === c.sha1) || primary(v); I.setFile(instId, c.rel, { ...metaOf(v, f, ps[v.project_id]), sha1: c.sha1 }); n++; }
  return n;
}

/** Preview moving an instance to another version: what has a matching file and what doesn't. */
async function planMove(instId, target) {
  await identify(instId).catch(() => { }); const items = I.content(instId), t = { ...I.get(instId), ...target }, out = [];
  await U.pool(items, 5, async c => {
    let v = null; if (c.projectId && !(c.kind === 'mod' && t.loader === 'vanilla')) v = await match(c.projectId, t, c.kind);
    const same = v && primary(v).hashes.sha1 === c.sha1, d = C.check(I.describe(path.join(I.gameDir(instId), c.rel + (c.enabled ? '' : '.disabled'))).info || { kind: c.kind, targets: [], name: c.title }, t, I.get(instId).files[c.rel]);
    out.push({ rel: c.rel, title: c.title, kind: c.kind, projectId: c.projectId, versionId: v?.id, enabled: c.enabled, action: same || (!v && d.status === 'ok') ? 'keep' : v ? 'update' : d.status === 'wrong' ? 'disable' : 'unsure', to: v?.version_number });
  });
  return out.sort((a, b) => a.title.localeCompare(b.title));
}
async function applyMove(instId, target, say) {
  target = { mc: target.mc, loader: target.loader, loaderVersion: await L.pick(target.loader, target.mc, target.loaderVersion) };
  const plan = await planMove(instId, target), before = I.get(instId); I.update(instId, target); const failed = [];
  for (const p of plan) try {
    if (p.action === 'update') { await install(instId, p.kind, p.projectId, { versionId: p.versionId, say, replace: p.rel }); if (!p.enabled) { const r = Object.entries(I.get(instId).files).find(([, m]) => m.projectId === p.projectId); if (r) I.toggle(instId, r[0], false); } }
    else if (p.action === 'disable') I.toggle(instId, p.rel, false);
  } catch (e) { failed.push(p.title); try { I.toggle(instId, p.rel, false); } catch { } }
  return { from: before.mc, to: target.mc, updated: plan.filter(p => p.action === 'update').length - failed.length, disabled: plan.filter(p => p.action === 'disable').map(p => p.title).concat(failed) };
}

const HOSTS = ['cdn.modrinth.com', 'github.com', 'raw.githubusercontent.com', 'gitlab.com'];
async function installPack(zip, { name, icon, say = () => { } } = {}) {
  const info = C.inspect(zip, 'pack.mrpack'); if (info.format === 'curseforge') return cursePack(zip, info, { name, icon, say }); if (info.format === 'dawn') return dawnPack(zip, info, { name, icon, say });
  if (info.kind !== 'modpack') throw new UserError("This isn't a modpack.");
  const ix = zip.json('modrinth.index.json'), t = info.targets[0], lv = await L.pick(t.loader, t.mc, t.loaderVersion);
  const files = ix.files.filter(f => f.env?.client !== 'unsupported'); for (const f of files) { U.safeJoin(dirs.tmp, f.path); if (!f.downloads?.some(u => { try { const x = new URL(u); return x.protocol === 'https:' && HOSTS.includes(x.host); } catch { return false; } })) throw new UserError(`This modpack downloads "${path.basename(f.path)}" from a site that isn't allowed.`); if (!f.hashes?.sha512 && !f.hashes?.sha1) throw new UserError('This modpack is missing file checksums.'); }
  const inst = I.create({ name: name || ix.name, mc: t.mc, loader: t.loader, loaderVersion: lv }), root = I.gameDir(inst.id);
  try {
    if (icon) I.update(inst.id, { icon }); let n = 0;
    await U.pool(files, 8, async f => { const us = f.downloads.filter(u => u.startsWith('https:') && HOSTS.includes(new URL(u).host)); let e; for (const u of us) try { await download(u, U.safeJoin(root, f.path), f.hashes.sha512 ? { sha512: f.hashes.sha512 } : { sha1: f.hashes.sha1 }); e = null; break; } catch (x) { e = x; } if (e) throw e; say(`Downloading ${ix.name}`, ++n, files.length); });
    for (const pre of ['overrides/', 'client-overrides/']) for (const n of zip.names()) if (n.startsWith(pre) && !n.endsWith('/')) { const d = U.safeJoin(root, n.slice(pre.length)); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, zip.read(n)); }
    say('Checking the files'); await identify(inst.id).catch(() => { }); return I.get(inst.id);
  } catch (e) { I.remove(inst.id); throw e; }
}
async function cursePack(zip, info, { name, icon, say }) {
  const mf = zip.json('manifest.json'), t = info.targets[0]; if (!t.mc) throw new UserError('This modpack has a damaged manifest.');
  say('Looking up the files on CurseForge'); const list = await CF.packFiles((mf.files || []).filter(f => f.required !== false)), lv = await L.pick(t.loader, t.mc, t.loaderVersion);
  const inst = I.create({ name: (name || mf.name || 'Modpack').slice(0, 60), mc: t.mc, loader: t.loader, loaderVersion: lv }), root = I.gameDir(inst.id), manual = [], got = {}; let n = 0;
  try {
    await U.pool(list, 8, async ({ v, p }) => {
      const kind = CF.kindOf(p?.classId), f = primary(v), folder = I.FOLDER[kind]; if (!folder) { n++; return; }
      let u; try { u = CF.url(f, p); } catch (e) { if (e.code !== 'blocked') throw e; manual.push({ title: p.title, url: p.website }); n++; return; }
      const rel = `${folder}/${U.safeName(f.filename)}`; await download(u, U.safeJoin(root, rel), { sha1: f.hashes.sha1 }); got[rel] = { ...metaOf(v, f, p), sha1: f.hashes.sha1 }; say(`Downloading ${mf.name}`, ++n, list.length);
    });
    I.update(inst.id, { files: got, ...(icon ? { icon } : {}) }); const pre = `${mf.overrides || 'overrides'}/`;
    for (const x of zip.names()) if (x.startsWith(pre) && !x.endsWith('/')) { const d = U.safeJoin(root, x.slice(pre.length)); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, zip.read(x)); }
    return { ...I.get(inst.id), manual };
  } catch (e) { I.remove(inst.id); throw e; }
}
/** A profile saved by Dawn. It lists its files by checksum; each one is looked up on Modrinth and downloaded from there. */
async function dawnPack(zip, info, { name, icon, say }) {
  const FOLDER = { mod: 'mods', resourcepack: 'resourcepacks', shader: 'shaderpacks', shaderpack: 'shaderpacks' }, t = info.targets[0], own = /^dawn-client.*\.jar$/i;
  const want = (zip.json('dawnpack.json').contentReferences || []).map(c => ({ folder: FOLDER[String(c.type).toLowerCase()], file: U.safeName(c.fileName), sha1: String(c.hashes?.sha1 || '').toLowerCase(), on: c.enabled !== false })).filter(c => c.folder && !own.test(c.file));
  say('Looking up the files on Modrinth'); const found = await byHash(want.map(c => c.sha1).filter(x => /^[0-9a-f]{40}$/.test(x))), ps = await projects(Object.values(found).map(v => v.project_id)), lv = await L.pick(t.loader, t.mc, t.loaderVersion);
  const inst = I.create({ name: String(name || info.name).slice(0, 60), mc: t.mc, loader: t.loader, loaderVersion: lv }), root = I.gameDir(inst.id), got = {}; let n = 0;
  try {
    for (const x of zip.names()) if (x.startsWith('overrides/') && !x.endsWith('/')) { const rel = x.slice(10); if (/^(\.?dawn|\.mods\/|feather\/)/i.test(rel) || own.test(path.basename(rel))) continue; const d = U.safeJoin(root, rel); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, zip.read(x)); }
    await U.pool(want, 8, async c => {
      const v = found[c.sha1], f = v?.files.find(x => x.hashes.sha1 === c.sha1), rel = `${c.folder}/${c.file}`; if (!f) { n++; return; }
      await download(cdn(f.url), U.safeJoin(root, rel + (c.on ? '' : '.disabled')), { sha1: c.sha1 }); got[rel] = { ...metaOf(v, f, ps[v.project_id]), sha1: c.sha1 }; say(`Downloading ${info.name}`, ++n, want.length);
    });
    I.update(inst.id, { files: got, ...(icon ? { icon } : {}) }); const there = c => ['', '.disabled'].some(e => fs.existsSync(path.join(root, c.folder, c.file + e)));
    return { ...I.get(inst.id), missing: want.filter(c => !there(c)).map(c => c.file) };
  } catch (e) { I.remove(inst.id); throw e; }
}
/** Newer files for the version the instance is on. The Minecraft version itself never changes here. */
async function updates(instId) {
  await identify(instId).catch(() => { }); const inst = I.get(instId), out = [], when = v => Date.parse(v?.date_published || v?.date || '') || 0;
  await U.pool(I.content(instId).filter(c => c.enabled && c.projectId && inst.files[c.rel]?.versionId), 5, async c => {
    const now = inst.files[c.rel], v = await match(c.projectId, inst, c.kind); if (!v || v.id === now.versionId || primary(v).hashes.sha1 === c.sha1) return;
    const old = await version(now.versionId).catch(() => null); if (!old || when(v) <= when(old)) return; // never back to an older file
    out.push({ rel: c.rel, title: c.title, kind: c.kind, projectId: c.projectId, versionId: v.id, from: c.version, to: v.version_number });
  });
  return out.sort((a, b) => a.title.localeCompare(b.title));
}
async function applyUpdates(instId, say) {
  say('Looking for updates'); const list = await updates(instId), done = [], failed = []; I.unlocked(instId, list.map(u => u.rel));
  for (const u of list) { say(`Updating ${u.title}`, done.length + failed.length, list.length); try { await install(instId, u.kind, u.projectId, { versionId: u.versionId, replace: u.rel, say: () => { } }); done.push(u.title); } catch { failed.push(u.title); } }
  return { done, failed };
}
async function installPackById(pid, versionId, say) {
  const p = await project(pid), v = versionId ? await version(versionId) : best(await versions(p.id)); if (!v) throw new UserError('This modpack has no files.');
  say(`Downloading ${p.title}`); return installPack(new Zip(await fetchFile(primary(v), p)), { name: p.title, icon: p.icon_url, say });
}
const KITS = {
  speed: { name: 'Performance', text: 'Higher FPS and less stutter', mods: ['sodium', 'lithium', 'ferrite-core', 'entityculling', 'immediatelyfast'] },
  visuals: { name: 'Visuals', text: 'Shader support, moving lights, 3D skins, better animations. Leave it out for the most FPS', mods: ['sodium', 'iris', 'lambdynamiclights', '3dskinlayers', 'not-enough-animations', 'visuality', 'fallingleaves'] },
  shaders: { name: 'Shader support', text: 'Iris, so shader packs work', mods: ['sodium', 'iris'] },
  hud: { name: 'HUD & zoom', text: 'Food info, zoom, tidy F3 screen', mods: ['appleskin', 'zoomify', 'betterf3'] },
  voice: { name: 'Voice chat', text: 'Talk on servers that support it', mods: ['simple-voice-chat'] },
  online: { name: 'Online worlds', text: 'Open your own world to friends with e4mc, free', mods: ['e4mc'] },
};
async function kit(instId, k, say) {
  if (!KITS[k]) throw new UserError('Unknown bundle.'); const got = [], missing = [];
  for (const m of KITS[k].mods) { const inst = I.get(instId); let p; try { p = await project(m); } catch (e) { if (e.status === 404) { missing.push(m); continue; } throw e; } if (Object.values(inst.files).some(f => f.projectId === p.id)) { got.push(p.title); continue; } try { got.push((await install(instId, 'mod', p.id, { say }))[0]); } catch (e) { if (e.code === 'mismatch') missing.push(p.title); else throw e; } }
  return { got, missing };
}
module.exports = { search, versions, project, match, supports, install, byHash, projects, identify, planMove, applyMove, updates, applyUpdates, installPack, installPackById, KITS, kit, metaOf, primary };
