'use strict';
// Started from the desktop icon there is no window to print to, so everything goes to a log file instead.
if (process.env.SPACE_CLIENT_LOG) {
  const fs = require('fs'), log = process.env.SPACE_CLIENT_LOG; delete process.env.SPACE_CLIENT_LOG;
  const put = t => { try { fs.appendFileSync(log, t); } catch { /* the app matters more than its log */ } };
  for (const o of [process.stdout, process.stderr]) o.write = (t, enc, done) => { put(t); const f = typeof enc === 'function' ? enc : done; if (f) process.nextTick(f); return true; };
  process.on('uncaughtExceptionMonitor', e => put(`${e?.stack || e}\n`));
}
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawn } = require('child_process');
const U = require('./util'); const { dirs, UserError, plat, settings, readJson, writeJson } = U;
const I = require('./instances'), M = require('./mojang'), L = require('./loaders'), R = require('./modrinth'), C = require('./compat'), Cr = require('./creator'), A = require('./auth'), P = require('./launch'), B = require('./bedrock'), CF = require('./curseforge'), Im = require('./importers'), Sk = require('./skins'), Bg = require('./background'), Sv = require('./servers'), Sh = require('./shots'), Em = require('./emotes'), Hl = require('./health'), Bd = require('./badge'), Sc = require('./shortcut'), Bo = require('./boost'); const { Zip } = require('./zip');
const TOKEN = crypto.randomBytes(24).toString('hex'), UI = path.join(__dirname, '..', 'ui'), LOCK = path.join(dirs.home, 'running.json');

const tasks = new Map(); let tid = 0;
function task(title, fn, ref) {
  const t = { id: ++tid, title, ref, step: 'Starting', done: 0, total: 0, state: 'running' }; tasks.set(t.id, t);
  const say = (s, a = 0, b = 0) => { t.step = s; t.done = a; t.total = b; };
  Promise.resolve().then(() => fn(say)).then(r => { t.state = 'done'; t.result = r ?? null; }, e => { t.state = 'error'; t.error = e.user ? e.message : `Something went wrong: ${e.message}`; t.code = e.code; t.url = e.url; if (e.code === 'mismatch') t.mismatch = { title: e.title, supports: e.supports, mc: e.mc, loader: e.loader }; if (!e.user) console.error(e); }).finally(() => { t.ended = Date.now(); });
  for (const [k, x] of tasks) if (x.ended && Date.now() - x.ended > 600e3) tasks.delete(k);
  return { task: t.id };
}
const busy = new Set(); // one change at a time per instance
const lock = (id, title, fn) => { I.get(id); if (busy.has(id)) throw new UserError('This instance is busy. Wait for the current job to finish.'); busy.add(id); return task(title, async s => { try { return await fn(s); } finally { busy.delete(id); } }, id); };
const free = id => { if (busy.has(id)) throw new UserError('This instance is busy. Wait for the current job to finish.'); };

