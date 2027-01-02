'use strict';
// The FPS Boost switch, and which Space Mods profile the game starts with. Both are settings files the game reads when it starts.
const fs = require('fs'), path = require('path'), U = require('./util'), I = require('./instances'), Bd = require('./badge'), Em = require('./emotes');
const PROFILES = ['Main', 'PvP', 'Building'], LEVELS = ['', 'high', 'max'];
const menuFile = id => path.join(I.gameDir(id), 'config', 'space-client-menu.properties'), sodiumFile = id => path.join(I.gameDir(id), 'config', 'sodium-options.json');
/** Sodium's own speed settings. They change nothing you can see. */
const QUICK = { animate_only_visible_textures: true, use_entity_culling: true, use_fog_occlusion: true, use_block_face_culling: true, use_no_error_g_l_context: true };

const lines = f => { try { return fs.readFileSync(f, 'utf8').split(/\r?\n/).filter(Boolean); } catch { return []; } };
const read = (f, k) => { const l = lines(f).find(x => x.startsWith(k + '=')); return l ? l.slice(k.length + 1) : ''; };
/** Change some values and leave every other line as it is. */
function write(f, p) {
  const l = lines(f).filter(x => !Object.keys(p).some(k => x.startsWith(k + '='))); for (const [k, v] of Object.entries(p)) l.push(`${k}=${v}`);
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.new', l.join('\n') + '\n'); fs.renameSync(f + '.new', f);
}

/** Null when this instance can't have the Space Mods menu. */
const profile = i => Bd.menuFor(i) ? Math.min(PROFILES.length - 1, Math.max(0, parseInt(read(menuFile(i.id), 'profile'), 10) || 0)) : null;
function setProfile(id, n) {
  if (!Bd.menuFor(I.get(id))) throw new U.UserError('Space Mods needs a Fabric instance on Minecraft 26.3 or 26.4.'); if (!PROFILES[n]) throw new U.UserError('Unknown profile.');
  write(menuFile(id), { profile: n }); return { gameProfile: n };
}

