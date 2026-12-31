'use strict';
// Servers, screenshots, and orbs with emotes. Shares the helpers in app.js.

// ---- servers
async function servers(box) {
  const me = seq, sort = S.sort2 || 'played', b = h('div.stack', intro('Servers', sort === 'played' ? 'Ranked by how often Modrinth App players joined in the last two weeks.' : 'The servers Modrinth users follow the most.')); box.append(b);
  b.append(h('div', seg({ played: 'Most played', liked: 'Recommended' }, sort, k => { S.sort2 = k; render(); }))); const wait = h('p.dim', 'Loading servers…'); b.append(wait);
  const { list } = await get('/servers', { sort }); if (me !== seq) return; wait.remove(); if (!list.length) return b.append(h('p.dim', 'No servers right now. Try again later.'));
  b.append(h('div.trio', list.map((x, k) => serverCard(x, sort, k + 1))),
    h('p.sm.dim', 'The list comes from Modrinth. Servers are run by other people, and the number online is what each server says about itself.'));
}
function serverCard(x, sort, no) {
  return h('div.server', h('div.ban', x.icon && h('img.blur', { src: x.icon, alt: '', loading: 'lazy' }), ico(x.icon), no && h(no < 4 ? 'span.no.top' : 'span.no', String(no))), h('div.t', h('h3', x.name), h('p.sm.dim', x.text), h('div.sm', sort === 'played' ? `${n(x.plays)} joins` : `${n(x.likes)} followers`, x.online != null && h('span.dim', ` · says ${n(x.online)} online`), h('span.dim', x.needsPack ? ' · needs its modpack' : x.best ? ` · best on ${x.best}` : ''))),
    h('div.row.end', h('button.quiet', { onclick: go(async () => { await navigator.clipboard.writeText(x.address); toast(`Copied ${x.address}`); }), 'aria-label': `Copy the address of ${x.name}` }, 'Copy address'), h('button.main', { onclick: go(() => addServer(x, sort)), 'aria-label': `Add ${x.name}` }, 'Add')));
}
async function addServer(x, sort) {
  const done = i => toast(`${x.name} is in ${i.name}. Press Play, then open Multiplayer in the game.`, false, 12000);
  if (x.needsPack) {
    if (!x.pack) return toast(`${x.name} needs a modpack that isn't available here.`, true);
    if (!await dialog(`${x.name} needs its own modpack`, h('p', `Space Client makes a new instance with "${x.pack.name}" and puts the server in it. Your other instances stay as they are.`), [['Cancel', null], ['Install it', 1, 'main']])) return;
    const r = await run(post('/servers/pack', { server: x.id, sort })); S.id = r.id; S.view = 'profile'; S.tab = 'installed'; await refresh(); done(r); if (r.manual?.length) byHand(r.manual); return;
  }
  const fits = S.state.instances.filter(i => x.versions.includes(i.mc)), best = x.best || x.versions[0], to = h('select', { 'aria-label': 'Instance' }, fits.map(i => h('option', { value: i.id }, `${i.name} (${i.mc})`)), best && h('option', { value: 'new' }, `New instance on ${best}`));
  if (!to.options.length) return toast(`${x.name} doesn't say which version it needs. Copy its address and add it in the game.`, true);
  if (!await dialog(`Add ${x.name}`, h('div.stack', !fits.length && h('p', S.state.instances.length ? `None of your instances are on a version ${x.name} supports.` : 'You need an instance to join it.'), h('label.f', h('span', 'Put it in'), to)), [['Cancel', null], ['Add', 1, 'main']])) return;
  let i = fits.find(v => v.id === to.value); if (!i) i = await post('/instances', { name: `${x.name} ${best}`.slice(0, 60), mc: best, loader: 'vanilla' });
  const r = await post('/servers/add', { id: i.id, name: x.name, address: x.address }); S.id = i.id; await refresh(); if (r.added) done(i); else toast(`${x.name} was already in ${i.name}.`);
}