function openPath(p) { if (process.env.ROCKET_NO_OPEN) return; const c = plat === 'windows' ? 'explorer.exe' : plat === 'osx' ? 'open' : 'xdg-open'; const x = spawn(c, [p], { detached: true, stdio: 'ignore' }); x.on('error', () => { }); x.unref(); }
const uploads = new Map();
async function analyse(up, instId) {
  const z = Zip.open(up.path), info = C.inspect(z, up.name), out = { token: up.token, file: up.name, kind: info.kind, name: info.name, version: info.version, madeFor: info.madeFor };
  if (info.format === 'curseforge' && !settings.get().curseKey) throw new UserError(`"${info.name}" is a CurseForge modpack, so it needs a free CurseForge key. Add yours in Settings, then try again.`, { code: 'no-key' });
  if (info.kind === 'datapack') throw new UserError('This is a data pack. Put it in the "datapacks" folder of the world you want to use it in.');
  const inst = instId && I.get(instId);
  if (info.kind === 'modpack') { const t = info.targets[0]; return { ...out, target: t, compat: inst && (t.mc !== inst.mc || t.loader !== inst.loader) ? { status: 'wrong', problem: 'version', title: 'Made for a different version', detail: `This modpack is for Minecraft ${t.mc} with ${C.LOADER[t.loader]}. Your open instance is ${inst.mc} with ${C.LOADER[inst.loader]}. Space Client will give the pack its own instance, so yours stays as it is.`, madeFor: t.mc } : { status: 'ok' } }; }
  if (!inst) throw new UserError('Make an instance first, then add this file to it.');
  let v = null; try { up.sha1 = up.sha1 || await U.hashFile(up.path); v = (await R.byHash([up.sha1]))[up.sha1] || null; } catch { out.offline = true; }
  if (v) { const f = v.files.find(x => x.hashes.sha1 === up.sha1) || R.primary(v); let p = null; try { p = await R.project(v.project_id); } catch { } up.meta = R.metaOf(v, f, p); out.name = p?.title || out.name; }
  const compat = C.check({ ...info, name: out.name }, inst, up.meta); let fix = null;
  if (compat.status !== 'ok' && up.meta && !(info.kind === 'mod' && inst.loader === 'vanilla')) try { const m = await R.match(up.meta.projectId, inst, info.kind); if (m && m.id !== up.meta.versionId) fix = { projectId: up.meta.projectId, versionId: m.id, version: m.version_number }; } catch { }
  up.kind = info.kind; return { ...out, compat, fix, inst: { mc: inst.mc, loader: inst.loader } };
}

