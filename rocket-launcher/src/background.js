'use strict';
// The window's background: the usual one, a color, or a photo kept in Space Client's own folder.
const fs = require('fs'), path = require('path'); const { dirs, UserError, settings } = require('./util');
const FILE = path.join(dirs.home, 'background.jpg');
function set({ color, photo }) {
  if (photo !== undefined) {
    const b = Buffer.from(String(photo), 'base64'); if (b.length < 100 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) throw new UserError("That photo can't be used. Try a different one."); if (b.length > 8e6) throw new UserError('That photo is too large.');
    fs.writeFileSync(FILE, b); settings.set({ background: `photo:${Date.now()}` });
  } else { if (color !== '' && !/^#[0-9a-f]{6}$/i.test(String(color))) throw new UserError('Pick a color first.'); settings.set({ background: color.toLowerCase() }); fs.rmSync(FILE, { force: true }); }
  return { background: settings.get().background };
}
const photo = () => fs.existsSync(FILE) ? `data:image/jpeg;base64,${fs.readFileSync(FILE).toString('base64')}` : null;
module.exports = { set, photo };
