param(
  [int]$Port = 5173
)

$ErrorActionPreference = "Stop"

$webRoot = [System.IO.Path]::GetFullPath($PSScriptRoot)
$prefix = "http://localhost:$Port/"

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".mjs"  = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".ico"  = "image/x-icon"
  ".webmanifest" = "application/manifest+json; charset=utf-8"
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
$listener.Start()

Write-Output "Amazon Winter Hacks Server running at $prefix"
Write-Output "Serving files from: $webRoot"
Write-Output "Press Ctrl+C to stop."

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    try {
      $rawPath = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath)
      if ([string]::IsNullOrWhiteSpace($rawPath) -or $rawPath -eq "/") {
        $relativePath = "index.html"
      } else {
        $relativePath = $rawPath.TrimStart("/").Replace("/", [System.IO.Path]::DirectorySeparatorChar)
      }

      $targetPath = [System.IO.Path]::GetFullPath((Join-Path $webRoot $relativePath))
      if (-not $targetPath.StartsWith($webRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
        $response.StatusCode = 403
        $response.Close()
        continue
      }

      if ((Test-Path -LiteralPath $targetPath -PathType Container)) {
        $targetPath = Join-Path $targetPath "index.html"
      }

      if (-not (Test-Path -LiteralPath $targetPath -PathType Leaf)) {
        if ($rawPath -eq "/favicon.ico") {
          $response.StatusCode = 204
          $response.Close()
          continue
        }
        $response.StatusCode = 404
        $notFoundBytes = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $rawPath")
        $response.ContentType = "text/plain; charset=utf-8"
        $response.ContentLength64 = $notFoundBytes.Length
        $response.OutputStream.Write($notFoundBytes, 0, $notFoundBytes.Length)
        $response.Close()
        continue
      }

      $ext = [System.IO.Path]::GetExtension($targetPath).ToLowerInvariant()
      $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }

      $bytes = [System.IO.File]::ReadAllBytes($targetPath)
      $response.StatusCode = 200
      $response.ContentType = $contentType
      $response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
      $response.ContentLength64 = $bytes.Length
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
      $response.Close()
    } catch {
      try {
        $response.StatusCode = 500
        $errBytes = [System.Text.Encoding]::UTF8.GetBytes("500 Internal Server Error")
        $response.ContentType = "text/plain; charset=utf-8"
        $response.ContentLength64 = $errBytes.Length
        $response.OutputStream.Write($errBytes, 0, $errBytes.Length)
        $response.Close()
      } catch {
        # Ignore write failure on aborted connection
      }
    }
  }
} finally {
  if ($listener.IsListening) {
    $listener.Stop()
  }
  $listener.Close()
}
