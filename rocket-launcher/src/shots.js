'use strict';
// Screenshots taken in the game (F2), from every instance and from the official launcher's folder. Read only.
const fs = require('fs'), path = require('path'), I = require('./instances'), P = require('./launch'); const { UserError } = require('./util');
const folder = id => path.join(id === 'official' ? P.dotMinecraft() : (I.get(id), I.gameDir(id)), 'screenshots');
function list() {
  const from = [...I.list().map(i => [i.id, i.name]), ['official', 'Minecraft Launcher']], out = [];
  for (const [id, name] of from) { const d = folder(id); let l = []; try { l = fs.readdirSync(d, { withFileTypes: true }); } catch { } for (const e of l) if (e.isFile() && /\.png$/i.test(e.name)) try { out.push({ from: id, name, file: e.name, time: fs.statSync(path.join(d, e.name)).mtimeMs }); } catch { } }
  return out.sort((a, b) => b.time - a.time);
}
function image(id, file) { const f = path.join(folder(String(id)), String(file)); if (!/^[^\\/:]+\.png$/i.test(String(file)) || !fs.existsSync(f)) throw new UserError('That screenshot is gone.'); return fs.readFileSync(f); }
module.exports = { list, image, folder };
