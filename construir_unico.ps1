# Genera NINPHADORAH.html: el juego entero en un solo archivo (no necesita js/, css/, lib/ ni internet).
# Uso:  powershell -ExecutionPolicy Bypass -File construir_unico.ps1
# Volver a ejecutarlo despues de cambiar cualquier archivo del juego.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$utf8 = New-Object System.Text.UTF8Encoding($false)
function Read-Text($rel) { [IO.File]::ReadAllText((Join-Path $root $rel), [Text.Encoding]::UTF8) }

# --- Fuentes: se descargan una vez y quedan guardadas en lib/fonts_embebidas.css ---
$fontFile = Join-Path $root 'lib\fonts_embebidas.css'
$html = Read-Text 'index.html'
$fontLink = [regex]::Match($html, '<link href="(https://fonts\.googleapis\.com/[^"]+)" rel="stylesheet">')
if (-not (Test-Path $fontFile)) {
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $web = New-Object Net.WebClient
  $web.Headers['User-Agent'] = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'
  $web.Encoding = [Text.Encoding]::UTF8
  $css = $web.DownloadString($fontLink.Groups[1].Value)
  # solo latin y latin-ext; los pesos que comparten archivo se juntan en una sola regla
  $faces = [ordered]@{}
  foreach ($m in [regex]::Matches($css, '/\*\s*(latin|latin-ext)\s*\*/\s*(@font-face\s*\{[^}]+\})')) {
    $block = $m.Groups[2].Value
    $url = [regex]::Match($block, 'url\((https://[^)]+)\)').Groups[1].Value
    $w = [int][regex]::Match($block, 'font-weight:\s*(\d+)').Groups[1].Value
    if (-not $faces.Contains($url)) { $faces[$url] = @{ block = $block; weights = @() } }
    $faces[$url].weights += $w
  }
  if ($faces.Count -eq 0) { throw 'No se encontraron fuentes en la respuesta de Google Fonts' }
  $out = New-Object Text.StringBuilder
  foreach ($url in $faces.Keys) {
    $f = $faces[$url]
    $r = $f.weights | Measure-Object -Minimum -Maximum
    $range = if ($r.Minimum -eq $r.Maximum) { "$($r.Minimum)" } else { "$($r.Minimum) $($r.Maximum)" }
    $data = [Convert]::ToBase64String($web.DownloadData($url))
    $block = [regex]::Replace($f.block, 'font-weight:\s*\d+', "font-weight: $range")
    [void]$out.AppendLine($block.Replace($url, "data:font/woff2;base64,$data"))
  }
  [IO.File]::WriteAllText($fontFile, $out.ToString(), $utf8)
}

# --- Incrustar CSS y JS en el mismo orden en que los carga index.html ---
$html = [regex]::Replace($html, '<link rel="preconnect"[^>]*>\r?\n', '')
$html = $html.Replace($fontLink.Value, "<style>`n" + (Read-Text 'lib\fonts_embebidas.css') + "</style>")

$html = [regex]::Replace($html, '<link rel="stylesheet" href="([^"]+)">', [Text.RegularExpressions.MatchEvaluator] {
  param($m) "<style>/* $($m.Groups[1].Value) */`n" + (Read-Text $m.Groups[1].Value) + "`n</style>"
})

$html = [regex]::Replace($html, '<script src="([^"]+)"></script>', [Text.RegularExpressions.MatchEvaluator] {
  param($m)
  $code = Read-Text $m.Groups[1].Value
  if ($code -match '(?i)</script|<!--') { throw "$($m.Groups[1].Value) contiene </script o <!-- y romperia el HTML" }
  "<script>/* $($m.Groups[1].Value) */`n" + $code + "`n</script>"
})

if ($html -match '<script src=|<link [^>]*href=') { throw 'Quedo alguna referencia externa sin incrustar' }
$dest = Join-Path $root 'NINPHADORAH.html'
[IO.File]::WriteAllText($dest, $html, $utf8)
"Listo: $dest ({0:N1} MB)" -f ((Get-Item $dest).Length / 1MB)
