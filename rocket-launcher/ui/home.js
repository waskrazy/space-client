'use strict';
// The frame around every page (icons on the left, bar on top), the start page, and switching between instances and Space Mods profiles. Shares the helpers in app.js.

// ---- where you were, for the two arrows on top
const trail = []; let spot = -1, stepping = false;
const place = () => ({ view: S.view, id: S.id, tab: S.tab, kind: S.kind }), same = (a, b) => a && JSON.stringify(a) === JSON.stringify(b);
function remember() { const p = place(); if (stepping || same(trail[spot], p)) return; trail.splice(spot + 1); trail.push(p); if (trail.length > 50) trail.shift(); spot = trail.length - 1; }
function step(d) { const p = trail[spot + d]; if (!p) return; spot += d; Object.assign(S, p); if (!cur()) S.id = S.state.instances[0]?.id || null; S.cid = null; stepping = true; try { render(); } finally { stepping = false; } }
const goTo = (v, more = {}) => { Object.assign(S, { view: v, cid: null }, more); render(); };

// ---- tabs on top, and a row below them with the pages of that tab
const tabs = () => [
  ['Play', 'rocket', [['home', 'Home']]],
  ['Instances', 'instances', [['instances', 'Instances'], ['shots', 'Screenshots'], ['studio', 'Create']]],
  ...['mod', 'resourcepack', 'shader', 'modpack'].map(k => [KN[k], k, [['get', KN[k], k]]]),
  ['FPS', 'fps', [['fps', 'FPS']]], ['Servers', 'servers', [['servers', 'Servers']]],
  ['Store', 'emotes', [['emotes', 'Store'], ['skins', 'Skins']]], ['Settings', 'settings', [['settings', 'Settings']]]
];
function side() {
  const st = S.state.settings, bed = st.edition === 'bedrock', who = !bed && S.state.login.name, i = who && cur(), at = S.view === 'profile' ? 'instances' : S.view, ed = (k, t) => h('button', { 'aria-pressed': String(st.edition === k), onclick: edition(k) }, art(k), t);
  const all = tabs(), list = who ? all : [['Play', 'rocket', [[bed ? 'bedrock' : 'home', 'Home']]], all.at(-1)], here_ = p => p[0] === at && (!p[2] || p[2] === S.kind), on = list.find(t => t[2].some(here_)), open = ([v, , k]) => k ? openGet(k) : goTo(v);
  $('#top').replaceChildren(h('button.brand', { title: 'Home', 'aria-label': 'Home', onclick: () => goTo(bed ? 'bedrock' : 'home') }, art('rocket'), h('span', 'Space Client')),
    h('nav.tops', list.map(t => h('button.top', { 'aria-current': String(t === on), title: t[0], 'aria-label': t[0], onclick: () => open(t[2][0]) }, art(t[1]), h('span', t[0])))),
    ...(who ? [h('button.quiet.meTag', { title: `Signed in as ${who}`, onclick: () => goTo('account') }, face(who), h('b', who), h('i.dot', { 'aria-hidden': 'true' }))] : []));
  $('#side').replaceChildren(...[h('button.arrow', { 'aria-label': 'Back', title: 'Back', disabled: spot < 1, onclick: () => step(-1) }, '‹'), h('button.arrow', { 'aria-label': 'Forward', title: 'Forward', disabled: spot >= trail.length - 1, onclick: () => step(1) }, '›'),
    i && h('button.pickone', { title: 'Switch instance', 'aria-haspopup': 'dialog', onclick: e => switcher(e.currentTarget) }, icon(i), h('b', i.name), h('i.down')), who && h('button.quiet.plus', { title: 'New instance', 'aria-label': 'New instance', onclick: go(newProfile) }, '+'),
    on && on[2].length > 1 && h('div.subs', on[2].map(p => h('button.nav', { 'aria-current': String(here_(p)), onclick: () => open(p) }, p[1]))), h('span.sp'),
    who && h('button.quiet.purse', { title: 'Store', onclick: () => goTo('emotes') }, orb(S.state.orbs)), h('div.seg.edition', ed('java', 'Java'), ed('bedrock', 'Bedrock'))].filter(Boolean));
  if (!$('.corner')) document.body.append(h('div.corner', { 'aria-hidden': 'true' }, art('rocket'), h('span', h('b', 'SPACE'), ' CLIENT')));
  const land = S.view === 'home' && !!i; document.body.classList.toggle('atHome', land); const old = $('#peaks'); if (!land) old?.remove(); else if (old?.dataset.world !== here().id) { old?.remove(); $('#sky').after(peaks()); }
  if (cur() && st.current !== S.id) { st.current = S.id; post('/settings', { current: S.id }).catch(() => { }); }
}
/** Mountains in steps along the bottom of the start page, in the colors of the world you picked. */
function peaks() {
  const W = 480, H = 150, w = here(), c = h('canvas', { width: W, height: H, 'aria-hidden': 'true' }), g = c.getContext('2d'); c.id = 'peaks'; c.dataset.world = w.id;
  [[62, 46, 52, 0, 3], [88, 32, 34, .3, 3], [112, 22, 25, .56, 2], [134, 12, 16, .82, 2]].forEach(([y, tall, wide, k, q], n) => {
    const col = mix(w.sky[5], w.css.side, k), lit = mix(col, w.land[0], .2), r = dice(97 + n * 31), tops = []; for (let x = -wide; x < W + wide * 2; x += wide + r(wide)) tops.push([x, tall - r(tall >> 1), 1.1 + r(5) / 10]);
    for (let x = 0; x < W; x += q) { let up = 0; for (const [px, ph, s] of tops) up = Math.max(up, ph - Math.abs(x - px) / s); const top = y - Math.floor(up / q) * q; g.fillStyle = col; g.fillRect(x, top, q, H); const cap = n < 2 ? Math.round((up - tall * .7) / q) * q : 0; g.fillStyle = lit; g.fillRect(x, top, q, 1); if (cap > 0) { g.fillStyle = mix(col, '#ffffff', n ? .4 : .55); g.fillRect(x, top, q, cap); } }
  }); return c;
}/** The front of the player's head, from the skin the app already loaded. */
function face(name) {
  const c = h('canvas.face', { width: 8, height: 8, 'aria-hidden': 'true' }), g = c.getContext('2d'); g.fillStyle = '#6d7fae'; g.fillRect(0, 0, 8, 8);
  worn(name).then(w => w.png && loadImg(w.png)).then(im => { if (!im) return; g.imageSmoothingEnabled = false; g.drawImage(im, 8, 8, 8, 8, 0, 0, 8, 8); if (im.height !== 32 || !solid(im, 32, 0, 32, 16)) g.drawImage(im, 40, 8, 8, 8, 0, 0, 8, 8); }).catch(() => { }); return c;
}
let asking = null;
/** The skin the player wears, asked for again after five minutes. */
function worn(name) {
  if (S.worn?.name === name && Date.now() - S.worn.at < 300e3) return Promise.resolve(S.worn.skin);
  return asking = asking || get('/skins/worn').then(w => { S.worn = { name, skin: w, at: Date.now() }; return w; }, e => { if (S.worn?.name === name) return S.worn.skin; S.worn = { name, skin: {}, at: Date.now() - 270e3 }; throw e; }).finally(() => { asking = null; });
}

