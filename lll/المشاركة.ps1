# ====================================================
#   دفتر المراسلة الإلكتروني - سكربت المشاركة التلقائي
#   يشغّل السيرفر + ngrok ويحدّث main.js تلقائياً
# ====================================================

$ProjectDir = "c:\Users\Administrator\Desktop\cours\sport\educ\13"
$NgrokPath  = "C:\Users\Administrator\Documents\مشاريعي\Nouveau dossier\Nouveau dossier\ngrok.exe"
$MainJsPath = "$ProjectDir\main.js"
$Port       = 3000

# ----- ألوان مساعدة -----
function Write-Header($text) {
    Write-Host ""
    Write-Host "================================================" -ForegroundColor Cyan
    Write-Host "  $text" -ForegroundColor Cyan
    Write-Host "================================================" -ForegroundColor Cyan
}
function Write-OK($text)   { Write-Host "  [✔] $text" -ForegroundColor Green }
function Write-INFO($text) { Write-Host "  [i] $text" -ForegroundColor Yellow }
function Write-ERR($text)  { Write-Host "  [✘] $text" -ForegroundColor Red }

Clear-Host
Write-Header "دفتر المراسلة الإلكتروني - وضع المشاركة"

# ----- 1. تحقق من وجود ngrok -----
if (-not (Test-Path $NgrokPath)) {
    Write-ERR "لم يتم العثور على ngrok في المسار التالي:"
    Write-Host "       $NgrokPath" -ForegroundColor Red
    Write-ERR "تأكد من المسار وعدّله في السكربت."
    pause
    exit 1
}
Write-OK "تم العثور على ngrok"

# ----- 2. إيقاف أي عملية node قديمة -----
Write-INFO "إيقاف أي سيرفر سابق..."
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 1

# ----- 3. تشغيل السيرفر في الخلفية -----
Write-INFO "تشغيل سيرفر Node.js..."
$serverProcess = Start-Process -FilePath "node" `
    -ArgumentList "server.js" `
    -WorkingDirectory $ProjectDir `
    -PassThru `
    -WindowStyle Minimized

Start-Sleep -Seconds 2

if ($serverProcess.HasExited) {
    Write-ERR "فشل تشغيل السيرفر! تأكد من تثبيت الاعتماديات بـ: npm install"
    pause
    exit 1
}
Write-OK "السيرفر يعمل على http://127.0.0.1:$Port (PID: $($serverProcess.Id))"

# ----- 4. إيقاف أي ngrok قديم -----
Get-Process -Name "ngrok" -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 1

# ----- 5. تشغيل ngrok في الخلفية -----
Write-INFO "تشغيل ngrok..."
$ngrokProcess = Start-Process -FilePath $NgrokPath `
    -ArgumentList "http $Port" `
    -PassThru `
    -WindowStyle Minimized

# انتظر حتى يجهز ngrok (يحتاج بضع ثوان)
Write-INFO "انتظار ngrok للاتصال بالسيرفر..."
Start-Sleep -Seconds 4

# ----- 6. جلب الرابط العام من واجهة ngrok المحلية -----
$ngrokUrl = $null
$retries = 8
for ($i = 1; $i -le $retries; $i++) {
    try {
        $api = Invoke-RestMethod -Uri "http://127.0.0.1:4040/api/tunnels" -ErrorAction Stop
        $tunnel = $api.tunnels | Where-Object { $_.proto -eq "https" } | Select-Object -First 1
        if ($tunnel) {
            $ngrokUrl = $tunnel.public_url
            break
        }
    } catch {
        Write-INFO "محاولة $i/$retries - انتظار ngrok..."
        Start-Sleep -Seconds 2
    }
}

if (-not $ngrokUrl) {
    Write-ERR "تعذّر الحصول على رابط ngrok. تأكد من اتصال الإنترنت."
    Write-INFO "الرابط المحلي لا يزال متاحاً: http://127.0.0.1:$Port"
    Write-INFO "يمكنك الحصول على الرابط يدوياً من: http://127.0.0.1:4040"
    pause
    exit 1
}

Write-OK "تم الحصول على رابط ngrok: $ngrokUrl"

# ----- 7. تحديث main.js برابط ngrok -----
Write-INFO "تحديث main.js برابط ngrok..."
$mainJsContent = Get-Content $MainJsPath -Raw -Encoding UTF8

# استبدال قيمة HOSTED_BACKEND_URL
$newContent = $mainJsContent -replace `
    "const HOSTED_BACKEND_URL = '.*?';", `
    "const HOSTED_BACKEND_URL = '$ngrokUrl/api';"

Set-Content -Path $MainJsPath -Value $newContent -Encoding UTF8
Write-OK "تم تحديث main.js بالرابط: $ngrokUrl/api"

# ----- 8. نسخ الرابط للحافظة -----
$ngrokUrl | Set-Clipboard
Write-OK "تم نسخ الرابط إلى الحافظة تلقائياً!"

# ----- 9. عرض معلومات المشاركة -----
Write-Header "المشروع جاهز للمشاركة!"
Write-Host ""
Write-Host "  🌐 الرابط العام (شاركه مع الآخرين):" -ForegroundColor White
Write-Host "     $ngrokUrl" -ForegroundColor Green
Write-Host ""
Write-Host "  🖥️  الرابط المحلي (جهازك فقط):" -ForegroundColor White
Write-Host "     http://127.0.0.1:$Port" -ForegroundColor Yellow
Write-Host ""
Write-Host "  📊 لوحة مراقبة ngrok:" -ForegroundColor White
Write-Host "     http://127.0.0.1:4040" -ForegroundColor Yellow
Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  ⚠️  اترك هذه النافذة مفتوحة طوال فترة المشاركة" -ForegroundColor Magenta
Write-Host "  ⚠️  للإيقاف: اضغط أي مفتاح" -ForegroundColor Magenta
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# انتظر أمر الإيقاف
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# ----- 10. عند الإيقاف: استعادة main.js -----
Write-Host ""
Write-INFO "جاري الإيقاف وإعادة إعدادات main.js..."

$restoredContent = $mainJsContent -replace `
    "const HOSTED_BACKEND_URL = '.*?';", `
    "const HOSTED_BACKEND_URL = '';"
Set-Content -Path $MainJsPath -Value $restoredContent -Encoding UTF8
Write-OK "تم إعادة main.js إلى الوضع المحلي."

# إيقاف العمليات
Stop-Process -Id $ngrokProcess.Id -Force -ErrorAction SilentlyContinue
Stop-Process -Id $serverProcess.Id -Force -ErrorAction SilentlyContinue

Write-OK "تم إيقاف السيرفر و ngrok."
Write-Host ""
Start-Sleep -Seconds 2
