'use strict';
// The look of the app, all drawn in big pixels: menu icons, the sky behind every page, page banners, planets and the rocket. Shares h() from app.js.
const INK = { w: '#f3f6f7', g: '#c3cbdc', d: '#7a839c', k: '#1b2444', o: '#f0a15f', O: '#b86b43', y: '#ffd35a', m: '#5cc4a2', M: '#3c9379', r: '#e5483c', b: '#3fa7d6', B: '#2a6fa8', p: '#a78bfa', P: '#6d55c0', n: '#a06c45', N: '#6b452b', l: '#79b356' };
const ART = {
  java: 'llllllllllll/lmllllmlllll/llmlNllllNll/nlnnnnlnnnln/nnnnNnnnnnnn/nNnnnnnnNnnn/nnnnnnNnnnnn/nnNnnnnnnnNn/nnnnnnnnnnnn/nnnnNnnnNnnn/nNnnnnnnnnnn/nnnnnnnNnnnn',
  bedrock: 'ddgddkkddddd/dkkdddddggdd/ddkdggddddkk/ggdddddkkddd/dddkkddddggd/dddddggddddd/kkddddddkkdd/ddggdkddddgg/dddddkkddddd/dgddddddkkdd/dkkddggddddd/ddddddddgddk',
  instances: '............/....oooo..../...oyyooo.../..oyooooOO.w/..ooooooOOww/..oooooOwwO./..ooowwwOO../.wwwwooOOO../ww.oooOOO.../w...OOOO..../............/............',
  mod: '............/..gggggg..../..wwwwwggg../......nNwg../.....nNdwg../....nN..wg../...nN...wg../..nN....wg../.nN......g../nN........../N.........../............',
  resourcepack: '............/nnnnnnnnnnnn/nbbbbbbbbbbn/nbbbbbbbyybn/nbbwwbbbyybn/nbbbbbbbbbbn/nbbbllbbbbbn/nblllllbblbn/nlllllllllln/nmmmmmmmmmmn/nnnnnnnnnnnn/............',
  shader: '.....yy...../.y...yy...y./..y......y../....yyyy..../...yywwoy.../yy.ywwyoy.yy/yy.ywyyoy.yy/...yyyooy.../....yooy..../..y......y../.y...yy...y./.....yy.....',
  modpack: '............/.nnnnnnnnnn./nooooooooooN/nooooooooooN/nNNNNyyNNNNN/nooooywooooN/noooowwooooN/nooooooooooN/nooooooooooN/nOOOOOOOOOON/.NNNNNNNNNN./............',
  servers: '.........r../..ww....r.../..wgw..d..../..wggwd...../..wgggw...../...wgggw..../....wgggw.../.....wwwww../......dd..../.....d..d.../....dddddd../............',
  shots: '............/....dddd..../.dddddddddd./.dggggggrrd./.dggkkkkggd./.dgkbbbbkgd./.dgkbwbbkgd./.dgkbbbbkgd./.dggkkkkggd./.dddddddddd./............/............',
  emotes: '.p...ww...p./..p..ww..p../..pp.pp.pp../...pppppp.../....pppp..../....pppp..../....PPPP..../...PP..PP.../..PP....PP../..P......PP./.ww......ww./............',
  skins: '............/...wwwwww.../..wwwwwwwg../.wwkkkkkkwg./.wkbbBBBBkg./.wkbwBBBBkg./.wkBBBBBBkg./.wwkkkkkkgg./..wwwwwwgg../...rrrrrr.../..wwwwwwww../............',
  studio: '.........rr./........rrrr/.......grrr./......yggr../.....yyyg.../....yyyo..../...yyyo...../..yyyo....../.wwyo......./.wwo......../dw........../............',
  settings: '....gggg..../.gg.gwwg.gg./.gggwwwwggg./..gwwwwwwg../gggww..wwddd/gwww....wwdd/gwww....wwdd/gggww..wwddd/..gwwwwwdg../.ggdwwwdddd./.gg.dddd.dd./....dddd....',
  rocket: '....r..../...rrr.../...wwg.../..wwwwg../..wbbwg../..wbbwg../..wwwwg../..wwwwg../.rwwwwgr./rrwwwwgrr/rr.ddd.rr',
  ufo: '....www..../...wbbbw.../..wbwbbbw../.ddddddddd./dgydgygdgyd/..ddddddd..',
  flame: 'yyyyy/.ywy./.yoy./..o..'
};
/** One of the pictures above, as a canvas. */
function art(name, cls = '') {
  const rows = ART[name].split('/'), c = h('canvas', { width: rows[0].length, height: rows.length, 'aria-hidden': 'true', class: `art ${cls}` }), g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((v, x) => { if (INK[v]) { g.fillStyle = INK[v]; g.fillRect(x, y, 1, 1); } })); return c;
}
const shipArt = cls => h(`span.${cls}`, { 'aria-hidden': 'true' }, art('rocket'), art('flame', 'flame'));
/** Same numbers every time, so the stars don't jump when a page is drawn again. */
const dice = n => m => (n = (n * 1103 + 12345) % 65521) % m;
function ball(g, x, y, R, light, dark) { for (let j = -R; j <= R; j++) { const w = Math.round(Math.sqrt(R * R - j * j)), s = Math.round(w * .3); g.fillStyle = light; g.fillRect(x - w, y + j, 2 * w + 1, 1); g.fillStyle = dark; g.fillRect(x + s, y + j, w - s + 1, 1); } }
/** Half of a tilted ring: the part behind a planet (-1) or in front of it (1). */
function ring(g, x, y, rx, ry, color, half, thick = 2) { g.fillStyle = color; for (let a = 0; a < Math.PI; a += .4 / rx) { const u = Math.cos(a) * rx, v = Math.sin(a) * ry * half; g.fillRect(Math.round(x + u * .95 + v * .3), Math.round(y - u * .3 + v * .95), thick, thick); } }

