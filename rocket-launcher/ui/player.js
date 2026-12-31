'use strict';
// The player's own skin, standing on the world they picked. Shares the helpers in app.js, extra.js and space.js.
/** A skin as a figure made of boxes. Returns its canvas; canvas.pose({...}) draws it again in another position (angles in radians). */
function drawPlayer(im, slim) {
  const K = 9, MID = 17, c = h('canvas.body', { width: 2 * MID * K, height: 38 * K, role: 'img' }), g = c.getContext('2d'), old = im.height === 32, a = slim ? 3 : 4, hat = !old || !solid(im, 32, 0, 32, 16), cp = Math.cos(.2), sp = Math.sin(.2);
  // the same skin a few times, each a bit darker, for the sides that face away from the light
  const shade = k => { const s = document.createElement('canvas'); s.width = im.width; s.height = im.height; const q = s.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(0,0,0,${k})`; q.fillRect(0, 0, s.width, s.height); return s; }, LIT = shade(0), FRONT = shade(.06), SIDE = shade(.28), UNDER = shade(.42);
  c.pose = ({ yaw = .42, look = yaw, nod = 0, wave = 0, sway = 0, up = 0 } = {}) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false;
    // x, y, z: the low corner. u, v: where the box starts in the skin. grow: the outer layer is a bit bigger. tilt: swings the part around its top
    function box(x, y, z, w, hh, d, u, v, { grow = 0, tilt = 0, mirror = false, turn = yaw, bow = 0 } = {}) {
      const x0 = x - grow, x1 = x + w + grow, y0 = y - grow, y1 = y + hh + grow, z0 = z - grow, z1 = z + d + grow, px = x + w / 2, py = y + hh - 2, ct = Math.cos(tilt), st = Math.sin(tilt), cb = Math.cos(bow), sb = Math.sin(bow), cy = Math.cos(turn), sy = Math.sin(turn);
      const at = (X, Y, Z) => { const xx = px + (X - px) * ct - (Y - py) * st, yy = py + (X - px) * st + (Y - py) * ct, yb = bow ? 24 + (yy - 24) * cb - Z * sb : yy, zb = bow ? (yy - 24) * sb + Z * cb : Z, far = -xx * sy + zb * cy; return [(MID + xx * cy + zb * sy) * K, (35 - (yb + up) * cp + far * sp) * K]; };
      const side = (pic, o, r, b, sx, sy2, sw, sh) => { let O = at(...o), R = at(...r), B = at(...b); if ((R[0] - O[0]) * (B[1] - O[1]) - (R[1] - O[1]) * (B[0] - O[0]) <= 0) return; if (mirror) { [O, R] = [R, O]; B = [B[0] + O[0] - R[0], B[1] + O[1] - R[1]]; } g.setTransform(R[0] - O[0], R[1] - O[1], B[0] - O[0], B[1] - O[1], O[0], O[1]); g.drawImage(pic, sx, sy2, sw, sh, -.004, -.004, 1.008, 1.008); };
      side(SIDE, [x0, y1, z0], [x0, y1, z1], [x0, y0, z0], mirror ? u + d + w : u, v + d, d, hh); side(SIDE, [x1, y1, z1], [x1, y1, z0], [x1, y0, z1], mirror ? u : u + d + w, v + d, d, hh);
      side(LIT, [x0, y1, z0], [x1, y1, z0], [x0, y1, z1], u + d, v, w, d); side(UNDER, [x0, y0, z1], [x1, y0, z1], [x0, y0, z0], u + d + w, v, w, d); side(FRONT, [x0, y1, z1], [x1, y1, z1], [x0, y0, z1], u + d, v + d, w, hh);
    }
    const part = (x, y, w, u, v, u2, v2, tilt, mirror) => () => { box(x, y, -2, w, 12, 4, u, v, { tilt, mirror }); if (!old) box(x, y, -2, w, 12, 4, u2, v2, { tilt, grow: .25 }); };
    const legs = [old ? part(0, 0, 4, 0, 16, 0, 0, .05, true) : part(0, 0, 4, 16, 48, 0, 48, .05), part(-4, 0, 4, 0, 16, 0, 32, -.05)], body = part(-4, 12, 8, 16, 16, 16, 32, 0);
    const arms = [old ? part(4, 12, a, 40, 16, 0, 0, .16 + sway, true) : part(4, 12, a, 32, 48, 48, 48, .16 + sway), part(-4 - a, 12, a, 40, 16, 40, 32, -.16 - sway - wave)];
    if (yaw < 0) { legs.reverse(); arms.reverse(); } legs[0](); legs[1](); arms[0](); body(); arms[1](); // far side first
    box(-4, 24, -4, 8, 8, 8, 0, 0, { turn: look, bow: nod }); if (hat) box(-4, 24, -4, 8, 8, 8, 32, 0, { grow: .5, turn: look, bow: nod });
  };
  c.pose(); return c;
}
/** The landscape behind the player, in big pixels. Each world has its own sky, ground and things standing on it. */
function drawSky() {
  const w = here(), W = 220, c = h('canvas.sky', { width: W, height: 64, 'aria-hidden': 'true' }), g = c.getContext('2d'), r = (f, x, y, w2 = 1, t = 1) => { g.fillStyle = f; g.fillRect(x, y, w2, t); }, rnd = dice(7);
  w.sky.forEach((f, k) => r(f, 0, k * 9, W, 64)); for (let k = 0; k < 90; k++) r(k % 5 ? w.star : '#fff', rnd(W), rnd(46));
  const [[x1, y1, R1, a, b, d], [x2, y2, R2, e, f]] = w.balls; ball(g, x1, y1, R1, a, b); r(d, x1 - 5, y1 - 4, 5); r(d, x1 - 7, y1 + 1, 7); if (w.ringed) { ring(g, x1, y1, R1 * 1.8, R1 * .4, d, -1, 1); ball(g, x1, y1, R1, a, b); ring(g, x1, y1, R1 * 1.8, R1 * .4, d, 1, 1); } ball(g, x2, y2, R2, e, f);
  for (let x = 0; x < W; x++) r(mix(w.land[1], w.sky[4], .6), x, 45 + Math.round(3 * Math.sin(x / 19 + 2) + 1.5 * Math.sin(x / 7)), 1, 30);
  if (w.id === 'lava') for (let k = 0; k < 24; k++) { r(k < 4 ? '#ff8a3d' : '#3a1512', 62 - 4 - k, 28 + k, 8 + 2 * k); r('#4d1d16', 62 - 4 - k, 28 + k, 3); if (k < 18) r(k < 8 ? '#ffd35a' : '#e5483c', 61 + Math.round(1.6 * Math.sin(k / 2.4)), 28 + k, 3); }
  for (let x = 0; x < W; x++) { const y = ground(x); r(w.land[0], x, y); r(w.land[1], x, y + 1, 1, 3); r(w.land[2], x, y + 4, 1, 12); }
  for (const [x, n] of [[14, 9], [62, 6], [92, 5], [140, 8], [172, 5], [201, 10]]) { r(w.land[3], x, 58, n, 2); r(w.land[0], x + 1, 60, n - 2); }
  if (w.id === 'ice') for (const [x, n] of [[44, 13], [51, 19], [58, 10], [150, 12], [156, 7]]) for (let k = 0; k < n; k++) { const q = Math.min(3, Math.floor(k / 2)); r('#e9fbff', x - q, ground(x) + 2 - n + k, q + 1); r('#7fc9e8', x + 1, ground(x) + 2 - n + k, q); }
  if (w.id === 'mars') for (const [x, n, t] of [[40, 22, 11], [66, 14, 7]]) { r('#a3502f', x, ground(x) + 2 - t, n, t); r('#d07a48', x, ground(x) + 2 - t, n, 1); r('#7c3a26', x + n - 4, ground(x) + 3 - t, 4, t - 1); r('#bb6238', x, ground(x) + 6 - t, n - 4, 1); }
  if (w.id === 'alien') for (const [x, t, R, col] of [[46, 17, 8, '#ff5fb0'], [63, 10, 5, '#5fe0d0'], [152, 12, 5, '#ff5fb0']]) { r('#e9d8ff', x - 1, ground(x) + 2 - t, 3, t); r('#b99be0', x + 1, ground(x) + 2 - t, 1, t); for (let j = 0; j < R - 1; j++) { const n = Math.round(Math.sqrt(R * R - (R - 1 - j) ** 2)); r(col, x - n, ground(x) + 2 - t - R + 2 + j, 2 * n + 1); } r('#fff', x - 3, ground(x) - t - 1, 2); r('#fff', x + 2, ground(x) - t + 1, 2); }
  if (w.id === 'moon') { r('#7a839c', 54, 38, 1, 16); r('#6d55c0', 55, 38, 11, 7); r('#ffd35a', 60, 39); r('#ffd35a', 58, 40, 5); r('#ffd35a', 59, 41, 3); r('#ffd35a', 58, 42, 2); r('#ffd35a', 61, 42, 2); }
  return c;
}
const ground = x => 52 + Math.round(1.6 * Math.sin(x / 13) + 1.2 * Math.sin(x / 5.3));
/** What moves in front of the landscape: snow, embers, dust or spores, and now and then a visitor. t is in seconds. */
function drawAir(g, t) {
  const w = here(), r = dice(23), W = 220, H = 64; g.clearRect(0, 0, W, H);
  for (let k = 0; k < w.air[0]; k++) { const x = r(W), y = r(H), s = 4 + r(9), q = k % 3; g.fillStyle = w.air[1 + k % 2];
    if (w.id === 'ice') g.fillRect((x + Math.sin(t + k) * 3 + W) % W, (y + t * s * .7) % H, 1, 1); else if (w.id === 'mars') g.fillRect((x + t * s * 5) % (W + 8) - 8, 30 + y / 2, 2 + q * 2, 1);
    else if (w.id === 'lava') { const f = (t * s * .06 + k / 24) % 1; g.fillRect(62 + (x / W - .5) * 60 * f, 28 - f * 34 + (k % 4) * f * f * 20, f < .5 ? 2 : 1, f < .5 ? 2 : 1); } else if (w.id === 'alien') { g.globalAlpha = .5 + .5 * Math.sin(t * 1.5 + k); g.fillRect(x + Math.sin(t * .6 + k) * 4, (y - t * s * .25 % H + H) % H, 1, 1); g.globalAlpha = 1; }
    else { const f = (t / 7 + k / 3) % 1; if (f < .12) { const u = f / .12; for (let j = 0; j < 9; j++) { g.globalAlpha = (1 - j / 9) * (1 - u); g.fillRect(x + 60 - u * 70 + j, y / 3 + u * 22 - j / 2, 1, 1); } g.globalAlpha = 1; } } }
  const f = (t + 9) % 22 / 9; if (f < 1) stamp(g, 'ufo', Math.round(-14 + f * 248), Math.round(12 + 3 * Math.sin(t * 2.2)));
}
/** Name and skin above the instances. The skin comes from Mojang by player name and is asked for again after five minutes. */
function playerCard(box, ...own) {
  const name = S.state.login?.name; if (!name) return; const air = h('canvas.sky', { width: 220, height: 64, 'aria-hidden': 'true' }), ag = air.getContext('2d'), el = h(own.length ? 'div.me.wide' : 'div.me', drawSky(), air, h('div.pad'), shipArt('ship'), h('button.tag', { onclick: () => { S.view = 'skins'; render(); } }, h('b', { title: name }, name), h('small', 'Change skin')), worldPicker(), ...own); box.append(el);
  let fig = null, waved = -9, yaw = .42, look = .42, nod = 0; const t0 = performance.now(), now = () => (performance.now() - t0) / 1000;
  const show = async w => { let im, slim; if (w.png) { im = await loadImg(w.png); slim = w.variant === 'slim'; } else { im = document.createElement('canvas'); im.width = im.height = 64; const g = im.getContext('2d'); for (const [f, ...r] of [['#6d7fae', 0, 0, 32, 64], ['#6d7fae', 32, 16, 24, 16], ['#6d7fae', 32, 48, 16, 16], ['#1b2444', 9, 11, 2, 2], ['#1b2444', 13, 11, 2, 2]]) { g.fillStyle = f; g.fillRect(...r); } g.clearRect(0, 32, 64, 16); g.clearRect(0, 48, 16, 16); } const c = drawPlayer(im, slim); c.setAttribute('aria-label', w.png ? `${name}'s skin` : 'Player'); c.addEventListener('click', () => { waved = now(); if (!moving()) c.pose({ wave: 2.3 }); }); el.querySelector('.body')?.remove(); el.append(c); fig = c; };
  if (moving()) { let last = 0; waved = .5; const step = at => { if (!el.isConnected) return; requestAnimationFrame(step); if (at - last < 40) return; last = at; const t = now(); drawAir(ag, t); if (!fig) return;
    let to = .42, tn = 0; if (mouse) { const q = fig.getBoundingClientRect(), dx = mouse[0] - q.x - q.width / 2, dy = mouse[1] - q.y - q.height * .25; to = Math.max(-1, Math.min(1, dx / 420)); tn = Math.max(-.18, Math.min(.35, dy / 900)); }
    look += (to - look) * .18; yaw += (to * .45 - yaw) * .1; nod += (tn - nod) * .18; const f = t - waved, on = f > 0 && f < 1.9 ? Math.min(1, f * 5, (1.9 - f) * 5) : 0; fig.pose({ yaw, look, nod, sway: .03 * Math.sin(t * 1.8), wave: on * (2.35 + .3 * Math.sin(f * 13)), up: on ? Math.max(0, Math.sin(Math.min(f, .5) * 2 * Math.PI)) * 1.6 : 0 }); }; requestAnimationFrame(step); }
  const had = S.worn?.name === name ? S.worn.skin : null; if (had) show(had).catch(() => { }); worn(name).then(w => { if (w !== had && el.isConnected) return show(w); }).catch(() => { if (!had && el.isConnected) return show({}); });
}
