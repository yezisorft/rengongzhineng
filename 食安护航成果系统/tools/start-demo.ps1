#requires -Version 5.1
<#
.SYNOPSIS
    启动本地食安护航演示，保持窗口打开。Ctrl+C 停止本次启动的服务。
.EXAMPLE
    .\tools\start-demo.ps1 -Build
.EXAMPLE
    .\tools\start-demo.ps1 -InMemory -Port 18869 -NoBrowser
.EXAMPLE
    .\tools\start-demo.ps1 -JavaHome C:\jdk17 -MavenHome C:\maven -OcrPython C:\ocr\Scripts\python.exe
#>
[CmdletBinding()]
param(
    [ValidateRange(1,65535)][int]$Port = 17658,
    [switch]$Build,
    [switch]$NoBrowser,
    [switch]$InMemory,
    [string]$JavaHome,
    [string]$MavenHome,
    [string]$MavenRepo,
    [string]$OcrPython
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$work = if ($env:SHIAN_TOOLS_HOME) { $env:SHIAN_TOOLS_HOME } else { Join-Path $root 'data\tools' }
$jar = 'backend/target/platform-backend-1.0.0.jar'
$url = "http://127.0.0.1:$Port"

function Find-ShianProgram([string]$name, [string[]]$candidates) {
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path -LiteralPath $candidate -PathType Leaf)) {
            return (Get-Item -LiteralPath $candidate).FullName
        }
    }
    $program = Get-Command -Name $name -CommandType Application -ErrorAction SilentlyContinue |
        Where-Object { $_.Source -notlike '*\WindowsApps\python.exe' } | Select-Object -First 1
    if ($program) { return $program.Source }
}

# Check before building. Never stop another process or auto-switch ports.
$probe = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $Port)
try {
    $probe.ExclusiveAddressUse = $true
    $probe.Start()
} catch {
    throw "无法使用本机端口 $Port，请关闭已有演示窗口或指定其他 -Port。"
} finally {
    $probe.Stop()
}

$java = if ($JavaHome) { (Get-Item -LiteralPath (Join-Path $JavaHome 'bin\java.exe')).FullName }
        else { Find-ShianProgram 'java.exe' @("$work\jdk\bin\java.exe", "$(if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME 'bin\java.exe' })") }
if (-not $java) { throw '需要 Java 17，请设置 JAVA_HOME 或使用 -JavaHome 指定 JDK 根目录。' }

if ($Build -or -not (Test-Path -LiteralPath "$root\frontend\dist\index.html" -PathType Leaf)) {
    $npm = Find-ShianProgram 'npm.cmd' @()
    if (-not $npm) { throw '构建前端需要安装 Node.js 和 npm。' }
    Push-Location -LiteralPath "$root\frontend"
    try {
        & $npm ci --no-audit --no-fund
        if ($LASTEXITCODE) { throw 'npm ci 失败。' }
        & $npm run build
        if ($LASTEXITCODE) { throw '前端构建失败。' }
    } finally { Pop-Location }
}

if ($Build -or -not (Test-Path -LiteralPath "$root\$jar" -PathType Leaf)) {
    $mvnPaths = @("$work\mvn\bin\mvn.cmd")
    foreach ($homeDir in @($env:MAVEN_HOME, $env:M2_HOME)) {
        if ($homeDir) { $mvnPaths += Join-Path $homeDir 'bin\mvn.cmd' }
    }
    $mvn = if ($MavenHome) { (Get-Item -LiteralPath (Join-Path $MavenHome 'bin\mvn.cmd')).FullName }
           else { Find-ShianProgram 'mvn.cmd' $mvnPaths }
    if (-not $mvn) { throw '构建后端需要 Maven，请设置 MAVEN_HOME 或使用 -MavenHome。' }
    if (-not $MavenRepo) {
        if (Test-Path -LiteralPath "$work\repo" -PathType Container) { $MavenRepo = "$work\repo" }
        else { $MavenRepo = $env:MAVEN_REPO_LOCAL }
    }
    $mvnArgs = @()
    if ($MavenRepo) {
        $cache = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($MavenRepo)
        $mvnArgs += "-Dmaven.repo.local=$cache"
    }
    $savedJavaHome = $env:JAVA_HOME
    $savedMavenOpts = $env:MAVEN_OPTS
    Push-Location -LiteralPath "$root\backend"
    try {
        $env:JAVA_HOME = Split-Path -Parent (Split-Path -Parent $java)
        $env:MAVEN_OPTS = "$savedMavenOpts -Dfile.encoding=UTF-8"
        & $mvn @mvnArgs clean package
        if ($LASTEXITCODE) { throw 'Maven 构建失败，请检查 JDK 17、依赖和测试结果。' }
    } finally {
        $env:JAVA_HOME = $savedJavaHome
        $env:MAVEN_OPTS = $savedMavenOpts
        Pop-Location
    }
}

