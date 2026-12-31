'use strict';
// CurseForge's official API, reshaped to look like Modrinth's so the rest of the app treats both the same.
// IDs look like "cf:<project>" and "cf:<project>:<file>".
const { UserError, getJson, settings } = require('./util'); const C = require('./compat');
const API = 'https://api.curseforge.com', JAVA = 432, CLASS = { mod: 6, resourcepack: 12, shader: 6552, modpack: 4471 }, LOADER = { forge: 1, fabric: 4, quilt: 5, neoforge: 6 };
const SORT = { relevance: 2, downloads: 6, updated: 3, newest: 11 }, RELEASE = { 1: 'release', 2: 'beta', 3: 'alpha' };
const is = id => /^cf:\d+(:\d+)?$/.test(String(id)), num = id => +String(id).split(':')[1];
const kindOf = c => Object.keys(CLASS).find(k => CLASS[k] === c), nameOf = n => Object.keys(LOADER).find(k => LOADER[k] === n);

const memo = new Map();
async function api(p, body) {
  const key = settings.get().curseKey; if (!key) throw new UserError('CurseForge needs a free key. Add yours in Settings.', { code: 'no-key' });
  const id = p + JSON.stringify(body || ''), c = memo.get(id); if (c && c.key === key && Date.now() - c.t < 5 * 60e3) return c.v;
  try {
    const v = await getJson(API + p, { headers: { 'x-api-key': key, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}) });
    memo.set(id, { key, t: Date.now(), v }); if (memo.size > 300) memo.delete(memo.keys().next().value); return v;
  } catch (e) { if (e.status === 401 || e.status === 403) throw new UserError("CurseForge didn't accept your key. Check it in Settings.", { code: 'no-key' }); throw e; }
}
const toProject = m => ({ id: `cf:${m.id}`, title: m.name, icon_url: m.logo?.thumbnailUrl || m.logo?.url || null, project_type: kindOf(m.classId), website: m.links?.websiteUrl || 'https://www.curseforge.com/minecraft', classId: m.classId, index: m.latestFilesIndexes || [] });
const toVersion = f => {
  const tags = f.gameVersions || [];
  return { id: `cf:${f.modId}:${f.id}`, project_id: `cf:${f.modId}`, version_number: f.displayName || f.fileName, version_type: RELEASE[f.releaseType] || 'release', date: f.fileDate || '',
    game_versions: tags.filter(t => /^\d/.test(t)), loaders: tags.map(t => t.toLowerCase()).filter(t => LOADER[t]), dependencies: (f.dependencies || []).filter(d => d.relationType === 3).map(d => ({ project_id: `cf:${d.modId}`, dependency_type: 'required' })),
    files: [{ url: f.downloadUrl, filename: f.fileName, primary: true, size: f.fileLength, hashes: { sha1: (f.hashes || []).find(h => h.algo === 1)?.value?.toLowerCase() } }] };
};
const project = async id => toProject((await api(`/v1/mods/${num(id)}`)).data);
const version = async id => { const [, m, f] = String(id).split(':'); return toVersion((await api(`/v1/mods/${+m}/files/${+f}`)).data); };
async function versions(id, { loaders, mc } = {}) {
  const lists = await Promise.all((loaders || [null]).map(l => api(`/v1/mods/${num(id)}/files?pageSize=50${mc ? `&gameVersion=${encodeURIComponent(mc)}` : ''}${l && LOADER[l] ? `&modLoaderType=${LOADER[l]}` : ''}`)));
  const all = new Map(lists.flatMap(r => r.data).filter(f => f.isAvailable !== false && !f.isServerPack).map(f => [f.id, toVersion(f)]));
  return [...all.values()].filter(v => !mc || v.game_versions.includes(mc)).sort((a, b) => b.date.localeCompare(a.date));
}
async function supports(id, kind) {
  const m = new Map(); for (const x of (await project(id)).index) if (C.isRelease(x.gameVersion)) { const loader = kind === 'mod' ? nameOf(x.modLoader) : ''; if (loader !== undefined) m.set(`${x.gameVersion}|${loader}`, { mc: x.gameVersion, loader }); }
  return [...m.values()].sort((a, b) => C.cmp(b.mc, a.mc));
}
async function search({ kind, q = '', inst, all, sort, offset = 0 }) {
  if (!CLASS[kind]) throw new UserError('Unknown content type.');
  const u = new URLSearchParams({ gameId: JAVA, classId: CLASS[kind], sortField: SORT[sort] || 2, sortOrder: 'desc', pageSize: 24, index: Math.max(0, +offset || 0) }); if (q) u.set('searchFilter', q);
  const want = inst && kind === 'mod' && inst.loader !== 'vanilla' ? C.accepts(inst.loader).map(l => LOADER[l]) : null;
  if (inst && !all && kind !== 'modpack') { u.set('gameVersion', inst.mc); if (want) want.length > 1 ? u.set('modLoaderTypes', JSON.stringify(want)) : u.set('modLoaderType', want[0]); }
  const r = await api(`/v1/mods/search?${u}`);
  return { total: Math.min(r.pagination?.totalCount || 0, 10000), hits: r.data.map(m => {
    const ix = m.latestFilesIndexes || [], rel = [...new Set(ix.map(x => x.gameVersion))].filter(C.isRelease).sort(C.cmp), filtered = inst && !all;
    const okV = !inst || kind === 'modpack' || filtered || ix.some(x => x.gameVersion === inst.mc), okL = !want || filtered || ix.some(x => !x.modLoader || want.includes(x.modLoader));
    return { id: `cf:${m.id}`, title: m.name, description: m.summary, icon: m.logo?.thumbnailUrl || null, author: m.authors?.[0]?.name || '', downloads: m.downloadCount, latest: rel[rel.length - 1] || '', fits: okV && okL, why: !okV ? 'version' : !okL ? 'loader' : null, loaders: [...new Set(ix.map(x => nameOf(x.modLoader)).filter(Boolean))] };
  }) };
}
/** The download address, or an explanation when the author only allows CurseForge's own site. */
function url(f, p) {
  if (!f.url) throw new UserError(`The author of ${p?.title || f.filename} only allows downloads from CurseForge's website. Download it there, then drop the file into this window.`, { code: 'blocked', url: p?.website });
  const h = new URL(f.url); if (h.protocol !== 'https:' || !/(^|\.)forgecdn\.net$/.test(h.host)) throw new UserError('Refused a download from an unexpected site.'); return f.url;
}
/** Files and projects named by a modpack's manifest. */
async function packFiles(list) {
  const files = [], projects = new Map(), ids = list.map(f => +f.fileID), mods = [...new Set(list.map(f => +f.projectID))];
  for (let i = 0; i < ids.length; i += 200) files.push(...(await api('/v1/mods/files', { fileIds: ids.slice(i, i + 200) })).data);
  for (let i = 0; i < mods.length; i += 200) for (const m of (await api('/v1/mods', { modIds: mods.slice(i, i + 200) })).data) projects.set(m.id, toProject(m));
  return files.map(f => ({ v: toVersion(f), p: projects.get(f.modId) }));
}

