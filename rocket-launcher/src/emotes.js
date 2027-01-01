'use strict';
// Orbs and emotes. Orbs are earned in the app and can't be bought. Emotes are files for the free Emotecraft mod.
const fs = require('fs'), path = require('path'), U = require('./util'), I = require('./instances'), Lk = require('./looks'); const { UserError } = U;
const FILE = path.join(U.dirs.home, 'orbs.json'), START = 500, DAILY = 50;
const both = (r, l) => ({ rightArm: r, leftArm: l || { ...r, ...('roll' in r ? { roll: -r.roll } : {}), ...('yaw' in r ? { yaw: -r.yaw } : {}) } }), O = { pitch: 0, yaw: 0, roll: 0 }, rest = both(O);
// [tick, pose]; 20 ticks are one second. Angles in degrees: arm pitch -90 points forward, roll lifts it sideways.
const ALL = [
  { id: 'wave', name: 'Wave', price: 100, len: 40, moves: [[0, { rightArm: O }], [8, { rightArm: { pitch: 0, roll: 150 } }], [14, { rightArm: { roll: 120 } }], [20, { rightArm: { roll: 160 } }], [26, { rightArm: { roll: 120 } }], [32, { rightArm: { pitch: 0, roll: 150 } }], [40, { rightArm: O }]] },
  { id: 'salute', name: 'Salute', price: 100, len: 40, moves: [[0, { rightArm: O, head: O }], [8, { rightArm: { pitch: -125, yaw: -35, roll: 0 }, head: { pitch: -5 } }], [32, { rightArm: { pitch: -125, yaw: -35, roll: 0 }, head: { pitch: -5 } }], [40, { rightArm: O, head: O }]] },
  { id: 'point', name: 'Point', price: 100, len: 36, moves: [[0, { rightArm: O }], [7, { rightArm: { pitch: -90, yaw: 0 } }], [12, { rightArm: { pitch: -80 } }], [16, { rightArm: { pitch: -92 } }], [29, { rightArm: { pitch: -90, yaw: 0 } }], [36, { rightArm: O }]] },
  { id: 'shrug', name: 'Shrug', price: 150, len: 34, moves: [[0, { ...rest, head: O }], [9, { ...both({ pitch: -35, roll: 48 }), head: { roll: 14 } }], [24, { ...both({ pitch: -35, roll: 48 }), head: { roll: 14 } }], [34, { ...rest, head: O }]] },
  { id: 'clap', name: 'Clap', price: 150, len: 12, loop: true, moves: [[0, both({ pitch: -75, yaw: -12 })], [6, both({ pitch: -75, yaw: -42 })], [12, both({ pitch: -75, yaw: -12 })]] },
  { id: 'cheer', name: 'Cheer', price: 200, len: 16, loop: true, moves: [[0, { ...both({ roll: 165 }), head: { pitch: -12 } }], [8, { ...both({ roll: 125 }), head: { pitch: 4 } }], [16, { ...both({ roll: 165 }), head: { pitch: -12 } }]] },
  { id: 'facepalm', name: 'Facepalm', price: 200, len: 50, moves: [[0, { rightArm: O, head: O }], [9, { rightArm: { pitch: -130, yaw: -32 }, head: { pitch: 28 } }], [16, { rightArm: { pitch: -130, yaw: -32 }, head: { pitch: 28, yaw: -12 } }], [24, { rightArm: { pitch: -130, yaw: -32 }, head: { pitch: 28, yaw: 12 } }], [42, { rightArm: { pitch: -130, yaw: -32 }, head: { pitch: 28, yaw: 0 } }], [50, { rightArm: O, head: O }]] },
  { id: 'march', name: 'March', price: 250, len: 20, loop: true, moves: [[0, { rightArm: { pitch: -50 }, leftArm: { pitch: 40 }, rightLeg: { pitch: 20 }, leftLeg: { pitch: -60 } }], [10, { rightArm: { pitch: 40 }, leftArm: { pitch: -50 }, rightLeg: { pitch: -60 }, leftLeg: { pitch: 20 } }], [20, { rightArm: { pitch: -50 }, leftArm: { pitch: 40 }, rightLeg: { pitch: 20 }, leftLeg: { pitch: -60 } }]] },
  { id: 'robot', name: 'Robot', price: 300, len: 40, loop: true, moves: [[0, { rightArm: { pitch: -90 }, leftArm: { pitch: 0 }, head: { yaw: 0 } }], [6, { rightArm: { pitch: -90 }, leftArm: { pitch: 0 }, head: { yaw: 35 } }], [10, { rightArm: { pitch: 0 }, leftArm: { pitch: -90 }, head: { yaw: 35 } }], [20, { rightArm: { pitch: 0 }, leftArm: { pitch: -90 }, head: { yaw: -35 } }], [30, { rightArm: { pitch: -90 }, leftArm: { pitch: -90 }, head: { yaw: -35 } }], [40, { rightArm: { pitch: -90 }, leftArm: { pitch: 0 }, head: { yaw: 0 } }]] },
  { id: 'disco', name: 'Disco', price: 400, len: 24, loop: true, moves: [[0, { rightArm: { roll: 150, pitch: 0 }, leftArm: { roll: -20, pitch: -20 }, rightLeg: { roll: 0 }, leftLeg: { roll: -14 }, head: { roll: 8 } }], [12, { rightArm: { roll: 20, pitch: -20 }, leftArm: { roll: -150, pitch: 0 }, rightLeg: { roll: 14 }, leftLeg: { roll: 0 }, head: { roll: -8 } }], [24, { rightArm: { roll: 150, pitch: 0 }, leftArm: { roll: -20, pitch: -20 }, rightLeg: { roll: 0 }, leftLeg: { roll: -14 }, head: { roll: 8 } }]] },
];
const byId = id => { const e = ALL.find(x => x.id === id) || Lk.ALL.find(x => x.id === id); if (!e) throw new UserError('Unknown emote or look.'); return e; };
/** The player's orbs. The first time the app starts they get 500. */
function purse() {
  const w = U.readJson(FILE, null); if (w && Number.isInteger(w.orbs) && Array.isArray(w.owned)) return w;
  if (fs.existsSync(FILE)) fs.copyFileSync(FILE, `${FILE}.damaged`); const n = { orbs: START, owned: [], day: '' }; U.writeJson(FILE, n); return n;
}
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
/** Orbs for the first Play of the day. */
function played() { const w = purse(); if (w.day === today()) return 0; w.day = today(); w.orbs += DAILY; U.writeJson(FILE, w); return DAILY; }
function buy(id) {
  const e = byId(id), w = purse(); if (w.owned.includes(id)) throw new UserError(`You already have ${e.name}.`); if (w.orbs < e.price) throw new UserError(`${e.name} costs ${e.price} orbs and you have ${w.orbs}. You get ${DAILY} for your first Play each day.`);
  w.orbs -= e.price; w.owned.push(id); U.writeJson(FILE, w); return state();
}
/** Put a look on, or take that kind off with an empty id. The game reads the same file. */
function wear(kind, id) { const w = purse(); if (!Lk.KINDS[kind]) throw new UserError('Unknown look.'); if (id) { const l = Lk.ALL.find(x => x.id === id && x.kind === kind); if (!l) throw new UserError('Unknown look.'); if (!w.owned.includes(id)) throw new UserError(`Get ${l.name} first.`); } w.wear = { ...w.wear, [kind]: id || '' }; U.writeJson(FILE, w); return state(); }
const pic = l => 'data:image/png;base64,' + Lk.picture(l).toString('base64');
const state = () => { const w = purse(); return { orbs: w.orbs, wear: w.wear || {}, looks: Lk.ALL.map(l => ({ id: l.id, name: l.name, kind: l.kind, price: l.price, move: l.move || '', groups: l.groups, pic: pic(l), owned: w.owned.includes(l.id) })), daily: DAILY, today: w.day === today(), list: ALL.map(e => ({ ...e, owned: w.owned.includes(e.id) })) }; };
const file = e => ({ name: e.name, author: 'Space Client', description: 'From Space Client', emote: { beginTick: 0, endTick: e.len, stopTick: e.len + 4, isLoop: !!e.loop, returnTick: 1, degrees: true, moves: e.moves.flatMap(([tick, pose]) => Object.entries(pose).map(([part, v]) => ({ tick, easing: 'EASEINOUTSINE', turn: 0, [part]: v }))) } });
/** Put every emote the player owns into an instance, where Emotecraft finds them. */
function put(id) {
  I.get(id); const own = ALL.filter(e => purse().owned.includes(e.id)); if (!own.length) throw new UserError('Get an emote first.'); const d = path.join(I.gameDir(id), 'emotes'); fs.mkdirSync(d, { recursive: true });
  for (const e of own) U.writeJson(path.join(d, `space-client-${e.id}.json`), file(e)); return { added: own.length };
}
module.exports = { FILE, purse, played, buy, wear, state, put, file, ALL, START, DAILY };
