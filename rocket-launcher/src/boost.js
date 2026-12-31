'use strict';
// The FPS Boost switch, and which Space Mods profile the game starts with. Both are settings files the game reads when it starts.
const fs = require('fs'), path = require('path'), U = require('./util'), I = require('./instances'), Bd = require('./badge');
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
/** Before Play. Applies the switch once after each change, so what the player picks in the game afterwards stays. */
async function ready(id, getMods) {
  const i = I.get(id), want = U.settings.get().boost; if ((i.boostSet || '') === want) return;
  if (want && i.loader === 'fabric') await getMods(); // the free speed mods
  if (Bd.menuFor(i)) write(menuFile(id), want ? { boost: 'on', 'boost.level': LEVELS.indexOf(want) } : { boost: 'off' });
  const was = sodium(i, !!want && i.loader !== 'vanilla'); I.update(id, { boostSet: want, sodiumWas: was });
}
module.exports = { PROFILES, LEVELS, profile, setProfile, ready };
