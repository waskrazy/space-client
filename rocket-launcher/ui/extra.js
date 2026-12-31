'use strict';
// Screens for adding content, editing an instance, skins and signing in. Shares the helpers in app.js.

// ---- one page each for mods, resource packs, shaders and modpacks
const ABOUT = { mod: 'New features, better performance and more.', resourcepack: 'Change how blocks, items and menus look.', shader: 'Better light, water and shadows. Needs the Iris mod, which is one click below.', modpack: 'Ready-made sets of mods. Each one gets its own instance with the right version.' };
const openGet = kind => { if (S.kind !== kind || S.view !== 'get') S.q = ''; S.view = 'get'; S.kind = kind; S.cid = null; render(); };
async function getPage(box) {
  const kind = S.kind, b = h('div.stack'), i = kind === 'modpack' ? null : cur(), all = S.state.instances; box.append(b);
  const to = h('select', { 'aria-label': 'Add to instance', style: 'width:auto;max-width:300px', onchange: () => { S.id = to.value; render(); } }, all.map(x => h('option', { value: x.id }, `${x.name} (${x.mc} ${LN[x.loader]})`))); if (i) to.value = i.id;
  b.append(intro(KN[kind], ABOUT[kind], h('button', { onclick: () => $('#picker').click() }, kind === 'modpack' ? 'Open a modpack file' : 'Add from computer')));
  if (kind !== 'modpack') b.append(i ? h('div.row', h('span.dim', 'Add to'), to, h('button.quiet', { onclick: () => { S.view = 'profile'; S.tab = 'installed'; render(); } }, "See what's installed")) : h('div.note', "You don't have an instance yet. Press Install on anything and Space Client makes a matching one for you."));
  if (i) helpers(b, i, kind);
  await browse(b, kind, i);
}
function helpers(b, i, kind) {
  if (kind === 'mod' && i.loader === 'vanilla') b.append(h('p.dim', `${i.name} is plain Minecraft. When you install a mod, Space Client offers to add the mod loader it needs.`));
  if (kind === 'mod' && i.loader !== 'vanilla') b.append(h('div.two.kits', S.state.kits.map(k => h('button.kit', { onclick: go(() => kit(k.id)) }, h('b', k.name), h('small', k.text)))));
  if (kind === 'shader') b.append(h('div', h('button', { onclick: go(async () => { if (i.loader === 'vanilla' && !await addLoader(i, null, 'Iris')) return; await kit('shaders'); }) }, 'Add Iris, so shaders work')));
}
const ORDER = ['fabric', 'neoforge', 'forge', 'quilt'];
/** Mods need a loader. Offer to add the right one, instead of sending people to find it. */
async function addLoader(i, supports, title) {
  let l = 'fabric'; if (supports) { l = ORDER.find(k => supports.some(s => s.mc === i.mc && s.loader === k)); if (!l) { await mismatch({ title, supports }, 'mod'); return false; } }
  if (!await dialog(`Add ${LN[l]} to ${i.name}?`, h('p', `${title} needs a mod loader. ${LN[l]} is free, keeps this instance on ${i.mc}, and leaves your worlds alone.`), [['Cancel', null], [`Add ${LN[l]}`, 1, 'main']])) return false;
  await run(post('/move/apply', { id: i.id, mc: i.mc, loader: l, loaderVersion: '' })); await refresh(); return true;
}
/** First install without any profile: make one that fits. */
async function profileFor(kind, pid, title) {
  const s = await get('/supports', { pid, kind }), o = s.find(x => x.mc === s[0]?.mc && x.loader === 'fabric') || s[0]; if (!o) throw new Error(`${title || 'This'} has no downloadable versions.`);
  const n = await post('/instances', { name: `Minecraft ${o.mc}`, mc: o.mc, loader: o.loader || (kind === 'shader' ? 'fabric' : 'vanilla') }); S.id = n.id; S.state = await get('/state'); side(); toast(`Made an instance for Minecraft ${o.mc}.`);
}

