Add-Type -AssemblyName System.Drawing

$outDir = Join-Path (Get-Location) "fiverr-gig-assets"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$W = 1280
$H = 769

function ColorFromHex($hex) {
  $hex = $hex.TrimStart("#")
  return [System.Drawing.Color]::FromArgb(
    [Convert]::ToInt32($hex.Substring(0, 2), 16),
    [Convert]::ToInt32($hex.Substring(2, 2), 16),
    [Convert]::ToInt32($hex.Substring(4, 2), 16)
  )
}

function Brush($hex) { New-Object System.Drawing.SolidBrush (ColorFromHex $hex) }
function Pen($hex, $width = 2) { New-Object System.Drawing.Pen (ColorFromHex $hex), $width }

function Draw-RoundRect($g, $brush, $x, $y, $w, $h, $r) {
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $path.AddArc($x, $y, $d, $d, 180, 90)
  $path.AddArc($x + $w - $d, $y, $d, $d, 270, 90)
  $path.AddArc($x + $w - $d, $y + $h - $d, $d, $d, 0, 90)
  $path.AddArc($x, $y + $h - $d, $d, $d, 90, 90)
  $path.CloseFigure()
  $g.FillPath($brush, $path)
  $path.Dispose()
}

function Draw-Text($g, $text, $fontName, $size, $style, $hex, $x, $y, $w, $h, $align = "Near") {
  $fontStyle = [System.Drawing.FontStyle]::$style
  $font = New-Object System.Drawing.Font($fontName, $size, $fontStyle, [System.Drawing.GraphicsUnit]::Pixel)
  $format = New-Object System.Drawing.StringFormat
  $format.Alignment = [System.Drawing.StringAlignment]::$align
  $format.LineAlignment = [System.Drawing.StringAlignment]::Center
  $format.Trimming = [System.Drawing.StringTrimming]::EllipsisCharacter
  $format.FormatFlags = [System.Drawing.StringFormatFlags]::NoWrap
  $rect = New-Object System.Drawing.RectangleF($x, $y, $w, $h)
  $brush = Brush $hex
  $g.DrawString($text, $font, $brush, $rect, $format)
  $brush.Dispose()
  $font.Dispose()
  $format.Dispose()
}

function Draw-DeviceMock($g, $x, $y, $w, $h, $accent) {
  Draw-RoundRect $g (Brush "#FFFFFF") $x $y $w $h 24
  Draw-RoundRect $g (Brush "#111827") ($x + 18) ($y + 18) ($w - 36) 48 12
  Draw-RoundRect $g (Brush "#F3F6FA") ($x + 18) ($y + 82) ($w - 36) ($h - 100) 16
  Draw-RoundRect $g (Brush $accent) ($x + 42) ($y + 110) 170 22 8
  for ($i = 0; $i -lt 4; $i++) {
    Draw-RoundRect $g (Brush "#FFFFFF") ($x + 42 + ($i * 128)) ($y + 154) 104 78 12
  }
  Draw-RoundRect $g (Brush "#FFFFFF") ($x + 42) ($y + 260) ($w - 84) 180 14
  $p = Pen $accent 8
  for ($i = 0; $i -lt 7; $i++) {
    $x1 = $x + 74 + ($i * 68)
    $y1 = $y + 390 - (($i % 3) * 34) - ($i * 4)
    $x2 = $x + 128 + ($i * 68)
    $y2 = $y + 350 - (($i % 2) * 42) - ($i * 3)
    $g.DrawLine($p, $x1, $y1, $x2, $y2)
  }
  $p.Dispose()
}

