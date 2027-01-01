'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { Readable } = require('stream');
const { pipeline } = require('stream/promises');

const VERSION = '1.12.0';
const UA = `space-client/${VERSION} (personal launcher)`;
const plat = process.platform === 'win32' ? 'windows' : process.platform === 'darwin' ? 'osx' : 'linux';

const base = plat === 'windows' ? process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming')
  : plat === 'osx' ? path.join(os.homedir(), 'Library', 'Application Support')
  : process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share');
// The app used to be called Rocket Launcher. Players who have that folder keep it, so their profiles and worlds stay put.
const [newHome, oldHome] = (plat === 'linux' ? ['space-client', 'rocket-launcher'] : ['SpaceClient', 'RocketLauncher']).map(d => path.join(base, d));
const HOME = process.env.ROCKET_HOME || (!fs.existsSync(newHome) && fs.existsSync(path.join(oldHome, 'instances')) ? oldHome : newHome);
const dirs = {
  home: HOME, instances: path.join(HOME, 'instances'), meta: path.join(HOME, 'meta'),
  runtime: path.join(HOME, 'runtime'), creations: path.join(HOME, 'creations'),
  tmp: path.join(HOME, 'tmp'), exports: path.join(HOME, 'exports'),
};
for (const d of Object.values(dirs)) fs.mkdirSync(d, { recursive: true });

/** An error whose message is written for the player. */
class UserError extends Error { constructor(m, extra) { super(m); this.user = true; Object.assign(this, extra); } }

const readJson = (f, dflt) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (dflt !== undefined) return dflt; throw e; } };
function writeJson(f, v, mode) {
  fs.mkdirSync(path.dirname(f), { recursive: true });
  const t = `${f}.${process.pid}.tmp`;
  fs.writeFileSync(t, JSON.stringify(v, null, 2), mode ? { mode } : undefined);
  fs.renameSync(t, f);
}
/** Join untrusted relative path onto root; throws if it would escape. */
function safeJoin(root, rel) {
  const r = String(rel).replace(/\\/g, '/');
  if (!r || r.includes('\0') || r.startsWith('/') || /(^|\/)\.\.(\/|$)/.test(r) || r.includes(':')) throw new UserError(`Refused unsafe file path "${r}".`);
  const out = path.resolve(root, r);
  if (!out.startsWith(path.resolve(root) + path.sep)) throw new UserError(`Refused unsafe file path "${r}".`);
  return out;
}
const safeName = s => (String(s).replace(/[^\p{L}\p{N}._ ()+\-\[\]!']/gu, '_').replace(/^[. ]+|[. ]+$/g, '').slice(0, 140)) || 'file';
const slug = s => (String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40)) || 'untitled';
const hash = (buf, a = 'sha1') => crypto.createHash(a).update(buf).digest('hex');
async function hashFile(f, a = 'sha1') { const h = crypto.createHash(a); await pipeline(fs.createReadStream(f), h); return h.digest('hex'); }
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function request(url, opts = {}) {
  const host = new URL(url).host;
  let last;
  for (let i = 0; i < 4; i++) {
    let r;
    try {
      r = await fetch(url, { ...opts, headers: { 'User-Agent': UA, ...(opts.headers || {}) }, signal: AbortSignal.timeout(opts.timeout || 60000) });
    } catch (e) { last = new UserError(`Couldn't reach ${host}. Check your internet connection and try again.`); await sleep(300 * (i + 1)); continue; }
    if (r.status === 429 || r.status >= 500) {
      last = new UserError(`${host} is busy (error ${r.status}). Try again in a minute.`, { status: r.status });
      await sleep(Math.min(15000, (Number(r.headers.get('x-ratelimit-reset') || r.headers.get('retry-after')) || i + 1) * 1000)); continue;
    }
    return r;
  }
  throw last;
}
async function getJson(url, opts) {
  const r = await request(url, opts);
  if (!r.ok) throw new UserError(`${new URL(url).host} answered with error ${r.status}.`, { status: r.status });
  return r.json();
}
const memo = new Map();
async function cachedJson(url, ms = 10 * 60e3) {
  const c = memo.get(url);
  if (c && Date.now() - c.t < ms) return c.v;
  const v = await getJson(url); memo.set(url, { t: Date.now(), v }); return v;
}
/** Download to dest, checking hashes. Skips files already present and correct. */
async function download(url, dest, { sha1, sha512, size, timeout = 15 * 60e3 } = {}) {
  if (fs.existsSync(dest)) {
    if (sha1 ? await hashFile(dest) === sha1 : sha512 ? await hashFile(dest, 'sha512') === sha512 : size ? fs.statSync(dest).size === size : fs.statSync(dest).size > 0) return dest;
  }
  if (!/^https:/.test(url)) url = url.replace(/^http:/, 'https:');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  let err;
  for (let i = 0; i < 3; i++) {
    const tmp = `${dest}.${crypto.randomBytes(4).toString('hex')}.part`;
    try {
      const r = await request(url, { timeout });
      if (!r.ok) throw new UserError(`Download failed (${r.status}): ${path.basename(dest)}`, { status: r.status });
      await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(tmp));
      if (sha1 && await hashFile(tmp) !== sha1) throw new UserError(`${path.basename(dest)} arrived damaged (checksum mismatch).`);
      if (sha512 && await hashFile(tmp, 'sha512') !== sha512) throw new UserError(`${path.basename(dest)} arrived damaged (checksum mismatch).`);
      fs.renameSync(tmp, dest); return dest;
    } catch (e) { fs.rmSync(tmp, { force: true }); err = e; if (e.status >= 400 && e.status < 500) break; }
  }
  throw err.user ? err : new UserError(`Couldn't download ${path.basename(dest)}: ${err.message}`);
}
async function pool(items, n, fn) {
  let i = 0; let failed; n = Math.min(n, settings.get().downloads || n); // the player can ask for fewer at once
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length && !failed) { const k = i++; try { await fn(items[k], k); } catch (e) { failed = failed || e; } }
  }));
  if (failed) throw failed;
}
const settingsFile = path.join(HOME, 'settings.json');
const DEFAULTS = { playMode: 'official', instant: true, memory: 4096, javaPath: '', clientId: '', curseKey: '', edition: '', seenRelease: '', width: 1280, height: 720, background: '', lang: '', nameIcon: true, world: 'moon', motion: '', boost: '', current: '', sized: false, fullscreen: '', downloads: 0 };
const settings = { get: () => ({ ...DEFAULTS, ...readJson(settingsFile, {}) }), set(p) { const o = this.get(); for (const k of Object.keys(DEFAULTS)) if (k in p) o[k] = p[k]; writeJson(settingsFile, o); return o; } };

module.exports = { VERSION, UA, plat, dirs, UserError, readJson, writeJson, safeJoin, safeName, slug, hash, hashFile, sleep, request, getJson, cachedJson, download, pool, settings, DEFAULTS };