// ---- the sky behind everything
function paintSky() {
  const el = document.getElementById('sky'); if (!el) return; const W = Math.ceil(innerWidth / 3), H = Math.ceil(innerHeight / 3), layer = cls => { const c = h('canvas', { width: W, height: H, class: cls }); return [c, c.getContext('2d')]; };
  const [far, g] = layer('far'), [a, ga] = layer('tw a'), [b, gb] = layer('tw b'), r = dice(11), T = here(), [b1, b2, b3] = T.big, R = Math.round(Math.min(W, H) * .3), px = W - Math.round(R * .55), py = H - Math.round(R * .35);
  // glowing dust: squares that get rarer away from the middle of each cloud
  for (const [cx, cy, R, col] of [[.42, .2, .34, T.dust[0]], [.8, .55, .42, T.dust[1]], [.3, .95, .36, T.dust[2]]]) for (let k = 0; k < 2600; k++) { const q = Math.sqrt((r(1000) + 1) / 1000), t = r(6283) / 1000; g.globalAlpha = .11 * (1 - q); g.fillStyle = col; g.fillRect(Math.round((cx + Math.cos(t) * q * R) * W / 4) * 4, Math.round((cy + Math.sin(t) * q * R * W / H * .6) * H / 4) * 4, 4, 4); }
  g.globalAlpha = 1; for (let k = 0; k < 240; k++) { g.fillStyle = k % 4 ? T.css.glow + '99' : T.star; g.fillRect(r(W), r(H), 1, 1); }
  // big stars stay beside the text, not behind it
  for (let k = 0; k < 60; k++) { const q = k % 2 ? ga : gb, x = r(W), y = r(H); if (Math.hypot(x - px, y - py) < R + 3) continue; q.fillStyle = ['#fff', '#ffe3b0', '#bcd4ff'][k % 3]; q.fillRect(x, y, 1, 1); if (k % 6 === 0 && Math.abs(x - (W + 84) / 2) > Math.min(640, innerWidth / 2 - 160) / 3 + 4) { q.fillRect(x - 1, y, 3, 1); q.fillRect(x, y - 1, 1, 3); } }
  const x = px, y = py; g.globalAlpha = 1; ball(g, x, y, R, T.css.bg, T.css.bg); g.globalAlpha = .75; ring(g, x, y, R * 1.7, R * .4, b3, -1, 3); ball(g, x, y, R, b1, b2); g.globalAlpha = .5; for (const [dy, w] of [[-.45, .5], [-.2, .9], [.12, .7]]) { g.fillStyle = b3; g.fillRect(Math.round(x - R * .8), Math.round(y + dy * R), Math.round(R * w), 3); } g.globalAlpha = .75; ring(g, x, y, R * 1.7, R * .4, b3, 1, 3);
  el.replaceChildren(far, a, b, h('i.comet'));
}
let skyWait; addEventListener('resize', () => { clearTimeout(skyWait); skyWait = setTimeout(paintSky, 200); });

