'use strict';
// The store with looks and emotes, the account page, and the game settings. Shares the helpers in app.js and more.js.

/** A figure made of tiny squares with real depth: the player's skin, plus the looks they wear or try on. */
function figure3d(im, slim, w = 150, hh = 230) {
  const c = h('canvas.fig', { width: w, height: hh, role: 'img', 'aria-label': 'Your character' }), g = c.getContext('2d'), pic = g.createImageData(w, hh), deep = new Float32Array(w * hh), skin = [], a = slim ? 3 : 4, K = 6.4;
  const t = document.createElement('canvas'); t.width = im.width; t.height = im.height; const tg = t.getContext('2d', { willReadFrequently: true }); tg.drawImage(im, 0, 0); const px = tg.getImageData(0, 0, im.width, im.height).data, old = im.height === 32;
  const dot = (u, v) => { const o = (v * im.width + u) * 4; return px[o + 3] > 60 ? [px[o], px[o + 1], px[o + 2]] : null; }, put = (p, col, l) => { if (col) skin.push([p, col.map(q => Math.min(255, q * l))]); };
  function box(x, y, z, W, H, D, u, v, e = 0) {
    const X = i => x - e + i * (W + 2 * e) / W, Y = j => y - e + j * (H + 2 * e) / H, Z = k => z - e + k * (D + 2 * e) / D;
    for (let j = 0; j < H; j++) { for (let i = 0; i < W; i++) { put([[X(i), Y(j), Z(0)], [X(i + 1), Y(j), Z(0)], [X(i + 1), Y(j + 1), Z(0)], [X(i), Y(j + 1), Z(0)]], dot(u + D + i, v + D + j), .96); put([[X(i), Y(j), Z(D)], [X(i + 1), Y(j), Z(D)], [X(i + 1), Y(j + 1), Z(D)], [X(i), Y(j + 1), Z(D)]], dot(u + 2 * D + 2 * W - 1 - i, v + D + j), .8); }
      for (let k = 0; k < D; k++) { put([[X(0), Y(j), Z(k)], [X(0), Y(j), Z(k + 1)], [X(0), Y(j + 1), Z(k + 1)], [X(0), Y(j + 1), Z(k)]], dot(u + D - 1 - k, v + D + j), .75); put([[X(W), Y(j), Z(k)], [X(W), Y(j), Z(k + 1)], [X(W), Y(j + 1), Z(k + 1)], [X(W), Y(j + 1), Z(k)]], dot(u + D + W + k, v + D + j), .84); } }
    for (let i = 0; i < W; i++) for (let k = 0; k < D; k++) { put([[X(i), Y(0), Z(k)], [X(i + 1), Y(0), Z(k)], [X(i + 1), Y(0), Z(k + 1)], [X(i), Y(0), Z(k + 1)]], dot(u + D + i, v + D - 1 - k), 1.06); put([[X(i), Y(H), Z(k)], [X(i + 1), Y(H), Z(k)], [X(i + 1), Y(H), Z(k + 1)], [X(i), Y(H), Z(k + 1)]], dot(u + D + W + i, v + D - 1 - k), .55); }
  }
  box(-4, -8, -4, 8, 8, 8, 0, 0); box(-4, 0, -2, 8, 12, 4, 16, 16); box(-4 - a, 0, -2, a, 12, 4, 40, 16); box(-4, 12, -2, 4, 12, 4, 0, 16); box(4, 0, -2, a, 12, 4, old ? 40 : 32, old ? 16 : 48); box(0, 12, -2, 4, 12, 4, old ? 0 : 16, old ? 16 : 48);
  if (!old || !solid(im, 32, 0, 32, 16)) box(-4, -8, -4, 8, 8, 8, 32, 0, .5); if (!old) { box(-4, 0, -2, 8, 12, 4, 16, 32, .25); box(-4 - a, 0, -2, a, 12, 4, 40, 32, .25); box(4, 0, -2, a, 12, 4, 48, 48, .25); box(-4, 12, -2, 4, 12, 4, 0, 32, .25); box(0, 12, -2, 4, 12, 4, 0, 48, .25); }
  const SIDES6 = [[0, 1, 3, 2, .95], [4, 5, 7, 6, .7], [0, 1, 5, 4, 1.08], [2, 3, 7, 6, .55], [0, 2, 6, 4, .78], [1, 3, 7, 5, .84]];
  const worn = (l, t) => l.groups.flatMap(gr => gr.boxes.flatMap(b => {
    const [ax, ay, az] = gr.rot.map(q => q * Math.PI / 180), flap = l.move === 'flap' ? Math.sin(t * 4) * .3 * (gr.at[0] < 0 ? -1 : 1) : 0, spin = l.move === 'spin' ? t * 1.2 : 0, up = l.move === 'bob' ? Math.sin(t * 2.4) * .8 : 0;
    const v = [0, 1, 2, 3, 4, 5, 6, 7].map(k => { let X = b[0] + (k & 1 ? b[3] : 0), Y = b[1] + (k & 2 ? b[4] : 0), Z = b[2] + (k & 4 ? b[5] : 0); [Y, Z] = [Y * Math.cos(ax) - Z * Math.sin(ax), Y * Math.sin(ax) + Z * Math.cos(ax)]; const r = ay + flap; [X, Z] = [X * Math.cos(r) + Z * Math.sin(r), Z * Math.cos(r) - X * Math.sin(r)]; [X, Y] = [X * Math.cos(az) - Y * Math.sin(az), X * Math.sin(az) + Y * Math.cos(az)]; X += gr.at[0]; Y += gr.at[1] + up; Z += gr.at[2]; return [X * Math.cos(spin) + Z * Math.sin(spin), Y, Z * Math.cos(spin) - X * Math.sin(spin)]; }), n = parseInt(b[6].slice(1), 16), col = [n >> 16, n >> 8 & 255, n & 255];
    return SIDES6.map(([p, q, r, s, m]) => [[v[p], v[q], v[r], v[s]], col.map(x => Math.min(255, x * m))]);
  }));
  c.pose = (yaw, looks = [], t = 0) => {
    deep.fill(1e9); pic.data.fill(0); const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(.14), sp = Math.sin(.14), D = pic.data;
    const at = ([x, y, z]) => { const X = x * cy + z * sy, Z = z * cy - x * sy; return [w / 2 + X * K, hh * .33 + (y * cp + Z * sp) * K, Z * cp - y * sp]; };
    const tri = (A, B, C, col) => {
      const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < .01) return; const y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(hh - 1, Math.ceil(Math.max(A[1], B[1], C[1]))), x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], C[0])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + .5, Y = y + .5, u = ((B[0] - X) * (C[1] - Y) - (B[1] - Y) * (C[0] - X)) / area, v = ((C[0] - X) * (A[1] - Y) - (C[1] - Y) * (A[0] - X)) / area, q = 1 - u - v; if (u < 0 || v < 0 || q < 0) continue; const z = u * A[2] + v * B[2] + q * C[2], i = y * w + x; if (z < deep[i]) { deep[i] = z; D[i * 4] = col[0]; D[i * 4 + 1] = col[1]; D[i * 4 + 2] = col[2]; D[i * 4 + 3] = 255; } }
    };
    for (const [p, col] of [...skin, ...looks.flatMap(l => worn(l, t))]) { const q = p.map(at); tri(q[0], q[1], q[2], col); tri(q[0], q[2], q[3], col); } g.putImageData(pic, 0, 0);
  };
  return c;
}
/** The player's skin, or a plain blue one when there is none. */
async function mySkin() {
  const w = await worn(S.state.login.name).catch(() => ({})); if (w.png) return [await loadImg(w.png), w.variant === 'slim'];
  const im = document.createElement('canvas'); im.width = im.height = 64; const g = im.getContext('2d'); for (const [f, ...r] of [['#6d7fae', 0, 0, 32, 32], ['#6d7fae', 32, 16, 24, 16], ['#6d7fae', 16, 48, 32, 16], ['#1b2444', 9, 11, 2, 2], ['#1b2444', 13, 11, 2, 2]]) { g.fillStyle = f; g.fillRect(...r); } return [im, false];
}
/** Turns by itself, or with the mouse. */
function turning(c, looks) {
  let yaw = .5, drag = null, held = false; const t0 = performance.now(), draw = () => c.pose(yaw, looks(), moving() ? (performance.now() - t0) / 1000 : 0); c.redraw = draw;
  c.addEventListener('pointerdown', e => { drag = [e.clientX, yaw]; held = true; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (drag) { yaw = drag[1] - (e.clientX - drag[0]) / 70; draw(); } }); c.addEventListener('pointerup', () => { drag = null; }); draw();
  if (moving()) { let last = 0; const step = at => { if (!c.isConnected) return; requestAnimationFrame(step); if (at - last < 40) return; last = at; if (!drag && !held) yaw = .5 + Math.sin((at - t0) / 1600) * .5; draw(); }; requestAnimationFrame(step); }
}

