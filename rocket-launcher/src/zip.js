'use strict';
// Small ZIP reader/writer on top of node:zlib, so the app needs no packages.
const zlib = require('zlib'), fs = require('fs');
const { UserError } = require('./util');
const MAX_ENTRY = 1024 * 1024 * 1024;

class Zip {
  constructor(buf) {
    this.buf = buf; this.entries = new Map();
    let e = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new UserError("This file isn't a valid zip or jar. It may be damaged or only partly downloaded.");
    const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
    if (n === 0xffff || p === 0xffffffff) throw new UserError('This archive uses ZIP64, which Space Client cannot read.');
    try {
      for (let i = 0; i < n; i++) {
        if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('bad entry');
        const nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32);
        const name = buf.toString('utf8', p + 46, p + 46 + nl).replace(/\\/g, '/');
        this.entries.set(name, { name, method: buf.readUInt16LE(p + 10), csize: buf.readUInt32LE(p + 20), size: buf.readUInt32LE(p + 24), off: buf.readUInt32LE(p + 42) });
        p += 46 + nl + xl + cl;
      }
    } catch { throw new UserError('This archive is damaged.'); }
  }
  static open(f) { return new Zip(fs.readFileSync(f)); }
  has(n) { return this.entries.has(n); }
  names() { return [...this.entries.keys()]; }
  read(n) {
    const e = this.entries.get(n); if (!e) return null;
    if (e.size > MAX_ENTRY) throw new UserError(`"${n}" is too large.`);
    const b = this.buf, s = e.off + 30 + b.readUInt16LE(e.off + 26) + b.readUInt16LE(e.off + 28);
    const raw = b.subarray(s, s + e.csize);
    if (e.method === 0) return Buffer.from(raw);
    if (e.method === 8) return zlib.inflateRawSync(raw, { maxOutputLength: Math.max(1, e.size) });
    throw new UserError(`"${n}" uses a compression type Space Client cannot read.`);
  }
  text(n) { const b = this.read(n); return b && b.toString('utf8').replace(/^\uFEFF/, ''); }
  json(n) { const t = this.text(n); if (t == null) return null; try { return JSON.parse(t); } catch { try { return JSON.parse(t.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, s) => s || '').replace(/("(?:\\.|[^"\\])*")|[\r\n\t]/g, (m, s) => s ? s.replace(/[\r\n\t]/g, ' ') : ' ')); } catch { return null; } } }
}
const T = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = zlib.crc32 || (b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; });
/** files: iterable of [name, Buffer|string] */
function makeZip(files) {
  const out = [], cd = []; let off = 0, n = 0;
  const date = (46 << 9) | (1 << 5) | 1, time = 0; // fixed, so the same content always gives the same file
  for (const [name, d] of files) {
    const data = Buffer.isBuffer(d) ? d : Buffer.from(d), nb = Buffer.from(name), def = zlib.deflateRawSync(data), store = def.length >= data.length, body = store ? data : def;
    const h = Buffer.alloc(26);
    h.writeUInt16LE(20, 0); h.writeUInt16LE(0x800, 2); h.writeUInt16LE(store ? 0 : 8, 4); h.writeUInt16LE(time, 6); h.writeUInt16LE(date, 8);
    h.writeUInt32LE(crc(data), 10); h.writeUInt32LE(body.length, 14); h.writeUInt32LE(data.length, 18); h.writeUInt16LE(nb.length, 22);
    out.push(Buffer.from([0x50, 0x4b, 3, 4]), h, nb, body);
    const t = Buffer.alloc(14); t.writeUInt32LE(off, 10);
    cd.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), h, t, nb);
    off += 30 + nb.length + body.length; n++;
  }
  const c = Buffer.concat(cd), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(n, 8); e.writeUInt16LE(n, 10); e.writeUInt32LE(c.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...out, c, e]);
}
module.exports = { Zip, makeZip };
