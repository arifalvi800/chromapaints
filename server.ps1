param(
  [int]$Port = 8080,
  [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$DataDir = Join-Path $RootDir "data"
$AssetsDir = Join-Path $RootDir "assets"
$ProductsJsonPath = Join-Path $DataDir "products.json"
$ProductsJsPath = Join-Path $DataDir "products-data.js"
$EnquiriesJsonPath = Join-Path $DataDir "enquiries.json"
$AdminJsonPath = Join-Path $DataDir "admin.json"

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

# Ensure directories exist
if (-not (Test-Path $DataDir)) { New-Item -ItemType Directory -Path $DataDir | Out-Null }
if (-not (Test-Path $AssetsDir)) { New-Item -ItemType Directory -Path $AssetsDir | Out-Null }

function Write-Utf8File([string]$Path, [string]$Text) {
  [System.IO.File]::WriteAllText($Path, $Text, $Utf8NoBom)
}

function Read-Utf8File([string]$Path) {
  return [System.IO.File]::ReadAllText($Path, $Utf8NoBom)
}

function Get-Sha256Hex([string]$InputText) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    $bytes = $Utf8NoBom.GetBytes($InputText)
    $hash = $sha.ComputeHash($bytes)
    return ($hash | ForEach-Object { $_.ToString("x2") }) -join ""
  } finally {
    $sha.Dispose()
  }
}

function New-Salt {
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $buf = New-Object byte[] 16
    $rng.GetBytes($buf)
    return ($buf | ForEach-Object { $_.ToString("x2") }) -join ""
  } finally {
    $rng.Dispose()
  }
}

# Initialize admin.json with default password "chroma123" (salted SHA-256)
function Ensure-AdminConfig {
  if (-not (Test-Path $AdminJsonPath)) {
    $salt = New-Salt
    $hash = Get-Sha256Hex ($salt + ":chroma123")
    $cfg = [ordered]@{
      salt = $salt
      passwordHash = $hash
      updatedAt = (Get-Date).ToString("o")
    }
    Write-Utf8File $AdminJsonPath ($cfg | ConvertTo-Json -Depth 4)
  }
}

function Get-AdminConfig {
  Ensure-AdminConfig
  return (Read-Utf8File $AdminJsonPath | ConvertFrom-Json)
}

function Test-AdminPassword([string]$Plain) {
  if ([string]::IsNullOrEmpty($Plain)) { return $false }
  $cfg = Get-AdminConfig
  $check = Get-Sha256Hex ($cfg.salt + ":" + $Plain)
  return ($check -eq $cfg.passwordHash)
}

function Set-AdminPassword([string]$NewPlain) {
  $salt = New-Salt
  $hash = Get-Sha256Hex ($salt + ":" + $NewPlain)
  $cfg = [ordered]@{
    salt = $salt
    passwordHash = $hash
    updatedAt = (Get-Date).ToString("o")
  }
  Write-Utf8File $AdminJsonPath ($cfg | ConvertTo-Json -Depth 4)
}

# Always return a proper JSON array string
function ConvertTo-JsonArray($Items, [int]$Depth = 10) {
  $list = @($Items)
  if ($list.Count -eq 0) { return "[]" }
  if ($list.Count -eq 1) {
    $single = ($list[0] | ConvertTo-Json -Depth $Depth)
    return "[$single]"
  }
  return ($list | ConvertTo-Json -Depth $Depth)
}

function Read-Products {
  if (-not (Test-Path $ProductsJsonPath)) { return @() }
  $raw = Read-Utf8File $ProductsJsonPath
  if ([string]::IsNullOrWhiteSpace($raw)) { return @() }
  $parsed = $raw | ConvertFrom-Json
  return @($parsed)
}

function Save-Products($Items) {
  $sorted = @($Items | Sort-Object {
    if ($null -ne $_.order -and "$($_.order)" -match '^\d+$') { [int]$_.order } else { 999 }
  }, { $_.name })

  $json = ConvertTo-JsonArray $sorted 10
  Write-Utf8File $ProductsJsonPath $json

  # Also regenerate offline fallback snapshot so file:// mode stays synced
  $jsContent = "// Auto-generated from data/products.json by server.ps1 — edit via Admin Panel`nwindow.CHROMA_PRODUCTS = $json;`n"
  Write-Utf8File $ProductsJsPath $jsContent
  return $sorted
}

function Read-Enquiries {
  if (-not (Test-Path $EnquiriesJsonPath)) { return @() }
  $raw = Read-Utf8File $EnquiriesJsonPath
  if ([string]::IsNullOrWhiteSpace($raw)) { return @() }
  return @(($raw | ConvertFrom-Json))
}

