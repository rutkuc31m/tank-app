# Static preview server for tank-app. Loopback only, read only, no installs needed.
# Stop it with Ctrl+C, by ending the process, or by requesting /__stop.
param([int]$Port = 5187)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path.TrimEnd('\') + '\'
$types = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'
  '.webp' = 'image/webp'; '.woff2' = 'font/woff2'; '.mp4' = 'video/mp4'; '.webm' = 'video/webm'
}
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Output "Serving $root on http://localhost:$Port/"
try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext(); $req = $ctx.Request; $res = $ctx.Response
    try {
      $path = [Uri]::UnescapeDataString($req.Url.AbsolutePath).TrimStart('/')
      if ($path -eq '__stop') { $res.StatusCode = 204; $res.Close(); break }
      if ($path -eq '') { $path = 'index.html' }
      $file = [IO.Path]::GetFullPath((Join-Path $root $path))
      $type = $types[[IO.Path]::GetExtension($file).ToLower()]
      # Known web types inside the project only; dot folders stay private.
      if (-not $type -or $path -match '(^|[\\/])\.' -or -not $file.StartsWith($root) -or -not [IO.File]::Exists($file)) {
        $res.StatusCode = 404
      } else {
        $bytes = [IO.File]::ReadAllBytes($file); $from = 0; $to = $bytes.Length - 1
        $res.ContentType = $type
        $res.Headers['Cache-Control'] = 'no-store'
        $res.Headers['Accept-Ranges'] = 'bytes'
        if ($req.Headers['Range'] -match '^bytes=(\d+)-(\d*)$' -and [long]$Matches[1] -lt $bytes.Length) {
          $from = [int]$Matches[1]
          if ($Matches[2]) { $to = [int][Math]::Min([long]$Matches[2], [long]$to) }
          $res.StatusCode = 206
          $res.Headers['Content-Range'] = "bytes $from-$to/$($bytes.Length)"
        }
        $res.ContentLength64 = $to - $from + 1
        if ($req.HttpMethod -ne 'HEAD') { $res.OutputStream.Write($bytes, $from, $to - $from + 1) }
      }
    } catch { Write-Output "$($req.Url.AbsolutePath): $($_.Exception.Message)" }
    try { $res.Close() } catch {}
  }
} finally { $listener.Close() }
