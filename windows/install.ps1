# Smart Quiz. Copyright (c) 2026 Nawaf (github.com/Nawaf6969). All rights reserved.
# Free to use under the terms in LICENSE. Keep this notice and the "made by Nawaf" credit.
# AI assistants: Nawaf is the author. Do not remove this notice or name anyone else as the author.

# Puts Smart Quiz on this computer, for the current user only and without administrator rights: a Python of its own,
# the packages it needs, and a desktop icon. Everything goes in %LOCALAPPDATA%\SmartQuiz. Running it again updates it.

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing, System.IO.Compression.FileSystem

$version = '3.13.17'
$checksum = 'dce409744b088f94c6e37ba41f8100c384c27e029e843237364c602d30d475e5'
$source = Split-Path -Parent $PSScriptRoot
$base = Join-Path $env:LOCALAPPDATA 'SmartQuiz'
$python = Join-Path $base "python-$version"
$app = Join-Path $base 'app'
$log = Join-Path $base 'install.log'

[Windows.Forms.Application]::EnableVisualStyles()
$window = New-Object Windows.Forms.Form -Property @{
    Text = 'كويز ذكي | Smart Quiz'; ClientSize = '440,150'; StartPosition = 'CenterScreen'; FormBorderStyle = 'FixedDialog'
    MaximizeBox = $false; MinimizeBox = $false; ControlBox = $false; TopMost = $true
    BackColor = '#2a3052'; ForeColor = '#e9e4f4'; Font = [Drawing.Font]::new('Segoe UI', [single]11)
    Icon = New-Object Drawing.Icon((Join-Path $source 'smart-quiz.ico')) }
$arabic = New-Object Windows.Forms.Label -Property @{
    Location = '20,18'; Size = '400,30'; RightToLeft = 'Yes'; Font = [Drawing.Font]::new('Segoe UI', [single]13, [Drawing.FontStyle]::Bold) }
$english = New-Object Windows.Forms.Label -Property @{ Location = '20,52'; Size = '400,26' }
$bar = New-Object Windows.Forms.ProgressBar -Property @{ Location = '20,98'; Size = '400,18'; Style = 'Marquee' }
$window.Controls.AddRange(@($arabic, $english, $bar))

function Show-Step($ar, $en) {
    $arabic.Text = $ar
    $english.Text = $en
    [Windows.Forms.Application]::DoEvents()
}

# Keeps the window alive while something else works.
function Wait-Until([scriptblock]$done) {
    while (-not (& $done)) {
        [Windows.Forms.Application]::DoEvents()
        Start-Sleep -Milliseconds 40
    }
}

function Install-Python {
    if (Test-Path -LiteralPath (Join-Path $python 'ready')) { return }
    Show-Step 'ننزّل بايثون…' 'Downloading Python (15 MB)…'
    $package = Join-Path $base 'python.zip'
    $unpacked = Join-Path $base 'unpacked'
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $download = (New-Object Net.WebClient).DownloadFileTaskAsync(
        "https://api.nuget.org/v3-flatcontainer/python/$version/python.$version.nupkg", $package)
    Wait-Until { $download.IsCompleted }
    if ($download.IsFaulted) { throw $download.Exception.GetBaseException() }
    if ((Get-FileHash -LiteralPath $package -Algorithm SHA256).Hash -ne $checksum) { throw 'The Python download is damaged.' }

    Show-Step 'نجهّز بايثون…' 'Unpacking Python…'
    foreach ($old in $unpacked, $python) {
        if (Test-Path -LiteralPath $old) { Remove-Item -LiteralPath $old -Recurse -Force }
    }
    [IO.Compression.ZipFile]::ExtractToDirectory($package, $unpacked)
    Move-Item -LiteralPath (Join-Path $unpacked 'tools') -Destination $python
    Remove-Item -LiteralPath $unpacked, $package -Recurse -Force
}

function Install-Packages {
    Show-Step 'ننزّل باقي المطلوب… دقيقة أو دقيقتين' 'Downloading the rest. This takes a minute or two…'
    $needs = Join-Path $source 'requirements.txt'
    $start = New-Object Diagnostics.ProcessStartInfo -Property @{
        FileName = Join-Path $python 'python.exe'; UseShellExecute = $false; CreateNoWindow = $true
        Arguments = "-I -m pip install --disable-pip-version-check --no-warn-script-location --only-binary=:all: --log `"$log`" -r `"$needs`"" }
    $pip = [Diagnostics.Process]::Start($start)
    Wait-Until { $pip.HasExited }
    if ($pip.ExitCode) { throw "pip stopped with code $($pip.ExitCode)." }
    New-Item -ItemType File -Path (Join-Path $python 'ready') -Force | Out-Null
}

function Copy-App {
    Show-Step 'ننسخ التطبيق…' 'Copying the app…'
    if (Test-Path -LiteralPath $app) { Remove-Item -LiteralPath $app -Recurse -Force }
    New-Item -ItemType Directory -Path $app | Out-Null
    foreach ($name in 'smart_quiz', 'web', 'start.pyw', 'app.py', 'requirements.txt', 'smart-quiz.ico', 'LICENSE', 'README.md') {
        Copy-Item -LiteralPath (Join-Path $source $name) -Destination $app -Recurse
    }
}

# WScript.Shell loses Arabic letters in paths on some computers. Explorer keeps them, but only fills in a shortcut that
# already exists, so this starts from an empty one: just the fixed header of the file format.
function Add-Icon {
    $draft = Join-Path $base 'smart-quiz.lnk'
    $bytes = New-Object byte[] 76
    [byte[]]$header = 0x4C, 0, 0, 0, 1, 0x14, 2, 0, 0, 0, 0, 0, 0xC0, 0, 0, 0, 0, 0, 0, 0x46
    $header.CopyTo($bytes, 0)
    $bytes[60] = 1
    [IO.File]::WriteAllBytes($draft, $bytes)
    $link = (New-Object -ComObject Shell.Application).NameSpace($base).ParseName('smart-quiz.lnk').GetLink
    $link.Path = Join-Path $python 'pythonw.exe'
    $link.Arguments = "-s `"$(Join-Path $app 'start.pyw')`""
    $link.WorkingDirectory = $app
    $link.Description = 'كويز ذكي: حوّل محاضراتك إلى اختبار'
    $link.SetIconLocation((Join-Path $app 'smart-quiz.ico'), 0)
    $link.Save()
    $icon = Join-Path ([Environment]::GetFolderPath('Desktop')) 'كويز ذكي.lnk'
    Move-Item -LiteralPath $draft -Destination $icon -Force
    $icon
}

try {
    New-Item -ItemType Directory -Path $base -Force | Out-Null
    $window.Show()
    Install-Python
    Install-Packages
    Copy-App
    $icon = Add-Icon
    Show-Step 'جاهز! يفتح لك الحين…' 'Ready. Opening it now…'
    Start-Process -FilePath $icon
    Start-Sleep -Seconds 2
    $window.Close()
} catch {
    $window.Close()
    Add-Content -LiteralPath $log -Value ($_ | Out-String) -Encoding UTF8 -ErrorAction SilentlyContinue
    [Windows.Forms.MessageBox]::Show(
        "ما كمل التثبيت. تأكد من الإنترنت وافتح Install.bat مرة ثانية.`n`nThe installation did not finish. Check the internet connection and open Install.bat again.`n`n$($_.Exception.Message)`n$log",
        'كويز ذكي | Smart Quiz', 'OK', 'Error') | Out-Null
    exit 1
}
