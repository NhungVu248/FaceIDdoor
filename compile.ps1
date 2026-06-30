# Bien dich sketch.ino -> build/sketch.ino.hex + .elf  (cho Wokwi VS Code)
# Chay:  powershell -ExecutionPolicy Bypass -File compile.ps1
# Dung arduino-cli di kem Arduino IDE 2.x (khong can cai them).

$cli = "$env:LOCALAPPDATA\Programs\Arduino IDE\resources\app\lib\backend\resources\arduino-cli.exe"
if (-not (Test-Path $cli)) {
    Write-Host "Khong tim thay arduino-cli trong Arduino IDE. Hay sua duong dan trong compile.ps1." -ForegroundColor Red
    exit 1
}
& $cli compile --fqbn arduino:avr:uno --output-dir build sketch
if ($LASTEXITCODE -eq 0) {
    Write-Host "`n[OK] Da tao build\sketch.ino.hex va build\sketch.ino.elf" -ForegroundColor Green
}