// ---- name and picture of an instance
async function editProfile(i) {
  let icon_ = i.icon || ''; const name = h('input', { value: i.name, maxlength: 60 }), big = h('div'), show = () => { const e = icon({ ...i, icon: icon_ }); e.style.cssText = 'width:112px;height:112px;border-radius:8px'; big.replaceChildren(e); };
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: go(async () => { const f = file.files[0]; file.value = ''; if (!f) return; let im; try { im = await createImageBitmap(f); } catch { throw new Error("That picture can't be opened. Try a PNG or JPG."); } const c = document.createElement('canvas'), k = Math.min(im.width, im.height); c.width = c.height = 128; const g = c.getContext('2d'); g.imageSmoothingEnabled = k > 128; g.imageSmoothingQuality = 'high'; g.drawImage(im, (im.width - k) / 2, (im.height - k) / 2, k, k, 0, 0, 128, 128); icon_ = c.toDataURL('image/png'); show(); }) });
  const blocks = h('div.blocks', [...'ebjcadolmhfk'].map(x => `pix:${x}`).map((p, k) => h('button', { 'aria-label': `Pattern ${k + 1}`, onclick: () => { icon_ = p; show(); } }, h('img.px', { src: pix(p), alt: '' }))));
  const save = go(async () => { await post('/instances/update', { id: i.id, name: name.value, ...(icon_ !== (i.icon || '') ? { icon: icon_ } : {}) }); $('dialog').done(); toast('Saved.'); await refresh(); });
  show(); const d = dialog('Name and picture', h('div.stack', h('div.row', { style: 'align-items:start;gap:18px' }, big, h('div.stack', { style: 'flex:1;min-width:200px' }, h('label.f', h('span', 'Name'), name), h('div', h('button', { onclick: () => file.click() }, 'Choose a picture'), file))), h('div', h('p.sm.dim', { style: 'margin-bottom:6px' }, 'Or pick a pattern'), blocks), h('div.row', h('span.sp'), h('button', { onclick: () => $('dialog').done() }, 'Cancel'), h('button.main', { onclick: save }, 'Save')))); name.select(); return d;
}

