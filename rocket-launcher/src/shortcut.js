'use strict';
// A desktop icon that starts one instance. It runs the start file through cmd.exe, because Windows only lets you pin icons of programs.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), U = require('./util');
const start = path.join(__dirname, '..', 'Start Space Client.bat'), can = () => U.plat === 'windows' && fs.existsSync(start);
function make(inst) {
  if (!can()) throw new U.UserError("Space Client's start file is missing. Download it again.");
  // the values go in as environment variables, so a name can never be read as a command
  const code = '$d = $env:SC_DESKTOP; if (-not $d) { $d = [Environment]::GetFolderPath("DesktopDirectory") }; $l = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $d ($env:SC_NAME + ".lnk"))); $q = [string][char]34; $l.TargetPath = $env:ComSpec; $l.Arguments = "/c " + $q + $q + $env:SC_START + $q + " --play " + $env:SC_ID + $q; $l.WorkingDirectory = Split-Path $env:SC_START; $l.WindowStyle = 7; $l.IconLocation = $env:SC_ICON + ",0"; $l.Description = "Minecraft " + $env:SC_MC; $l.Save()';
  try { execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', code], { windowsHide: true, stdio: 'pipe', timeout: 20000, env: { ...process.env, SC_NAME: U.safeName(inst.name), SC_START: start, SC_ID: inst.id, SC_ICON: path.join(__dirname, '..', 'ui', 'icon.ico'), SC_MC: inst.mc } }); } catch (e) { console.error(e); throw new U.UserError("The desktop icon couldn't be made."); }
  return { name: inst.name };
}
module.exports = { make, can };
