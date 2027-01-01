'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawn, execFileSync } = require('child_process');
const U = require('./util'); const { dirs, plat, UserError, readJson, writeJson, settings, download } = U;
const M = require('./mojang'), L = require('./loaders'), I = require('./instances');
const running = new Map();

const dotMinecraft = () => process.env.ROCKET_DOTMC || (plat === 'windows' ? path.join(process.env.APPDATA || '', '.minecraft') : plat === 'osx' ? path.join(os.homedir(), 'Library/Application Support/minecraft') : path.join(os.homedir(), '.minecraft'));
function officialRunning() {
  if (plat !== 'windows') return false;
  try { return /"(MinecraftLauncher|Minecraft)\.exe"/i.test(execFileSync('tasklist', ['/fo', 'csv', '/nh'], { windowsHide: true, encoding: 'utf8' })); } catch { return false; }
}
function openOfficial() {
  if (process.env.ROCKET_NO_OPEN) return;
  let c, a = [];
  if (plat === 'windows') {
    c = ['C:\\XboxGames\\Minecraft Launcher\\Content\\Minecraft.exe', path.join(process.env['ProgramFiles(x86)'] || '', 'Minecraft Launcher', 'MinecraftLauncher.exe'), path.join(process.env.ProgramFiles || '', 'Minecraft Launcher', 'MinecraftLauncher.exe')].find(f => fs.existsSync(f));
    if (!c) { c = 'explorer.exe'; a = ['shell:AppsFolder\\Microsoft.4297127D64EC6_8wekyb3d8bbwe!Minecraft']; }
  } else if (plat === 'osx') { c = 'open'; a = ['-a', 'Minecraft']; } else c = 'minecraft-launcher';
  const p = spawn(c, a, { detached: true, stdio: 'ignore' }); p.on('error', () => { }); p.unref();
}
/** Hand a ready-to-play instance to Mojang's launcher, which handles sign-in and starting the game. */
async function official(inst, say) {
  const root = dotMinecraft(), files = ['launcher_profiles.json', 'launcher_profiles_microsoft_store.json'].map(f => path.join(root, f)).filter(f => fs.existsSync(f));
  if (!files.length) throw new UserError("Space Client couldn't find the official Minecraft Launcher's files. Install it from minecraft.net, open it and sign in once, then press Play again.");
  if (officialRunning()) throw new UserError('Close the official Minecraft Launcher first, then press Play again. It only notices new instances when it starts.', { code: 'launcher-open' });
  const id = await L.install(inst, root, say); say('Handing over to the Minecraft Launcher');
  const now = new Date().toISOString(), s = settings.get(), name = `Space Client: ${inst.name}`;
  for (const f of files) {
    let j; try { j = readJson(f); } catch { throw new UserError(`The official launcher's ${path.basename(f)} is damaged, so Space Client left it alone. Open the official launcher once to repair it.`); }
    if (!fs.existsSync(f + '.rocket-backup')) fs.copyFileSync(f, f + '.rocket-backup');
    j.profiles = j.profiles || {}; const k = `rocket-${inst.id}`;
    const old = j.profiles[k] || { created: now }, pic = String(inst.icon || '').startsWith('data:') ? inst.icon : 'Crafting_Table';
    j.profiles[k] = { ...old, icon: pic, name, type: 'custom', lastUsed: now, lastVersionId: id, gameDir: I.gameDir(inst.id), javaArgs: `-Xmx${inst.memory || s.memory}M ${inst.javaArgs || ''}`.trim() };
    if (s.sized) j.profiles[k].resolution = { width: s.width, height: s.height }; else if (inst.sized) delete j.profiles[k].resolution;
    writeJson(f, j);
  }
  if (!!inst.sized !== !!s.sized) I.update(inst.id, { sized: !!s.sized }); openOfficial(); return { mode: 'official', name };
}
const splitArgs = s => (String(s || '').match(/"[^"]*"|\S+/g) || []).map(x => x.replace(/^"|"$/g, ''));
async function direct(inst, say) {
  if (running.has(inst.id)) throw new UserError(`${inst.name} is already running.`);
  const acc = await require('./auth').account(), s = settings.get(), game = I.gameDir(inst.id);
  const id = await L.install(inst, dirs.meta, say), v = await M.resolve(id);
  say('Downloading Minecraft'); const base = await M.clientJar(v.base);
  let jar = base; if (id !== v.base) { jar = M.vfile(id, 'jar'); if (!fs.existsSync(jar) || fs.statSync(jar).size !== fs.statSync(base).size) fs.copyFileSync(base, jar); }
  const natives = path.join(dirs.meta, 'natives', id);
  const cp = [...await M.libraries(v, natives, (a, b) => say('Downloading libraries', a, b)), jar];
  const as = await M.assets(v, game, (a, b) => say('Downloading sounds and assets', a, b)), javaExe = await M.java(v, (a, b) => say('Downloading Java', a, b)), quiet = javaExe.replace(/java\.exe$/i, 'javaw.exe'), java = fs.existsSync(quiet) ? quiet : javaExe; // javaw: no black window beside the game
  const vars = { auth_player_name: acc.name, version_name: id, game_directory: game, assets_root: as.root, game_assets: as.legacy, assets_index_name: as.id, auth_uuid: acc.uuid, auth_access_token: acc.token, auth_session: `token:${acc.token}:${acc.uuid}`, clientid: require('./auth').client(), auth_xuid: '', user_type: 'msa', user_properties: '{}', version_type: v.type || 'release', natives_directory: natives, launcher_name: 'space-client', launcher_version: U.VERSION, classpath: cp.join(path.delimiter), classpath_separator: path.delimiter, library_directory: path.join(dirs.meta, 'libraries'), resolution_width: s.width, resolution_height: s.height };
  const sub = x => x.replace(/\$\{(\w+)\}/g, (m, k) => k in vars ? vars[k] : m), feats = { has_custom_resolution: true };
  const flat = l => (l || []).flatMap(a => typeof a === 'string' ? [a] : M.allowed(a.rules, feats) ? [].concat(a.value) : []).map(sub);
  const jvm = v.arguments?.jvm?.length ? flat(v.arguments.jvm) : [`-Djava.library.path=${natives}`, '-cp', vars.classpath];
  if (!jvm.some(a => a === '-cp' || a === '-classpath')) jvm.push(`-Djava.library.path=${natives}`, '-cp', vars.classpath);
  if (v.logging?.client) { const c = v.logging.client, f = path.join(dirs.meta, 'log', c.file.id); await download(c.file.url, f, { sha1: c.file.sha1 }); jvm.push(c.argument.replace('${path}', f)); }
  const gameArgs = v.minecraftArguments ? [...v.minecraftArguments.split(' ').map(sub), '--width', String(s.width), '--height', String(s.height)] : flat(v.arguments.game);
  const logf = path.join(I.dir(inst.id), 'rocket-game.log'), out = fs.openSync(logf, 'w');
  const p = spawn(java, [`-Xmx${inst.memory || s.memory}M`, ...splitArgs(inst.javaArgs), ...jvm, v.mainClass, ...gameArgs], { cwd: game, detached: true, stdio: ['ignore', out, out] });
  fs.closeSync(out); await new Promise((ok, no) => { p.once('spawn', ok); p.once('error', e => no(new UserError(`Java didn't start: ${e.message}`))); });
  const t = Date.now(); running.set(inst.id, p.pid); delete lastExit[inst.id];
  p.on('exit', c => { running.delete(inst.id); lastExit[inst.id] = { code: c, seconds: Math.round((Date.now() - t) / 1000) }; }); p.unref();
  return { mode: 'direct', name: inst.name };
}
const lastExit = {};
/** Start the game ourselves, or through the official launcher? Ourselves needs an app ID that Mojang approved. */
const isDirect = () => { const s = settings.get(); return s.playMode === 'direct' || !!require('./app-id') && s.instant !== false; };
async function closeOfficial() {
  if (plat !== 'windows' || !officialRunning()) return;
  for (const n of ['Minecraft.exe', 'MinecraftLauncher.exe']) try { execFileSync('taskkill', ['/im', n], { windowsHide: true, stdio: 'ignore' }); } catch { }
  for (let i = 0; i < 16; i++) { if (!officialRunning()) return; await U.sleep(500); }
  throw new UserError("The Minecraft Launcher didn't close. Close it yourself, then press Play again.");
}
/** The player, or why there isn't one yet. Everyone signs in before playing Java. */
function login() { if (isDirect()) { const name = require('./auth').status().name; return { signedIn: !!name, name }; } return require('./login').official(dotMinecraft()); }
async function play(id, say) { const inst = I.get(id), who = login(); if (!who.name) throw new UserError(who.signedIn ? "This account has no Minecraft: Java Edition player name yet. Open the official launcher and check that the account owns Java." : 'Sign in first, then press Play.', { code: 'login' }); const r = await (isDirect() ? direct : official)(inst, say); I.update(id, { lastPlayed: Date.now() }); return r; }
module.exports = { play, login, isDirect, closeOfficial, openOfficial, officialRunning, running, lastExit, dotMinecraft };
