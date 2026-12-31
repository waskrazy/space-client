# Downloads the official node.exe and checks it against nodejs.org's published checksum.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ver = 'latest-v22.x'
$arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'win-arm64' } else { 'win-x64' }
$base = "https://nodejs.org/dist/$ver"
$dir = Join-Path $env:LOCALAPPDATA 'SpaceClient\node'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$tmp = Join-Path $dir 'node.download'
$sums = (Invoke-WebRequest -UseBasicParsing "$base/SHASUMS256.txt").Content
if ($sums -is [byte[]]) { $sums = [Text.Encoding]::UTF8.GetString($sums) }
$line = $sums -split "`n" | Where-Object { $_.Trim().EndsWith("  $arch/node.exe") } | Select-Object -First 1
if (-not $line) { throw 'Checksum not found' }
Invoke-WebRequest -UseBasicParsing "$base/$arch/node.exe" -OutFile $tmp
$hash = (Get-FileHash -Algorithm SHA256 $tmp).Hash
if ($hash -ne $line.Trim().Split(' ')[0]) { Remove-Item $tmp; throw 'Checksum mismatch' }
Move-Item -Force $tmp (Join-Path $dir 'node.exe')
