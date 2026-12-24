#Requires -Version 7.4
# try-windows.ps1 PACKED SEEN: tries what windows.ps1 made, as a new user would: starts the server and
# asks it for its page, installs the app, presses *Use this computer*, and removes the app again.
# SEEN gets pictures of the screen and what the programs wrote. This is for a computer nobody uses,
# such as GitHub's: it installs Coven for the user and deletes what Coven kept.
param([Parameter(Mandatory)][string]$Packed, [Parameter(Mandatory)][string]$Seen)
$ErrorActionPreference = 'Stop'
if (-not $env:CI) { throw 'This would replace the Coven that is installed here.' }
$packed = (Resolve-Path $Packed).Path; $seen = (New-Item -ItemType Directory -Force $Seen).FullName
Add-Type -AssemblyName System.Drawing, System.Windows.Forms, UIAutomationClient, UIAutomationTypes
$wrong = @()
function Test-That([string]$what, [scriptblock]$is, [int]$within = 0) {
  $until = (Get-Date).AddSeconds($within); $yes = $false
  do { try { $yes = [bool](& $is) } catch { $yes = $false }; if (-not $yes) { Start-Sleep -Milliseconds 500 } } until ($yes -or (Get-Date) -gt $until)
  Write-Host "$($yes ? 'ok    ' : 'WRONG ') $what"
  if (-not $yes) { $script:wrong += $what }
}
function Save-Screen([string]$name) {
  try {
    $b = [Windows.Forms.SystemInformation]::VirtualScreen
    $picture = [Drawing.Bitmap]::new($b.Width, $b.Height)
    [Drawing.Graphics]::FromImage($picture).CopyFromScreen($b.Location, [Drawing.Point]::Empty, $b.Size)
    $picture.Save("$seen/$name.png")
  } catch { Write-Host "::warning::There is no picture of the screen: $_" }
}
# The app's window and the button in it, as a screen reader finds them.
function Find-Part($from, [string]$scope, $property, [string]$is) {
  $from.FindFirst($scope, [Windows.Automation.PropertyCondition]::new($property, $is))
}
function Find-Window { Find-Part ([Windows.Automation.AutomationElement]::RootElement) 'Children' ([Windows.Automation.AutomationElement]::ClassNameProperty) 'BloodUiWindowClass' }
# Its exit code. `Start-Process -Wait` would also wait for the server that the program starts.
function Invoke-Program([string]$program, [string[]]$with) {
  $p = Start-Process $program $with -PassThru; $null = $p.Handle
  if ($p.WaitForExit(180000)) { $p.ExitCode } else { 'none, it hangs' }
}
function Get-Login { (Get-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run').Coven }

# The server alone.
$alone = "$([IO.Path]::GetTempPath())coven-alone"
Expand-Archive "$packed/coven-server-*-windows-x64.zip" $alone -Force
$folder = (Get-ChildItem $alone -Directory).FullName
$env:COVEN_URL = 'http://localhost:8080'
$server = Start-Process "$folder/coven-server.exe" -WorkingDirectory $folder -PassThru -RedirectStandardOutput "$seen/server-out.txt" -RedirectStandardError "$seen/server.txt"
Test-That 'the server answers with its page' { (Invoke-WebRequest http://localhost:8080/ -TimeoutSec 5).Content -match 'Coven' } 60
Test-That 'and wrote an invite' { (Get-Content -Raw "$seen/server-out.txt", "$seen/server.txt") -match 'http://localhost:8080/' } 5
Stop-Process $server -ErrorAction Ignore
# Plugins run in a program of their own, which gets nothing of the server's environment.
Test-That 'plugins can run' {
  $how = [Diagnostics.ProcessStartInfo]@{ FileName = "$folder/coven-server.exe"; Arguments = 'sandbox'; WorkingDirectory = '/'; RedirectStandardInput = $true; RedirectStandardOutput = $true }
  $how.Environment.Clear(); $how.Environment['BLOOD_THREADS'] = '1'
  $p = [Diagnostics.Process]::Start($how)
  $p.StandardInput.Write('{"Learn":{"code":"export const spec = { name: \"Hi\", rights: [] };\nexport function run() {}"}}' + "`n"); $p.StandardInput.Close()
  $said = $p.StandardOutput.ReadToEnd(); Write-Host $said
  $said -match 'Learned'
}
$env:COVEN_URL = $null

# The app.
$setup = (Get-Item "$packed/Coven-*-windows-setup.exe").FullName
$place = "$env:LOCALAPPDATA\Programs\Coven"
$quiet = '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART'
$code = Invoke-Program $setup ($quiet + "/LOG=`"$seen\install.txt`"")
Test-That "it installs (exit $code)" { $code -eq 0 -and (Test-Path "$place\Coven.exe") -and (Test-Path "$place\coven-server.exe") }
Test-That 'it is in the Start menu' { Test-Path "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Coven.lnk" }
$app = Start-Process "$place\Coven.exe" -PassThru -RedirectStandardOutput "$seen/app-out.txt" -RedirectStandardError "$seen/app.txt"
Test-That 'the app opens its window' { Find-Window } 60
Start-Sleep 5; Save-Screen '1-started'
Test-That 'its button can be pressed' {
  $button = Find-Part (Find-Window) 'Descendants' ([Windows.Automation.AutomationElement]::NameProperty) 'Use this computer'
  $button.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke(); $true
} 15
Test-That 'the app starts its server' { Test-Path "$env:LOCALAPPDATA\Coven\server\state.json" } 60
Test-That 'the server is to start at login' { (Get-Login) -eq "`"$place\Coven.exe`" at-login" } 15
Start-Sleep 5; Save-Screen '2-signed-in'
# A real chat, over Windows' own TLS. It only warns, since Twitch may be the one that is down.
try {
  $button = Find-Part (Find-Window) 'Descendants' ([Windows.Automation.AutomationElement]::NameProperty) 'Add a channel'
  $button.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke(); Start-Sleep 2
  # Its chat goes on when nothing is streamed too.
  [Windows.Forms.SendKeys]::SendWait('forsen{ENTER}'); Start-Sleep 75; Save-Screen '3-chat'
  $got = @(Get-ChildItem -Recurse -File "$env:LOCALAPPDATA\Coven\server\pictures" -ErrorAction Ignore).Count
  Write-Host "The server fetched $got pictures."
  if (-not $got) { Write-Host '::warning::The server fetched no emotes or badges.' }
} catch { Write-Host "::warning::No channel was added: $_" }
Test-That 'the app still runs' { -not $app.HasExited }

# An update, with the app and the server running, and then the removal.
$code = Invoke-Program $setup ($quiet + "/LOG=`"$seen\update.txt`"")
Test-That "it installs over itself (exit $code)" { $code -eq 0 -and $app.HasExited }
$code = Invoke-Program "$place\Coven.exe" 'at-login'
Test-That "Windows can start the server (exit $code)" { $code -eq 0 -and (Get-Process coven-server) }
Save-Screen '4-server-alone'
Copy-Item "$env:LOCALAPPDATA\Coven\server\server.log" "$seen/local-server.txt" -ErrorAction Ignore
$null = Invoke-Program "$place\unins000.exe" $quiet
Test-That 'removing it stops the server' { -not (Get-Process coven-server, Coven -ErrorAction Ignore) } 30
Test-That 'and takes away its files' { -not (Test-Path "$place\Coven.exe") -and -not (Test-Path "$place\coven-server.exe") } 30
Test-That 'and its login entry' { -not (Get-Login) } 5
Test-That 'and leaves what the user had' { Test-Path "$env:LOCALAPPDATA\Coven\server\coven.db" }
Get-Process Coven, coven-server -ErrorAction Ignore | Stop-Process -Force
if ($wrong) { throw "$($wrong.Count) wrong: $($wrong -join '; ')" }
