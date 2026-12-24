#Requires -Version 7.4
# windows.ps1 DIR: builds and packs Coven for Windows into DIR: an installer that needs no
# administrator, a .zip of the app, which has the server beside it, and a .zip of the server alone.
#
# It needs Blood on PATH, LLVM, Visual Studio's tools for C++ with a Windows SDK, and Inno Setup 6.
# Nothing is signed, so Windows warns whoever opens it.
param([Parameter(Mandatory)][string]$Dir)
$ErrorActionPreference = 'Stop'; $PSNativeCommandUseErrorActionPreference = $true
$out = (New-Item -ItemType Directory -Force $Dir).FullName
Set-Location "$PSScriptRoot/../.."
if (-not $env:VSCMD_VER) { . "$PSScriptRoot/dev-shell.ps1" }
$version = [regex]::Match((Get-Content -Raw client/package.blood), '(?m)^ *version: "(.*)"').Groups[1].Value
$blood = Split-Path (Split-Path (Get-Command blood).Source)
$work = Join-Path ([IO.Path]::GetTempPath()) "coven-$PID"
New-Item -ItemType Directory -Force "$work/app/licences", "$work/server/licences" | Out-Null

# Gives a program its icon and its names, by which Windows also calls it in notifications.
function Set-Names([string]$program, [string]$name, [string[]]$more) {
  $file = Split-Path -Leaf $program
  $numbers = ($version -replace '[^0-9.].*', '').Split('.') + 0 -join ','
  $icon = (Resolve-Path client/icon.ico).Path.Replace('\', '/')
  @"
1 ICON "$icon"
1 VERSIONINFO
FILEVERSION $numbers
PRODUCTVERSION $numbers
BEGIN
  BLOCK "StringFileInfo"
  BEGIN
    BLOCK "040904b0"
    BEGIN
      VALUE "FileDescription", "$name"
      VALUE "FileVersion", "$version"
      VALUE "InternalName", "$name"
      VALUE "OriginalFilename", "$file"
      VALUE "ProductName", "Coven"
      VALUE "ProductVersion", "$version"
    END
  END
  BLOCK "VarFileInfo"
  BEGIN
    VALUE "Translation", 0x409, 1200
  END
END
"@ | Set-Content -Encoding ascii "$work/$file.rc"
  rc /nologo /fo "$work/$file.res" "$work/$file.rc"
  & "$work/stamp.exe" $program "$work/$file.res" @more
}

clang -O1 -Wall -Wextra -Werror tools/release/stamp.c -o "$work/stamp.exe"
blood build coven.main --release -o "$work/app/Coven.exe"
blood build coven_server.main --release -o "$work/app/coven-server.exe"
Set-Names "$work/app/Coven.exe" 'Coven' 'window'
Set-Names "$work/app/coven-server.exe" 'Coven server' @()

Copy-Item LICENSE "$work/app/licences/"; Copy-Item brand/LICENSE "$work/app/licences/LICENSE-brand"
foreach ($f in 'LICENSE', 'THIRD-PARTY-NOTICES.md', 'UNICODE-LICENSE.txt') { Copy-Item "$blood/$f" "$work/app/licences/blood-$f" }
Copy-Item "$work/app/coven-server.exe", config/coven.example.toml "$work/server/"
Copy-Item "$work/app/licences/*" "$work/server/licences/"

$iscc = (Get-Command iscc -ErrorAction Ignore).Source ?? "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe"
& $iscc /Q "/DVersion=$version" "/DApp=$work\app" "/O$out" tools/release/coven.iss
foreach ($what in @{ from = 'app'; to = "coven-$version" }, @{ from = 'server'; to = "coven-server-$version" }) {
  Rename-Item "$work/$($what.from)" $what.to
  Compress-Archive -Force "$work/$($what.to)" "$out/$($what.to)-windows-x64.zip"
}
Remove-Item -Recurse -Force $work
Get-ChildItem $out