// ---- switching
/** A list of your instances under the button that opened it. */
function switcher(from) {
  const old = $('.menu'); if (old) { old.close(); return; } const r = from.getBoundingClientRect(), d = h('dialog.menu', { 'aria-label': 'Switch instance' }), shut = () => { if (d.open) d.close(); };
  d.append(h('div.list', S.state.instances.map(i => h('button', { 'aria-current': String(i.id === S.id), onclick: () => { S.id = i.id; shut(); render(); } }, icon(i), h('span', h('b', i.name), h('small', `${i.mc} · ${LN[i.loader]}`))))), h('button.quiet', { onclick: () => { shut(); newProfile().catch(oops); } }, 'New instance'));
  d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d) shut(); }); document.body.append(d); d.showModal();
  const w = Math.max(280, Math.min(380, r.width)), hh = d.offsetHeight; d.style.width = w + 'px'; d.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px'; d.style.top = (r.bottom + 6 + hh > innerHeight ? Math.max(8, r.top - hh - 6) : r.bottom + 6) + 'px';
}
const GP = ['Main', 'PvP', 'Building'];
/** Which Space Mods profile the game starts with. */
const profileSwitch = i => h('div.tile', h('h3', 'Space Mods profile'), i.gameProfile == null ? h('p.sm.dim', 'Needs a Fabric instance on Minecraft 26.3 or 26.4.') : [seg(Object.fromEntries(GP.map((t, k) => [k, t])), String(i.gameProfile), k => go(async () => { Object.assign(cur(), await post('/game-profile', { id: i.id, n: +k })); render(); })()), h('p.sm.dim', 'Each one keeps its own mods and places on the screen. It counts from the next start.')]);
const boostSwitch = () => h('div.tile', h('h3', 'FPS Boost'), seg({ '': 'Off', high: 'High', max: 'Max' }, S.state.settings.boost, k => go(async () => { S.state.settings = await post('/settings', { boost: k }); render(); })()), h('p.sm.dim', S.state.settings.boost === 'max' ? 'The most FPS. You see less far, and animals and mobs show from 32 blocks away.' : S.state.settings.boost === 'high' ? 'More FPS with small changes to how the game looks.' : 'Quicker settings and free speed mods for Fabric instances. It counts from the next start.'), S.view !== 'fps' && h('button', { onclick: () => goTo('fps') }, 'All FPS settings'));
/** Everything about speed in one place. */
async function fpsPage(box) {
  const i = cur(), b = h('div.stack', intro('FPS', i ? i.name : '')); box.append(b); if (!i) return void b.append(h('p.dim', 'Make an instance first.')); const me = seq, f = await get('/fps', { id: i.id }); if (me !== seq) return;
  const fabric = i.loader === 'fabric', send = (p, d) => go(async () => { await run(post(p, { id: i.id, ...d })); await refresh(); render(); }), line = (ok, t, d) => h('div.row.fact', h(ok ? 'span.yes' : 'span.no', ok ? '\u2713' : '!'), h('span.sp', h('b', t), h('div.sm.dim', d)));
  const less = async () => { if (await dialog('Use only the speed mods?', h('div.stack', h('p', `In ${i.name}, this turns off other mods (${f.others}) and resource packs (${f.packs}). Nothing is deleted, and one button puts them all back.`), h('p', 'Put your mods back before you open a world that has blocks or items from a mod, or those can disappear from it.')), [['Cancel', null], ['Turn them off', 1, 'main']])) await send('/fps/lean', { on: true })(); };
  b.append(h('div.two', boostSwitch(), h('div.tile', h('h3', 'Only speed mods'), !fabric ? h('p.sm.dim', 'This needs a Fabric instance.') : f.lean !== null ? [h('p.sm.dim', `On. ${f.lean} of your mods are waiting.`), h('button.main', { disabled: i.running, onclick: send('/fps/lean', { on: false }) }, 'Put my mods back')] : [h('p.sm.dim', f.others || f.packs ? `Other mods that are on: ${f.others}. Resource packs: ${f.packs}. They cost FPS.` : 'Only speed mods are on. Nothing slows this instance down.'), (f.others > 0 || f.packs > 0) && h('button.main', { disabled: i.running, onclick: go(less) }, 'Turn the others off')])),
    h('div.two', h('div.tile', h('h3', 'View distance'), !f.started ? h('p.sm.dim', 'Start this instance once first.') : [seg({ 4: '4', 5: '5', 6: '6', 8: '8', 12: '12', 16: '16' }, String(f.far), k => send('/fps/far', { n: +k })()), h('p.sm.dim', 'How many chunks you see. Fewer is faster.')]), h('div.tile', h('h3', 'FPS instance'), h('p.sm.dim', 'A separate light copy with only the speed mods and Space Mods.'), h('button', { disabled: !fabric, onclick: go(fpsInstance) }, 'Make an FPS instance'))),
    h('div.tile', h('h3', 'What makes this instance fast'), line(f.speed >= 5, 'Speed mods', f.speed >= 5 ? 'All 5 are on: Sodium, Lithium, FerriteCore, EntityCulling and ImmediatelyFast.' : 'Some are missing. They are added when you press Play with FPS Boost on.'), line(f.engine === 'vulkan', 'Vulkan engine', f.engine === 'vulkan' ? 'On. Minecraft draws with the newer, faster way.' : 'Off. FPS Boost turns it on in Minecraft 26.3 and up, unless a shader needs the old way.'), line(f.started && !f.vsync, 'No VSync', !f.started ? 'Start this instance once first.' : f.vsync ? 'VSync holds your FPS down to your screen. FPS Boost turns it off.' : 'Your FPS is not held down to your screen.'), h('p.sm.dim', 'In the game, open Space Mods and pick FPS to see your FPS live and change more.')));
}
async function fpsInstance() {
  const i = cur(); if (!await dialog('Make an FPS instance?', h('div.stack', h('p', `A light copy of ${i.name} for the most FPS: the same version, controls and servers, but only the speed mods and Space Mods.`), h('p', 'It has no worlds, packs or other mods. Your instance stays as it is, and you can switch at the top.')), [['Cancel', null], ['Make it', 1, 'main']])) return;
  const r = await run(post('/instances/light', { id: i.id })); S.id = r.id; await refresh(); toast(`${r.name} is ready. Press Play.`);
}