// ---- skins
const loadImg = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error("That picture can't be opened.")); im.src = src; });
const pixels = (im, x, y, w, hh) => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(x, y, w, hh).data; };
const solid = (...a) => pixels(...a).every((v, k) => k % 4 !== 3 || v >= 128);
/** Front and back of a skin, drawn from the flat picture. */
function drawSkin(im, slim) {
  const c = h('canvas.skin', { width: 36, height: 32 }), g = c.getContext('2d'), old = im.height === 32, a = slim ? 3 : 4; const hat = !old || !solid(im, 32, 0, 32, 16); g.imageSmoothingEnabled = false; // old skins often fill the unused hat area with one color; the game skips it then
  const p = (sx, sy, w, hh, x, y, flip) => { if (flip) { g.save(); g.translate(x + w, y); g.scale(-1, 1); g.drawImage(im, sx, sy, w, hh, 0, 0, w, hh); g.restore(); } else g.drawImage(im, sx, sy, w, hh, x, y, w, hh); };
  p(8, 8, 8, 8, 4, 0); p(20, 20, 8, 12, 4, 8); p(44, 20, a, 12, 4 - a, 8); p(4, 20, 4, 12, 4, 20); if (old) { p(44, 20, a, 12, 12, 8, true); p(4, 20, 4, 12, 8, 20, true); } else { p(36, 52, a, 12, 12, 8); p(20, 52, 4, 12, 8, 20); p(20, 36, 8, 12, 4, 8); p(44, 36, a, 12, 4 - a, 8); p(52, 52, a, 12, 12, 8); p(4, 36, 4, 12, 4, 20); p(4, 52, 4, 12, 8, 20); } if (hat) p(40, 8, 8, 8, 4, 0);
  const o = 20, ab = 48 + a; p(24, 8, 8, 8, o + 4, 0); p(32, 20, 8, 12, o + 4, 8); p(ab, 20, a, 12, o + 12, 8); p(12, 20, 4, 12, o + 8, 20); if (old) { p(ab, 20, a, 12, o + 4 - a, 8, true); p(12, 20, 4, 12, o + 4, 20, true); } else { p(40 + a, 52, a, 12, o + 4 - a, 8); p(28, 52, 4, 12, o + 4, 20); p(32, 36, 8, 12, o + 4, 8); p(ab, 36, a, 12, o + 12, 8); p(56 + a, 52, a, 12, o + 4 - a, 8); p(12, 36, 4, 12, o + 8, 20); p(12, 52, 4, 12, o + 4, 20); } if (hat) p(56, 8, 8, 8, o + 4, 0);
  return c;
}
/** Slim skins leave the fourth column of the arm empty. */
function isSlim(im) { if (im.height !== 64) return false; return pixels(im, 54, 20, 2, 12).every((v, k) => k % 4 !== 3 || v === 0); }
async function addSkin(f) {
  const src = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error("That file can't be read.")); r.readAsDataURL(f); }); let slim = false; try { slim = isSlim(await loadImg(src)); } catch { }
  await post('/skins', { name: f.name.replace(/\.[^.]+$/, ''), png: src.split(',')[1], variant: slim ? 'slim' : 'classic' }); toast('Skin added.'); S.view = 'skins'; render();
}
async function skins(box) {
  const me = seq, l = await get('/skins'); if (me !== seq) return;
  const file = h('input', { type: 'file', accept: 'image/png', multiple: true, hidden: true, onchange: go(async () => { const fs = [...file.files]; file.value = ''; for (const f of fs) await addSkin(f); }) }), who = h('input', { placeholder: 'Player name', maxlength: 16, 'aria-label': 'Player name', style: 'width:170px' });
  const copy = go(async () => { const r = await post('/skins/copy', { name: who.value.trim() }); toast(`Added ${r.name}'s skin.`); render(); }), now = h('div.now'), grid = h('div.skins'); who.addEventListener('keydown', e => { if (e.key === 'Enter') copy(); });
  box.append(h('div.stack', intro('Skins', 'Keep your skins here and change into one when you like.', h('button.main', { onclick: () => file.click() }, 'Add a skin file'), file), now,
    h('div.row', h('span.dim', "Copy another player's skin"), who, h('button', { onclick: copy }, 'Copy')), l.length ? grid : h('div.empty', h('h2', 'No skins yet'), h('p', 'Add a skin file (a PNG of 64 by 64 pixels), drop one in this window, or copy a player\'s skin by name.')), h('p.sm.dim', 'Skins here are for Java. In Bedrock, change yours in the Dressing Room.')));
  const wear = s => go(async () => {
    const r = await post('/skins/wear', { id: s.id }); S.worn = null; if (r.done) { toast(`You're wearing ${s.name}. Restart Minecraft to see it.`); return; }
    await dialog(`Wear ${s.name}`, h('div.stack', h('p', "Mojang's website does the last step. The skin file is ready in the folder that just opened."), h('ol', { style: 'margin:0;padding-left:20px' }, h('li', 'Open ', ext('https://www.minecraft.net/en-us/msaprofile/mygames/editskin', 'your skin page on minecraft.net'), ' and sign in if it asks.'), h('li', `Choose the ${r.variant === 'slim' ? 'Slim' : 'Classic'} (${r.variant === 'slim' ? 'thin' : 'wide'} arms) model.`), h('li', 'Select the file ', h('b', r.file), ' and save.'))), [['Done', 1, 'main']]);
  });
  for (const s of l) { const pic = h('div.pic'), v = h('select', { 'aria-label': `Arms of ${s.name}`, onchange: go(async () => { await post('/skins/update', { id: s.id, variant: v.value }); render(); }) }, h('option', { value: 'classic' }, 'Wide arms'), h('option', { value: 'slim' }, 'Thin arms')); v.value = s.variant;
    grid.append(h('div.skincard', pic, h('b', { title: s.name }, s.name), v, h('div.row', h('button.main', { onclick: wear(s) }, 'Wear'), h('button.quiet.bad', { 'aria-label': `Remove ${s.name}`, onclick: go(async () => { if (await dialog(`Remove ${s.name}?`, h('p', 'The skin file is deleted from Space Client. What you wear in the game stays the same.'), [['Cancel', null], ['Remove', 1, 'bad']])) { await post('/skins/delete', { id: s.id }); render(); } }) }, 'Remove'))));
    loadImg(s.png).then(im => pic.append(drawSkin(im, s.variant === 'slim'))).catch(() => { }); }
  try { const w = await get('/skins/worn'); if (me !== seq || !w.png) return; now.append(drawSkin(await loadImg(w.png), w.variant === 'slim'), h('div', h('span.sm.dim', 'You wear now'), h('h2', w.name), h('button', { style: 'margin-top:8px', onclick: copyMine(w.name) }, 'Keep a copy'))); } catch { }
}
const copyMine = name => go(async () => { await post('/skins/copy', { name }); toast('Saved to your skins.'); render(); });