function Save-Enquiries($Items) {
  $json = ConvertTo-JsonArray @($Items) 8
  Write-Utf8File $EnquiriesJsonPath $json
}

function New-Slug([string]$Text) {
  $s = ($Text.ToLower() -replace '[^a-z0-9]+', '-').Trim('-')
  if ([string]::IsNullOrWhiteSpace($s)) { return "product-" + ([Guid]::NewGuid().ToString("N").Substring(0, 6)) }
  return $s
}

function Normalize-StringList($Val) {
  if ($null -eq $Val) { return @() }
  if ($Val -is [string]) {
    return @($Val -split "(`r`n|`n|`r|,)" | ForEach-Object { $_.Trim() } | Where-Object { $_ -and $_ -ne "," })
  }
  return @($Val | ForEach-Object { "$($_)".Trim() } | Where-Object { $_ })
}

function Normalize-Product($InputObj, [string]$ForcedId, [int]$DefaultOrder) {
  $id = if ($ForcedId) { $ForcedId } elseif ($InputObj.id) { New-Slug "$($InputObj.id)" } else { New-Slug "$($InputObj.name)" }
  $order = if ($null -ne $InputObj.order -and "$($InputObj.order)" -match '^\d+$') { [int]$InputObj.order } else { $DefaultOrder }
  $category = "$($InputObj.category)".Trim().ToLower()
  if ($category -ne "primer") { $category = "emulsion" }
  $fit = "$($InputObj.imageFit)".Trim().ToLower()
  if ($fit -ne "contain") { $fit = "cover" }
  $theme = "$($InputObj.slideTheme)".Trim().ToLower()
  if (@("emerald", "warm", "sky") -notcontains $theme) { $theme = "emerald" }

  return [ordered]@{
    id = $id
    order = $order
    indexLabel = ("$($InputObj.indexLabel)").Trim()
    name = ("$($InputObj.name)").Trim()
    subtitle = ("$($InputObj.subtitle)").Trim()
    category = $category
    badge = ("$($InputObj.badge)").Trim()
    price = ("$($InputObj.price)").Trim()
    packSizes = ("$($InputObj.packSizes)").Trim()
    image = ("$($InputObj.image)").Trim()
    imageFit = $fit
    description = ("$($InputObj.description)").Trim()
    chips = @(Normalize-StringList $InputObj.chips)
    highlights = @(Normalize-StringList $InputObj.highlights)
    note = ("$($InputObj.note)").Trim()
    featured = [bool]$InputObj.featured
    showInSlider = [bool]$InputObj.showInSlider
    slideTheme = $theme
    slideTag = ("$($InputObj.slideTag)").Trim()
    slideTitle = ("$($InputObj.slideTitle)").Trim()
    slideAccent = ("$($InputObj.slideAccent)").Trim()
    slidePill = ("$($InputObj.slidePill)").Trim()
    slideCaptionSmall = ("$($InputObj.slideCaptionSmall)").Trim()
    slideCaptionTitle = ("$($InputObj.slideCaptionTitle)").Trim()
    slideCaptionSub = ("$($InputObj.slideCaptionSub)").Trim()
  }
}

# In-memory session tokens: token -> expiry DateTime
$Sessions = @{}

function New-SessionToken {
  $token = [Guid]::NewGuid().ToString("N") + [Guid]::NewGuid().ToString("N")
  $Sessions[$token] = (Get-Date).AddHours(12)
  return $token
}

function Test-Auth($Request) {
  $auth = $Request.Headers["Authorization"]
  if ([string]::IsNullOrWhiteSpace($auth)) { return $false }
  if ($auth -notmatch '^Bearer\s+(.+)$') { return $false }
  $token = $Matches[1].Trim()
  if (-not $Sessions.ContainsKey($token)) { return $false }
  if ((Get-Date) -gt $Sessions[$token]) {
    $Sessions.Remove($token)
    return $false
  }
  return $true
}

function Get-RequestBody($Request) {
  if (-not $Request.HasEntityBody) { return "" }
  $reader = New-Object System.IO.StreamReader($Request.InputStream, $Utf8NoBom)
  try {
    return $reader.ReadToEnd()
  } finally {
    $reader.Dispose()
  }
}

function Send-Response($Response, [int]$StatusCode, [string]$ContentType, [byte[]]$Bytes) {
  $Response.StatusCode = $StatusCode
  $Response.ContentType = $ContentType
  $Response.Headers["Cache-Control"] = "no-store"
  $Response.Headers["X-Content-Type-Options"] = "nosniff"
  $Response.ContentLength64 = $Bytes.Length
  $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
  $Response.OutputStream.Close()
}

