@echo off
rem Desliga o site do Tarot dos Gatos (o node que escuta na porta 5178).
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$c = Get-NetTCPConnection -LocalPort 5178 -State Listen -ErrorAction SilentlyContinue;" ^
  "if (-not $c) { Write-Host 'O Tarot dos Gatos ja estava desligado.'; exit 0 }" ^
  "foreach ($p in ($c.OwningProcess | Sort-Object -Unique)) {" ^
  "  $proc = Get-Process -Id $p -ErrorAction SilentlyContinue;" ^
  "  if ($proc -and $proc.ProcessName -eq 'node') { Stop-Process -Id $p -Force; Write-Host 'Tarot dos Gatos desligado.' }" ^
  "  else { Write-Host ('A porta 5178 esta com outro programa: ' + $proc.ProcessName + '. Nao mexi.') } }"
timeout /t 3 >nul 2>&1