// ---- signing in
function signIn(box) {
  const direct = S.state.settings.direct, no = S.state.login.signedIn, p = S.state.account.pending;
  const open = go(async () => { if (direct) { await post('/account/begin'); await refresh(); poll(); } else { await post('/login/open'); toast('Opening the Minecraft Launcher. Sign in there, then come back here.', false, 12000); } });
  box.append(h('div.empty', h('img', { src: 'icon.svg', width: 72, height: 72, alt: '' }), h('h1', no ? 'This account has no Java player yet' : 'Sign in to start'),
    direct && p?.state === 'waiting' ? [h('p', 'Open ', ext(p.url, p.url), ' and enter this code:'), h('div.code', p.code), h('p.sm', 'This page moves on by itself once you are signed in.')] : [
      h('p', no ? 'You are signed in, but this account has no Minecraft: Java Edition player name. Check in the official launcher that it owns Java, or switch to the account that does.' : direct ? 'Use the Microsoft account that owns Minecraft: Java Edition. You sign in on Microsoft\'s own page, and only once.' : "Use the Microsoft account that owns Minecraft: Java Edition. You sign in inside Mojang's own launcher, so Space Client never sees your password."),
      direct && p?.state === 'error' && h('div.note.e', p.error), h('div.row', h('button.main', { onclick: open }, no ? 'Open the Minecraft Launcher' : 'Sign in with Microsoft')),
      !direct && h('p.sm.dim', 'This page moves on by itself once you are signed in. No Minecraft Launcher yet? ', ext('https://www.minecraft.net/download', 'Get it from minecraft.net'), '.')]));
}
/** Play. If the official launcher is open it can't see new instances, so offer to close it. */
async function playNow(i) { const land = liftoff(); try { await startGame(i); } finally { land(); } }
async function startGame(i) {
  let r; try { r = await run(post('/play', { id: i.id })); } catch (e) {
    if (e.code !== 'launcher-open') throw e; if (!await dialog('Close the Minecraft Launcher?', h('p', 'It is still open, and it only notices your instance when it starts. Space Client can close it and carry on.'), [['Cancel', null], ['Close it and play', 1, 'main']])) return;
    await post('/launcher/close'); r = await run(post('/play', { id: i.id })); }
  if (r.mode === 'official') toast(`Opening the Minecraft Launcher. Press Play there; "${r.name}" is selected.`, false, 14000); else toast('Minecraft is starting.'); if (r.orbs) setTimeout(() => toast(`+${r.orbs} orbs for playing today.`), 1500); await refresh();
}

// ---- background
let bgShown = '';
/** Dark or light text, whichever reads better on this color. */
const lightness = c => { const [r, g, b] = [1, 3, 5].map(k => { const v = parseInt(c.slice(k, k + 2), 16) / 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
async function showBackground() {
  const v = S.state.settings.background || ''; if (v === bgShown) return; bgShown = v; const m = $('#main'), sky = $('#sky'), color = v[0] === '#';
  sky.style.background = ''; m.className = sky.className = '';
  if (color) { sky.style.background = v; const light = lightness(v) > .179; m.className = light ? 'bg-light' : 'bg-dark'; if (light) sky.className = 'plain'; }
  else if (v) { const { photo } = await get('/background'); if (photo && bgShown === v) { sky.style.background = `linear-gradient(#0a0d20b8,#0a0d20b8),url("${photo}") center/cover no-repeat`; m.className = 'bg-photo'; sky.className = 'plain'; } }
}
function backgroundPicker() {
  const v = S.state.settings.background || '', put = async b => { S.state.settings.background = (await post('/background', b)).background; await showBackground(); render(); };
  const col = h('input', { type: 'color', value: v[0] === '#' ? v : '#1f3a5f', 'aria-label': 'Background color', style: 'width:64px', onchange: go(() => put({ color: col.value })) });
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: go(async () => {
    const f = file.files[0]; file.value = ''; if (!f) return; let im; try { im = await createImageBitmap(f); } catch { throw new Error("That photo can't be opened. Try a JPG or PNG."); }
    const k = Math.min(1, 1920 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const g = c.getContext('2d'); g.fillStyle = '#0b1026'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); await put({ photo: c.toDataURL('image/jpeg', .85).split(',')[1] });
  }) });
  return h('div.stack', { style: 'gap:8px' }, h('h2', 'Background'), h('div.row', h('button', { onclick: () => file.click() }, 'Choose a photo'), file, h('label.c', col, 'Choose a color'), v && h('button.quiet', { onclick: go(() => put({ color: '' })) }, 'Back to normal')), h('p.sm.dim', 'The photo stays on this computer.'));
}

// ---- language, and the icon other players see
function langPicker() {
  const s = h('select', { 'aria-label': 'Language', style: 'width:auto;min-width:220px', onchange: go(async () => { S.state.settings = await post('/settings', { lang: s.value }); setLang(s.value); $('#drop p').textContent = tr('Drop to add'); render(); }) }, h('option', { value: '' }, 'Same as this computer'), Object.entries(LANGS).map(([k, t]) => h('option', { value: k }, t))); s.value = S.state.settings.lang;
  return h('div.stack', { style: 'gap:8px' }, h('h2', 'Language'), h('div', s), LANG !== 'en' && h('p.sm.dim', 'Most of the app is translated. Some details, error messages and the editors under Create stay in English.'));
}
function iconSwitch() {
  const c = h('input', { type: 'checkbox', checked: S.state.settings.nameIcon, onchange: go(async () => { S.state.settings = await post('/settings', { nameIcon: c.checked }); toast('Saved.'); }) });
  return h('div.stack', { style: 'gap:8px' }, h('h2', 'Icon by your name'), h('label.c', c, h('img', { src: 'icon.svg', width: 24, height: 24, alt: '' }), h('span', 'Show other Space Client players that I use it')), h('p.sm.dim', 'Works in Fabric instances on Minecraft 26.1.2 to 26.4. You can also change it in the game, under Options, Skin Customization.'));
}
