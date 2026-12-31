'use strict';
// Microsoft sign-in (device code) -> Xbox -> Minecraft. Needs the player's own Mojang-approved app ID.
const path = require('path'); const { dirs, UserError, request, settings, readJson, writeJson, sleep } = require('./util');
const F = path.join(dirs.home, 'account.json'), OA = 'https://login.microsoftonline.com/consumers/oauth2/v2.0';
const post = async (u, b, form) => { const r = await request(u, { method: 'POST', headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json', Accept: 'application/json' }, body: form ? new URLSearchParams(b) : JSON.stringify(b) }); return { s: r.status, j: await r.json().catch(() => ({})) }; };
let pending = null;
const client = () => { const c = settings.get().clientId.trim() || require('./app-id'); if (!c) throw new UserError('Direct launch needs a Microsoft app ID. Add one in Settings, or use the official launcher.'); return c; };
async function begin() {
  const id = client(), { s, j } = await post(`${OA}/devicecode`, { client_id: id, scope: 'XboxLive.signin offline_access' }, true);
  if (s !== 200) throw new UserError(`Microsoft rejected the app ID: ${(j.error_description || 'unknown error').split('\r\n')[0]}`);
  const me = pending = { state: 'waiting', code: j.user_code, url: j.verification_uri };
  (async () => {
    let wait = (j.interval || 5) * 1000; const end = Date.now() + j.expires_in * 1000;
    while (Date.now() < end && pending === me) {
      await sleep(wait); const r = await post(`${OA}/token`, { grant_type: 'urn:ietf:params:oauth:grant-type:device_code', client_id: id, device_code: j.device_code }, true);
      if (r.s === 200) { await exchange(r.j); me.state = 'done'; return; }
      if (r.j.error === 'slow_down') wait += 5000; else if (r.j.error !== 'authorization_pending') throw new UserError(r.j.error === 'authorization_declined' ? 'Sign-in was declined.' : 'Sign-in failed. Try again.');
    }
    throw new UserError('The sign-in code expired. Try again.');
  })().catch(e => { me.state = 'error'; me.error = e.user ? e.message : 'Sign-in failed. Try again.'; });
  return pending;
}
async function exchange(t) {
  let r = await post('https://user.auth.xboxlive.com/user/authenticate', { Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${t.access_token}` }, RelyingParty: 'http://auth.xboxlive.com', TokenType: 'JWT' });
  if (r.s !== 200) throw new UserError('Xbox sign-in failed.');
  r = await post('https://xsts.auth.xboxlive.com/xsts/authorize', { Properties: { SandboxId: 'RETAIL', UserTokens: [r.j.Token] }, RelyingParty: 'rp://api.minecraftservices.com/', TokenType: 'JWT' });
  if (r.s !== 200) throw new UserError({ 2148916233: 'This Microsoft account has no Xbox profile. Sign in at minecraft.net once to create it.', 2148916238: 'This is a child account. An adult needs to add it to a Microsoft family first.', 2148916235: "Xbox Live isn't available in this account's country." }[r.j.XErr] || 'Xbox refused this account.');
  r = await post('https://api.minecraftservices.com/authentication/login_with_xbox', { identityToken: `XBL3.0 x=${r.j.DisplayClaims.xui[0].uhs};${r.j.Token}` });
  if (r.s === 403) throw new UserError("Mojang hasn't approved this app ID yet. Until it does, use the official launcher play mode.");
  if (r.s !== 200) throw new UserError('Minecraft sign-in failed.');
  const tok = r.j, p = await request('https://api.minecraftservices.com/minecraft/profile', { headers: { Authorization: `Bearer ${tok.access_token}` } });
  if (!p.ok) throw new UserError("This account doesn't own Minecraft: Java Edition.");
  const pr = await p.json(), a = { name: pr.name, uuid: pr.id, token: tok.access_token, expires: Date.now() + (tok.expires_in - 300) * 1000, refresh: t.refresh_token };
  writeJson(F, a, 0o600); return a;
}
async function account() {
  const a = readJson(F, null); if (!a) throw new UserError('Sign in with Microsoft first (Settings).');
  if (a.expires > Date.now()) return a;
  const r = await post(`${OA}/token`, { grant_type: 'refresh_token', client_id: client(), refresh_token: a.refresh, scope: 'XboxLive.signin offline_access' }, true);
  if (r.s !== 200) throw new UserError('Your sign-in expired. Sign in again in Settings.');
  return exchange(r.j);
}
module.exports = { begin, account, client, status: () => ({ pending: pending && { ...pending }, name: readJson(F, null)?.name || null }), signOut() { pending = null; require('fs').rmSync(F, { force: true }); } };
