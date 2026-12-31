'use strict';
// Packs ../rocket-launcher into a zip and a one-file Windows installer, and builds the download page.
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), { execFileSync } = require('child_process');
const work = process.env.ROCKET_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'rocket-build-'));
const top = path.join(__dirname, '..'), app = path.join(top, 'rocket-launcher'), web = path.join(top, 'website'), { makeZip } = require(path.join(app, 'src', 'zip.js')), version = require(path.join(app, 'package.json')).version;
const files = [], walk = (d, at) => { for (const f of fs.readdirSync(d).sort()) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p, `${at}${f}/`); else files.push([at + f, fs.readFileSync(p)]); } };

// ---- the icon, drawn from the app's own pixel picture
const shapes = [...fs.readFileSync(path.join(app, 'ui', 'icon.svg'), 'utf8').matchAll(/<path fill="(#\w+)" d="([^"]+)"/g)].map(([, fill, d]) => {
  const polys = []; let p, x = 0, y = 0;
  for (const [, c, a] of d.matchAll(/([MhvHVlLz])([^MhvHVlLz]*)/g)) { const n = (a.match(/-?\d+(\.\d+)?/g) || []).map(Number); if (c === 'M') { [x, y] = n; polys.push(p = [[x, y]]); } else if (c === 'z') { [x, y] = p[0]; } else { if (c === 'h') x += n[0]; else if (c === 'v') y += n[0]; else if (c === 'H') x = n[0]; else if (c === 'V') y = n[0]; else throw new Error('icon shape ' + c); p.push([x, y]); } }
  return { rgb: [1, 3, 5].map(k => parseInt(fill.slice(k, k + 2), 16)), polys };
});
const inside = (q, x, y) => { let on = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) on = !on; return on; };
const pixel = (x, y) => { let c = [0, 0, 0]; for (const s of shapes) if (s.polys.some(q => inside(q, x + .5, y + .5))) c = s.rgb; return c; };
const crc = b => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return (c ^ -1) >>> 0; }, chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), n = Buffer.alloc(4), e = Buffer.alloc(4); n.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([n, b, e]); };
const png = s => { const h = Buffer.alloc(13); h.writeUInt32BE(s); h.writeUInt32BE(s, 4); h[8] = 8; h[9] = 6; const rows = []; for (let y = 0; y < s; y++) { rows.push(0); for (let x = 0; x < s; x++) rows.push(...pixel(Math.floor(x * 16 / s), Math.floor(y * 16 / s)), 255); } return Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(Buffer.from(rows))), chunk('IEND', Buffer.alloc(0))]); };
const sizes = [16, 32, 48, 64, 256], pics = sizes.map(png), head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4); let at = head.length;
sizes.forEach((s, k) => { const o = 6 + 16 * k; head[o] = head[o + 1] = s % 256; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(pics[k].length, o + 8); head.writeUInt32LE(at, o + 12); at += pics[k].length; });

// ---- the zip, with the icon in it for desktop icons
const ico = Buffer.concat([head, ...pics]); fs.writeFileSync(path.join(app, 'ui', 'icon.ico'), ico);
walk(app, 'Space Client/'); fs.mkdirSync(web, { recursive: true });
const zip = makeZip(files); fs.writeFileSync(path.join(top, 'Space-Client.zip'), zip);

// ---- the installer, made with the compiler that comes with Windows. Not on the website: scanners flag it, because it is new and unsigned
const f = n => path.join(work, n), exe = path.join(top, 'installer', 'Space-Client-Setup.exe'), net = 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319';
fs.mkdirSync(path.dirname(exe), { recursive: true }); fs.writeFileSync(f('icon.ico'), ico); fs.writeFileSync(f('app.zip'), zip); fs.writeFileSync(f('Setup.cs'), '\ufeff' + fs.readFileSync(path.join(__dirname, 'setup', 'Setup.cs'), 'utf8').replaceAll('@@VERSION@@', version));
execFileSync(path.join(net, 'csc.exe'), ['/nologo', '/target:winexe', '/optimize+', '/platform:anycpu', `/out:${exe}`, `/win32icon:${f('icon.ico')}`, `/win32manifest:${path.join(__dirname, 'setup', 'app.manifest')}`, `/resource:${f('app.zip')},app.zip`, ...['System.IO.Compression.dll', 'System.Windows.Forms.dll', 'System.Drawing.dll'].map(r => `/r:${r}`), f('Setup.cs')], { stdio: 'inherit' });

// ---- the page: the website links to the files beside it. The copy on this computer links to the website, because Windows blocks programs saved out of a local page
const SITE = 'https://waskrazy.github.io/space-client/', setup = fs.readFileSync(exe), html = fs.readFileSync(path.join(__dirname, 'page.html'), 'utf8').replaceAll('@@SIZE@@', Math.ceil(zip.length / 1024)).replaceAll('@@VERSION@@', version), fill = z => html.replace('@@ZIP@@', () => z);
fs.writeFileSync(path.join(web, 'index.html'), fill('Space-Client.zip'));
fs.writeFileSync(path.join(top, 'Download Space Client.html'), fill(`${SITE}Space-Client.zip`));
fs.writeFileSync(path.join(web, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE}</loc></url></urlset>\n`);
fs.writeFileSync(path.join(web, 'Space-Client.zip'), zip); fs.copyFileSync(path.join(app, 'README.md'), path.join(web, 'README.md'));
console.log(`${files.length} files, zip ${zip.length} bytes, installer ${setup.length} bytes`);