/** Your own world, open to friends. The mod that gives it an address is e4mc (qANg5Jrr). */
const onlineTile = i => h('div.tile', h('h3', 'Play with friends'), i.gameProfile == null ? h('p.sm.dim', 'Needs a Fabric instance on Minecraft 26.3.') : i.have.includes('qANg5Jrr') ? h('p.sm.dim', 'Ready. In your world, press Esc, then Play with friends, then Go online. You get an address to send to up to 7 friends on Java.') : [h('p.sm.dim', 'Open your own world to friends on Java, free and without a server. This adds the free mod e4mc, which passes their connection to your PC.'), h('button', { disabled: i.running, onclick: go(() => kit('online')) }, 'Add online worlds')]);

// ---- the start page
/** The big green button, with the little one beside it that switches the instance. */
function launchBar(i) {
  return h('div.launch', h('button.main', { disabled: i.running, onclick: go(() => playNow(i)) }, h('b', i.running ? 'Running' : 'LAUNCH GAME'), h('small', `${i.name} · ${i.mc} ${LN[i.loader]}`)), h('button.main.more', { 'aria-label': 'Switch instance', title: 'Switch instance', 'aria-haspopup': 'dialog', onclick: e => switcher(e.currentTarget.parentNode) }, h('i.down')));
}
const NEWS = [
  ['fps', 'Everything for FPS in one place', 'FPS Boost, only speed mods, view distance and what slows your game down.', () => goTo('fps')],
  ['shader', 'Your own start screen', 'In the game, the small buttons in the top corner change the menu, the background and what your character does.', () => goTo('home')],
  ['servers', 'Servers show their logo', 'While you join a server, you see its name, address and picture.', () => goTo('servers')]
];
/** What the game gets from Space Client, in one strip. */
const builtIn = i => h('div.builtin', h('h2', i.gameProfile == null ? 'Space Mods need a Fabric instance on Minecraft 26.3 or 26.4' : 'Built in and ready'), h('div.strip', [['FPS', 'Sodium and more'], ['MODS', 'Space Mods'], ['WASD', 'Keystrokes'], ['CPS', 'Click counter'], ['XYZ', 'Coordinates'], ['GEAR', 'Armor status'], ['ZOOM', 'Look closer'], ['LOOKS', 'Hats, wings, pets'], ['MENU', 'Right Shift']].map(([a, b]) => h('div', h('b', a), h('small', b)))));
async function home(box) {
  const i = cur(), name = S.state.login.name; if (!i || !name) return profile(box); const hour = new Date().getHours();
  const out = news(); if (out) box.append(out);
  playerCard(box, h('div.pitch', h('p.hi', hour < 5 || hour > 17 ? `Good evening, ${name}` : hour < 12 ? `Good morning, ${name}` : `Good afternoon, ${name}`), h('h1', { 'aria-label': 'Space Client' }, h('span', 'SPACE'), h('span', 'CLIENT')), h('p.say', 'FPS Boost, Space Mods, looks and your own online world in one client.'),
    h('div.row.go', launchBar(i), h('button.gear', { title: 'Instance settings', 'aria-label': 'Instance settings', onclick: () => goTo('profile', { tab: 'options' }) }, art('settings'))), h('div.ready', h('span', i.running ? 'Minecraft is running' : `Minecraft ${i.mc}, ready to go`), h('i', { 'aria-hidden': 'true' }))));
  $('.me', box)?.classList.add('hero'); box.append(builtIn(i));  const joins = h('div.trio'), top3 = h('div.stack', { hidden: true }, h('div.row', h('h2.sp', 'Most played servers'), h('button.quiet', { onclick: () => goTo('servers') }, 'Show more')), joins);
  const last = S.state.instances.filter(x => x.id !== i.id).slice(0, 3);
  box.append(h('div.stack', last.length > 0 && h('div.stack', h('h2', 'Jump back in'), h('div.trio', last.map(x => h('div.again', icon(x), h('span.sp', h('b', x.name), h('small.dim', `${x.mc} \u00b7 ${LN[x.loader]}`)), h('button', { onclick: () => { S.id = x.id; render(); scrollTo(0, 0); } }, 'Select'), h('button.main', { disabled: x.running, 'aria-label': `Play ${x.name}`, onclick: go(() => { S.id = x.id; return playNow(x); }) }, h('i.tri')))))), h('div.two', boostSwitch(), profileSwitch(i)), onlineTile(i), h('h2', 'Latest news'), h('div.trio', NEWS.map(([w, t, d, f]) => h('div.story', world(w), h('h3', t), h('p.sm.dim', d)))), top3));
  const me = seq, { list } = await get('/servers', { sort: 'played' }).catch(() => ({ list: [] })); if (me !== seq || !list.length) return; top3.hidden = false; joins.append(...list.slice(0, 3).map(x => serverCard(x, 'played')));
}
/** A line on top when a new Minecraft is out. */
function news() {
  if (!S.news) return null; const some = S.state.instances.length > 0;
  return h('div.note.row', { style: 'margin-bottom:16px' }, h('span.sp', h('strong', `Minecraft ${S.news} is out. `), some ? 'Your instances stay on the versions they have now.' : 'You can pick it, or any older version.'), h('button', { onclick: go(async () => { await post('/news/seen'); S.news = null; render(); }) }, some ? 'Stay on my version' : 'OK'), some && h('button', { onclick: go(async () => { const mc = S.news; await post('/news/seen'); S.news = null; render(); await newProfile(mc); }) }, `Try ${S.news} in a new instance`));
}

