; The Windows installer, built with Inno Setup (https://jrsoftware.org). It installs for this user only, without admin rights,
; and brings the official signed node.exe along, so it downloads nothing.
#define Name "Space Client"
#ifndef Id
  #define Id "SpaceClient"
#endif
#ifndef Icon
  #define Icon "Space Client"
#endif

[Setup]
AppId={#Id}
AppName={#Name}
AppVersion={#Version}
AppVerName={#Name} {#Version}
AppPublisher=waskrazy
AppPublisherURL=https://waskrazy.github.io/space-client/
AppSupportURL=https://github.com/waskrazy/space-client
VersionInfoVersion={#Version}
VersionInfoDescription=Installs Space Client, a free launcher for Minecraft Java and Bedrock
DefaultDirName={localappdata}\Programs\Space Client
DisableDirPage=yes
DisableProgramGroupPage=yes
DisableReadyPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
MinVersion=10.0
WizardStyle=modern
SetupIconFile={#App}\ui\icon.ico
UninstallDisplayIcon={app}\app\ui\icon.ico
UninstallDisplayName={#Name}
Compression=lzma2/max
SolidCompression=yes
CloseApplications=no
OutputDir={#Out}
OutputBaseFilename=Space-Client-Setup

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"
Name: "ar"; MessagesFile: "compiler:Languages\Arabic.isl"
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"
Name: "de"; MessagesFile: "compiler:Languages\German.isl"
Name: "pt"; MessagesFile: "compiler:Languages\Portuguese.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"

[InstallDelete]
; files of the version before this one, and the program of the old homemade installer
Type: filesandordirs; Name: "{app}\app"
Type: files; Name: "{app}\Space Client.exe"
Type: files; Name: "{app}\log.txt"
Type: files; Name: "{app}\log-2.txt"

[Files]
Source: "{#App}\*"; DestDir: "{app}\app"; Flags: recursesubdirs ignoreversion
Source: "{#Node}\node.exe"; DestDir: "{app}\node"; Flags: ignoreversion
Source: "{#Node}\LICENSE"; DestDir: "{app}\node"; DestName: "LICENSE.txt"; Flags: ignoreversion

[Icons]
; through cmd.exe, because Windows only lets you pin icons of programs
Name: "{userprograms}\{#Icon}"; Filename: "{sys}\cmd.exe"; Parameters: "/c """"{app}\app\Start Space Client.bat"""""; WorkingDir: "{app}\app"; IconFilename: "{app}\app\ui\icon.ico"; Comment: "Minecraft Java and Bedrock launcher"; AppUserModelID: "SpaceClient.Launcher"; Flags: runminimized
Name: "{userdesktop}\{#Icon}"; Filename: "{sys}\cmd.exe"; Parameters: "/c """"{app}\app\Start Space Client.bat"""""; WorkingDir: "{app}\app"; IconFilename: "{app}\app\ui\icon.ico"; Comment: "Minecraft Java and Bedrock launcher"; AppUserModelID: "SpaceClient.Launcher"; Flags: runminimized; Tasks: desktopicon

[Registry]
; the entry that the old homemade installer left in Installed apps
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Uninstall\SpaceClient"; Flags: deletekey dontcreatekey

[Run]
Filename: "{app}\app\Start Space Client.bat"; Description: "{cm:LaunchProgram,{#Name}}"; WorkingDir: "{app}\app"; Flags: postinstall nowait skipifsilent shellexec runminimized

[Code]
{ An open Space Client keeps its files in use, so ask it to close. /HOME= is for testing only. }
function Part(const S, Key: String): String;
var P: Integer;
begin
  Result := ''; P := Pos('"' + Key + '":', S); if P = 0 then Exit; P := P + Length(Key) + 3;
  while (P <= Length(S)) and ((S[P] = ' ') or (S[P] = '"')) do P := P + 1;
  while (P <= Length(S)) and (((S[P] >= '0') and (S[P] <= '9')) or ((S[P] >= 'a') and (S[P] <= 'f'))) do begin Result := Result + S[P]; P := P + 1; end;
end;

function Ask(const Port, Token, How, What: String): Boolean;
var R: Variant;
begin
  Result := False;
  try
    R := CreateOleObject('WinHttp.WinHttpRequest.5.1'); R.SetTimeouts(1500, 1500, 1500, 1500);
    R.Open(How, 'http://127.0.0.1:' + Port + '/api/' + What, False); R.SetRequestHeader('X-Rocket', Token); R.Send(''); Result := R.Status = 200;
  except
  end;
end;

function Closed(const Home: String): Boolean;
var S: AnsiString; Port, Token: String; K: Integer;
begin
  Result := True; if not LoadStringFromFile(Home + '\running.json', S) then Exit;
  Port := Part(String(S), 'port'); Token := Part(String(S), 'token'); if (Port = '') or (Token = '') then Exit;
  if not Ask(Port, Token, 'GET', 'tick') then Exit;
  if SuppressibleMsgBox('Space Client is open. Close it and go on?', mbConfirmation, MB_OKCANCEL, IDOK) <> IDOK then begin Result := False; Exit; end;
  Ask(Port, Token, 'POST', 'quit'); for K := 1 to 20 do if Ask(Port, Token, 'GET', 'tick') then Sleep(250) else Break; Sleep(700);
end;

function AllClosed: Boolean;
var Home: String;
begin
  Home := ExpandConstant('{param:HOME|}');
  if Home <> '' then Result := Closed(Home) else Result := Closed(ExpandConstant('{userappdata}\SpaceClient')) and Closed(ExpandConstant('{userappdata}\RocketLauncher'));
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := ''; if not AllClosed then Result := 'Nothing was changed. Close Space Client, then run this again.';
end;

function InitializeUninstall: Boolean;
begin
  Result := AllClosed;
end;