function Send-Json($Response, [int]$StatusCode, $Payload) {
  $json = if ($Payload -is [string]) { $Payload } else { $Payload | ConvertTo-Json -Depth 10 }
  $bytes = $Utf8NoBom.GetBytes($json)
  Send-Response $Response $StatusCode "application/json; charset=utf-8" $bytes
}

function Send-Error($Response, [int]$StatusCode, [string]$Message) {
  Send-Json $Response $StatusCode ([ordered]@{ error = $Message })
}

$MimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".htm"  = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
  ".gif"  = "image/gif"
  ".svg"  = "image/svg+xml"
  ".ico"  = "image/x-icon"
  ".txt"  = "text/plain; charset=utf-8"
}

Ensure-AdminConfig

$Prefix = "http://localhost:$Port/"
$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add($Prefix)
try {
  $Listener.Start()
} catch {
  $alreadyRunning = $false
  try {
    $health = Invoke-RestMethod -Uri "${Prefix}api/health" -TimeoutSec 2 -ErrorAction Stop
    if ($health.ok) { $alreadyRunning = $true }
  } catch {}
  try { $Listener.Close() } catch {}
  if ($alreadyRunning) {
    Write-Host ""
    Write-Host "Chroma Paints backend is already running at $Prefix" -ForegroundColor Green
    Write-Host "Opening Admin Panel: ${Prefix}admin.html" -ForegroundColor Yellow
    if (-not $NoBrowser) {
      try { Start-Process "${Prefix}admin.html" | Out-Null } catch {}
    }
    exit 0
  }
  Write-Host ""
  Write-Host "ERROR: Could not start server on $Prefix" -ForegroundColor Red
  Write-Host "Reason: $($_.Exception.Message)" -ForegroundColor Yellow
  Write-Host "If another program is using port $Port, close it or run:" -ForegroundColor Gray
  Write-Host "  .\server.ps1 -Port 8081" -ForegroundColor Gray
  exit 1
}

Write-Host ""
Write-Host "=====================================================" -ForegroundColor Green
Write-Host "  CHROMA PAINTS BACKEND SERVER RUNNING" -ForegroundColor Green
Write-Host "=====================================================" -ForegroundColor Green
Write-Host "  Website:     $Prefix" -ForegroundColor Cyan
Write-Host "  Admin Panel: ${Prefix}admin.html" -ForegroundColor Yellow
Write-Host "  API:         ${Prefix}api/products" -ForegroundColor White
Write-Host "  Default pwd: chroma123 (change in Admin > Settings)" -ForegroundColor Gray
Write-Host "  Press Ctrl+C to stop the server." -ForegroundColor Gray
Write-Host "=====================================================" -ForegroundColor Green
Write-Host ""

if (-not $NoBrowser) {
  try { Start-Process "${Prefix}admin.html" | Out-Null } catch {}
}