function Draw-CodeBars($g, $x, $y, $w, $h, $accent) {
  Draw-RoundRect $g (Brush "#0B1020") $x $y $w $h 22
  Draw-RoundRect $g (Brush "#182036") ($x + 20) ($y + 20) ($w - 40) 40 12
  $colors = @("#67E8F9", $accent, "#F9A8D4", "#FDE68A", "#A7F3D0")
  for ($row = 0; $row -lt 12; $row++) {
    $yy = $y + 88 + ($row * 28)
    $indent = ($row % 4) * 22
    $len = 170 + (($row * 47) % 260)
    Draw-RoundRect $g (Brush $colors[$row % $colors.Length]) ($x + 44 + $indent) $yy $len 10 5
    Draw-RoundRect $g (Brush "#334155") ($x + 70 + $indent + $len) $yy (70 + (($row * 29) % 120)) 10 5
  }
}

function Draw-Flow($g, $x, $y, $accent) {
  for ($i = 0; $i -lt 3; $i++) {
    Draw-RoundRect $g (Brush "#FFFFFF") ($x + ($i * 210)) $y 160 110 20
    Draw-RoundRect $g (Brush $accent) ($x + 38 + ($i * 210)) ($y + 32) 84 16 8
    Draw-RoundRect $g (Brush "#CBD5E1") ($x + 28 + ($i * 210)) ($y + 62) 104 12 6
    if ($i -lt 2) {
      $pen = Pen $accent 8
      $g.DrawLine($pen, $x + 168 + ($i * 210), $y + 56, $x + 205 + ($i * 210), $y + 56)
      $pen.Dispose()
    }
  }
}