// Bedrock: look the game and its sections up by name instead of hard-coding numbers.
async function bedrockGame() { const g = (await api('/v1/games?pageSize=50')).data.find(x => /bedrock/i.test(x.name)); if (!g) throw new UserError("Your CurseForge key doesn't include Minecraft Bedrock."); return g.id; }
async function bedrockSections() { return (await api(`/v1/categories?gameId=${await bedrockGame()}&classesOnly=true`)).data.map(c => ({ id: c.id, name: c.name })); }
async function bedrockSearch({ section, q, offset = 0, sort }) {
  const u = new URLSearchParams({ gameId: await bedrockGame(), sortField: SORT[sort] || 2, sortOrder: 'desc', pageSize: 24, index: Math.max(0, +offset || 0) }); if (+section) u.set('classId', +section); if (q) u.set('searchFilter', q);
  const r = await api(`/v1/mods/search?${u}`); return { total: Math.min(r.pagination?.totalCount || 0, 10000), hits: r.data.map(m => ({ id: `cf:${m.id}`, title: m.name, description: m.summary, icon: m.logo?.thumbnailUrl || null, author: m.authors?.[0]?.name || '', downloads: m.downloadCount, fits: true })) };
}
module.exports = { is, CLASS, project, version, versions, supports, search, url, packFiles, kindOf, bedrockSections, bedrockSearch };