// ---- screenshots
let shotUrls = [];
const shotUrl = async s => { const r = await fetch('/api/shot?' + new URLSearchParams({ from: s.from, file: s.file }), { headers: { 'X-Rocket': TOKEN } }); if (!r.ok) throw new Error((await r.json()).error); const u = URL.createObjectURL(await r.blob()); shotUrls.push(u); return u; };
async function shots(box) {
  const me = seq, { list } = await get('/shots'); if (me !== seq) return; shotUrls.forEach(u => URL.revokeObjectURL(u)); shotUrls = [];
  const b = h('div.stack', intro('Screenshots', 'Press F2 in the game to take one. Pictures from all your instances show up here.')); box.append(b);
  if (!list.length) return b.append(h('div.empty', h('h2', 'No screenshots yet'), h('p', 'Press F2 while you play, then come back here.')));
  const grid = h('div.shots'), more = h('button', 'Show more'); let k = 0; b.append(grid, h('div.row', h('span.sp'), more, h('span.sp')));
  const see = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { see.unobserve(e.target); shotUrl(e.target.shot).then(u => { e.target.querySelector('img').src = u; }).catch(() => e.target.closest('.shot').remove()); } }, { root: $('#main'), rootMargin: '300px' });
  const add = () => { for (const s of list.slice(k, k += 24)) { const when = new Date(s.time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }), p = h('button.pic', { 'aria-label': `Open screenshot from ${when}`, onclick: go(() => openShot(s, when)) }, h('img', { alt: '' })); p.shot = s; grid.append(h('div.shot', p, h('b', s.name), h('small', when))); see.observe(p); } more.hidden = k >= list.length; };
  more.onclick = add; add();
}
async function openShot(s, when) { const u = await shotUrl(s), d = dialog(`${s.name}, ${when}`, h('img.big', { src: u, alt: `Screenshot from ${s.name}` }), [['Open folder', 'open'], ['Close', null, 'main']]); $('dialog').classList.add('wide'); if (await d === 'open') await post('/shots/open', { from: s.from }); }