// ---- the store
const LOOKKINDS = { all: 'All', hat: 'Hats', face: 'Face', back: 'Back', aura: 'Auras', pet: 'Pets', emote: 'Emotes' };
async function store(box) {
  const me = seq, e = await get('/emotes'); if (me !== seq) return; S.state.orbs = e.orbs; let kind = S.look || 'all', find = '', trying = null; const orbs = h('span'), grid = h('div.looks'), stage = h('div.stage'), top = h('div.row'), wear = e.wear, looks = () => { const l = Object.keys(LOOKKINDS).map(k => trying?.kind === k ? trying : e.looks.find(x => x.id === wear[k])).filter(Boolean); return l; };
  const b = h('div.stack', intro('Store', e.today ? `You got today's ${e.daily} orbs. Come back tomorrow for more.` : `Your first Play each day gives you ${e.daily} orbs.`, orbs)); box.append(b); let anim = [];
  const search = h('input', { type: 'search', placeholder: 'Search the store', 'aria-label': 'Search the store', oninput: () => { find = search.value.trim().toLowerCase(); fill(); } }); b.append(top, h('div.shop', h('div.stack', grid, h('p.sm.dim', "Orbs are only for this app: they have no money value and can't be bought. Looks work in Java 26.3 and 26.4 with Space Mods, and only you see them. In the game, open them with Looks.")), stage));
  const tabs = () => top.replaceChildren(seg(LOOKKINDS, kind, k => { S.look = kind = k; trying = null; tabs(); fill(); }), h('span.sp'), search);
  const spend = async (path, body) => { const r = await post(path, body); Object.assign(e, r); Object.assign(wear, r.wear); S.state.orbs = r.orbs; side(); fill(); };
  function card(x) {
    const own = x.owned, on = !x.moves && wear[x.kind] === x.id, art_ = x.moves ? h('canvas', { width: 220, height: 200, 'aria-hidden': 'true' }) : h('img', { src: x.pic, alt: '' }); if (x.moves) anim.push([x, art_]);
    const buy = h('button.main', { disabled: e.orbs < x.price, title: e.orbs < x.price ? `You need ${x.price - e.orbs} more orbs` : '', onclick: go(async () => { await spend('/emotes/buy', { emote: x.id }); if (!x.moves) await spend('/looks/wear', { kind: x.kind, id: x.id }); toast(`${x.name} is yours.`); }) }, `Get for ${x.price} orbs`);
    return h(trying === x ? 'div.look.on' : 'div.look', x.moves ? h('div.pic', art_) : h('button.pic', { 'aria-label': `Try on ${x.name}`, onclick: () => { trying = trying === x ? null : x; fill(); } }, art_), h('b', x.name), !own ? buy : x.moves ? h('button', { disabled: true }, 'Yours') : h(on ? 'button' : 'button.green', { onclick: go(() => { trying = null; return spend('/looks/wear', { kind: x.kind, id: on ? '' : x.id }); }) }, on ? 'Take off' : 'Wear'));
  }
  function fill() { anim = []; const all = [...e.looks, ...e.list].filter(x => (kind === 'all' || (x.moves ? 'emote' : x.kind) === kind) && x.name.toLowerCase().includes(find)); grid.replaceChildren(...(all.length ? all.map(card) : [h('p.dim', 'Nothing here with that name.')])); orbs.replaceChildren(orb(e.orbs)); stage.querySelector('canvas')?.redraw?.(); still(); emotesBar(); }
  function still() { if (!moving()) for (const [x, c] of anim) drawPose(c, x, x.len * .4); }
  const bar = h('div'); stage.after(bar); function emotesBar() { const own = e.list.filter(x => x.owned), all = S.state.instances; if (kind !== 'emote' || !own.length) return bar.replaceChildren(); const to = h('select', { 'aria-label': 'Instance', onchange: () => { S.id = to.value; } }, all.map(i => h('option', { value: i.id }, `${i.name} (${i.mc} ${LN[i.loader]})`))); if (cur()) to.value = S.id; bar.replaceChildren(h('div.note.stack', h('b', 'Use your emotes in the game'), h('p.sm.dim', 'They need the free Emotecraft mod. In the game, press B to pick one. Other players need the mod to see it.'), all.length ? [to, h('button.main', { onclick: go(useEmotes) }, 'Use in this instance')] : h('button.main', { onclick: go(newProfile) }, 'New instance'))); }
  stage.append(bar); tabs(); fill(); const [im, slim] = await mySkin(); if (me !== seq) return; const c = figure3d(im, slim); stage.prepend(h('b', S.state.login.name || 'Player'), c); turning(c, looks);
  if (moving()) { const t0 = performance.now(), step = t => { if (me !== seq) return; requestAnimationFrame(step); for (const [x, q] of anim) drawPose(q, x, (t - t0) / 50 % (x.len + (x.loop ? 0 : 20))); }; requestAnimationFrame(step); }
}