const wanted = process.argv.indexOf('--play') > 0 ? process.argv[process.argv.indexOf('--play') + 1] : '', extra = /^[a-z0-9_-]+$/.test(wanted || '') ? `/play/${wanted}` : ''; // a desktop shortcut asked for one instance
const pub = () => { const { curseKey, ...s } = settings.get(); return { ...s, hasCurseKey: !!curseKey, direct: P.isDirect(), hasAppId: !!require('./app-id') }; };
const learnNew = mc => { if (C.isRelease(mc) && C.formatOf(mc) == null) M.clientJar(mc).catch(() => { }); }; // a brand new version: read its pack number from the game
const latest = async () => { try { return (await M.manifest()).latest.release; } catch { return ''; } };
/** An instance picture: a small PNG made by the window, or one of the built-in patterns. */
function picture(v) {
  if (v === '' || /^pix:[a-z0-9]{1,12}$/.test(v)) return v; const m = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(v)), b = m && Buffer.from(m[1], 'base64');
  if (!b || b.length > 200e3 || b.toString('latin1', 0, 8) !== '\x89PNG\r\n\x1a\n') throw new UserError("That picture can't be used. Try a different one."); return v;
}
const str = (v, n = 200) => typeof v === 'string' ? v.slice(0, n) : '';
const api = {
  'GET /state': () => ({ version: U.VERSION, instances: I.list().map(i => ({ ...i, minutes: I.minutes(i.id), files: undefined, sodiumWas: undefined, leanWas: undefined, gameProfile: Bo.profile(i), have: [...new Set(Object.values(i.files || {}).map(m => m.projectId).filter(Boolean))], running: P.running.has(i.id), lastExit: P.lastExit[i.id] || null })), tasks: [...tasks.values()], settings: pub(), account: A.status(), login: P.login(), orbs: Em.purse().orbs, advice: Hl.advice(), canShortcut: Sc.can(), kits: Object.entries(R.KITS).map(([id, k]) => ({ id, ...k })), dataDir: dirs.home }),
  'GET /tick': () => ({ tasks: [...tasks.values()], running: [...P.running.keys()], exits: P.lastExit, account: A.status(), login: P.login() }),
  'GET /versions': async () => { const m = await M.manifest(); return { latest: m.latest, versions: m.versions.map(v => ({ id: v.id, type: v.type })) }; },
  'GET /loaders': q => L.available(str(q.mc, 60)),
  'POST /instances': async (q, b) => { const mc = str(b.mc, 60), loader = str(b.loader) || 'vanilla'; if (!(await M.manifest()).versions.some(v => v.id === mc)) throw new UserError('Pick a Minecraft version from the list.'); const lv = await L.pick(loader, mc, str(b.loaderVersion, 60)); learnNew(mc); return I.create({ name: str(b.name), mc, loader, loaderVersion: lv }); },
  'POST /instances/update': (q, b) => { free(b.id); const p = {}; if ('name' in b) p.name = str(b.name); if ('memory' in b) { const m = Number(b.memory); if (!(m === 0 || (m >= 512 && m <= 65536))) throw new UserError('Memory must be between 512 and 65536 MB.'); p.memory = Math.round(m); } if ('javaArgs' in b) p.javaArgs = str(b.javaArgs, 1000); if ('icon' in b) p.icon = picture(b.icon); return I.update(b.id, p); },
  'POST /instances/delete': (q, b) => { free(b.id); if (P.running.has(b.id)) throw new UserError('Close the game first.'); I.remove(b.id); return {}; },
  'POST /instances/open': (q, b) => { I.get(b.id); openPath(b.log ? path.join(I.dir(b.id), 'rocket-game.log') : I.gameDir(b.id)); return {}; },
  'POST /instances/copy': (q, b) => lock(b.id, 'Copying the instance', s => I.duplicate(b.id, str(b.name, 60), s)),
  'POST /updates': (q, b) => lock(b.id, 'Looking for updates', () => R.updates(b.id)),
  'POST /updates/apply': (q, b) => lock(b.id, 'Updating', s => R.applyUpdates(b.id, s)),
  'POST /instances/export': (q, b) => lock(b.id, 'Exporting modpack', async s => { s('Matching files on Modrinth'); await R.identify(b.id).catch(() => { }); const r = I.exportPack(b.id, { version: str(b.version, 30) || '1.0.0', summary: str(b.summary) }); openPath(dirs.exports); return r; }),
  'POST /play': (q, b) => lock(b.id, 'Getting the game ready', async s => { if (I.applyOff(b.id).length) throw new UserError('Close Minecraft first, so the mods you turned off in the game can be switched off. Then press Play again.'); if (P.login().name) await Bd.ready(b.id, () => R.install(b.id, 'mod', 'fabric-api', { say: s }), () => Sv.list('liked')).catch(e => console.error(e)); await Bo.ready(b.id, () => R.kit(b.id, 'speed', s)).catch(e => console.error(e)); return { ...await P.play(b.id, s), orbs: Em.played() }; }),
  'POST /shortcut': (q, b) => Sc.make(I.get(b.id)),
  'GET /content': q => { I.applyOff(q.id); return I.content(q.id); },
  'POST /content/identify': (q, b) => lock(b.id, 'Recognising files', () => R.identify(b.id)),
  'POST /content/toggle': (q, b) => { free(b.id); I.toggle(b.id, str(b.rel, 400), !!b.on); return {}; },
  'POST /content/delete': (q, b) => { free(b.id); I.drop(b.id, str(b.rel, 400)); return {}; },
  'POST /content/fix': (q, b) => lock(b.id, 'Finding the right version', s => { const m = I.get(b.id).files[b.rel]; if (!m?.projectId) throw new UserError("This file isn't on Modrinth, so Space Client can't look for another version."); return R.install(b.id, Object.keys(I.FOLDER).find(k => I.FOLDER[k] === b.rel.split('/')[0]), m.projectId, { say: s, replace: b.rel }); }),
  'GET /search': q => R.search({ kind: q.kind, q: str(q.q), all: q.all === '1', sort: str(q.sort) || 'relevance', offset: q.offset, source: q.source, inst: q.id ? I.get(q.id) : null }),
  'GET /supports': q => R.supports(str(q.pid), q.kind),
  'POST /install': (q, b) => b.kind === 'modpack' ? task('Installing modpack', s => R.installPackById(str(b.pid), null, s)) : lock(b.id, 'Installing', s => R.install(b.id, b.kind, str(b.pid), { say: s })),
  'GET /fps': q => Bo.fps(str(q.id, 80)), 'POST /fps/far': (q, b) => { free(b.id); return Bo.far(b.id, Number(b.n)); }, 'POST /fps/lean': (q, b) => { free(b.id); return lock(b.id, 'Changing mods', s => Bo.lean(b.id, !!b.on, () => R.kit(b.id, 'speed', s))); },
  'POST /instances/light': (q, b) => lock(b.id, 'Making an FPS instance', s => Bo.light(b.id, id => R.kit(id, 'speed', s))),
  'POST /kit': (q, b) => lock(b.id, 'Installing bundle', s => R.kit(b.id, b.kit, s)),
  'POST /move/plan': (q, b) => lock(b.id, 'Checking your files', async s => { const mc = str(b.mc, 60); if (C.isRelease(mc) && C.formatOf(mc) == null) { s('Reading the new version'); await M.clientJar(mc).catch(() => { }); } s('Checking every file against the new version'); return R.planMove(b.id, { mc: str(b.mc, 60), loader: str(b.loader), loaderVersion: str(b.loaderVersion, 60) }); }),
  'POST /move/apply': (q, b) => lock(b.id, 'Changing version', s => R.applyMove(b.id, { mc: str(b.mc, 60), loader: str(b.loader), loaderVersion: str(b.loaderVersion, 60) }, s)),
  'POST /reinstall': (q, b) => { const i = I.get(b.id); for (const r of [dirs.meta, P.dotMinecraft()]) { fs.rmSync(path.join(r, 'versions', `.rocket-${i.loader}-${i.mc}-${i.loaderVersion}.json`), { force: true }); if (r === dirs.meta && i.loader !== 'vanilla') for (const l of ['fabric', 'quilt']) fs.rmSync(path.join(r, 'versions', `${l}-loader-${i.loaderVersion}-${i.mc}`), { recursive: true, force: true }); } return {}; },
  'POST /import/check': (q, b) => { const u = uploads.get(b.token); if (!u) throw new UserError('Add the file again.'); return analyse(u, b.id || null); },
  'POST /import/commit': (q, b) => {
    const u = uploads.get(b.token); if (!u) throw new UserError('Add the file again.'); const end = () => { uploads.delete(b.token); fs.rmSync(u.path, { force: true }); };
    if (b.action === 'cancel') { end(); return {}; }
    if (b.action === 'pack') return task('Installing modpack', async s => { try { return await R.installPack(Zip.open(u.path), { say: s }); } finally { end(); } });
    if (b.action === 'match') return lock(b.id, 'Installing the matching version', async s => { try { return await R.install(b.id, u.kind, u.meta.projectId, { say: s }); } finally { end(); } });
    free(b.id); try { return { rel: I.add(b.id, u.kind, u.name, fs.readFileSync(u.path), u.meta) }; } finally { end(); }
  },
  'GET /bedrock': async q => { const i = await B.info(q.fresh === '1'); return { ...i, version: B.show(i.version), packs: B.installed(i.version) }; },
  'POST /bedrock/play': async () => { await B.play(); return {}; },
  'POST /bedrock/join': async (q, b) => ({ link: await B.join(str(b.host), str(b.port, 6)) }),
  'POST /bedrock/open': () => { const r = B.root(); if (!r) throw new UserError('Open Minecraft Bedrock once so it creates its folders.'); openPath(r); return {}; },
  'POST /bedrock/remove': (q, b) => { B.remove(str(b.kind), str(b.folder, 300)); return {}; },
  'POST /bedrock/check': async (q, b) => { const u = uploads.get(b.token); if (!u) throw new UserError('Add the file again.'); if (/\.mcworld$/i.test(u.name)) return { world: true, name: u.name }; const i = await B.info(); return { version: B.show(i.version), packs: B.open(u.path).map(({ zip, at, ...p }) => B.check(p, i.version)) }; },
  'POST /bedrock/add': async (q, b) => {
    const u = uploads.get(b.token); if (!u) throw new UserError('Add the file again.');
    try { if (b.action === 'cancel') return {}; if (/\.mcworld$/i.test(u.name)) { await B.world(u.path, u.name); return { world: true }; } return { added: B.add(B.open(u.path)) }; }
    finally { uploads.delete(b.token); fs.rmSync(u.path, { force: true }); }
  },
  'GET /bedrock/sections': () => CF.bedrockSections(),
  'GET /bedrock/search': q => CF.bedrockSearch({ section: q.section, q: str(q.q), offset: q.offset, sort: str(q.sort) }),
  'POST /bedrock/fetch': (q, b) => task('Downloading', async s => {
    if (!CF.is(b.pid)) throw new UserError('Unknown pack.'); const p = await CF.project(b.pid), v = (await CF.versions(b.pid))[0]; if (!v) throw new UserError('This has no files.');
    s(p.title); const f = v.files[0], t = crypto.randomBytes(12).toString('hex'), to = path.join(dirs.tmp, t); await U.download(CF.url(f, p), to, { sha1: f.hashes.sha1 });
    let name = U.safeName(f.filename); try { if (Zip.open(to).has('level.dat')) name = name.replace(/\.[^.]+$/, '') + '.mcworld'; } catch { } uploads.set(t, { token: t, path: to, name }); return { token: t };
  }),
  'GET /imports': async () => Im.list(await latest()),
  'POST /imports': (q, b) => task('Importing', async s => { const v = await latest(), i = await Im.copy(str(b.key, 2000), v, s); try { if (i.loader !== 'vanilla' && !i.loaderVersion) I.update(i.id, { loaderVersion: await L.pick(i.loader, i.mc) }); } catch { } learnNew(i.mc); s('Recognising files'); await R.identify(i.id).catch(() => { }); return I.get(i.id); }),
  'GET /news': async () => { const r = await latest(), seen = settings.get().seenRelease; if (r && !seen) settings.set({ seenRelease: r }); return { release: r && seen && r !== seen ? r : null }; },
  'POST /news/seen': async () => { const r = await latest(); if (r) settings.set({ seenRelease: r }); return {}; },
  'POST /settings': (q, b) => { const p = {}; if (['official', 'direct'].includes(b.playMode)) { p.playMode = b.playMode; if (require('./app-id')) p.instant = b.playMode === 'direct'; } for (const [k, lo, hi] of [['memory', 512, 65536], ['width', 320, 7680], ['height', 240, 4320]]) if (k in b) { const n = Number(b[k]); if (!(n >= lo && n <= hi)) throw new UserError(`${k[0].toUpperCase() + k.slice(1)} must be between ${lo} and ${hi}.`); p[k] = Math.round(n); } if ('javaPath' in b) p.javaPath = str(b.javaPath, 500).trim(); if ('clientId' in b) { p.clientId = str(b.clientId, 60).trim(); if (p.clientId && !/^[0-9a-f-]{36}$/i.test(p.clientId)) throw new UserError('A Microsoft app ID looks like 00000000-0000-0000-0000-000000000000.'); } if (typeof b.curseKey === 'string') { p.curseKey = b.curseKey.trim().slice(0, 300); if (/[^\x21-\x7e]/.test(p.curseKey)) throw new UserError('That CurseForge key has characters a key never has. Copy it again.'); } if (['java', 'bedrock'].includes(b.edition)) p.edition = b.edition; if (typeof b.lang === 'string' && /^([a-z]{2})?$/.test(b.lang)) p.lang = b.lang; if (['moon', 'mars', 'ice', 'lava', 'alien'].includes(b.world)) p.world = b.world; if (['', 'on', 'off'].includes(b.motion)) p.motion = b.motion; if (Bo.LEVELS.includes(b.boost)) p.boost = b.boost; if (typeof b.sized === 'boolean') p.sized = b.sized; if (['', 'on', 'off'].includes(b.fullscreen)) p.fullscreen = b.fullscreen; if ([0, 2, 4, 8].includes(b.downloads)) p.downloads = b.downloads; if ('current' in b) p.current = I.get(str(b.current, 80)).id; settings.set(p); if (typeof b.nameIcon === 'boolean') Bd.set(b.nameIcon); return pub(); },
  'POST /game-profile': (q, b) => { free(b.id); return Bo.setProfile(b.id, Number(b.n)); },
  'GET /background': () => ({ photo: Bg.photo() }), 'POST /background': (q, b) => Bg.set(b),
  'POST /launcher/close': async () => { await P.closeOfficial(); return {}; },
  'GET /servers': async q => ({ list: await Sv.list(str(q.sort)) }),
  'POST /servers/add': (q, b) => { free(b.id); return Sv.add(b.id, str(b.name), str(b.address)); },
  'POST /servers/pack': (q, b) => task('Installing modpack', async s => { const l = await Sv.list(b.sort), x = l.find(v => v.id === b.server); if (!x?.pack) throw new UserError("This server's modpack isn't available."); const r = await R.installPackById(x.pack.id, x.pack.version, s); Sv.add(r.id, x.name, x.address); return r; }),
  'GET /shots': () => ({ list: Sh.list() }),
  'POST /shots/open': (q, b) => { openPath(Sh.folder(str(b.from, 80))); return {}; },
  'GET /emotes': () => Em.state(), 'POST /emotes/buy': (q, b) => Em.buy(str(b.emote, 40)), 'POST /looks/wear': (q, b) => Em.wear(str(b.kind, 20), str(b.id, 40)),
  'GET /health': q => Hl.check(str(q.id, 80)), 'POST /health/repair': (q, b) => lock(b.id, 'Repairing mods', s => Hl.repair(b.id, Array.isArray(b.rels) ? b.rels.map(String) : [], s)), 'POST /health/undo': (q, b) => { free(b.id); return Hl.undo(b.id); }, 'GET /health/report': q => ({ text: Hl.report(q.id ? str(q.id, 80) : '', [P.login().name].filter(Boolean)) }), 'POST /health/tidy': () => Hl.tidy(), 'POST /health/reset': () => { Hl.reset(); Bd.set(true); return pub(); },
  'POST /emotes/put': (q, b) => { free(b.id); return Em.put(b.id); },
  'GET /skins': () => Sk.list(),
  'GET /skins/worn': async () => { const n = P.login().name; if (!n) return {}; const { buf, ...w } = await Sk.worn(n); return { ...w, png: buf ? Sk.url(buf) : null }; },
  'POST /skins': (q, b) => Sk.add({ name: str(b.name), png: str(b.png, 400e3), variant: b.variant }),
  'POST /skins/copy': (q, b) => Sk.copyFrom(str(b.name, 40)),
  'POST /skins/update': (q, b) => Sk.update(b.id, b),
  'POST /skins/delete': (q, b) => { Sk.remove(b.id); return {}; },
  'POST /skins/wear': async (q, b) => { const r = await Sk.wear(b.id, P.isDirect()); if (!r.done) openPath(dirs.exports); return r; },
  'POST /login/open': () => { P.openOfficial(); return {}; },
  'POST /account/begin': () => A.begin(), 'POST /account/signout': () => { A.signOut(); return {}; },
  'GET /creations': () => Cr.list(),
  'POST /creations': async (q, b) => Cr.create(b.kind === 'mod' ? 'mod' : 'pack', { name: str(b.name), mc: str(b.mc, 60), description: str(b.description) }),
  'GET /creation': q => Cr.load(q.kind, q.cid),
  'POST /creation/delete': (q, b) => { Cr.remove(b.kind, b.cid); return {}; },
  'POST /creation/save': (q, b) => Cr.saveMod(b.cid, b),
  'POST /creation/export': (q, b) => task('Exporting', async () => { const r = await Cr.exportFile(b.kind, b.cid); openPath(dirs.exports); return r; }),
  'POST /creation/install': (q, b) => lock(b.id, 'Adding your creation', async s => {
    s('Building'); const x = await Cr.build(b.kind, b.cid), inst = I.get(b.id), info = C.inspect(new Zip(x.buf), x.name), c = C.check(info, inst);
    if (c.status === 'wrong' && !b.force) throw new UserError(`${c.title}. ${c.detail}`, { code: 'creation-mismatch' });
    if (x.kind === 'mod' && !I.content(b.id).some(m => m.modId === 'fabric-api')) { s('Adding Fabric API, which your mod needs'); await R.install(b.id, 'mod', 'fabric-api', { say: s }); }
    return { rel: I.add(b.id, x.kind, x.name, x.buf) };
  }),
  'POST /textures': (q, b) => task('Reading textures from the game', async s => { s('Downloading the game files if needed'); return Cr.textures(b.cid); }),
  'POST /texture': (q, b) => { Cr.putTexture(b.cid, str(b.t), b.png ? Buffer.from(b.png, 'base64') : null); return {}; },
  'POST /convert': (q, b) => task('Converting pack', async s => { s('Comparing textures between versions'); return Cr.convertPack(b.cid, str(b.mc, 60)); }),
  'POST /items': (q, b) => task('Reading the item list', async s => { s('Downloading the game files if needed'); return Cr.items(str(b.mc, 60)); }),
  'POST /opening': () => { guest = true; closed(); return {}; }, // another start is opening a window for this one
  'POST /quit': () => { setTimeout(quit, 100); return {}; },
};
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://cdn.modrinth.com https://media.forgecdn.net; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
let port, lastSeen = Date.now();
const body = (req, max) => new Promise((ok, no) => { const c = []; let n = 0; req.on('data', d => { n += d.length; if (n > max) { no(new UserError('That is too large.')); req.destroy(); } else c.push(d); }); req.on('end', () => ok(Buffer.concat(c))); req.on('error', no); });

