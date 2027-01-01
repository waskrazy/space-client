'use strict';
// Looks: hats, wings and other things your character can wear. They are bought with orbs, which can't be bought with money.
// The app and the game's menu use this same list, so a look is the same in both. Only you see your looks.
const zlib = require('zlib');

// A box: x, y, z of its low corner, then width, height, depth and color. The same units as the player: y goes down, the front is -z.
// The head is -4..4 wide and -8..0 high, the body -4..4 wide and 0..12 high. A group can turn (degrees) around its own point.
const g = (at, rot, ...boxes) => ({ at, rot, boxes }), G = (...boxes) => g([0, 0, 0], [0, 0, 0], ...boxes), twice = f => [f(-1), f(1)];
const side = (s, x, w) => s < 0 ? -x - w : x; // the low corner of a box that is mirrored to the other side
const ring = (n, r, f) => Array.from({ length: n }, (_, k) => { const a = k / n * Math.PI * 2; return f(Math.round(Math.cos(a) * r * 2) / 2, Math.round(Math.sin(a) * r * 2) / 2, k); });
const ALL = [
  { id: 'party-hat', name: 'New Year Hat', kind: 'hat', price: 150, groups: [G([-3, -10, -3, 6, 2, 6, '#7c5cff'], [-2, -12, -2, 4, 2, 4, '#ffd35a'], [-1, -15, -1, 2, 3, 2, '#7c5cff'], [-1.5, -17, -1.5, 3, 2, 3, '#ff8ad0'])] },
  { id: 'cat-ears', name: 'Cat Ears', kind: 'hat', price: 150, groups: [G(...twice(s => [side(s, 1, 3), -10, -1, 3, 2, 2, '#3a3f58']), ...twice(s => [side(s, 2, 2), -12, -1, 2, 2, 2, '#3a3f58']), ...twice(s => [side(s, 2, 1), -10, -1.5, 1, 1, 1, '#ff9ac0']))] },
  { id: 'bunny-ears', name: 'Bunny Ears', kind: 'hat', price: 200, groups: twice(s => g([s * 2, -8, 0], [0, 0, s * 8], [-1, -8, -1, 2, 8, 2, '#f4f1fb'], [-.5, -7, -1.5, 1, 6, 1, '#ff9ac0'])) },
  { id: 'antenna', name: 'Alien Antennas', kind: 'hat', price: 200, groups: twice(s => g([s * 2, -8, 0], [0, 0, s * 16], [-.5, -6, -.5, 1, 6, 1, '#48b06a'], [-1.5, -9, -1.5, 3, 3, 3, '#a6ff7a'])) },
  { id: 'cowboy', name: 'Cowboy Hat', kind: 'hat', price: 300, groups: [G([-7, -9, -6, 14, 1, 12, '#8a5a34'], [-8, -10, -5, 1, 1, 10, '#8a5a34'], [7, -10, -5, 1, 1, 10, '#8a5a34'], [-4, -10, -4, 8, 1, 8, '#3a2418'], [-4, -14, -4, 8, 4, 8, '#a06b3e'])] },
  { id: 'top-hat', name: 'Top Hat', kind: 'hat', price: 300, groups: [G([-6, -9, -6, 12, 1, 12, '#1d2136'], [-4, -11, -4, 8, 2, 8, '#7c5cff'], [-4, -17, -4, 8, 6, 8, '#262b45'])] },
  { id: 'horns', name: 'Devil Horns', kind: 'hat', price: 300, groups: twice(s => g([s * 3, -8, -2], [0, 0, s * 20], [-1, -3, -1, 2, 3, 2, '#c8322e'], [-.5, -5, -.5, 1, 2, 1, '#ff7a4a'])) },
  { id: 'halo', name: 'Halo', kind: 'hat', price: 400, move: 'bob', groups: [G([-4, -13, -5, 8, 1, 1, '#ffe07a'], [-4, -13, 4, 8, 1, 1, '#ffe07a'], [-5, -13, -4, 1, 1, 8, '#ffd35a'], [4, -13, -4, 1, 1, 8, '#ffd35a'])] },
  { id: 'crown', name: 'Crown', kind: 'hat', price: 500, groups: [G([-5, -10, -5, 10, 2, 1, '#ffc93c'], [-5, -10, 4, 10, 2, 1, '#ffc93c'], [-5, -10, -4, 1, 2, 8, '#ffb52e'], [4, -10, -4, 1, 2, 8, '#ffb52e'], ...[-5, -1, 4].flatMap(x => [[x, -12, -5, x === -1 ? 2 : 1, 2, 1, '#ffe07a'], [x, -12, 4, x === -1 ? 2 : 1, 2, 1, '#ffe07a']]), [-1, -10, -5.5, 2, 1, 1, '#e5484d'])] },
  { id: 'space-helmet', name: 'Space Helmet', kind: 'hat', price: 600, groups: [G([-5, -10, -5, 10, 1, 10, '#eef2fb'], [-5, -9, 4, 10, 9, 1, '#dfe6f5'], [-5, -9, -5, 1, 9, 9, '#eef2fb'], [4, -9, -5, 1, 9, 9, '#eef2fb'], [-4, -9, -5, 8, 2, 1, '#eef2fb'], [-4, -1, -5, 8, 1, 1, '#eef2fb'], [-6, -6, -1, 1, 3, 3, '#7c5cff'], [5, -6, -1, 1, 3, 3, '#7c5cff'])] },
  { id: 'shades', name: 'Sunglasses', kind: 'face', price: 150, groups: [G([-4, -5, -5, 3, 2, 1, '#15182a'], [1, -5, -5, 3, 2, 1, '#15182a'], [-1, -5, -5, 2, 1, 1, '#2e3450'], [-5, -5, -5, 1, 1, 6, '#2e3450'], [4, -5, -5, 1, 1, 6, '#2e3450'])] },
  { id: 'visor', name: 'Star Visor', kind: 'face', price: 250, groups: [G([-5, -6, -5, 10, 3, 1, '#45d6ff'], [-5, -6, -4, 1, 3, 5, '#2f55ff'], [4, -6, -4, 1, 3, 5, '#2f55ff'], [-3, -5.5, -5.5, 2, 1, 1, '#d8f6ff'])] },
  { id: 'bow', name: 'Bow Tie', kind: 'face', on: 'body', price: 100, groups: [G([-1, .5, -3, 2, 2, 1, '#ff8ad0'], [-3, 0, -3, 2, 3, 1, '#e5487a'], [1, 0, -3, 2, 3, 1, '#e5487a'])] },
  { id: 'backpack', name: 'Backpack', kind: 'back', price: 200, groups: [G([-3, 1, 2, 6, 8, 3, '#3f7fd6'], [-2, 5, 5, 4, 3, 1, '#ffb52e'], [-3, 0, 2, 6, 1, 3, '#2d5fa8'])] },
  { id: 'jetpack', name: 'Jetpack', kind: 'back', price: 500, move: 'bob0', groups: [G([-1, 2, 2, 2, 6, 2, '#5a6486'], ...twice(s => [side(s, 1, 3), 1, 2, 3, 8, 3, '#d9e0f0']), ...twice(s => [side(s, 1, 3), 0, 2, 3, 1, 3, '#e5484d']), ...twice(s => [side(s, 1.5, 2), 9, 2.5, 2, 1, 2, '#3a4262']), ...twice(s => [side(s, 1.5, 2), 10, 2.5, 2, 2, 2, '#ffb52e']), ...twice(s => [side(s, 2, 1), 12, 3, 1, 2, 1, '#ff7a2e']))] },
  { id: 'butterfly', name: 'Butterfly Wings', kind: 'back', price: 400, move: 'flap', groups: twice(s => g([s * .5, 2, 2.5], [0, s * -25, 0], [side(s, 0, 9), -5, 0, 9, 8, .5, '#ff8ad0'], [side(s, 0, 6), 3, 0, 6, 6, .5, '#b18cff'], [side(s, 3, 4), -3, .25, 4, 4, .5, '#ffe07a'])) },
  { id: 'angel', name: 'Angel Wings', kind: 'back', price: 600, move: 'flap', groups: twice(s => g([s, 2, 2.5], [0, s * -30, 0], [side(s, 0, 10), -4, 0, 10, 3, 1, '#ffffff'], [side(s, 0, 9), -1, 0, 9, 3, 1, '#eef2fb'], [side(s, 0, 7), 2, 0, 7, 3, 1, '#dfe6f5'], [side(s, 0, 4), 5, 0, 4, 3, 1, '#cfd8ec'])) },
  { id: 'dragon', name: 'Dragon Wings', kind: 'back', price: 800, move: 'flap', groups: twice(s => g([s, 1, 2.5], [0, s * -28, 0], [side(s, 0, 12), -4, 0, 12, 1, 1, '#2a1838'], [side(s, 1, 10), -3, .25, 10, 5, .5, '#7a2fd6'], [side(s, 1, 6), 2, .25, 6, 3, .5, '#5a1fa8'], [side(s, 6, 1), -3, 0, 1, 8, 1, '#2a1838'], [side(s, 11, 1), -3, 0, 1, 6, 1, '#2a1838'])) },
  { id: 'stars', name: 'Star Ring', kind: 'aura', price: 400, move: 'spin', groups: [G(...ring(8, 11, (x, z, k) => [x - 1, 4 + (k % 2) * 3, z - 1, 2, 2, 2, k % 2 ? '#ffe07a' : '#b9a6ff']))] },
  { id: 'embers', name: 'Embers', kind: 'aura', price: 400, move: 'spin', groups: [G(...ring(10, 9, (x, z, k) => [x - .5, (k * 5) % 20, z - .5, 1, 2, 1, k % 2 ? '#ff7a2e' : '#ffd35a']))] },
  { id: 'saturn', name: 'Planet Ring', kind: 'aura', price: 700, move: 'spin', groups: [g([0, 8, 0], [12, 0, 8], ...ring(16, 12, (x, z, k) => [x - 2, 0, z - 2, 4, .5, 4, k % 2 ? '#c9a4ff' : '#8f7bff']))] },
  { id: 'moon-pet', name: 'Pocket Moon', kind: 'pet', price: 300, move: 'bob', groups: [g([-11, -7, 2], [0, 0, 0], [-2.5, -2.5, -2.5, 5, 5, 5, '#c9cbe4'], [-1, -1.5, -3, 1, 1, 1, '#20243c'], [1, -1.5, -3, 1, 1, 1, '#20243c'], [-2, 1, -3, 1, 1, 1, '#9a9cc0'])] },
  { id: 'ufo-pet', name: 'Tiny UFO', kind: 'pet', price: 500, move: 'bob', groups: [g([-11, -8, 2], [0, 0, 0], [-4, 0, -4, 8, 1, 8, '#aab3d0'], [-3, 1, -3, 6, 1, 6, '#7c5cff'], [-2, -2, -2, 4, 2, 4, '#7ff0ff'], [-1, 2, -1, 2, 1, 2, '#ffe07a'])] },
  { id: 'robot-pet', name: 'Robot Buddy', kind: 'pet', price: 600, move: 'bob', groups: [g([-11, -7, 2], [0, 0, 0], [-2.5, -4, -2, 5, 4, 4, '#e8edf8'], [-2, -3, -2.5, 4, 2, 1, '#15182a'], [-1.5, -2.5, -3, 1, 1, 1, '#45d6ff'], [.5, -2.5, -3, 1, 1, 1, '#45d6ff'], [-2, 0, -1.5, 4, 3, 3, '#aab3d0'], [-.5, -6, -.5, 1, 2, 1, '#e5484d'])] },
];
const KINDS = { hat: 'Hats', face: 'Face', back: 'Back', aura: 'Auras', pet: 'Pets' };
/** What a look hangs on: hats follow the head, the rest the body. */
const holder = l => l.on || (l.kind === 'hat' || l.kind === 'face' ? 'head' : 'body');

