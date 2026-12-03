param([switch]$Disable)
$ErrorActionPreference = 'Stop'
try {
    $launcher = Join-Path $PSScriptRoot 'start-web.ps1'
    if (-not (Test-Path -LiteralPath $launcher -PathType Leaf)) { throw 'MangaMori launcher was not found.' }
    $startupFolder = [Environment]::GetFolderPath('Startup')
    if (-not $startupFolder -or -not (Test-Path -LiteralPath $startupFolder -PathType Container)) { throw 'The Windows startup folder was not found.' }
    $shortcutFile = Join-Path $startupFolder 'MangaMori local server.lnk'
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut($shortcutFile)
    if ((Test-Path -LiteralPath $shortcutFile) -and $shortcut.Arguments -notlike ('*"' + $launcher + '"*')) {
        throw 'An unrelated startup shortcut uses this name. It was not changed.'
    }
    if ($Disable) {
        if (Test-Path -LiteralPath $shortcutFile) { Remove-Item -LiteralPath $shortcutFile }
        Write-Host 'MangaMori autostart is disabled. The current server is not stopped.'
    } else {
        # Preserve the resolved executable because the Windows login PATH can differ from the Codex terminal PATH.
        $nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
        if ($nodeCommand) {
            $runtimeFolder = Join-Path $PSScriptRoot 'web\.runtime'
            New-Item -ItemType Directory -Path $runtimeFolder -Force | Out-Null
            Set-Content -LiteralPath (Join-Path $runtimeFolder 'node-path.txt') -Value $nodeCommand.Source -Encoding UTF8
        }
        $shortcut.TargetPath = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
        $shortcut.Arguments = '-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "' + $launcher + '" -NoBrowser'
        $shortcut.WorkingDirectory = $PSScriptRoot
        $shortcut.Description = 'Start the local MangaMori server at Windows sign-in without opening a browser.'
        $shortcut.WindowStyle = 7
        $shortcut.Save()
        Write-Host 'MangaMori will start in the background at Windows sign-in.'
        Write-Host ('Shortcut: ' + $shortcutFile)
    }
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
