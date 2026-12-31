'use strict';
// A desktop icon that starts one instance. It opens the installed app, or else the start file of the unzipped one.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), U = require('./util');
const installed = () => path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Space Client', 'Space Client.exe'), exe = () => fs.existsSync(installed()) ? installed() : path.join(__dirname, '..', 'Start Space Client.bat'), can = () => U.plat === 'windows' && fs.existsSync(exe());
function make(inst) {
  if (!can()) throw new U.UserError("Space Client's start file is missing. Download it again.");
  // the values go in as environment variables, so a name can never be read as a command
  const code = '$d = $env:SC_DESKTOP; if (-not $d) { $d = [Environment]::GetFolderPath("DesktopDirectory") }; $l = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $d ($env:SC_NAME + ".lnk"))); $l.TargetPath = $env:SC_EXE; $l.Arguments = "--play " + $env:SC_ID; $l.WorkingDirectory = Split-Path $env:SC_EXE; if ($env:SC_EXE -like "*.bat") { $l.WindowStyle = 7 }; $l.IconLocation = $env:SC_ICON + ",0"; $l.Description = "Minecraft " + $env:SC_MC; $l.Save()';
  try { execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', code], { windowsHide: true, stdio: 'pipe', timeout: 20000, env: { ...process.env, SC_NAME: U.safeName(inst.name), SC_EXE: exe(), SC_ID: inst.id, SC_ICON: path.join(__dirname, '..', 'ui', 'icon.ico'), SC_MC: inst.mc } }); } catch (e) { console.error(e); throw new U.UserError("The desktop icon couldn't be made."); }
  return { name: inst.name };
}
module.exports = { make, can };
