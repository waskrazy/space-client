'use strict';
// Minecraft Bedrock for Windows: start the installed game, add packs and add-ons, open servers.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawn, execFile } = require('child_process');
const { plat, dirs, UserError, safeJoin, safeName, readJson } = require('./util'); const { Zip } = require('./zip');
const FAMILY = 'Microsoft.MinecraftUWP_8wekyb3d8bbwe', KIND = { resource: 'resource_packs', behavior: 'behavior_packs', skin: 'skin_packs' };
const root = () => process.env.ROCKET_BEDROCK || [path.join(process.env.APPDATA || '', 'Minecraft Bedrock', 'Users', 'Shared', 'games', 'com.mojang'), path.join(process.env.LOCALAPPDATA || '', 'Packages', FAMILY, 'LocalState', 'games', 'com.mojang')].find(p => fs.existsSync(p));
const strip = s => String(s ?? '').replace(/§./g, '').trim();

/** Windows package 1.26.7101.0 is the game's 26.71.1 */
function gameVersion(pkg) { const m = /^(\d+)\.(\d+)\.(\d+)/.exec(pkg || ''); return m && [+m[2], Math.floor(m[3] / 100), m[3] % 100]; }
/** min_engine_version may be [1,21,80] or [26,71,0], or the same as text. Drop the old leading 1. */
function needs(v) { const a = (Array.isArray(v) ? v : String(v ?? '').split('.')).map(Number); if (a.length < 2 || a.some(x => !Number.isFinite(x))) return null; return a[0] === 1 ? [a[1], a[2] || 0, 0] : [a[0], a[1] || 0, a[2] || 0]; }
const newer = (a, b) => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };
const show = v => v && (v[0] >= 26 ? '' : '1.') + v.slice(0, v[2] ? 3 : 2).join('.');

