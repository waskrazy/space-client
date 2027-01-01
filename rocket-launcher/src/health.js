'use strict';
// Looks after instances: finds broken mods and mends them with a way back, writes a report for asking for help, and clears half-finished downloads.
const fs = require('fs'), os = require('os'), path = require('path'), U = require('./util'), I = require('./instances'); const { UserError } = U;
const box = id => path.join(I.dir(id), 'repair-backup'), note = id => path.join(box(id), 'undo.json'), OURS = /^mods\/space-client-(icon|menu)\.jar$/;

/** Mods that can't be read, are gone, or are for another version. */
function check(id) {
  const i = I.get(id), out = [], there = I.content(id).filter(c => c.kind === 'mod'), src = r => i.files[r]?.url?.startsWith('https://') ? i.files[r] : null;
  for (const c of there) {
    if (OURS.test(c.rel) || !c.enabled) continue;
    if (I.describe(path.join(I.gameDir(id), c.rel)).error) out.push({ rel: c.rel, title: c.title, why: "The file is damaged, so the game can't read it.", fix: src(c.rel) ? 'download' : 'off' });
    else if (c.compat.status === 'wrong') out.push({ rel: c.rel, title: c.title, why: c.compat.title, fix: 'off' });
  }
  for (const [rel, m] of Object.entries(i.files)) if (rel.startsWith('mods/') && !there.some(c => c.rel === rel) && src(rel)) out.push({ rel, title: m.title || path.basename(rel), why: 'The file is gone.', fix: 'download' });
  return { problems: out, canUndo: fs.existsSync(note(id)) };
}
/** Download damaged and missing mods again, and turn off the ones that don't fit. What was there is kept, so it can be undone. */
async function repair(id, rels, say = () => { }) {
  const i = I.get(id), todo = check(id).problems.filter(p => rels.includes(p.rel)), root = I.gameDir(id), done = [], failed = []; if (!todo.length) return { done, failed };
  fs.rmSync(box(id), { recursive: true, force: true }); fs.mkdirSync(box(id), { recursive: true });
  for (const p of todo) {
    const f = U.safeJoin(root, p.rel), keep = path.join(box(id), path.basename(p.rel));
    if (p.fix === 'off') { I.toggle(id, p.rel, false); done.push({ rel: p.rel, was: 'on' }); }
    else {
      say(`Downloading ${p.title}`); const m = i.files[p.rel], had = fs.existsSync(f), fresh = path.join(box(id), 'new.jar'); fs.rmSync(fresh, { force: true });
      try { await U.download(m.url, fresh, { sha1: m.sha1 }); } catch (e) { failed.push(`${p.title}: ${e.message}`); continue; }
      if (had) fs.renameSync(f, keep); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.renameSync(fresh, f); done.push({ rel: p.rel, was: had ? 'file' : 'gone' });
    }
    U.writeJson(note(id), done);
  }
  return { done, failed };
}
function undo(id) {
  const l = U.readJson(note(id), null); if (!l) throw new UserError('There is no repair to undo.');
  for (const { rel, was } of l) { const f = U.safeJoin(I.gameDir(id), rel), keep = path.join(box(id), path.basename(rel)); if (was === 'on') { if (fs.existsSync(f + '.disabled')) I.toggle(id, rel, true); } else { fs.rmSync(f, { force: true }); if (was === 'file' && fs.existsSync(keep)) fs.renameSync(keep, f); } }
  fs.rmSync(box(id), { recursive: true, force: true }); return { undone: l.length };
}

/** Text for asking for help. Your player name and Windows user name are taken out. */
function report(id, names = []) {
  const s = U.settings.get(), l = [`Space Client ${U.VERSION}`, `System: ${os.type()} ${os.release()} ${os.arch()}`, `Processor: ${os.cpus()[0]?.model.trim() || 'unknown'}, ${os.cpus().length} threads`, `Memory: ${Math.round(os.totalmem() / 2 ** 30)} GB, ${Math.round(os.freemem() / 2 ** 30)} GB free, ${s.memory} MB for the game`, `FPS Boost: ${s.boost || 'off'}`];
  if (id) {
    const i = I.get(id), mods = I.content(id).filter(c => c.kind === 'mod'); l.push('', `Instance: Minecraft ${i.mc}, ${i.loader} ${i.loaderVersion}`, `Mods (${mods.length}):`, ...mods.map(m => `  ${m.enabled ? '' : '(off) '}${m.title} ${m.version}${m.enabled && m.compat.status === 'wrong' ? ' - ' + m.compat.title : ''}`));
    let t = ''; try { t = fs.readFileSync(path.join(I.gameDir(id), 'logs', 'latest.log'), 'utf8'); } catch { /* not started yet */ }
    const bad = t.split(/\r?\n/).filter(x => /\/(ERROR|FATAL)\]/.test(x)); if (bad.length) l.push('', `Last errors in the game's log (${bad.length}):`, ...bad.slice(-15).map(x => '  ' + x.slice(0, 240)));
  }
  let t = l.join('\n'); const user = os.userInfo().username; for (const x of [os.homedir(), os.homedir().replace(/\\/g, '/'), ...names, user]) if (x && x.length > 2) t = t.split(x).join(x === user || names.includes(x) ? '(name)' : '(home)'); return t.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '(email)');
}
/** Half-finished downloads that are older than an hour. */
function tidy(age = 3600e3) {
  let n = 0, size = 0; const old = Date.now() - age;
  (function walk(d, deep) { let l; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of l) { const f = path.join(d, e.name); if (e.isDirectory()) { if (deep < 9 && e.name !== 'saves') walk(f, deep + 1); } else if (/\.[0-9a-f]{8}\.part$/.test(e.name)) { const s = fs.statSync(f); if (s.mtimeMs <= old) { fs.rmSync(f, { force: true }); n++; size += s.size; } } } })(U.dirs.home, 0);
  return { files: n, mb: Math.round(size / 2 ** 20) };
}
/** Back to how the app came. Keys, the edition and your instances stay. */
function reset() { const s = U.settings.get(), keep = Object.fromEntries(['curseKey', 'clientId', 'edition', 'seenRelease', 'current', 'lang'].map(k => [k, s[k]])); return U.settings.set({ ...U.DEFAULTS, ...keep }); }
const advice = () => { const gb = os.totalmem() / 2 ** 30; return { ram: Math.round(gb), memory: gb < 7 ? 2048 : gb < 14 ? 3072 : gb < 28 ? 4096 : gb < 56 ? 6144 : 8192 }; };
module.exports = { check, repair, undo, report, tidy, reset, advice };