const server = http.createServer(async (req, res) => {
  const send = (s, v, type = 'application/json') => { res.writeHead(s, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': CSP, 'Referrer-Policy': 'no-referrer' }); res.end(type === 'application/json' ? JSON.stringify(v) : v); };
  try {
    if (![`127.0.0.1:${port}`, `localhost:${port}`].includes(req.headers.host)) return send(403, { error: 'Forbidden' });
    const u = new URL(req.url, 'http://x'), q = Object.fromEntries(u.searchParams);
    if (!u.pathname.startsWith('/api/')) { const n = u.pathname === '/' ? 'index.html' : path.basename(u.pathname), f = path.join(UI, n); if (req.method !== 'GET' || !fs.existsSync(f)) return send(404, { error: 'Not found' }); return send(200, fs.readFileSync(f), MIME[path.extname(n)] || 'application/octet-stream'); }
    const given = Buffer.from(String(req.headers['x-rocket'] || '')), want = Buffer.from(TOKEN); if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) return send(403, { error: 'This window is out of date. Close it and start Space Client again.' });
    lastSeen = Date.now(); const key = `${req.method} ${u.pathname.slice(4)}`;
    if (key === 'GET /texture') return send(200, await Cr.texture(q.cid, str(q.t), q.original === '1'), 'image/png');
    if (key === 'GET /shot') return send(200, Sh.image(str(q.from, 80), str(q.file, 260)), 'image/png');
    if (key === 'POST /upload') { const t = crypto.randomBytes(12).toString('hex'), f = path.join(dirs.tmp, t); const name = U.safeName(path.basename(str(q.name).replace(/\\/g, '/'))); await require('stream/promises').pipeline(req, fs.createWriteStream(f)); uploads.set(t, { token: t, path: f, name }); return send(200, { token: t }); }
    const h = api[key]; if (!h) return send(404, { error: 'Not found' });
    let b = {}; if (req.method === 'POST') { const raw = await body(req, 16e6); b = raw.length ? JSON.parse(raw) : {}; }
    send(200, await h(q, b) ?? {});
  } catch (e) { if (!e.user) console.error(e); if (!res.headersSent) send(e.user ? 400 : 500, { error: e.user ? e.message : 'Something went wrong. Try again, or restart Space Client.', code: e.code }); }
});

// The window belongs to a browser process. When it is gone and nothing talks to us any more, the app ends.
const GONE = Number(process.env.ROCKET_GONE_MS) || 100e3, windows = new Set(); let guest = false; // a hidden window only calls once a minute
async function closed(quick) {
  await U.sleep(4000); const limit = () => quick || guest ? GONE : 3500;
  for (;;) { if (windows.size) return; const quiet = Date.now() - lastSeen; if (quiet >= limit() && ![...tasks.values()].some(x => x.state === 'running')) return quit(); if (quiet < 3500) quick = true; await U.sleep(1000); }
}
/** Gives the window its own name, icon and start command, so it can be pinned to the taskbar. */
function nameWindow() {
  if (plat !== 'windows') return; const top = path.join(__dirname, '..');
  const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'window.ps1')], { stdio: 'ignore', windowsHide: true, env: { ...process.env, SC_WINDOW: path.join(dirs.home, 'window'), SC_START: path.join(top, 'Start Space Client.bat'), SC_ICON: path.join(top, 'ui', 'icon.ico') } });
  p.on('error', () => { }); p.unref();
}
function openWindow(url, own = true) {
  if (process.env.ROCKET_NO_OPEN) { console.log(url); return; }
  const pf = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean);
  const c = plat === 'windows' ? pf.flatMap(p => [path.join(p, 'Microsoft/Edge/Application/msedge.exe'), path.join(p, 'Google/Chrome/Application/chrome.exe')]) : plat === 'osx' ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'] : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/microsoft-edge'];
  const exe = c.find(f => fs.existsSync(f));
  if (!exe) { const o = plat === 'windows' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : [plat === 'osx' ? 'open' : 'xdg-open', [url]]; const p = spawn(...o, { stdio: 'ignore' }); p.on('error', () => console.log('Open this address in your browser: ' + url)); return; }
  const t = Date.now(), p = spawn(exe, [`--app=${url}`, `--user-data-dir=${path.join(dirs.home, 'window')}`, '--no-first-run', '--no-default-browser-check', '--window-size=1280,820'], { stdio: 'ignore', detached: !own }); nameWindow(); // Windows closes a window together with the program that opened it, unless it is detached
  if (!own) { p.on('error', () => { }); p.unref(); return; } windows.add(p);
  p.on('error', () => { windows.delete(p); console.log('Open this address in your browser: ' + url); });
  p.on('exit', () => { windows.delete(p); closed(Date.now() - t < 8000); });
}
function quit() { const l = readJson(LOCK, null); if (l?.pid === process.pid) fs.rmSync(LOCK, { force: true }); process.exit(0); }
async function main() {
  const l = readJson(LOCK, null);
  if (l) try { const r = await fetch(`http://127.0.0.1:${l.port}/api/tick`, { headers: { 'X-Rocket': l.token }, signal: AbortSignal.timeout(1500) }); if (r.ok) { await fetch(`http://127.0.0.1:${l.port}/api/opening`, { method: 'POST', headers: { 'X-Rocket': l.token }, signal: AbortSignal.timeout(1500) }).catch(() => { }); openWindow(`http://127.0.0.1:${l.port}/#${l.token}${extra}`, false); setTimeout(() => process.exit(0), 1500); return; } } catch { }
  for (const f of fs.readdirSync(dirs.tmp)) fs.rmSync(path.join(dirs.tmp, f), { recursive: true, force: true });
  await new Promise(r => server.listen(Number(process.env.ROCKET_PORT) || 0, '127.0.0.1', r)); port = server.address().port;
  writeJson(LOCK, { pid: process.pid, port, token: TOKEN }, 0o600);
  console.log('Space Client is running. Close the Space Client window to quit.'); openWindow(`http://127.0.0.1:${port}/#${TOKEN}${extra}`);
  setInterval(() => { if (Date.now() - lastSeen > 15 * 60e3 && ![...tasks.values()].some(t => t.state === 'running')) quit(); }, 60e3).unref();
}
process.on('SIGINT', quit); process.on('SIGTERM', quit);
/** On Windows the app carries on without the black window it was started from. If that fails, it runs here, where you can read why. */
function start() {
  if (plat !== 'windows' || process.env.SC_BACK || process.env.ROCKET_NO_OPEN) return main();
  const file = path.join(dirs.home, 'space-client.log'); let log; try { if (fs.existsSync(file) && fs.statSync(file).size > 1e6) fs.rmSync(file); log = fs.openSync(file, 'a'); } catch { log = 'ignore'; }
  const p = spawn(process.execPath, [__filename, ...process.argv.slice(2)], { detached: true, windowsHide: true, stdio: ['ignore', log, log], env: { ...process.env, SC_BACK: '1' } }), t = Date.now();
  p.on('error', () => main()); p.on('exit', code => code ? main() : process.exit(0));
  const look = setInterval(() => { if (p.exitCode) return clearInterval(look); if (readJson(LOCK, null)?.pid === p.pid || Date.now() - t > 20e3) process.exit(0); }, 200);
}
if (require.main === module) start(); else module.exports = { main, server, TOKEN, api };