// ---- the banner on top of each page. Every page is its own world: sky, ground and planet colors
const WORLDS = {
  mod: ['#2a1420', '#6b3324', '#f0a15f', '#b86b43', '#8a4a30'], resourcepack: ['#0d2030', '#1e5a66', '#79b356', '#4f8a4a', '#2f6b4c'], shader: ['#2b1238', '#a0486a', '#ffd35a', '#f0a15f', '#6a2c5c'], modpack: ['#1c1838', '#4c3f86', '#c8a070', '#8a6a4a', '#5f4a78'],
  servers: ['#0a1c38', '#1f5488', '#c3cbdc', '#7a839c', '#2f5f8c'], shots: ['#101a34', '#3a4f86', '#3fa7d6', '#2a6fa8', '#5a6a96'], emotes: ['#22103c', '#6d55c0', '#a78bfa', '#6d55c0', '#4a3a92'], skins: ['#101736', '#3f4b86', '#e5483c', '#9c2f38', '#7a839c'],
  studio: ['#14243a', '#3c7a78', '#ffd35a', '#c8923a', '#3c9379'], settings: ['#12162c', '#3a4262', '#9aa3ba', '#626b84', '#4a5270'], bedrock: ['#161a24', '#454e60', '#5cc4a2', '#3c9379', '#5e6676']
};
const mix = (a, b, t) => '#' + [1, 3, 5].map(k => Math.round(parseInt(a.slice(k, k + 2), 16) * (1 - t) + parseInt(b.slice(k, k + 2), 16) * t).toString(16).padStart(2, '0')).join('');
function world(key) {
  const [top, low, p1, p2, land] = WORLDS[key] || WORLDS.settings, W = 320, H = 40, c = h('canvas.land', { width: W, height: H, 'aria-hidden': 'true' }), g = c.getContext('2d'), s = [...key].reduce((n, v) => n * 7 + v.charCodeAt(0), 5) % 60000, r = dice(s), f = s % 9;
  for (let k = 0; k < 6; k++) { g.fillStyle = mix(top, low, k / 5); g.fillRect(0, Math.round(k * H / 6), W, H); } for (let k = 0; k < 70; k++) { g.fillStyle = k % 4 ? '#ffffff55' : '#fff'; g.fillRect(r(W), r(28), 1, 1); }
  const x = 214 + r(26), R = 7 + r(3); if (s % 2) ring(g, x, 14, R * 1.8, R * .4, '#ffffffaa', -1, 1); ball(g, x, 14, R, p1, p2); if (s % 2) ring(g, x, 14, R * 1.8, R * .4, '#fffc', 1, 1); ball(g, 150 + r(30), 7 + r(5), 2, '#c3cbdc', '#7a839c');
  for (let i = 0; i < W; i++) { const a = 25 + Math.round(3 * Math.sin((i + f * 9) / 17) + 1.5 * Math.sin(i / 6)), b = 32 + Math.round(1.6 * Math.sin((i + f * 5) / 11)); g.fillStyle = mix(land, low, .55); g.fillRect(i, a, 1, H); g.fillStyle = mix(land, '#ffffff', .3); g.fillRect(i, b, 1, 1); g.fillStyle = land; g.fillRect(i, b + 1, 1, H); }
  return c;
}
/** Title, one line of text and buttons, on that page's own world. */
const banner = (key, pic, t, d, ...right) => h('div.cap', world(key), pic, h('div.sp', h('h1', t), d && h('p', d)), right.length > 0 && h('div.row', right));
const intro = (t, d, ...right) => { const k = S.view === 'get' ? S.kind : S.view; return banner(k, art(k), t, d, ...right); };

// ---- instances are planets
const RINGS = ['#f0a15f', '#5cc4a2', '#a78bfa', '#3fa7d6', '#ffd35a', '#e88aa8'];
function planet(pic, id) {
  const n = [...id].reduce((a, v) => (a * 31 + v.charCodeAt(0)) >>> 0, 7), half = k => { const c = h('canvas.ring', { width: 100, height: 72, 'aria-hidden': 'true' }); ring(c.getContext('2d'), 49, 36, 46, 11, RINGS[n % RINGS.length], k); return c; };
  return h('span.planet', half(-1), h('span.globe', pic), half(1));
}