/** The corners of a box after its group has turned, in the player's units. */
function corners(gr, [x, y, z, w, h, d], pose = gr) {
  const [a, b, c] = gr.rot.map(v => v * Math.PI / 180);
  return [0, 1, 2, 3, 4, 5, 6, 7].map(k => {
    let X = x + (k & 1 ? w : 0), Y = y + (k & 2 ? h : 0), Z = z + (k & 4 ? d : 0);
    [Y, Z] = [Y * Math.cos(a) - Z * Math.sin(a), Y * Math.sin(a) + Z * Math.cos(a)]; [X, Z] = [X * Math.cos(b) + Z * Math.sin(b), Z * Math.cos(b) - X * Math.sin(b)]; [X, Y] = [X * Math.cos(c) - Y * Math.sin(c), X * Math.sin(c) + Y * Math.cos(c)];
    return [X + pose.at[0], Y + pose.at[1], Z + pose.at[2]];
  });
}
const SIDES = [[0, 1, 3, 2, .95], [4, 5, 7, 6, .7], [0, 1, 5, 4, 1.1], [2, 3, 7, 6, .55], [0, 2, 6, 4, .78], [1, 3, 7, 5, .84]]; // front, back, top, bottom, left, right
/** A square picture (RGBA) of groups of boxes, seen a little from the side and from above. */
function paint(groups, S = 96, { yaw = .55, pitch = .3, pad = 6 } = {}) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), faces = [];
  for (const gr of groups) for (const b of gr.boxes) { const v = corners(gr, b).map(([x, y, z]) => { const X = x * cy + z * sy, Z = z * cy - x * sy; return [X, y * cp - Z * sp * -1, Z * cp - y * sp]; }), n = parseInt(b[6].slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255]; for (const [p, q, r, s, l] of SIDES) faces.push([[v[p], v[q], v[r], v[s]], c.map(k => Math.min(255, k * l | 0))]); }
  const xs = faces.flatMap(f => f[0].map(p => p[0])), ys = faces.flatMap(f => f[0].map(p => p[1])), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = (S - 2 * pad) / Math.max(x1 - x0, y1 - y0), ox = (S - (x1 - x0) * k) / 2 - x0 * k, oy = (S - (y1 - y0) * k) / 2 - y0 * k;
  const out = Buffer.alloc(S * S * 4), deep = new Float64Array(S * S).fill(Infinity);
  const tri = (a, b, c, col) => {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(area) < 1e-6) return;
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(S - 1, Math.ceil(Math.max(a[1], b[1], c[1]))); y++) for (let x = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min(S - 1, Math.ceil(Math.max(a[0], b[0], c[0]))); x++) {
      const px = x + .5, py = y + .5, u = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / area, v = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / area, w = 1 - u - v; if (u < -1e-9 || v < -1e-9 || w < -1e-9) continue;
      const z = u * a[2] + v * b[2] + w * c[2], i = y * S + x; if (z < deep[i]) { deep[i] = z; out[i * 4] = col[0]; out[i * 4 + 1] = col[1]; out[i * 4 + 2] = col[2]; out[i * 4 + 3] = 255; }
    }
  };
  for (const [p, col] of faces) { const q = p.map(([x, y, z]) => [x * k + ox, y * k + oy, z]); tri(q[0], q[1], q[2], col); tri(q[0], q[2], q[3], col); }
  return out;
}
const crc = b => { let c = -1; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), n = Buffer.alloc(4), e = Buffer.alloc(4); n.writeUInt32BE(d.length); e.writeUInt32BE(crc(b)); return Buffer.concat([n, b, e]); };
function png(px, S) { const h = Buffer.alloc(13); h.writeUInt32BE(S); h.writeUInt32BE(S, 4); h[8] = 8; h[9] = 6; const rows = []; for (let y = 0; y < S; y++) rows.push(Buffer.from([0]), px.subarray(y * S * 4, (y + 1) * S * 4)); return Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]); }