// ---- orbs and emotes
const orb = v => h('span.orbs', h('i', { 'aria-hidden': 'true' }), `${v.toLocaleString('en')} orbs`), EMOTECRAFT = 'pZ2wrerK';
async function emotes(box) {
  const me = seq, e = await get('/emotes'); if (me !== seq) return; S.state.orbs = e.orbs; const own = e.list.filter(x => x.owned), all = S.state.instances;
  const to = h('select', { 'aria-label': 'Instance', style: 'width:auto;max-width:300px', onchange: () => { S.id = to.value; } }, all.map(i => h('option', { value: i.id }, `${i.name} (${i.mc} ${LN[i.loader]})`))); if (cur()) to.value = S.id;
  const b = h('div.stack', intro('Emotes', `Moves your character can do in Java. ${e.today ? `You got today's ${e.daily} orbs. Come back tomorrow for more.` : `Your first Play each day gives you ${e.daily} orbs.`}`, orb(e.orbs))); box.append(b);
  if (own.length) b.append(h('div.note.row', h('span.sp', `You have ${own.length} emote${own.length > 1 ? 's' : ''}. Put ${own.length > 1 ? 'them' : 'it'} in`), all.length ? [to, h('button.main', { onclick: go(useEmotes) }, 'Use in this instance')] : h('button.main', { onclick: go(newProfile) }, 'New instance')));
  const cards = e.list.map(x => { const c = h('canvas', { width: 220, height: 200, 'aria-hidden': 'true' }); return { x, c, el: h('div.emote', c, h('h3', x.name), x.owned ? h('button', { disabled: true }, 'Yours') : h('button.main', { disabled: e.orbs < x.price, onclick: go(async () => { await post('/emotes/buy', { emote: x.id }); toast(`${x.name} is yours.`); render(); }) }, `Get for ${x.price} orbs`)) }; });
  b.append(h('div.emotes', cards.map(x => x.el)), h('p.sm.dim', "Orbs are only for this app: they have no money value and can't be bought. In the game, press B to pick an emote. Emotes use the free Emotecraft mod, and other players need it to see them."));
  const still = !moving(), t0 = performance.now(), step = t => { if (me !== seq) return; const k = (t - t0) / 50; for (const { x, c } of cards) drawPose(c, x, still ? x.len * .4 : k % (x.len + (x.loop ? 0 : 20))); if (!still) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
async function useEmotes() {
  if (!cur().have.includes(EMOTECRAFT) && !await install('mod', EMOTECRAFT, 'Emotecraft')) return;
  const i = cur(), r = await post('/emotes/put', { id: i.id }); toast(`${r.added} emote${r.added > 1 ? 's are' : ' is'} in ${i.name}. In the game, press B and set up your wheel.`, false, 14000);
}
/** One angle of one body part at a moment, eased the way the mod does it. */
function angle(x, part, ax, t) { let a, b; for (const [k, p] of x.moves) if (p[part] && ax in p[part]) { if (k <= t) a = [k, p[part][ax]]; else if (!b) b = [k, p[part][ax]]; } if (!a) return 0; if (!b) return a[1]; const f = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (1 - Math.cos(Math.PI * f)) / 2; }
const BODY = [['head', [0, 0, 0], [-4, -8, -4, 8, 8, 8], [217, 162, 124]], ['torso', [0, 0, 0], [-4, 0, -2, 8, 12, 4], [92, 196, 162]], ['rightArm', [-5, 2, 0], [-3, -2, -2, 4, 12, 4], [217, 162, 124]], ['leftArm', [5, 2, 0], [-1, -2, -2, 4, 12, 4], [217, 162, 124]], ['rightLeg', [-1.9, 12, 0], [-2, 0, -2, 4, 12, 4], [70, 88, 150]], ['leftLeg', [1.9, 12, 0], [-2, 0, -2, 4, 12, 4], [70, 88, 150]]];
const FACES = [[0, 1, 3, 2, .92], [4, 5, 7, 6, .7], [0, 1, 5, 4, 1.08], [2, 3, 7, 6, .6], [0, 2, 6, 4, .78], [1, 3, 7, 5, .84]]; // front, back, top, bottom, sides
function drawPose(c, x, t) {
  const g = c.getContext('2d'), out = [], cy = Math.cos(.45), sy = Math.sin(.45); g.clearRect(0, 0, c.width, c.height);
  for (const [part, pv, [bx, by, bz, w, hh, d], col] of BODY) {
    const [p, y, r] = ['pitch', 'yaw', 'roll'].map(a => angle(x, part, a, t) * Math.PI / 180), put = (a, b, e) => { let X = a, Y = b * Math.cos(p) - e * Math.sin(p), Z = b * Math.sin(p) + e * Math.cos(p); [X, Z] = [X * Math.cos(y) + Z * Math.sin(y), Z * Math.cos(y) - X * Math.sin(y)]; [X, Y] = [X * Math.cos(r) - Y * Math.sin(r), X * Math.sin(r) + Y * Math.cos(r)]; X += pv[0]; Y += pv[1]; Z += pv[2]; return [c.width / 2 + (X * cy + Z * sy) * 5, 62 + (Y + (X * sy - Z * cy) * .12) * 5, Z * cy - X * sy]; };
    const v = [0, 1, 2, 3, 4, 5, 6, 7].map(k => put(bx + (k & 1 ? w : 0), by + (k & 2 ? hh : 0), bz + (k & 4 ? d : 0)));
    FACES.forEach(([a, b, e, f, s], k) => out.push({ z: (v[a][2] + v[b][2] + v[e][2] + v[f][2]) / 4, pts: [v[a], v[b], v[e], v[f]], col: `rgb(${col.map(q => Math.min(255, q * s | 0))})`, eyes: part === 'head' && !k && [[-3, -5], [1, -5]].map(([X, Y]) => [put(X, Y, -4), put(X + 2, Y, -4), put(X + 2, Y + 1.4, -4), put(X, Y + 1.4, -4)]) }));
  }
  const poly = (pts, col) => { g.fillStyle = g.strokeStyle = col; g.lineWidth = .6; g.beginPath(); pts.forEach((q, k) => k ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fill(); g.stroke(); };
  for (const f of out.sort((a, b) => b.z - a.z)) { poly(f.pts, f.col); if (f.eyes) f.eyes.forEach(e => poly(e, '#2b2350')); }
}