// ---- who is playing
async function account(box) {
  const me = seq, who = S.state.login.name, e = await get('/emotes'); if (me !== seq) return; const wear = e.looks.filter(x => e.wear[x.kind] === x.id);
  const add = () => go(async () => { if (await dialog('Add or switch account', h('div.stack', h('p', 'Space Client plays with the account that is chosen in the official Minecraft Launcher, so your password never comes here.'), h('p', 'Open it, click your name at the top left, then add or pick an account. Space Client notices by itself.')), [['Cancel', null], ['Open the official launcher', 1, 'main']])) await post('/login/open'); });
  const ghost = () => { const g = h('button.ghost', { onclick: add() }, h('b', '+'), h('span', 'Add account')); return g; }, mid = h('div.mid', h('b.big', who || 'Player'), h('span.sm.dim', 'Playing now')), l = ghost(), r = ghost();
  box.append(h('div.stack', h('div.crew', drawSky(), l, mid, r), h('div.row', h('button.main', { onclick: () => goTo('skins') }, 'Change skin'), h('button', { onclick: () => goTo('emotes') }, 'Open the store'), h('span.sp'), h('button', { onclick: add() }, 'Switch account'))));
  const [im, slim] = await mySkin(); if (me !== seq) return; const c = figure3d(im, slim, 170, 250); mid.append(c); turning(c, () => wear); for (const [g, y] of [[l, .5], [r, -.5]]) { const q = figure3d(im, slim, 130, 200); q.pose(y); q.classList.add('shade'); g.append(q); }
}

