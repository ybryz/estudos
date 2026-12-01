# Cria os atalhos "Tarot dos Gatos" e "Desligar Tarot dos Gatos" no Menu Iniciar
# (%APPDATA%\Microsoft\Windows\Start Menu\Programs) e tenta fixar o primeiro no Iniciar.
# Rode de novo se a pasta do site mudar de lugar:
#   powershell -ExecutionPolicy Bypass -File atalho\criar-atalho.ps1
$ErrorActionPreference = 'Stop'
$aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$icone = Join-Path $aqui 'tarot-gatos.ico'

if (-not (Test-Path $icone)) {
  # Ícone desenhado aqui mesmo: gato preto com lua dourada num fundo roxo (PNG 256 px dentro de um .ico).
  Add-Type -AssemblyName System.Drawing
  $n = 256
  $bmp = New-Object System.Drawing.Bitmap $n, $n
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $g.Clear([System.Drawing.Color]::Transparent)
  $roxo = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 58, 32, 96))
  $g.FillEllipse($roxo, 4, 4, 248, 248)
  $ouro = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 240, 196, 90))
  $g.FillEllipse($ouro, 150, 34, 70, 70)
  $g.FillEllipse($roxo, 168, 26, 66, 66)          # recorta a lua crescente
  $preto = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 18, 12, 28))
  $g.FillEllipse($preto, 58, 92, 140, 128)        # cabeça
  $g.FillPolygon($preto, [System.Drawing.Point[]]@(
      (New-Object System.Drawing.Point 62, 140), (New-Object System.Drawing.Point 70, 64), (New-Object System.Drawing.Point 118, 104)))
  $g.FillPolygon($preto, [System.Drawing.Point[]]@(
      (New-Object System.Drawing.Point 194, 140), (New-Object System.Drawing.Point 186, 64), (New-Object System.Drawing.Point 138, 104)))
  $g.FillEllipse($ouro, 92, 140, 26, 22)          # olhos
  $g.FillEllipse($ouro, 138, 140, 26, 22)
  $g.FillEllipse($preto, 101, 141, 8, 20)
  $g.FillEllipse($preto, 147, 141, 8, 20)
  $g.Dispose()

  $ms = New-Object System.IO.MemoryStream
  $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
  $png = $ms.ToArray()
  $fs = [System.IO.File]::Create($icone)
  $w = New-Object System.IO.BinaryWriter $fs
  $w.Write([UInt16]0); $w.Write([UInt16]1); $w.Write([UInt16]1)      # cabeçalho ICO, 1 imagem
  $w.Write([byte]0); $w.Write([byte]0); $w.Write([byte]0); $w.Write([byte]0)  # 256x256
  $w.Write([UInt16]1); $w.Write([UInt16]32)
  $w.Write([UInt32]$png.Length); $w.Write([UInt32]22)
  $w.Write($png)
  $w.Close()
}

$programas = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'
$wsh = New-Object -ComObject WScript.Shell
$wscript = Join-Path $env:WINDIR 'System32\wscript.exe'

$lnk = $wsh.CreateShortcut((Join-Path $programas 'Tarot dos Gatos.lnk'))
$lnk.TargetPath = $wscript
$lnk.Arguments = '"' + (Join-Path $aqui 'ligar-tarot.vbs') + '"'
$lnk.WorkingDirectory = Split-Path -Parent $aqui
$lnk.IconLocation = "$icone,0"
$lnk.Description = 'Liga o site do Tarot dos Gatos e abre no navegador'
$lnk.Save()

$lnk2 = $wsh.CreateShortcut((Join-Path $programas 'Desligar Tarot dos Gatos.lnk'))
$lnk2.TargetPath = Join-Path $aqui 'desligar-tarot.cmd'
$lnk2.WorkingDirectory = $aqui
$lnk2.IconLocation = "$icone,0"
$lnk2.Description = 'Desliga o site do Tarot dos Gatos'
$lnk2.Save()

Write-Host "Atalhos criados em $programas"

# Tenta fixar no Iniciar. O Windows 10 recente costuma bloquear isso para programas;
# se não der, é só clicar com o botão direito no atalho do Iniciar > Fixar em Iniciar.
$fixou = $false
try {
  $item = (New-Object -ComObject Shell.Application).Namespace($programas).ParseName('Tarot dos Gatos.lnk')
  $verbo = $item.Verbs() | Where-Object { ($_.Name -replace '&', '') -match '^(Fixar em Iniciar|Pin to Start)$' }
  if ($verbo) { $verbo.DoIt(); $fixou = $true }
} catch { }
if ($fixou) { Write-Host 'Pedido de fixar no Iniciar enviado.' }
else { Write-Host 'O Windows nao deixou fixar automaticamente: botao direito no atalho > Fixar em Iniciar.' }