function New-GigImage($file, $headline, $sub, $accent, $theme) {
  $bmp = New-Object System.Drawing.Bitmap $W, $H
  $bmp.SetResolution(72, 72)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

  $rect = New-Object System.Drawing.Rectangle(0, 0, $W, $H)
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush($rect, (ColorFromHex "#0B1020"), (ColorFromHex "#17324A"), 35)
  $g.FillRectangle($bg, $rect)
  $bg.Dispose()

  for ($i = 0; $i -lt 44; $i++) {
    $alpha = 18 + (($i * 7) % 45)
    $dotColor = [System.Drawing.Color]::FromArgb($alpha, 255, 255, 255)
    $dotBrush = New-Object System.Drawing.SolidBrush $dotColor
    $g.FillEllipse($dotBrush, 72 + (($i * 97) % 1120), 48 + (($i * 53) % 640), 4, 4)
    $dotBrush.Dispose()
  }

  Draw-RoundRect $g (Brush "#FFFFFF") 64 62 1152 645 34
  Draw-RoundRect $g (Brush "#F8FAFC") 88 88 1104 597 26
  Draw-RoundRect $g (Brush $accent) 88 88 1104 10 4

  Draw-Text $g $headline "Segoe UI" 58 "Bold" "#0F172A" 118 116 560 92 "Near"
  Draw-Text $g $sub "Segoe UI" 28 "Regular" "#475569" 122 222 500 44 "Near"
  Draw-RoundRect $g (Brush $accent) 122 292 210 46 16
  Draw-Text $g "Ready to launch" "Segoe UI" 24 "Bold" "#FFFFFF" 122 292 210 46 "Center"

  switch ($theme) {
    "react" {
      Draw-DeviceMock $g 640 132 470 390 $accent
      Draw-CodeBars $g 590 410 450 210 $accent
    }
    "next" {
      Draw-DeviceMock $g 650 130 440 360 $accent
      Draw-RoundRect $g (Brush "#DCFCE7") 628 524 150 74 18
      Draw-RoundRect $g (Brush "#E0F2FE") 802 524 150 74 18
      Draw-RoundRect $g (Brush "#FDE68A") 976 524 150 74 18
    }
    "realtime" {
      Draw-RoundRect $g (Brush "#FFFFFF") 610 138 230 420 24
      Draw-RoundRect $g (Brush "#FFFFFF") 880 138 230 420 24
      for ($i = 0; $i -lt 5; $i++) {
        Draw-RoundRect $g (Brush $(if ($i % 2 -eq 0) { $accent } else { "#E2E8F0" })) (632 + (($i % 2) * 52)) (184 + ($i * 58)) 150 32 14
        Draw-RoundRect $g (Brush $(if ($i % 2 -eq 1) { $accent } else { "#E2E8F0" })) (902 + (($i % 2) * 52)) (184 + ($i * 58)) 150 32 14
      }
      Draw-Flow $g 610 596 $accent
    }
    "dashboard" {
      Draw-DeviceMock $g 610 122 520 470 $accent
      Draw-RoundRect $g (Brush "#FFFFFF") 640 620 450 52 18
      for ($i = 0; $i -lt 5; $i++) { Draw-RoundRect $g (Brush $accent) (664 + ($i * 80)) 636 44 (12 + ($i * 5)) 6 }
    }
    "auth" {
      Draw-RoundRect $g (Brush "#FFFFFF") 660 146 360 440 28
      Draw-RoundRect $g (Brush $accent) 790 196 100 100 50
      Draw-RoundRect $g (Brush "#E5E7EB") 720 340 240 34 14
      Draw-RoundRect $g (Brush "#E5E7EB") 720 398 240 34 14
      Draw-RoundRect $g (Brush $accent) 720 470 240 48 18
      Draw-Flow $g 580 604 $accent
    }
    "rtl" {
      Draw-RoundRect $g (Brush "#FFFFFF") 590 150 250 390 24
      Draw-RoundRect $g (Brush "#FFFFFF") 870 150 250 390 24
      for ($i = 0; $i -lt 5; $i++) {
        Draw-RoundRect $g (Brush "#CBD5E1") 620 (198 + ($i * 58)) 166 16 8
        Draw-RoundRect $g (Brush $accent) 924 (198 + ($i * 58)) 166 16 8
      }
      Draw-Text $g "LTR" "Segoe UI" 30 "Bold" "#334155" 650 548 120 44 "Center"
      Draw-Text $g "RTL" "Segoe UI" 30 "Bold" $accent 940 548 120 44 "Center"
    }
    "perf" {
      Draw-RoundRect $g (Brush "#FEE2E2") 610 160 210 250 24
      Draw-RoundRect $g (Brush "#DCFCE7") 900 160 210 250 24
      Draw-Text $g "42" "Segoe UI" 92 "Bold" "#991B1B" 610 220 210 100 "Center"
      Draw-Text $g "91" "Segoe UI" 92 "Bold" "#166534" 900 220 210 100 "Center"
      $pen = Pen $accent 12
      $g.DrawLine($pen, 840, 286, 880, 286)
      $g.DrawLine($pen, 864, 264, 886, 286)
      $g.DrawLine($pen, 864, 308, 886, 286)
      $pen.Dispose()
      Draw-CodeBars $g 640 478 420 150 $accent
    }
  }

  Draw-Text $g "Original cover image - 1280x769" "Segoe UI" 18 "Regular" "#64748B" 118 646 440 34 "Near"

  $path = Join-Path $outDir $file
  $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bmp.Dispose()
}

New-GigImage "gig-1-react-typescript.png" "React TypeScript" "Clean production frontend" "#0A7C74" "react"
New-GigImage "gig-2-nextjs.png" "Fast Next.js" "SEO-ready web apps" "#1A5276" "next"
New-GigImage "gig-3-realtime.png" "Real-Time Apps" "Chat, live data, sockets" "#1A7A4A" "realtime"
New-GigImage "gig-4-dashboard.png" "Admin Dashboard" "Charts, tables, SaaS UI" "#2563EB" "dashboard"
New-GigImage "gig-5-auth-rbac.png" "Secure Auth" "JWT, roles, protected routes" "#922B21" "auth"
New-GigImage "gig-6-rtl.png" "Hebrew RTL" "React i18n layout fixes" "#6C3483" "rtl"
New-GigImage "gig-7-performance.png" "React Performance" "Audit, fix, measure" "#C8860A" "perf"

Write-Host "Generated Fiverr gig assets in $outDir"
