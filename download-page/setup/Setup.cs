// Space Client for Windows in one file. Run from anywhere else, it installs or updates the app for this user (no admin rights).
// Run from the install folder (the desktop icon does that), it starts the app without a console window.
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Reflection;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Space Client Setup")]
[assembly: AssemblyDescription("Installs and starts Space Client, a free launcher for Minecraft Java and Bedrock. Source: https://github.com/waskrazy/space-client")]
[assembly: AssemblyCompany("waskrazy")]
[assembly: AssemblyCopyright("waskrazy")]
[assembly: AssemblyProduct("Space Client")]
[assembly: AssemblyFileVersion("@@VERSION@@.0")]
[assembly: AssemblyVersion("@@VERSION@@.0")]

static class Setup
{
    const string Name = "Space Client", Version = "@@VERSION@@", NodeUrl = "https://nodejs.org/dist/latest-v22.x/";
    static readonly string Local = Environment.GetEnvironmentVariable("LOCALAPPDATA"), Roaming = Environment.GetEnvironmentVariable("APPDATA");
    static readonly string Root = Path.Combine(Local, "Programs", Name), App = Path.Combine(Root, "app"), Exe = Path.Combine(Root, Name + ".exe"), Node = Path.Combine(Local, "SpaceClient", "node", "node.exe"), Log = Path.Combine(Root, "log.txt"), Log2 = Path.Combine(Root, "log-2.txt");
    // Only for trying the installer out: shortcuts go here and the registry is left alone.
    static readonly string Test = Environment.GetEnvironmentVariable("SPACE_CLIENT_TEST");
    static string Me { get { return Assembly.GetExecutingAssembly().Location; } }

    [STAThread]
    static int Main(string[] args)
    {
        ServicePointManager.SecurityProtocol |= (SecurityProtocolType)3072; // TLS 1.2
        Application.EnableVisualStyles();
        try
        {
            if (Array.IndexOf(args, "--uninstall") >= 0) return Uninstall(Array.IndexOf(args, "--quiet") >= 0);
            if (string.Equals(Path.GetFullPath(Me), Path.GetFullPath(Exe), StringComparison.OrdinalIgnoreCase) && File.Exists(Path.Combine(App, "src", "server.js")) && File.Exists(Node)) return Start(args);
            var w = new Window(); Application.Run(w); return w.Ok ? Start(args) : 1;
        }
        catch (Exception e) { Say(e.Message, MessageBoxIcon.Error); return 1; }
    }

    static DialogResult Say(string text, MessageBoxIcon icon, MessageBoxButtons b = MessageBoxButtons.OK)
    {
        if (Test != null) { Console.WriteLine(text); return DialogResult.OK; }
        return MessageBox.Show(text, Name, b, icon);
    }

    // ---- starting
    static int Start(string[] args)
    {
        int at = Array.IndexOf(args, "--play"); var play = at >= 0 && at + 1 < args.Length && Regex.IsMatch(args[at + 1], "^[a-z0-9_-]+$") ? " --play " + args[at + 1] : ""; // from a desktop icon of one instance
        var log = Log; try { File.Open(log, FileMode.Create, FileAccess.Write, FileShare.None).Close(); } catch (IOException) { log = Log2; try { File.Delete(log); } catch (IOException) { } } // an open Space Client is still writing to the first one
        var i = new ProcessStartInfo(Node, "\"" + Path.Combine(App, "src", "server.js") + "\"" + play) { UseShellExecute = false, CreateNoWindow = true, WorkingDirectory = Root }; i.EnvironmentVariables["SPACE_CLIENT_LOG"] = log; // the app writes its own log
        var p = Process.Start(i);
        if (!p.WaitForExit(6000) || p.ExitCode == 0) return 0; // still running, or it handed over to a window that was already open
        var t = ""; try { t = File.ReadAllText(log).Trim(); } catch { }
        Say(Name + " couldn't start.\n\n" + (t.Length > 700 ? t.Substring(t.Length - 700) : t) + "\n\nDownloading it again usually fixes this.", MessageBoxIcon.Error); return 1;
    }