// ---- the bar beside the menu slides to the page you are on
let lastStop = null;
function fly() {
  const s = document.getElementById('side'), to = s.querySelector('.nav[aria-current=true]'); if (!to) { lastStop = null; return; }
  const e = h('i.mark', { 'aria-hidden': 'true' }), y = to.offsetTop + 8; e.style.top = y + 'px'; e.style.height = to.offsetHeight - 16 + 'px'; s.append(e);
  if (lastStop != null && lastStop !== y && moving()) e.animate([{ transform: `translateY(${lastStop - y}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,.7,.3,1)' }); lastStop = y;
}
/** Starts the take-off. Call what it returns to bring the rocket back. */
function liftoff() { const e = document.querySelector('.me .ship'); hyperspace(e ? 1000 : 0); e?.classList.add('lift'); return () => e?.classList.remove('lift'); }

// ---- worlds you can pick. css: colors of the app. far: clouds of dust, big planet (light, dark, stripes). The rest is for the landscape in player.js
const css = (bg, side, card, card2, line, dim, green, ink, edge, shine, glow, hov, on, s1, s2, s3) => ({ bg, side, card, card2, line, dim, green, 'green-ink': ink, edge, shine, glow, hov, on, s1, s2, s3 });
const PLACES = {
  moon: { name: 'Moon', css: css('#0b1026', '#0a0d20', '#171f47', '#232e63', '#35427f', '#aab5de', '#5cc4a2', '#04201a', '#3c9379', '#9be8cd', '#6577cf', '#1c2450', '#2f3c82', '#0b1026', '#141a42', '#1f1c4c'), dust: ['#6d55c0', '#2a6fa8', '#a0487a'], big: ['#2c2f6b', '#1f2150', '#4a4488'],
    sky: ['#0b1026', '#101736', '#172047', '#212b5a', '#2e3a70', '#3f4b86'], star: '#8fa3d8', balls: [[38, 17, 8, '#e0925f', '#b86b43', '#f3b98d'], [181, 12, 4, '#5cc4a2', '#3c9379']], land: ['#c4cbdc', '#9aa3ba', '#7a839c', '#626b84'], air: [3, '#fff', '#bcd4ff'] },
  mars: { name: 'Mars', css: css('#1c0f14', '#160b0f', '#3b1f22', '#5b302c', '#8a5040', '#e6c3b2', '#f2c078', '#2b1500', '#b98440', '#ffe6bd', '#d98a5c', '#3d2022', '#7d4334', '#1c0f1a', '#42201f', '#6b3626'), dust: ['#b8583a', '#7a3f6a', '#d08a4a'], big: ['#6b3230', '#4e2328', '#9a5540'],
    sky: ['#2a1420', '#4a2128', '#74352f', '#a05038', '#c87048', '#e39a66'], star: '#f0c8a8', balls: [[38, 15, 5, '#d8c8c0', '#a08c88', '#f0e6e0'], [181, 12, 3, '#cbb8b0', '#94807c']], land: ['#e08a58', '#c06840', '#9c4e32', '#7c3a26'], air: [26, '#f3b98d', '#d98a5c'] },
  ice: { name: 'Ice', css: css('#08192a', '#061320', '#11304a', '#1a4766', '#2f7094', '#b0d6e8', '#7fe3ff', '#03222e', '#3f9fc4', '#d5f7ff', '#5fb8dc', '#123852', '#1f6186', '#07162a', '#0d3350', '#1b5a72'), dust: ['#2f9ac0', '#4ad0a8', '#5a6ad0'], big: ['#1d5470', '#143e58', '#3f8fae'], ringed: true,
    sky: ['#071a30', '#0c2a48', '#124464', '#1b6480', '#2b8a98', '#58b8ae'], star: '#a8dcf0', balls: [[38, 17, 7, '#a9c8f4', '#6f94d0', '#e2eeff'], [181, 12, 4, '#f0e0ff', '#b8a0dc']], land: ['#ffffff', '#cdeaf6', '#9accE4', '#6fa8c8'], air: [60, '#fff', '#d5f7ff'] },
  lava: { name: 'Lava', css: css('#140708', '#0e0506', '#2b1112', '#471b17', '#7a3020', '#e6b8a8', '#ff8a3d', '#2a0c00', '#b84a16', '#ffc894', '#e0602f', '#331413', '#6b2519', '#120608', '#300d0e', '#5a1a10'), dust: ['#c0341a', '#ff7a2e', '#6a1a3a'], big: ['#4a1614', '#330e10', '#c0441c'],
    sky: ['#140608', '#250a0c', '#3c1010', '#5c1a12', '#8a2c14', '#c2501c'], star: '#e08a5a', balls: [[24, 14, 6, '#ffb52e', '#e5683c', '#ffe08a'], [181, 12, 4, '#8a4a52', '#5c2c38']], land: ['#ff8a3d', '#4a1c18', '#33120f', '#ff5a2a'], air: [24, '#ffd35a', '#ff7a2e'] },
  alien: { name: 'Alien', css: css('#160a26', '#10071c', '#2b1649', '#402269', '#6b3da2', '#d3bdef', '#9dff6a', '#102a04', '#57b52c', '#dcffc6', '#a56be8', '#30194f', '#582f90', '#12081f', '#2b1050', '#12474a'), dust: ['#a03ad0', '#2ac08a', '#e04a9a'], big: ['#14524e', '#0d3a3c', '#3fae8a'], ringed: true,
    sky: ['#170a2c', '#2a1048', '#45186a', '#642488', '#8a3a9c', '#b85aa8'], star: '#e0b8ff', balls: [[38, 17, 8, '#5fe0a0', '#2f9a74', '#b8ffd8'], [181, 12, 5, '#ffd35a', '#d08a3a']], land: ['#8af0a0', '#3aa878', '#26785e', '#195a4a'], air: [30, '#9dff6a', '#ff9ad8'] }
};
const here = () => { const id = PLACES[S.state?.settings.world] ? S.state.settings.world : 'moon'; return { id, ...PLACES[id] }; };
/** Whether things may move: what the player picked in Settings, or else what the computer says. */
const moving = () => { const m = S.state?.settings.motion; return m ? m === 'on' : !matchMedia('(prefers-reduced-motion:reduce)').matches; };
let worn_ = ''; /** Puts the colors of the picked world on the app. Does nothing if they are already there. */
function dress() { document.documentElement.classList.toggle('move', moving()); const w = here(); if (w.id === worn_) return; worn_ = w.id; for (const [k, v] of Object.entries(w.css)) document.documentElement.style.setProperty('--' + k, v); paintSky(); }
function worldPicker() {
  return h('div.worlds', { role: 'group', 'aria-label': 'World' }, Object.entries(PLACES).map(([id, w]) => { const c = h('canvas', { width: 17, height: 17, 'aria-hidden': 'true' }); ball(c.getContext('2d'), 8, 8, 7, w.land[0], w.land[2]); return h('button', { 'aria-pressed': String(here().id === id), title: w.name, 'aria-label': w.name, onclick: go(async () => { S.state.settings = await post('/settings', { world: id }); if (S.state.settings.background) S.state.settings.background = (await post('/background', { color: '' })).background; render(); }) }, c); }));
}
function motionPicker() {
  const s = h('select', { 'aria-label': 'Animations', style: 'width:auto;min-width:220px', onchange: go(async () => { S.state.settings = await post('/settings', { motion: s.value }); render(); }) }, h('option', { value: '' }, 'Same as this computer'), h('option', { value: 'on' }, 'On'), h('option', { value: 'off' }, 'Off')); s.value = S.state.settings.motion || '';
  return h('div.stack', { style: 'gap:8px' }, h('h2', 'Animations'), h('div', s));
}
/** One of the small pictures, straight onto another drawing. */
function stamp(g, name, x, y) { ART[name].split('/').forEach((r, j) => [...r].forEach((v, i) => { if (INK[v]) { g.fillStyle = INK[v]; g.fillRect(x + i, y + j, 1, 1); } })); }

// ---- the mouse: the player looks at it, and the stars drift a little the other way
let mouse = null; addEventListener('mousemove', e => { mouse = [e.clientX, e.clientY]; const s = document.getElementById('sky'); if (!s || !moving()) return; s.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); s.style.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3)); }); document.addEventListener('mouseleave', () => { mouse = null; });

/** Through the stars, when a game starts. */
function hyperspace(wait) {
  if (!moving() || document.querySelector('.warp')) return; const W = Math.ceil(innerWidth / 4), H = Math.ceil(innerHeight / 4), c = h('canvas.warp', { width: W, height: H, 'aria-hidden': 'true' }), g = c.getContext('2d'), r = dice(31), col = ['#fff', '#bcd4ff', here().css.green], st = Array.from({ length: 220 }, (_, k) => ({ a: r(6283) / 1000, d: r(1000) / 1000, c: col[k % 3] })), R = Math.hypot(W, H) / 2, LEN = 1700; let t0;
  document.body.append(c); const step = t => { t0 ??= t + wait; const f = (t - t0) / LEN; if (f >= 1) return c.remove(); requestAnimationFrame(step); if (f < 0) return; c.style.opacity = Math.min(1, f * 4, (1 - f) * 4); g.fillStyle = here().css.side; g.fillRect(0, 0, W, H);
    const v = f * f * 2.4; for (const s of st) { const p = (s.d + v) % 1, a = p * p * R, b = Math.max(0, p - .02 - f * .22) ** 2 * R; g.fillStyle = s.c; const n = Math.max(1, Math.ceil(a - b)); for (let k = 0; k < n; k++) g.fillRect(Math.round(W / 2 + Math.cos(s.a) * (b + k)), Math.round(H / 2 + Math.sin(s.a) * (b + k)), 1, 1); } }; requestAnimationFrame(step);
}
