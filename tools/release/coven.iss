; The installer, for Inno Setup 6. windows.ps1 gives it the version and the folder with the app.
; It installs for one user, so it needs no administrator. What the user has in Coven stays when they
; remove it, as on other systems: it is in %LOCALAPPDATA%\Coven.
[Setup]
AppId=im.coven.desktop
AppName=Coven
AppVersion={#Version}
AppVerName=Coven {#Version}
AppPublisher=datagutt
AppPublisherURL=https://coven.im
PrivilegesRequired=lowest
DefaultDirName={autopf}\Coven
DisableProgramGroupPage=yes
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
SourceDir=..\..
SetupIconFile=client\icon.ico
UninstallDisplayIcon={app}\Coven.exe
OutputBaseFilename=Coven-{#Version}-windows-setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
; Done below: Windows' own way knows nothing of the server.
CloseApplications=no

[Files]
Source: "{#App}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs

[Icons]
Name: "{autoprograms}\Coven"; Filename: "{app}\Coven.exe"

[Run]
Filename: "{app}\Coven.exe"; Description: "{cm:LaunchProgram,Coven}"; Flags: nowait postinstall skipifsilent

[Registry]
; The server writes the first when the user has it start at login. Windows notes there when they turn it off.
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: none; ValueName: "Coven"; Flags: dontcreatekey uninsdeletevalue
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run"; ValueType: none; ValueName: "Coven"; Flags: dontcreatekey uninsdeletevalue
; What tells browsers of Coven, once the user connected them in its settings.
Root: HKCU; Subkey: "Software\Google\Chrome\NativeMessagingHosts\im.coven.browser"; ValueType: none; Flags: dontcreatekey uninsdeletekey
Root: HKCU; Subkey: "Software\Microsoft\Edge\NativeMessagingHosts\im.coven.browser"; ValueType: none; Flags: dontcreatekey uninsdeletekey
Root: HKCU; Subkey: "Software\Mozilla\NativeMessagingHosts\im.coven.browser"; ValueType: none; Flags: dontcreatekey uninsdeletekey

[Code]
function FindWindow(Kind, Title: String): HWND; external 'FindWindowW@user32.dll stdcall';

// Closes the app and stops its server, since Windows can't replace or delete programs that run.
procedure StopCoven;
var
  App: String;
  I, Code: Integer;
begin
  for I := 1 to 50 do
  begin
    if FindWindow('BloodUiWindowClass', 'Coven') = 0 then Break;
    // WM_CLOSE
    if I = 1 then PostMessage(FindWindow('BloodUiWindowClass', 'Coven'), $0010, 0, 0);
    Sleep(200);
  end;
  App := ExpandConstant('{app}\Coven.exe');
  if FileExists(App) then Exec(App, 'stop-server', '', SW_HIDE, ewWaitUntilTerminated, Code);
  // What is left are those that browsers started. They keep nothing, and are started again when needed.
  Exec(ExpandConstant('{sys}\taskkill.exe'), '/f /im Coven.exe', '', SW_HIDE, ewWaitUntilTerminated, Code);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  StopCoven;
  Result := '';
end;

procedure CurUninstallStepChanged(Step: TUninstallStep);
begin
  if Step = usUninstall then StopCoven;
end;
