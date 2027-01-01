'use strict';
// The frame around every page (icons on the left, bar on top), the start page, and switching between instances and Space Mods profiles. Shares the helpers in app.js.

// ---- where you were, for the two arrows on top
const trail = []; let spot = -1, stepping = false;
const place = () => ({ view: S.view, id: S.id, tab: S.tab, kind: S.kind }), same = (a, b) => a && JSON.stringify(a) === JSON.stringify(b);
function remember() { const p = place(); if (stepping || same(trail[spot], p)) return; trail.splice(spot + 1); trail.push(p); if (trail.length > 50) trail.shift(); spot = trail.length - 1; }
function step(d) { const p = trail[spot + d]; if (!p) return; spot += d; Object.assign(S, p); if (!cur()) S.id = S.state.instances[0]?.id || null; S.cid = null; stepping = true; try { render(); } finally { stepping = false; } }
const goTo = (v, more = {}) => { Object.assign(S, { view: v, cid: null }, more); render(); };

// ---- icons on the left
function side() {
  const bed = S.state.settings.edition === 'bedrock', item = (on, t, pic, f) => h('button.nav', { 'aria-current': String(on), title: t, 'aria-label': t, onclick: f }, art(pic), h('span.tip', { 'aria-hidden': 'true' }, t)), nav = (v, t) => item(S.view === v, t, v, () => goTo(v)), ready_ = !bed && S.state.login.name;
  $('#side').replaceChildren(item(bed ? S.view === 'bedrock' : S.view === 'home', 'Home', 'rocket', () => goTo(bed ? 'bedrock' : 'home')),
    ...(ready_ ? [item(['instances', 'profile'].includes(S.view), 'Instances', 'instances', () => goTo('instances')), ...['mod', 'resourcepack', 'shader', 'modpack'].map(k => item(S.view === 'get' && S.kind === k, KN[k], k, () => openGet(k))), nav('servers', 'Servers'), nav('emotes', 'Store'), nav('skins', 'Skins'), nav('shots', 'Screenshots'), nav('studio', 'Create')] : []),
    h('span.sp'), ...(ready_ ? [h('button.nav.plus', { title: 'New instance', 'aria-label': 'New instance', onclick: go(newProfile) }, '+', h('span.tip', { 'aria-hidden': 'true' }, 'New instance'))] : []), nav('settings', 'Settings'));
  top_(); fly(); if (cur() && S.state.settings.current !== S.id) { S.state.settings.current = S.id; post('/settings', { current: S.id }).catch(() => { }); }
}
const CRUMB = { home: 'Home', instances: 'Instances', servers: 'Servers', shots: 'Screenshots', emotes: 'Store', account: 'Account', skins: 'Skins', studio: 'Create', settings: 'Settings', bedrock: 'Bedrock' };
function top_() {
  const st = S.state.settings, bed = st.edition === 'bedrock', who = !bed && S.state.login.name, i = who && cur(), ed = (k, t) => h('button', { 'aria-pressed': String(st.edition === k), onclick: edition(k) }, art(k), t);
  const crumb = S.view === 'profile' && cur() ? [h('button.quiet', { onclick: () => goTo('instances') }, 'Instances'), h('span.dim', '/'), h('b', { title: cur().name }, cur().name)] : [h('b', S.view === 'get' ? KN[S.kind] : CRUMB[S.view] || 'Home')];
  $('#top').replaceChildren(...[h('div.brand', art('rocket'), h('span', 'Space Client')), i && h('button.pickone', { title: 'Switch instance', 'aria-haspopup': 'dialog', onclick: e => switcher(e.currentTarget) }, icon(i), h('b', i.name), h('i.down')),
    h('button.arrow', { 'aria-label': 'Back', title: 'Back', disabled: spot < 1, onclick: () => step(-1) }, '‹'), h('button.arrow', { 'aria-label': 'Forward', title: 'Forward', disabled: spot >= trail.length - 1, onclick: () => step(1) }, '›'), h('div.crumb', crumb), h('span.sp'),
    who && h('button.quiet.purse', { title: 'Store', onclick: () => goTo('emotes') }, orb(S.state.orbs)), h('div.seg.edition', ed('java', 'Java'), ed('bedrock', 'Bedrock')), who && h('button.quiet.meTag', { title: `Signed in as ${who}`, onclick: () => goTo('account') }, face(who), h('b', who), h('i.dot', { 'aria-hidden': 'true' }))].filter(Boolean));
}
/** The front of the player's head, from the skin the app already loaded. */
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
const boostSwitch = () => h('div.tile', h('h3', 'FPS Boost'), seg({ '': 'Off', high: 'High', max: 'Max' }, S.state.settings.boost, k => go(async () => { S.state.settings = await post('/settings', { boost: k }); render(); })()), h('p.sm.dim', S.state.settings.boost === 'max' ? 'The most FPS. You see less far, and animals and mobs show from 32 blocks away.' : S.state.settings.boost === 'high' ? 'More FPS with small changes to how the game looks.' : 'Quicker settings and free speed mods for Fabric instances. It counts from the next start.'), cur()?.loader === 'fabric' && !/ FPS$/.test(cur().name) && h('button', { onclick: go(fpsInstance) }, 'Make an FPS instance'));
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
  ['mod', 'FPS Boost', 'Pick High or Max above. The game starts with quicker settings and shows less of what is far away.', () => goTo('home')],
  ['shader', 'Your own start screen', 'In the game, the small buttons in the top corner change the menu, the background and what your character does.', () => goTo('home')],
  ['servers', 'Servers show their logo', 'While you join a server, you see its name, address and picture.', () => goTo('servers')]
];
async function home(box) {
  const i = cur(), name = S.state.login.name; if (!i || !name) return profile(box); const hour = new Date().getHours();
  const out = news(); if (out) box.append(out); box.append(h('div.row.hello', h('h1', hour < 5 || hour > 17 ? `Good evening, ${name}` : hour < 12 ? `Good morning, ${name}` : `Good afternoon, ${name}`)));
  playerCard(box, h('div.logo', { 'aria-hidden': 'true' }, 'SPACE CLIENT'), launchBar(i), h('button.gear', { title: 'Instance settings', 'aria-label': 'Instance settings', onclick: () => goTo('profile', { tab: 'options' }) }, art('settings')));
  const joins = h('div.trio'), top3 = h('div.stack', { hidden: true }, h('div.row', h('h2.sp', 'Most played servers'), h('button.quiet', { onclick: () => goTo('servers') }, 'Show more')), joins);
  box.append(h('div.stack', h('div.two', boostSwitch(), profileSwitch(i)), onlineTile(i), h('h2', 'Latest news'), h('div.trio', NEWS.map(([w, t, d, f]) => h('div.story', world(w), h('h3', t), h('p.sm.dim', d)))), top3));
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
    pane.replaceChildren(h('div.big', icon(i)), h('h2', i.name), h('p.sm.dim', `Minecraft ${i.mc} · ${LN[i.loader]}${i.loaderVersion ? ' ' + i.loaderVersion : ''}`), h('p.sm.dim', i.lastPlayed ? `Last played ${new Date(i.lastPlayed).toLocaleDateString([], { dateStyle: 'medium' })}` : 'Not played yet'),
      h('button', { onclick: () => open(i) }, 'Mods, packs and shaders'), h('button', { disabled: i.running, onclick: () => goTo('profile', { tab: 'version' }) }, 'Change version'), h('button', { onclick: go(() => editProfile(i)) }, 'Name and picture'), h('button', { onclick: go(() => post('/instances/open', { id: i.id })) }, 'Open folder'),
      h('div.row.end', h('button.gear', { title: 'Instance settings', 'aria-label': 'Instance settings', onclick: () => goTo('profile', { tab: 'options' }) }, art('settings')), h('button.main', { disabled: i.running, onclick: go(() => playNow(i)) }, i.running ? 'Running' : 'Launch game')));
  }
  box.append(h('div.row.tools', q, by, h('button', { onclick: go(importer) }, 'Import'), h('button.main', { onclick: go(newProfile) }, 'New instance')), h('div.shelf', grid, pane)); draw();
}