try {
  while ($Listener.IsListening) {
    $Context = $Listener.GetContext()
    $Req = $Context.Request
    $Res = $Context.Response
    $Method = $Req.HttpMethod.ToUpper()
    $RawPath = [System.Uri]::UnescapeDataString($Req.Url.AbsolutePath)

    try {
      # Handle API routes
      if ($RawPath -eq "/api/health" -and $Method -eq "GET") {
        Send-Json $Res 200 ([ordered]@{ ok = $true; server = "Chroma Paints Backend"; time = (Get-Date).ToString("o") })
        continue
      }

      if ($RawPath -eq "/api/auth/login" -and $Method -eq "POST") {
        $body = (Get-RequestBody $Req) | ConvertFrom-Json
        if (Test-AdminPassword "$($body.password)") {
          $token = New-SessionToken
          Send-Json $Res 200 ([ordered]@{ ok = $true; token = $token })
        } else {
          Send-Error $Res 401 "Invalid admin password."
        }
        continue
      }

      if ($RawPath -eq "/api/auth/logout" -and $Method -eq "POST") {
        $auth = $Req.Headers["Authorization"]
        if ($auth -match '^Bearer\s+(.+)$') { $Sessions.Remove($Matches[1].Trim()) }
        Send-Json $Res 200 ([ordered]@{ ok = $true })
        continue
      }

      if ($RawPath -eq "/api/auth/check" -and $Method -eq "GET") {
        if (Test-Auth $Req) {
          Send-Json $Res 200 ([ordered]@{ ok = $true })
        } else {
          Send-Error $Res 401 "Unauthorized"
        }
        continue
      }

      if ($RawPath -eq "/api/auth/password" -and $Method -eq "POST") {
        if (-not (Test-Auth $Req)) { Send-Error $Res 401 "Unauthorized"; continue }
        $body = (Get-RequestBody $Req) | ConvertFrom-Json
        if (-not (Test-AdminPassword "$($body.currentPassword)")) {
          Send-Error $Res 400 "Current password is incorrect."
          continue
        }
        $newPwd = "$($body.newPassword)"
        if ($newPwd.Length -lt 4) {
          Send-Error $Res 400 "New password must be at least 4 characters."
          continue
        }
        Set-AdminPassword $newPwd
        Send-Json $Res 200 ([ordered]@{ ok = $true; message = "Password updated." })
        continue
      }

      # Products API
      if ($RawPath -eq "/api/products" -and $Method -eq "GET") {
        $items = Read-Products
        Send-Json $Res 200 (ConvertTo-JsonArray $items 10)
        continue
      }

      if ($RawPath -eq "/api/products" -and $Method -eq "POST") {
        if (-not (Test-Auth $Req)) { Send-Error $Res 401 "Unauthorized"; continue }
        $body = (Get-RequestBody $Req) | ConvertFrom-Json
        if ([string]::IsNullOrWhiteSpace("$($body.name)")) {
          Send-Error $Res 400 "Product name is required."
          continue
        }
        $items = @(Read-Products)
        $newId = if ($body.id) { New-Slug "$($body.id)" } else { New-Slug "$($body.name)" }
        $existingIds = @($items | ForEach-Object { $_.id })
        if ($existingIds -contains $newId) {
          $newId = $newId + "-" + ([Guid]::NewGuid().ToString("N").Substring(0, 4))
        }
        $product = Normalize-Product $body $newId ($items.Count + 1)
        $items += $product
        $saved = Save-Products $items
        Send-Json $Res 201 ([ordered]@{ ok = $true; product = $product; total = $saved.Count })
        continue
      }

      if ($RawPath -match '^/api/products/([^/]+)$') {
        $targetId = $Matches[1].Trim()
        if ($Method -eq "GET") {
          $found = @(Read-Products) | Where-Object { $_.id -eq $targetId } | Select-Object -First 1
          if ($null -eq $found) { Send-Error $Res 404 "Product not found." }
          else { Send-Json $Res 200 $found }
          continue
        }
        if ($Method -eq "PUT") {
          if (-not (Test-Auth $Req)) { Send-Error $Res 401 "Unauthorized"; continue }
          $body = (Get-RequestBody $Req) | ConvertFrom-Json
          if ([string]::IsNullOrWhiteSpace("$($body.name)")) {
            Send-Error $Res 400 "Product name is required."
            continue
          }
          $items = @(Read-Products)
          $foundIdx = -1
          for ($i = 0; $i -lt $items.Count; $i++) {
            if ($items[$i].id -eq $targetId) { $foundIdx = $i; break }
          }
          if ($foundIdx -lt 0) { Send-Error $Res 404 "Product not found."; continue }
          $updated = Normalize-Product $body $targetId ($foundIdx + 1)
          $newList = @()
          for ($i = 0; $i -lt $items.Count; $i++) {
            if ($i -eq $foundIdx) { $newList += $updated } else { $newList += $items[$i] }
          }
          Save-Products $newList | Out-Null
          Send-Json $Res 200 ([ordered]@{ ok = $true; product = $updated })
          continue
        }
        if ($Method -eq "DELETE") {
          if (-not (Test-Auth $Req)) { Send-Error $Res 401 "Unauthorized"; continue }
          $items = @(Read-Products)
          $remaining = @($items | Where-Object { $_.id -ne $targetId })
          if ($remaining.Count -eq $items.Count) {
            Send-Error $Res 404 "Product not found."
            continue
          }
          Save-Products $remaining | Out-Null
          Send-Json $Res 200 ([ordered]@{ ok = $true; total = $remaining.Count })
          continue
        }
      }

      # Image Upload API (saves PNG/JPG/WEBP directly into assets/)
      if ($RawPath -eq "/api/upload" -and $Method -eq "POST") {
        if (-not (Test-Auth $Req)) { Send-Error $Res 401 "Unauthorized"; continue }
        $body = (Get-RequestBody $Req) | ConvertFrom-Json
        $origName = "$($body.filename)"
        $dataUrl = "$($body.dataUrl)"
        if ([string]::IsNullOrWhiteSpace($dataUrl) -or $dataUrl -notmatch '^data:image/(png|jpeg|jpg|webp);base64,(.+)$') {
          Send-Error $Res 400 "Only PNG, JPG, or WEBP image uploads are supported."
          continue
        }
        $mimeExt = $Matches[1]
        $b64 = $Matches[2]
        $ext = switch ($mimeExt) {
          "jpeg" { ".jpg" }
          "jpg"  { ".jpg" }
          "webp" { ".webp" }
          default { ".png" }
        }
        $imgBytes = [System.Convert]::FromBase64String($b64)
        if ($imgBytes.Length -gt 6MB) {
          Send-Error $Res 400 "Image must be smaller than 6 MB."
          continue
        }
        $base = [System.IO.Path]::GetFileNameWithoutExtension($origName)
        $safeBase = New-Slug $base
        $fileName = "$safeBase-" + (Get-Date -Format "yyyyMMddHHmmss") + $ext
        $savePath = Join-Path $AssetsDir $fileName
        [System.IO.File]::WriteAllBytes($savePath, $imgBytes)
        Send-Json $Res 201 ([ordered]@{ ok = $true; path = "assets/$fileName"; filename = $fileName })
        continue
      }

      # Enquiries API (saves contact form submissions for Admin view)
      if ($RawPath -eq "/api/enquiries" -and $Method -eq "POST") {
        $body = (Get-RequestBody $Req) | ConvertFrom-Json
        $name = ("$($body.name)").Trim()
        $phone = ("$($body.phone)").Trim()
        if ($name.Length -lt 2 -or $phone.Length -lt 6) {
          Send-Error $Res 400 "Name and phone are required."
          continue
        }
        $list = @(Read-Enquiries)
        $entry = [ordered]@{
          id = [Guid]::NewGuid().ToString("N").Substring(0, 10)
          createdAt = (Get-Date).ToString("dd MMM yyyy, hh:mm tt")
          name = $name
          phone = $phone
          product = ("$($body.product)").Trim()
          shades = ("$($body.shades)").Trim()
          message = ("$($body.message)").Trim()
        }
        $newList = @($entry) + $list
        Save-Enquiries $newList
        Send-Json $Res 201 ([ordered]@{ ok = $true; enquiry = $entry })
        continue
      }

      if ($RawPath -eq "/api/enquiries" -and $Method -eq "GET") {
        if (-not (Test-Auth $Req)) { Send-Error $Res 401 "Unauthorized"; continue }
        Send-Json $Res 200 (ConvertTo-JsonArray (Read-Enquiries) 8)
        continue
      }

      if ($RawPath -match '^/api/enquiries/([^/]+)$' -and $Method -eq "DELETE") {
        if (-not (Test-Auth $Req)) { Send-Error $Res 401 "Unauthorized"; continue }
        $delId = $Matches[1].Trim()
        $list = @(Read-Enquiries)
        $remaining = @($list | Where-Object { $_.id -ne $delId })
        Save-Enquiries $remaining
        Send-Json $Res 200 ([ordered]@{ ok = $true })
        continue
      }

      if ($RawPath.StartsWith("/api/")) {
        Send-Error $Res 404 "API endpoint not found."
        continue
      }

      # Static file serving with security checks
      $relPath = if ($RawPath -eq "/") { "index.html" } else { $RawPath.TrimStart("/") }
      if ($relPath -match '\.\.' -or $relPath -match '[:\\]') {
        Send-Error $Res 403 "Forbidden."
        continue
      }
      $lowerRel = $relPath.ToLower()
      if (
        $lowerRel -eq "data/admin.json" -or
        $lowerRel -eq "data/enquiries.json" -or
        $lowerRel.EndsWith(".ps1") -or
        $lowerRel.EndsWith(".bat")
      ) {
        Send-Error $Res 403 "Access denied."
        continue
      }

      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $RootDir ($relPath -replace '/', '\')))
      $rootFull = [System.IO.Path]::GetFullPath($RootDir)
      if (-not $fullPath.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase)) {
        Send-Error $Res 403 "Forbidden."
        continue
      }

      if (-not (Test-Path $fullPath -PathType Leaf)) {
        Send-Error $Res 404 "File not found."
        continue
      }

      $ext = [System.IO.Path]::GetExtension($fullPath).ToLower()
      $ctype = if ($MimeTypes.ContainsKey($ext)) { $MimeTypes[$ext] } else { "application/octet-stream" }
      $bytes = [System.IO.File]::ReadAllBytes($fullPath)
      Send-Response $Res 200 $ctype $bytes
    } catch {
      try {
        Send-Error $Res 500 "Server error: $($_.Exception.Message)"
      } catch {}
    }
  }
} finally {
  $Listener.Stop()
  $Listener.Close()
}