# OCR is optional. Python's isolated mode matches the Java worker.
if (-not $OcrPython) {
    $OcrPython = Find-ShianProgram 'python.exe' @("$work\ocr-env\Scripts\python.exe", $env:SHIAN_OCR_PYTHON)
}
$ocrReady = $false
if ($OcrPython -and (Test-Path -LiteralPath "$root\tools\ocr\recognize.py")) {
    try {
        $OcrPython = (Get-Item -LiteralPath $OcrPython).FullName
        & $OcrPython -B -I -c 'import rapidocr_onnxruntime, cv2, numpy, PIL' 2>$null
        $ocrReady = $LASTEXITCODE -eq 0
    } catch { $ocrReady = $false }
}
if (-not $ocrReady) { Write-Warning '本地 OCR 未就绪。仍可在工坊核对页手动录入。' }

$javaArgs = @('-Xms64m', '-Xmx512m', '-Dfile.encoding=UTF-8', '-Djava.awt.headless=true',
    '-jar', $jar, '--spring.profiles.active=demo', '--server.address=127.0.0.1', "--server.port=$Port")
if ($InMemory) {
    $javaArgs += '--spring.datasource.url=jdbc:h2:mem:shian;MODE=MySQL;DATABASE_TO_LOWER=TRUE;NON_KEYWORDS=VALUE,KEY,ROLE,USER,POSITION,COUNT,STATUS,TYPE,COMMENT,PERIOD;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE'
    Write-Host '内存数据库模式，停服后数据库中的本次更改将丢失。'
}

# Inherit this console so that closing its window stops the server too.
$server = [Diagnostics.Process]::new()
$server.StartInfo.FileName = $java
$server.StartInfo.UseShellExecute = $false
$server.StartInfo.WorkingDirectory = $root
$server.StartInfo.Arguments = $javaArgs -join ' '
$secret = New-Object byte[] 48
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
try { $rng.GetBytes($secret) } finally { $rng.Dispose() }
$server.StartInfo.EnvironmentVariables['JWT_SECRET'] = [Convert]::ToBase64String($secret)
$server.StartInfo.EnvironmentVariables['SHIAN_OCR_PYTHON'] = $(if ($ocrReady) { $OcrPython } else { '' })
$started = $false
try {
    $started = $server.Start()
    if (-not $started) { throw '无法启动 Java 进程。' }
    Write-Host "正在启动食安护航，PID $($server.Id) ..."
    $deadline = [DateTime]::UtcNow.AddSeconds(90)
    $ready = $false
    while (-not $server.WaitForExit(500)) {
        if ([DateTime]::UtcNow -gt $deadline) { throw '等待本地演示就绪超时，请查看上方日志。' }
        try {
            $products = Invoke-RestMethod -Uri "$url/api/product/page?pageSize=1" -TimeoutSec 2
            if ($products.code -ne 200) { continue }
            $page = Invoke-WebRequest -Uri "$url/" -UseBasicParsing -TimeoutSec 2
            if ($page.Content -match 'id="app"') { $ready = $true; break }
        } catch { continue }
    }
    if (-not $ready) { throw "后端启动失败，退出代码 $($server.ExitCode)。" }
    Write-Host "食安护航已就绪  $url/   请保持此窗口打开，按 Ctrl+C 可停止服务。"
    if (-not $NoBrowser) {
        try { Start-Process -FilePath "$url/" }
        catch { Write-Warning "请手动打开 $url/" }
    }
    while (-not $server.WaitForExit(500)) {}
    if ($server.ExitCode) { throw "后端已退出，退出代码 $($server.ExitCode)。" }
} finally {
    if ($started -and -not $server.HasExited) { $server.Kill() }
    $server.Dispose()
}