    // ---- installing
    public static void Install(Action<string, int> say)
    {
        Directory.CreateDirectory(Root); CloseRunning("update");
        say("Copying files", -1);
        string fresh = App + ".new", old = App + ".old"; Clear(fresh); Clear(old);
        using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream("app.zip")) using (var z = new ZipArchive(s))
            foreach (var e in z.Entries)
            {
                var rel = e.FullName.Substring(e.FullName.IndexOf('/') + 1); if (rel == "" || rel.EndsWith("/")) continue;
                var to = Path.GetFullPath(Path.Combine(fresh, rel)); if (!to.StartsWith(fresh + "\\")) throw new Exception("The download is damaged. Download it again.");
                Directory.CreateDirectory(Path.GetDirectoryName(to)); using (var i = e.Open()) using (var o = File.Create(to)) i.CopyTo(o);
            }
        if (!File.Exists(Node)) GetNode(say);
        say("Almost done", -1);
        if (Directory.Exists(App)) Directory.Move(App, old);
        try { Directory.Move(fresh, App); } catch { if (Directory.Exists(old) && !Directory.Exists(App)) Directory.Move(old, App); throw; }
        Clear(old);
        if (!string.Equals(Me, Exe, StringComparison.OrdinalIgnoreCase)) File.Copy(Me, Exe, true);
        foreach (var d in Places()) Shortcut(Path.Combine(d, Name + ".lnk"));
        if (Test == null) using (var k = Registry.CurrentUser.CreateSubKey(Key))
        {
            k.SetValue("DisplayName", Name); k.SetValue("DisplayVersion", Version); k.SetValue("DisplayIcon", Exe); k.SetValue("InstallLocation", Root);
            k.SetValue("UninstallString", "\"" + Exe + "\" --uninstall"); k.SetValue("NoModify", 1); k.SetValue("NoRepair", 1);
        }
    }
    const string Key = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\SpaceClient";
    static string[] Places() { return Test != null ? new[] { Test } : new[] { Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), Environment.GetFolderPath(Environment.SpecialFolder.Programs) }; }
    static void Clear(string d) { if (Directory.Exists(d)) Directory.Delete(d, true); }

    static void Shortcut(string file)
    {
        var t = Type.GetTypeFromProgID("WScript.Shell"); var shell = Activator.CreateInstance(t); const BindingFlags Set = BindingFlags.SetProperty;
        var l = t.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { file }); var lt = l.GetType();
        lt.InvokeMember("TargetPath", Set, null, l, new object[] { Exe }); lt.InvokeMember("WorkingDirectory", Set, null, l, new object[] { Root });
        lt.InvokeMember("Description", Set, null, l, new object[] { "Minecraft Java and Bedrock launcher" }); lt.InvokeMember("Save", BindingFlags.InvokeMethod, null, l, null);
    }

    /// Node.js runs the app. It comes from nodejs.org and has to match the checksum published there.
    static void GetNode(Action<string, int> say)
    {
        const string text = "Downloading Node.js, about 80 MB. This happens once."; say(text, 0);
        var cpu = Environment.GetEnvironmentVariable("PROCESSOR_ARCHITEW6432") ?? Environment.GetEnvironmentVariable("PROCESSOR_ARCHITECTURE"); var name = (cpu == "ARM64" ? "win-arm64" : "win-x64") + "/node.exe";
        var tmp = Node + ".download"; Directory.CreateDirectory(Path.GetDirectoryName(Node));
        try
        {
            string sums; using (var c = new WebClient()) sums = c.DownloadString(NodeUrl + "SHASUMS256.txt");
            var want = Regex.Match(sums, "^([0-9a-f]{64})  " + Regex.Escape(name) + "\\r?$", RegexOptions.Multiline).Groups[1].Value; if (want == "") throw new Exception("nodejs.org has no version for this computer.");
            var r = (HttpWebRequest)WebRequest.Create(NodeUrl + name); r.ReadWriteTimeout = 60000; string got;
            using (var a = r.GetResponse()) using (var i = a.GetResponseStream()) using (var o = File.Create(tmp)) using (var h = SHA256.Create())
            {
                var b = new byte[1 << 16]; long done = 0; int n; while ((n = i.Read(b, 0, b.Length)) > 0) { o.Write(b, 0, n); h.TransformBlock(b, 0, n, null, 0); done += n; if (a.ContentLength > 0) say(text, (int)(done * 100 / a.ContentLength)); }
                h.TransformFinalBlock(b, 0, 0); got = BitConverter.ToString(h.Hash).Replace("-", "").ToLowerInvariant();
            }
            if (got != want) throw new Exception("The Node.js download arrived damaged. Try again.");
            if (File.Exists(Node)) File.Delete(Node); File.Move(tmp, Node);
        }
        catch (WebException) { throw new Exception("Couldn't download Node.js. Check your internet connection and try again."); }
        finally { try { File.Delete(tmp); } catch { } }
    }

    /// An open Space Client would keep showing the old version, so ask it to close.
    static void CloseRunning(string why)
    {
        foreach (var d in new[] { "SpaceClient", "RocketLauncher" })
        {
            string port, token; try { var j = File.ReadAllText(Path.Combine(Roaming, d, "running.json")); port = Regex.Match(j, "\"port\":\\s*(\\d+)").Groups[1].Value; token = Regex.Match(j, "\"token\":\\s*\"([0-9a-f]+)\"").Groups[1].Value; } catch { continue; }
            if (!Ask(port, token, "tick", "GET")) continue;
            if (Say(Name + " is open. Close it and " + why + "?", MessageBoxIcon.Question, MessageBoxButtons.OKCancel) != DialogResult.OK) throw new Exception("Nothing was changed. Close " + Name + ", then run this again.");
            Ask(port, token, "quit", "POST"); for (var k = 0; k < 20 && Ask(port, token, "tick", "GET"); k++) Thread.Sleep(250);
        }
    }
    static bool Ask(string port, string token, string what, string how)
    {
        try { var r = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + "/api/" + what); r.Proxy = null; r.Method = how; r.Timeout = 1500; r.Headers["X-Rocket"] = token; if (how == "POST") r.ContentLength = 0; using (var a = (HttpWebResponse)r.GetResponse()) return a.StatusCode == HttpStatusCode.OK; } catch { return false; }
    }

    // ---- removing
    static int Uninstall(bool quiet)
    {
        if (!quiet && Say("Remove " + Name + "?\n\nYour instances, worlds and screenshots stay on this computer.", MessageBoxIcon.Question, MessageBoxButtons.OKCancel) != DialogResult.OK) return 1;
        CloseRunning("remove it"); foreach (var d in Places()) File.Delete(Path.Combine(d, Name + ".lnk"));
        if (Test == null) Registry.CurrentUser.DeleteSubKey(Key, false);
        Clear(App); Clear(Path.Combine(Local, "SpaceClient", "node")); File.Delete(Log); File.Delete(Log2);
        // A running program can't be deleted, but it can be moved: it goes to the Temp folder, which Windows cleans up.
        try { Directory.SetCurrentDirectory(Local); if (File.Exists(Exe)) File.Move(Exe, Path.Combine(Path.GetTempPath(), "Space Client removed " + DateTime.Now.Ticks + ".exe")); if (Directory.GetFileSystemEntries(Root).Length == 0) Directory.Delete(Root); } catch (IOException) { } catch (UnauthorizedAccessException) { }
        if (!quiet) Say(Name + " was removed.", MessageBoxIcon.Information); return 0;
    }

    // ---- the window
    class Window : Form
    {
        public bool Ok; readonly Label text = new Label(); readonly ProgressBar bar = new ProgressBar(); readonly Button again = new Button();
        public Window()
        {
            Text = Setup.Name; Icon = Icon.ExtractAssociatedIcon(Me); AutoScaleMode = AutoScaleMode.Dpi; AutoScaleDimensions = new SizeF(96, 96); ClientSize = new Size(460, 176); FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false; StartPosition = FormStartPosition.CenterScreen; BackColor = Color.FromArgb(17, 28, 28); ForeColor = Color.FromArgb(230, 240, 236); Font = new Font("Segoe UI", 10);
            Controls.Add(new Label { Text = "Installing " + Setup.Name, Font = new Font("Segoe UI Semibold", 17), Location = new Point(22, 18), Size = new Size(416, 38) });
            text.Location = new Point(24, 62); text.Size = new Size(412, 44); Controls.Add(text); bar.Location = new Point(26, 118); bar.Size = new Size(408, 18); Controls.Add(bar);
            again.Text = "Try again"; again.Location = new Point(26, 122); again.Size = new Size(120, 36); again.FlatStyle = FlatStyle.Flat; again.Visible = false; again.Click += (s, e) => Go(); Controls.Add(again); Shown += (s, e) => Go();
        }
        void Go()
        {
            again.Visible = false; bar.Visible = true;
            new Thread(() =>
            {
                try { Install((t, v) => BeginInvoke((Action)(() => { text.Text = t; bar.Style = v < 0 ? ProgressBarStyle.Marquee : ProgressBarStyle.Continuous; if (v >= 0) bar.Value = Math.Min(100, v); }))); Ok = true; BeginInvoke((Action)Close); }
                catch (Exception e) { if (Test != null) { Console.WriteLine(e); Environment.Exit(1); } BeginInvoke((Action)(() => { text.Text = e.Message; bar.Visible = false; again.Visible = true; })); }
            }) { IsBackground = true }.Start();
        }
    }
}