let seen;
async function info(fresh) {
  if (process.env.ROCKET_BEDROCK_VERSION) return { supported: true, installed: true, version: gameVersion(process.env.ROCKET_BEDROCK_VERSION) };
  if (plat !== 'windows') return { supported: false, installed: false, version: null };
  if (!fresh && seen && Date.now() - seen.t < 60e3) return seen.v;
  const out = await new Promise(ok => execFile('powershell', ['-NoProfile', '-NonInteractive', '-Command', '(Get-AppxPackage Microsoft.MinecraftUWP).Version'], { windowsHide: true, timeout: 20000 }, (e, s) => ok(String(s || '').trim())));
  const v = { supported: true, installed: !!out, version: gameVersion(out) }; seen = { t: Date.now(), v }; return v;
}
function describe(m, lang) {
  const t = k => { const s = m.header?.[k]; if (!s) return ''; const l = (lang || '').split(/\r?\n/).find(x => x.startsWith(s + '=')); return strip(l ? l.slice(s.length + 1).split('\t')[0] : s); };
  const types = (m.modules || []).map(x => x.type), kind = types.includes('skin_pack') ? 'skin' : types.some(x => ['data', 'script', 'javascript'].includes(x)) ? 'behavior' : types.includes('resources') ? 'resource' : null;
  return { kind, name: t('name') || 'Unnamed pack', description: t('description'), uuid: m.header?.uuid, version: [].concat(m.header?.version ?? []).join('.'), needs: needs(m.header?.min_engine_version) };
}
function check(p, have) { const wrong = !!(p.needs && have && newer(p.needs, have)); return { ...p, needs: show(p.needs), status: wrong ? 'wrong' : 'ok' }; }
function installed(have) {
  const r = root(), out = []; if (!r) return out;
  for (const [kind, d] of Object.entries(KIND)) {
    const base = path.join(r, d); if (!fs.existsSync(base)) continue;
    for (const f of fs.readdirSync(base)) {
      const m = readJson(path.join(base, f, 'manifest.json'), null); if (!m) continue;
      let lang = ''; try { lang = fs.readFileSync(path.join(base, f, 'texts', 'en_US.lang'), 'utf8'); } catch { }
      out.push({ ...check(describe(m, lang), have), kind, folder: f });
    }
  }
  return out;
}
/** Find every pack in a .mcpack, .mcaddon or .zip, including packs zipped inside an add-on. */
function read(zip, depth = 0) {
  const names = zip.names(), found = [];
  if (names.includes('level.dat')) throw new UserError('This is a world. Rename it so it ends in .mcworld, then add it again.');
  const tops = names.filter(n => /(^|\/)manifest\.json$/.test(n)).map(n => n.slice(0, -'manifest.json'.length)).sort((a, b) => a.length - b.length), roots = [];
  for (const t of tops) if (!roots.some(x => t.startsWith(x))) roots.push(t);
  for (const t of roots) { const m = zip.json(t + 'manifest.json'); if (!m?.header || !m.modules) continue; const d = describe(m, zip.text(t + 'texts/en_US.lang')); if (d.kind) found.push({ ...d, zip, at: t }); }
  if (depth < 2) for (const n of names) if (/\.(mcpack|zip)$/i.test(n)) found.push(...read(new Zip(zip.read(n)), depth + 1));
  return found;
}
function open(file) {
  const l = read(Zip.open(file)); if (l.length) return l;
  throw new UserError('No Bedrock pack was found in this file. Java mods, shaders and resource packs only work in Java instances.');
}
function add(packs) {
  const r = root(); if (!r) throw new UserError('Open Minecraft Bedrock once so it creates its folders, then try again.');
  const done = [];
  for (const p of packs) {
    const base = path.join(r, KIND[p.kind]); fs.mkdirSync(base, { recursive: true });
    const old = p.uuid ? installed(null).filter(x => x.kind === p.kind && x.uuid === p.uuid) : [];
    const dest = path.join(base, `${safeName(p.name).slice(0, 40).trim()}-${crypto.randomBytes(3).toString('hex')}`);
    try {
      for (const n of p.zip.names()) if (n.startsWith(p.at) && !n.endsWith('/')) { const f = safeJoin(dest, n.slice(p.at.length)); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, p.zip.read(n)); }
    } catch (e) { fs.rmSync(dest, { recursive: true, force: true }); throw e; }
    for (const o of old) fs.rmSync(path.join(base, o.folder), { recursive: true, force: true }); // the same pack, now replaced
    done.push({ name: p.name, updated: old.length > 0 });
  }
  return done;
}
function remove(kind, folder) {
  if (!installed(null).some(x => x.kind === kind && x.folder === folder)) throw new UserError('That pack is already gone.');
  fs.rmSync(path.join(root(), KIND[kind], folder), { recursive: true, force: true });
}
const start = (c, a) => { if (process.env.ROCKET_NO_OPEN) return; const p = spawn(c, a, { detached: true, stdio: 'ignore' }); p.on('error', () => { }); p.unref(); };
async function need() {
  const i = await info();
  if (!i.supported) throw new UserError('Minecraft Bedrock on a computer only runs on Windows.');
  if (!i.installed) throw new UserError('Minecraft Bedrock isn\'t installed. Get "Minecraft for Windows" from the Microsoft Store, then try again.');
  return i;
}
async function play() { await need(); start('explorer.exe', [`shell:AppsFolder\\${FAMILY}!Game`]); }
function serverLink(host, port) {
  host = String(host || '').trim(); const m = /^(.*):(\d+)$/.exec(host); if (m) { host = m[1]; port = m[2]; } port = Number(port || 19132);
  if (!/^[a-z0-9]([a-z0-9.-]{0,251}[a-z0-9])?$/i.test(host)) throw new UserError('Type a server address such as play.example.com.');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new UserError('The port must be a number from 1 to 65535. Most servers use 19132.');
  return `minecraft://connect/?serverUrl=${host}&serverPort=${port}`;
}
async function join(host, port) { const l = serverLink(host, port); await need(); start('rundll32.exe', ['url.dll,FileProtocolHandler', l]); return l; }
/** Worlds belong to a signed-in player, so the game imports those itself. */
async function world(file, name) { await need(); const d = path.join(dirs.exports, safeName(name)); fs.copyFileSync(file, d); start('explorer.exe', [d]); }
module.exports = { info, installed, open, read, check, add, remove, play, join, serverLink, world, root, gameVersion, needs, show };
