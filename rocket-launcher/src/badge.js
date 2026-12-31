'use strict';
// The two small mods Space Client puts in instances they fit: the icon beside player names, and the start screen with the Space Mods menu.
const fs = require('fs'), path = require('path'), U = require('./util'), I = require('./instances');
const REL = 'mods/space-client-icon.jar', MENU = 'mods/space-client-menu.jar', from = f => path.join(__dirname, '..', 'mods', f), conf = (id, f) => path.join(I.gameDir(id), 'config', f), cfg = id => conf(id, 'space-client-icon.properties');
const atLeast = (v, min) => { const a = String(v).split('.').map(Number); for (let k = 0; k < min.length; k++) { if ((a[k] || 0) !== min[k]) return (a[k] || 0) > min[k]; } return true; };
/** Fabric on Minecraft 26.1.2 up to 26.4: the versions the icon was built against. */
const fits = i => i.loader === 'fabric' && /^26\.\d+(\.\d+)?$/.test(i.mc) && atLeast(i.mc, [26, 1, 2]) && !atLeast(i.mc, [26, 5]) && atLeast(i.loaderVersion, [0, 19, 2]);
/** The menu has one build for 26.3 and one for 26.4. */
const menuFor = i => fits(i) && (/^26\.([34])(\.|$)/.exec(i.mc) || [])[1] || '';
const write = (id, on) => { fs.mkdirSync(path.dirname(cfg(id)), { recursive: true }); fs.writeFileSync(cfg(id), `icon=${on ? 'on' : 'off'}\n`); };
/** Put one of them in, keep it current, or take it out when the version doesn't fit. A player who turned it off or removed it is left alone. */
async function put(id, rel, flag, file, getApi) {
  const i = I.get(id), f = path.join(I.gameDir(id), rel), off = f + '.disabled';
  if (!file) { fs.rmSync(f, { force: true }); if (i[flag]) { fs.rmSync(off, { force: true }); I.update(id, { [flag]: false }); } return false; }
  if (fs.existsSync(off) || i[flag] && !fs.existsSync(f)) return false;
  if (!I.content(id).some(c => c.kind === 'mod' && c.enabled && c.modId === 'fabric-api')) try { await getApi(); } catch { return false; }
  const jar = fs.readFileSync(from(file)); if (!fs.existsSync(f) || !fs.readFileSync(f).equals(jar)) I.add(id, 'mod', path.basename(rel), jar);
  I.update(id, { [flag]: true }); return true;
}
/** The list behind Recommended Servers on the start screen. Servers that need their own modpack are left out. The old list stays when there is no connection. */
async function servers(id, get) {
  let late; try {
    const l = await Promise.race([get(), new Promise((_, no) => { late = setTimeout(() => no(new Error('slow')), 4000); })]), mc = I.get(id).mc, s = l.filter(x => !x.needsPack && (!x.versions.length || x.versions.includes(mc))).slice(0, 12);
    if (s.length) { const f = conf(id, 'space-client-servers.json'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(s.map(x => ({ name: x.name, address: x.address, text: x.text })))); }
  } catch { /* offline */ } finally { clearTimeout(late); }
}
/** Before Play. Never stops the game from starting. */
async function ready(id, getApi, getServers) {
  const i = I.get(id), icon = await put(id, REL, 'iconMod', fits(i) && 'space-client-icon.jar', getApi); if (icon && !fs.existsSync(cfg(id))) write(id, U.settings.get().nameIcon);
  const v = menuFor(i); if (await put(id, MENU, 'menuMod', v && `space-client-menu-26.${v}.jar`, getApi) && getServers) await servers(id, getServers); return icon;
}
/** The switch in Settings. It covers every instance; the one in the game covers only that instance. */
function set(on) { U.settings.set({ nameIcon: on }); for (const i of I.list()) if (fits(i)) write(i.id, on); }
module.exports = { ready, set, fits, menuFor, REL, MENU };
