$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$exe = Join-Path $root 'bin\infervk.exe'
$web = Join-Path $root 'webui'
$out = Join-Path $root 'output'
$log = Join-Path $env:TEMP 'infervk-server.log'
$err = Join-Path $env:TEMP 'infervk-server.err.log'
$pidFile = Join-Path $env:TEMP 'infervk-server.pid'
if (-not (Test-Path $out)) { New-Item -ItemType Directory -Path $out | Out-Null }
$arguments = @(
    'server', '--port', '7500', '--lan',
    '--web', ('"' + $web + '"'),
    '--out-dir', ('"' + $out + '"'),
    '--idle-unload', '10'
)
$p = Start-Process -FilePath $exe -ArgumentList $arguments -WorkingDirectory $root `
    -RedirectStandardOutput $log -RedirectStandardError $err -WindowStyle Hidden -PassThru
$p.Id | Set-Content -Path $pidFile -Encoding ASCII
