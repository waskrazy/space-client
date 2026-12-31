'use strict';
// Who is signed in to the official Minecraft Launcher. Reads the player name only: never tokens, emails or IDs.
const fs = require('fs'), path = require('path');
const FILES = ['launcher_accounts_microsoft_store.json', 'launcher_accounts.json'];
let memo = { key: '', value: null };
function official(dotmc) {
  const found = FILES.map(n => { const p = path.join(dotmc, n); try { return { p, t: fs.statSync(p).mtimeMs }; } catch { return null; } }).filter(Boolean).sort((a, b) => b.t - a.t);
  const key = JSON.stringify([dotmc, found]); if (memo.key === key) return memo.value;
  let value = { signedIn: false, name: null }, whole = true;
  for (const { p } of found) {
    let j; try { j = JSON.parse(fs.readFileSync(p, 'utf8')); } catch { whole = false; continue; } // the launcher may be writing it right now
    const a = j?.accounts?.[j.activeAccountLocalId]; if (!a) continue;
    const name = a.minecraftProfile?.name; value = { signedIn: true, name: typeof name === 'string' && name ? name.slice(0, 40) : null };
    if (value.name) break;
  }
  if (whole) memo = { key, value }; return value;
}
module.exports = { official };