/** An emote as a small figure in the middle of its move. */
const BODY = [['head', [0, 0, 0], [-4, -8, -4, 8, 8, 8, '#d9a27c']], ['torso', [0, 0, 0], [-4, 0, -2, 8, 12, 4, '#7c5cff']], ['rightArm', [-5, 2, 0], [-3, -2, -2, 4, 12, 4, '#d9a27c']], ['leftArm', [5, 2, 0], [-1, -2, -2, 4, 12, 4, '#d9a27c']], ['rightLeg', [-1.9, 12, 0], [-2, 0, -2, 4, 12, 4, '#3a4a8c']], ['leftLeg', [1.9, 12, 0], [-2, 0, -2, 4, 12, 4, '#3a4a8c']]];
function figure(e) {
  const t = e.len * .4, turn = (part, ax) => { let a, b; for (const [k, p] of e.moves) if (p[part] && ax in p[part]) { if (k <= t) a = [k, p[part][ax]]; else if (!b) b = [k, p[part][ax]]; } return !a ? 0 : !b ? a[1] : a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); };
  return BODY.map(([part, at, box]) => ({ at, rot: ['pitch', 'yaw', 'roll'].map(a => turn(part, a)), boxes: part === 'head' ? [box, [-3, -5, -4.2, 2, 1, .2, '#2b2350'], [1, -5, -4.2, 2, 1, .2, '#2b2350']] : [box] }));
}
const seen = new Map(), picture = l => { if (!seen.has(l.id)) seen.set(l.id, png(l.moves ? paint(figure(l), 96, { yaw: .35, pitch: .12 }) : paint(l.groups, 96, l.kind === 'back' ? { yaw: Math.PI + .5, pitch: .2 } : {}), 96)); return seen.get(l.id); };

/** For the game: every box gets its own place in one 128 by 128 picture of flat colors. */
function forGame() {
  return ALL.map(l => { let x = 0, y = 0, tall = 0; const groups = l.groups.map(gr => ({ at: gr.at, rot: gr.rot, boxes: gr.boxes.map(([bx, by, bz, w, h, d, color]) => { const W = Math.ceil(2 * (w + d)) + 1, H = Math.ceil(h + d) + 1; if (x + W > 128) { x = 0; y += tall; tall = 0; } const b = [bx, by, bz, w, h, d, parseInt(color.slice(1), 16), x, y]; x += W; tall = Math.max(tall, H); if (y + H > 128) throw new Error(`${l.name} has too many boxes for its picture`); return b; }) })); return { id: l.id, name: l.name, kind: l.kind, price: l.price, move: l.move || '', on: holder(l), groups }; });
}
module.exports = { ALL, KINDS, holder, picture, forGame, png, paint };
