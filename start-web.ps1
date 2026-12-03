param([switch]$NoBrowser, [switch]$Restart)
$ErrorActionPreference = 'Stop'
$moriUrl = 'http://127.0.0.1:8091/'
$moriWeb = Join-Path $PSScriptRoot 'web'
function Test-MoriServer {
    try {
        $reply = Invoke-WebRequest -Uri $moriUrl -UseBasicParsing -TimeoutSec 2
        if ($reply.StatusCode -ne 200 -or $reply.Content -notmatch '<title>MangaMori') { return $false }
        $api=Invoke-RestMethod -Uri ($moriUrl+'api/library/state') -TimeoutSec 3
        return ($null -ne $api.initialized)
    } catch { return $false }
}
try {
    $serverFile = Join-Path $moriWeb 'server.cjs'
    # Read and unlock the key before stopping a working server.
    # Set-Content adds a newline; ConvertTo-SecureString expects only the DPAPI payload.
    $keyFile = Join-Path $PSScriptRoot '.secrets\gemini-key.dpapi'
    if (Test-Path -LiteralPath $keyFile) {
        $encryptedKey = (Get-Content -LiteralPath $keyFile -Raw).Trim()
        $secureKey = ConvertTo-SecureString -String $encryptedKey
        $keyPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
        try { $env:GEMINI_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($keyPointer) }
        finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keyPointer) }
    }
    if ($Restart) {
        $listener = Get-NetTCPConnection -LocalPort 8091 -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalAddress -eq '127.0.0.1' } | Select-Object -First 1
        if ($listener) {
            $pidFile = Join-Path $moriWeb '.runtime\server.pid'
            $recordedPid = if (Test-Path -LiteralPath $pidFile) { (Get-Content -LiteralPath $pidFile -Raw).Trim() } else { '' }
            $serverProcess = Get-Process -Id $listener.OwningProcess -ErrorAction Stop
            if ($serverProcess.ProcessName -ne 'node' -or $recordedPid -ne [string]$listener.OwningProcess) { throw 'Port 8091 is not the recorded MangaMori process. It was not stopped.' }
            & taskkill.exe /PID ([string]$listener.OwningProcess) /T /F | Out-Null
            if ($LASTEXITCODE -ne 0) { throw 'Could not restart the recorded MangaMori process.' }
            Start-Sleep -Milliseconds 500
        }
    }
    if (-not (Test-MoriServer)) {
        $javaCommand = Get-Command java.exe -ErrorAction SilentlyContinue
        $javaPath = if ($javaCommand) { $javaCommand.Source } else { $null }
        $javaCache = Join-Path $moriWeb '.runtime\java-path.txt'
        if (-not $javaPath -and (Test-Path -LiteralPath $javaCache)) { $javaPath=(Get-Content -LiteralPath $javaCache -Raw).Trim() }
        if (-not $javaPath -or -not (Test-Path -LiteralPath $javaPath)) {
            $javaPath=Get-ChildItem -Path (Join-Path $env:ProgramFiles 'Eclipse Adoptium\jdk*\bin\java.exe') -ErrorAction SilentlyContinue | Select-Object -First 1 -ExpandProperty FullName
        }
        if (-not $javaPath) { throw 'JDK 21 was not found.' }
        $env:MORI_JAVA=$javaPath
        $env:PATH=(Split-Path $javaPath -Parent)+';'+$env:PATH
        New-Item -ItemType Directory -Path (Split-Path $javaCache -Parent) -Force | Out-Null
        Set-Content -LiteralPath $javaCache -Value $javaPath -Encoding UTF8
        & (Join-Path $PSScriptRoot 'build.ps1')
        if ($LASTEXITCODE -ne 0) { throw 'Java build failed.' }
        $nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
        $nodePath = if ($nodeCommand) { $nodeCommand.Source } else { $null }
        if (-not $nodePath) {
            $cachedNodeFile = Join-Path $moriWeb '.runtime\node-path.txt'
            $cachedNode = if (Test-Path -LiteralPath $cachedNodeFile) { (Get-Content -LiteralPath $cachedNodeFile -Raw).Trim() } else { $null }
            $candidates = @(
                $cachedNode,
                (Join-Path $env:ProgramFiles 'nodejs\node.exe'),
                (Join-Path $env:LOCALAPPDATA 'Programs\nodejs\node.exe')
            )
            $nodePath = $candidates | Where-Object { $_ -and (Test-Path -LiteralPath $_ -PathType Leaf) } | Select-Object -First 1
            if (-not $nodePath) {
                # Codex runtime versions change after updates. Discover installed folders instead of pinning one version.
                $runtimeFolders = Get-ChildItem -LiteralPath (Join-Path $env:ProgramFiles 'WindowsApps') -Directory -Filter 'OpenAI.CodexPrimaryRuntime*' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending
                $nodePath = $runtimeFolders | ForEach-Object { Join-Path $_.FullName 'dependencies\node\bin\node.exe' } | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
            }
        }
        if (-not $nodePath) { throw 'Node.js was not found. Install Node.js or ask Codex to update this launcher.' }
        $logDir = Join-Path $moriWeb '.runtime'
        New-Item -ItemType Directory -Path $logDir -Force | Out-Null
        $serverFile = Join-Path $moriWeb 'server.cjs'
        $moriProcess = Start-Process -FilePath $nodePath -ArgumentList ('"' + $serverFile + '"') -WorkingDirectory $moriWeb -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDir 'server.log') -RedirectStandardError (Join-Path $logDir 'server-error.log')
        $ready = $false
        for ($attempt=0; $attempt -lt 15; $attempt++) {
            Start-Sleep -Milliseconds 200
            if (Test-MoriServer) { $ready=$true; break }
            if ($moriProcess.HasExited) { break }
        }
        if (-not $ready) { throw ('MangaMori did not start. Check ' + (Join-Path $logDir 'server-error.log')) }
    }
    Write-Host ('MangaMori is ready: ' + $moriUrl)
    if (-not $NoBrowser) { Start-Process $moriUrl }
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