// ---- every instance in one place: cards, and the picked one beside them
let find_ = '', order_ = 'played';
async function instances(box) {
  const l = S.state.instances; playerCard(box); if (!l.length) return profile(box);
  const grid = h('div.posters'), pane = h('aside.pane'), q = h('input', { type: 'search', placeholder: 'Search instances', 'aria-label': 'Search instances', value: find_, oninput: () => { find_ = q.value; draw(); } }), by = h('select', { 'aria-label': 'Sort', onchange: () => { order_ = by.value; draw(); } }, h('option', { value: 'played' }, 'Last played'), h('option', { value: 'name' }, 'Name'), h('option', { value: 'version' }, 'Version')); by.value = order_;
  const open = i => goTo('profile', { id: i.id, tab: 'installed' });
  function draw() {
    const w = find_.trim().toLowerCase(), s = l.filter(i => `${i.name} ${i.mc} ${LN[i.loader]}`.toLowerCase().includes(w)); if (order_ === 'name') s.sort((a, b) => a.name.localeCompare(b.name)); if (order_ === 'version') s.sort((a, b) => b.mc.localeCompare(a.mc, 'en', { numeric: true }));
    grid.replaceChildren(...s.map(i => h('div.poster', { 'aria-current': String(i.id === S.id) }, h('button.open', { title: i.name, 'aria-pressed': String(i.id === S.id), onclick: () => { S.id = i.id; draw(); side(); }, ondblclick: () => open(i) }, h('span.pic', world(['mod', 'shader', 'servers', 'emotes', 'resourcepack', 'skins'][[...i.id].reduce((a, v) => a + v.charCodeAt(0), 0) % 6]), planet(icon(i), i.id)), h('span.t', h('b', i.name), h('small', `${i.mc} · ${LN[i.loader]}`))), h('button.main.go', { disabled: i.running, title: 'Play', 'aria-label': `Play ${i.name}`, onclick: go(async () => { S.id = i.id; await playNow(i); }) }, h('i.tri')))),
      h('div.poster.new', h('button.open', { onclick: go(newProfile) }, h('span.pic', '+'), h('span.t', h('b', 'New instance'))))); if (!s.length) grid.prepend(h('p.dim', 'Nothing found. Try a different word.'));
    const i = cur(); if (!i) return; const kinds = i.counts || {};
    pane.replaceChildren(h('div.big', icon(i)), h('h2', i.name), h('p.sm.dim', `Minecraft ${i.mc} · ${LN[i.loader]}${i.loaderVersion ? ' ' + i.loaderVersion : ''}`), h('p.sm.dim', i.lastPlayed ? `Last played ${new Date(i.lastPlayed).toLocaleDateString([], { dateStyle: 'medium' })}` : 'Not played yet'), ...(i.minutes > 0 ? [h('p.sm.dim', playedFor(i.minutes))] : []),
      h('button', { onclick: () => open(i) }, 'Mods, packs and shaders'), h('button', { disabled: i.running, onclick: () => goTo('profile', { tab: 'version' }) }, 'Change version'), h('button', { onclick: go(() => editProfile(i)) }, 'Name and picture'), h('button', { onclick: go(() => copyInstance(i)) }, 'Make a copy'), h('button', { onclick: go(() => post('/instances/open', { id: i.id })) }, 'Open folder'),
      h('div.row.end', h('button.gear', { title: 'Instance settings', 'aria-label': 'Instance settings', onclick: () => goTo('profile', { tab: 'options' }) }, art('settings')), h('button.main', { disabled: i.running, onclick: go(() => playNow(i)) }, i.running ? 'Running' : 'Launch game')));
  }
  box.append(h('div.row.tools', q, by, h('button', { onclick: go(importer) }, 'Import'), h('button.main', { onclick: go(newProfile) }, 'New instance')), h('div.shelf', grid, pane)); draw();
}
