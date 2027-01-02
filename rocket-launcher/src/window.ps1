# The Space Client window is drawn by Edge or Chrome, so Windows would pin the browser to the taskbar.
# This tells Windows the window's own name, icon and start command. It changes nothing else.
Add-Type -TypeDefinition @"
using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text;
public static class SpaceWindow {
  [StructLayout(LayoutKind.Sequential, Pack = 4)] struct Key { public Guid Set; public uint Id; }
  [StructLayout(LayoutKind.Sequential)] struct Value { public ushort Type; public ushort A, B, C; public IntPtr Text; public IntPtr More; }
  [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IStore { void GetCount(out uint n); void GetAt(uint i, out Key k); void GetValue(ref Key k, out Value v); void SetValue(ref Key k, ref Value v); void Commit(); }
  [DllImport("shell32.dll")] static extern int SHGetPropertyStoreForWindow(IntPtr w, ref Guid id, out IStore s);
  [DllImport("ole32.dll")] static extern int PropVariantClear(ref Value v);
  delegate bool Each(IntPtr w, IntPtr p);
  [DllImport("user32.dll")] static extern bool EnumWindows(Each e, IntPtr p);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr w);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr w, out uint p);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr w, StringBuilder s, int n);
  static Key K(uint id) { Key k; k.Set = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"); k.Id = id; return k; }
  static IStore Open(IntPtr w) { Guid id = new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"); IStore s; return SHGetPropertyStoreForWindow(w, ref id, out s) == 0 ? s : null; }
  static void Put(IStore s, uint id, string t) { Key k = K(id); Value v = new Value(); v.Type = 31; v.Text = Marshal.StringToCoTaskMemUni(t); s.SetValue(ref k, ref v); PropVariantClear(ref v); }
  public static string Read(IntPtr w, uint id) { IStore s = Open(w); if (s == null) return null; Key k = K(id); Value v; s.GetValue(ref k, out v); string t = v.Type == 31 ? Marshal.PtrToStringUni(v.Text) : null; PropVariantClear(ref v); return t; }
  public static bool Name(IntPtr w, string app, string command, string icon) {
    if (w == IntPtr.Zero || Read(w, 5) == app && Read(w, 2) == command) return false; IStore s = Open(w); if (s == null) return false;
    Put(s, 2, command); Put(s, 4, "Space Client"); Put(s, 3, icon); Put(s, 5, app); s.Commit(); return true;
  }
  public static List<IntPtr> Of(uint[] pids) {
    List<IntPtr> l = new List<IntPtr>(); EnumWindows(delegate(IntPtr w, IntPtr p) { uint id; GetWindowThreadProcessId(w, out id); StringBuilder b = new StringBuilder(200); if (Array.IndexOf(pids, id) >= 0 && IsWindowVisible(w) && GetWindowText(w, b, 200) > 0) l.Add(w); return true; }, IntPtr.Zero); return l;
  }
}
"@
$app = 'SpaceClient.Launcher'; $command = $env:ComSpec + ' /c start "Space Client" /min cmd /c ""' + $env:SC_START + '""'; $icon = $env:SC_ICON + ',0'
if ($command.Length -gt 255 -or $icon.Length -gt 255) { exit } # Windows takes no longer ones; the window then stays as the browser made it
for ($i = 0; $i -lt 14; $i++) {
  $ids = @(Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($env:SC_WINDOW) -and $_.CommandLine -notmatch '--type=' } | ForEach-Object { [uint32]$_.ProcessId })
  if ($ids.Count) { foreach ($h in [SpaceWindow]::Of([uint32[]]$ids)) { [void][SpaceWindow]::Name($h, $app, $command, $icon) } } elseif ($i -gt 5) { break }
  Start-Sleep -Milliseconds 1200
}