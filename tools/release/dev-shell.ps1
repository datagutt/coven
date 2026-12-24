# Puts Visual Studio's tools and the Windows SDK where Blood, clang and rc find them. On GitHub also
# for the steps that come after.
$ErrorActionPreference = 'Stop'
$where = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
$studio = & $where -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
if (-not $studio) { throw "Visual Studio's tools for C++ are missing." }
$before = @{}; Get-ChildItem env: | ForEach-Object { $before[$_.Name] = $_.Value }
Import-Module "$studio\Common7\Tools\Microsoft.VisualStudio.DevShell.dll"
Enter-VsDevShell -VsInstallPath $studio -Arch amd64 -HostArch amd64 -SkipAutomaticLocation | Out-Null
# LLVM's own clang first: Visual Studio may have an older one.
$env:PATH = "$env:ProgramFiles\LLVM\bin;$env:PATH"
if ($env:GITHUB_ENV) {
  Get-ChildItem env: | Where-Object { $_.Name -notmatch '^(GITHUB_|RUNNER_)' -and $before[$_.Name] -cne $_.Value } | ForEach-Object { "$($_.Name)=$($_.Value)" } | Add-Content $env:GITHUB_ENV
}