/** Turn Sodium's quick settings on and remember what was there, or put that back. */
function sodium(i, on) {
  const f = sodiumFile(i.id); let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { if (!on || fs.existsSync(f)) return i.sodiumWas; j = {}; } // a damaged file is left alone
  const p = j.performance = j.performance || {}; let was = i.sodiumWas;
  if (on) { if (!was) was = Object.fromEntries(Object.keys(QUICK).map(k => [k, p[k] ?? null])); Object.assign(p, QUICK); }
  else { if (!was) return null; for (const [k, v] of Object.entries(was)) if (v === null) delete p[k]; else p[k] = v; was = null; }
  U.writeJson(f, j); return was;
}
/** One line of the game's own options.txt. Without that file (before the first start) nothing is done. */
const optFile = id => path.join(I.gameDir(id), 'options.txt');
const option = (id, k) => { const l = lines(optFile(id)).find(x => x.startsWith(k + ':')); return l === undefined ? null : l.slice(k.length + 1); };
function setOption(id, k, v) { const f = optFile(id), l = lines(f); if (!l.length) return false; const n = l.findIndex(x => x.startsWith(k + ':')); if (n < 0) l.push(`${k}:${v}`); else l[n] = `${k}:${v}`; fs.writeFileSync(f + '.new', l.join('\n') + '\n'); fs.renameSync(f + '.new', f); return true; }
/** Minecraft 26.3 and up can draw with Vulkan, which was a lot faster in our tests. A shader pack that is on needs the old way, so then it stays. */
const shaders = id => { const f = path.join(I.gameDir(id), 'config', 'iris.properties'); return /^true$/i.test(read(f, 'enableShaders')) && !!read(f, 'shaderPack'); };
function engine(id, on) {
  const i = I.get(id), K = 'preferredGraphicsBackend', now = option(id, K); if (now === null) return;
  if (on) { if (!i.engineWas && now !== '"vulkan"' && !shaders(id)) { setOption(id, K, '"vulkan"'); I.update(id, { engineWas: now }); } }
  else if (i.engineWas) { if (now === '"vulkan"') setOption(id, K, i.engineWas); I.update(id, { engineWas: null }); }
}
/** What the game needs to know before every Play: where the orbs are, and whether to start fullscreen. */
function tell(id) { if (Bd.menuFor(I.get(id))) write(menuFile(id), { 'orbs.file': Em.FILE.replace(/\\/g, '/') }); const w = Em.purse(); if (Object.values(I.get(id).files || {}).some(m => m.projectId === 'pZ2wrerK') && Em.ALL.some(e => w.owned.includes(e.id))) Em.put(id); /* emotes bought in the game */ const f = U.settings.get().fullscreen; if (f) setOption(id, 'fullscreen', f === 'on'); }
/** Before Play. Applies the switch once after each change, so what the player picks in the game afterwards stays. */
async function ready(id, getMods) {
  tell(id); const i = I.get(id), want = U.settings.get().boost, set = want && want + '+2', more = want && i.boostSet === want; if (i.boostSet !== set || i.engineLate) { if (option(id, 'preferredGraphicsBackend') !== null) { engine(id, !!want); if (i.engineLate) I.update(id, { engineLate: false }); } else if (want && Bd.menuFor(i)) I.update(id, { engineLate: true }); }
  if ((i.boostSet || '') === set) return;
  if (want && i.loader === 'fabric') await getMods(); // the free speed mods
  if (more) return void I.update(id, { boostSet: set }); // switched on in an older Space Client: only the new speed mods and the engine were missing
  if (Bd.menuFor(i)) write(menuFile(id), want ? { boost: 'on', 'boost.level': LEVELS.indexOf(want) } : { boost: 'off' });
  const was = sodium(i, !!want && i.loader !== 'vanilla'); I.update(id, { boostSet: set, sodiumWas: was });
}
/** A light copy for the most FPS: the same version, controls and servers, with only the speed mods. The first instance is not touched. */
async function light(id, getMods) {
  const i = I.get(id); if (i.loader !== 'fabric') throw new U.UserError('An FPS instance needs a Fabric instance to start from.');
  const n = I.create({ name: `${i.name.slice(0, 50)} FPS`, mc: i.mc, loader: i.loader, loaderVersion: i.loaderVersion });
  try {
    for (const f of ['options.txt', 'servers.dat']) { const a = path.join(I.gameDir(id), f); if (fs.existsSync(a)) fs.copyFileSync(a, path.join(I.gameDir(n.id), f)); } if (lines(optFile(n.id)).length) setOption(n.id, 'resourcePacks', '[]'); // its packs are not here
    const c = path.join(I.gameDir(id), 'config'), d = path.join(I.gameDir(n.id), 'config'); fs.mkdirSync(d, { recursive: true }); for (const f of fs.existsSync(c) ? fs.readdirSync(c) : []) if (/^space-client-.*\.(properties|json)$/.test(f)) fs.copyFileSync(path.join(c, f), path.join(d, f));
    await getMods(n.id); I.update(n.id, { memory: i.memory, icon: i.icon }); if (U.settings.get().boost !== 'max') U.settings.set({ boost: 'max' }); return I.get(n.id);
  } catch (e) { I.remove(n.id); throw e; }
}
/** What the FPS page shows about an instance, and its "only speed mods" switch. Files we know make the game faster, or that Space Client needs, always stay on. */
const KEEP = /^(sodium-fabric|lithium-fabric|ferritecore|entityculling|immediatelyfast|fabric-api|space-client-)/i, FAR = [2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32];
const modFiles = id => { const d = path.join(I.gameDir(id), 'mods'); return fs.existsSync(d) ? fs.readdirSync(d).filter(n => /\.jar(\.disabled)?$/i.test(n)) : []; };
const packs = id => { try { return JSON.parse(option(id, 'resourcePacks') || '[]').filter(p => /^file\//.test(p)).length; } catch { return 0; } };
function fps(id) {
  const i = I.get(id), on = modFiles(id).filter(n => /\.jar$/i.test(n)), word = k => (option(id, k) || '').replace(/"/g, '');
  return { started: lines(optFile(id)).length > 0, speed: on.filter(n => KEEP.test(n) && !/^(fabric-api|space-client-)/i.test(n)).length, others: on.filter(n => !KEEP.test(n)).length, packs: packs(id), lean: i.leanWas ? i.leanWas.mods.length : null, engine: word('preferredGraphicsBackend'), vsync: word('enableVsync') === 'true', far: parseInt(word('renderDistance'), 10) || null };
}
/** Turn off every mod and pack that isn't for speed, and remember them, or put exactly those back. Nothing is deleted. */
async function lean(id, on, getMods) {
  const i = I.get(id); if (i.loader !== 'fabric') throw new U.UserError('This needs a Fabric instance.');
  if (on) {
    if (i.leanWas) return fps(id); await getMods(); const mods = [], was = option(id, 'resourcePacks');
    try { for (const n of modFiles(id).filter(n => /\.jar$/i.test(n) && !KEEP.test(n))) { I.toggle(id, `mods/${n}`, false); mods.push(`mods/${n}`); } }
    catch (e) { for (const r of mods) I.toggle(id, r, true); throw e.code ? new U.UserError('A mod file is in use. Close Minecraft and try again.') : e; }
    if (was !== null && packs(id)) setOption(id, 'resourcePacks', '["vanilla"]'); I.update(id, { leanWas: { mods, packs: packs(id) || !was ? null : was } });
  } else if (i.leanWas) {
    const here = modFiles(id); for (const r of i.leanWas.mods) if (here.includes(r.slice(5) + '.disabled') && !here.includes(r.slice(5))) I.toggle(id, r, true);
    if (i.leanWas.packs && !packs(id)) setOption(id, 'resourcePacks', i.leanWas.packs); I.update(id, { leanWas: null });
  }
  return fps(id);
}
function far(id, n) { if (!FAR.includes(n)) throw new U.UserError('Pick a view distance from the list.'); if (!setOption(id, 'renderDistance', n)) throw new U.UserError('Start this instance once first.'); return fps(id); }
module.exports = { fps, lean, far, light, PROFILES, LEVELS, profile, setProfile, ready };