// ---- settings for the game
function gameSettings(save) {
  const s = S.state.settings, a = S.state.advice, gb = v => `${(v / 1024).toFixed(1).replace('.0', '')} GB`, set = p => go(async () => { S.state.settings = await post('/settings', p); render(); });
  const out = h('b', gb(s.memory)), max = Math.max(4096, Math.min(16384, Math.floor(a.ram * .75) * 1024)), mem = h('input', { type: 'range', min: 1024, max, step: 512, value: s.memory, 'aria-label': 'Memory', oninput: () => { out.textContent = gb(mem.value); }, onchange: () => { save({ memory: Number(mem.value) }); } });
  const size = h('select', { 'aria-label': 'Window size', onchange: () => { const [w, q] = size.value.split('x').map(Number); save(w ? { sized: true, width: w, height: q } : { sized: false }); } }, h('option', { value: 'auto' }, 'Let Minecraft decide'), ['1280x720', '1600x900', '1920x1080', '2560x1440'].map(v => h('option', { value: v }, v.replace('x', ' × ')))); size.value = s.sized ? `${s.width}x${s.height}` : 'auto'; if (!size.value) { size.append(h('option', { value: `${s.width}x${s.height}` }, `${s.width} × ${s.height}`)); size.value = `${s.width}x${s.height}`; }
  const row = (t, d, ...x) => h('div.set', h('div', h('b', t), h('div.sm.dim', d)), h('div.pick', ...x)), all = S.state.instances;
  return h('div.sets', h('h2', 'Game'), row('Memory', `Recommended for this computer: ${gb(a.memory)}`, mem, out, s.memory !== a.memory && h('button.quiet', { onclick: set({ memory: a.memory }) }, 'Use recommended')),
    row('Window size', 'How big the game window opens', size), row('Fullscreen', 'Starts with the next Play', seg({ '': "Don't change", on: 'On', off: 'Off' }, s.fullscreen, k => set({ fullscreen: k })())),
    row('Downloads at once', 'Fewer can help on slow internet', seg({ 0: 'Automatic', 2: '2', 4: '4', 8: '8' }, String(s.downloads), k => set({ downloads: Number(k) })())),
    h('h2', 'Fix problems'), row('Mod health', 'Finds damaged, missing and wrong-version mods. You can undo a repair.', all.length ? h('button', { onclick: go(modHealth) }, 'Check and repair') : h('span.dim', 'No instances yet')),
    row('Report', 'A list of your version, mods and last errors, to send when you ask for help', h('button', { onclick: go(report) }, 'Show report')),
    row('Unfinished downloads', 'Clears half-finished files. Your instances stay.', h('button', { onclick: go(async () => { const r = await post('/health/tidy'); toast(r.files ? `Cleared ${r.files} files (${r.mb} MB).` : 'There was nothing to clear.'); }) }, 'Clear')),
    row('Reset settings', 'Puts the settings on this page back. Your instances, orbs and looks stay.', h('button.bad', { onclick: go(async () => { if (!await dialog('Reset settings?', h('p', 'Memory, window size, background, world, animations and FPS Boost go back to how they came.'), [['Keep them', null], ['Reset', 1, 'bad']])) return; await post('/health/reset'); await refresh(); toast('The settings are back to how they came.'); }) }, 'Reset')));
}
const pickInst = () => { const s = h('select', { 'aria-label': 'Instance' }, S.state.instances.map(i => h('option', { value: i.id }, `${i.name} (${i.mc})`))); if (cur()) s.value = S.id; return s; };
async function modHealth() {
  const s = pickInst(); if (S.state.instances.length > 1 && !await dialog('Which instance?', h('label.f', h('span', 'Instance'), s), [['Cancel', null], ['Check', 1, 'main']])) return; const id = s.value, r = await get('/health', { id });
  const act = await dialog(r.problems.length ? `${r.problems.length} mods need a repair` : 'All mods look fine', h('div.stack', r.problems.map(p => h('div.note', h('b', p.title), h('div.sm', p.why), h('div.sm.dim', p.fix === 'off' ? 'Will be turned off' : 'Will be downloaded again'))), !r.problems.length && h('p', 'Every mod can be read and fits this version. Mods can still clash with each other.')), [r.canUndo && ['Undo last repair', 'undo'], ['Close', null, r.problems.length ? '' : 'main'], r.problems.length && ['Repair', 'fix', 'main']].filter(Boolean));
  if (act === 'undo') { await post('/health/undo', { id }); toast('The last repair is undone.'); } else if (act === 'fix') { const x = await run(post('/health/repair', { id, rels: r.problems.map(p => p.rel) })); toast(x.failed.length ? x.failed.join('\n') : `Repaired ${x.done.length} mods.`, !!x.failed.length); } await refresh();
}
async function report() { const { text } = await get('/health/report', S.id ? { id: S.id } : {}), t = h('textarea.report', { readonly: true, rows: 16, 'aria-label': 'Report' }); t.value = text; if (await dialog('Report', h('div.stack', h('p.sm.dim', 'Your player name, Windows user name and email addresses are taken out. Read it before you send it to someone.'), t), [['Close', null], ['Copy', 1, 'main']])) { await navigator.clipboard.writeText(text); toast('Copied.'); } }