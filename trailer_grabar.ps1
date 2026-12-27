# NINPHADORAH - graba el trailer en MP4 (Chrome, tiempo real, ~2 minutos).
# Uso:  powershell -ExecutionPolicy Bypass -File trailer_grabar.ps1
# No toques el raton ni el teclado mientras graba. Resultado: trailer_salida\NINPHADORAH_trailer.mp4
param([int]$timeout = 420, [string]$hash = "auto,trailer=epico", [int]$cada = 0)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$out = Join-Path $root "trailer_salida"; New-Item -ItemType Directory -Force $out | Out-Null
$mp4 = Join-Path $out "NINPHADORAH_trailer.mp4"; if (Test-Path $mp4) { Remove-Item $mp4 -Force }; $dl = Join-Path $env:USERPROFILE "Downloads"; $t00 = Get-Date
Get-ChildItem $out -Filter "NINPHADORAH_trailer.*" -ErrorAction SilentlyContinue | Remove-Item -Force
$prof = Join-Path $env:TEMP ("ninpha_trailer_" + [guid]::NewGuid().ToString().Substring(0, 6))
New-Item -ItemType Directory -Force "$prof\Default" | Out-Null
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"; if (-not (Test-Path $chrome)) { $chrome = (Get-Command chrome.exe).Source }
$log = Join-Path $out "grabacion.log"
$url = "file:///" + ($root -replace '\\', '/') + "/index.html#" + $hash
$args = @("--user-data-dir=$prof", "--kiosk", "--force-device-scale-factor=1", "--autoplay-policy=no-user-gesture-required", "--auto-accept-this-tab-capture", "--enable-logging=stderr", "--v=0", "--no-first-run", "--no-default-browser-check", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", "--disable-features=CalculateNativeWinOcclusion", "--disable-component-update", $url)
$p = Start-Process -FilePath $chrome -ArgumentList $args -RedirectStandardError $log -PassThru
Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName Microsoft.VisualBasic
Add-Type -Namespace W32 -Name Win -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int cx, int cy, uint f);'
function Pin { try { $p.Refresh(); $hw = $p.MainWindowHandle.ToInt64(); if ($hw -ne 0) { [W32.Win]::SetWindowPos([IntPtr]$hw, [IntPtr](-1), 0, 0, 0, 0, 0x43) | Out-Null } } catch { } }
$t0 = Get-Date; $started = $false
while (((Get-Date) - $t0).TotalSeconds -lt $timeout) {
  Start-Sleep -Milliseconds 700; Pin
  if (-not $started -and (Test-Path $log) -and (Select-String -Path $log -Pattern "grabando video" -Quiet)) { $started = $true; $ts = Get-Date; $nf = 0; "Grabando..."; if ($cada -gt 0) { New-Item -ItemType Directory -Force (Join-Path $out "frames") | Out-Null; Get-ChildItem (Join-Path $out "frames") | Remove-Item -Force; Add-Type -AssemblyName System.Drawing } }
  if ($started -and $cada -gt 0 -and ((Get-Date) - $ts).TotalSeconds -ge $cada * $nf) { $bm = New-Object Drawing.Bitmap 1920,1080; $gr = [Drawing.Graphics]::FromImage($bm); $gr.CopyFromScreen(0,0,0,0,$bm.Size); $bm.Save((Join-Path $out ("frames\f_{0:000}.jpg" -f ($nf * $cada))), [Drawing.Imaging.ImageFormat]::Jpeg); $gr.Dispose(); $bm.Dispose(); $nf++ }
  $new = Get-ChildItem $dl -Filter "NINPHADORAH_trailer*.mp4" -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -gt $t00 } | Sort-Object LastWriteTime | Select-Object -Last 1
  if ($new) { Start-Sleep -Seconds 4; Move-Item $new.FullName $mp4 -Force; break }
  if ($p.HasExited) { break }
}
Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like "*$prof*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 1
Select-String -Path $log -Pattern "DBGTR|TRAILER|Uncaught|TypeError|ReferenceError" -ErrorAction SilentlyContinue | ForEach-Object { $_.Line.Substring(0, [Math]::Min(300, $_.Line.Length)) -replace '^\[[0-9:/.]+:INFO:CONSOLE:\d+\] ', '' } | Select-Object -First 80
if (Test-Path $mp4) { "OK: $mp4  ($([math]::Round((Get-Item $mp4).Length/1MB,1)) MB)" } else { Get-ChildItem $out | Select-Object Name, Length; "NO SE GENERO EL MP4" }
