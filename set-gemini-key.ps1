$ErrorActionPreference = 'Stop'
try {
    Write-Host 'MangaMori / Mori-tyan - Gemini setup' -ForegroundColor Magenta
    Write-Host 'Create an API key at https://aistudio.google.com/api-keys using a FREE-tier project.'
    Write-Host 'Do not enable paid billing. This application cannot check the billing tier of your key.'
    Write-Host 'Choose a project with access to gemini-3.5-flash-lite and check its free quota first.'
    Write-Host 'The key will be encrypted for this Windows user, outside the web folder and ignored by Git.'
    $confirmation = Read-Host 'After checking the free tier, type FREE to continue (anything else cancels)'
    if ($confirmation -cne 'FREE') { Write-Host 'Cancelled. Nothing was saved.'; exit 0 }
    $secureKey = Read-Host 'Paste the Gemini API key here (input is hidden)' -AsSecureString
    if ($secureKey.Length -lt 20) { throw 'The key is too short. Nothing was saved.' }
    $secretDir = Join-Path $PSScriptRoot '.secrets'
    New-Item -ItemType Directory -Path $secretDir -Force | Out-Null
    $secureKey | ConvertFrom-SecureString | Set-Content -LiteralPath (Join-Path $secretDir 'gemini-key.dpapi') -Encoding ASCII -NoNewline
    Write-Host 'Key saved. Restarting the local MangaMori server...'
    & (Join-Path $PSScriptRoot 'start-web.ps1') -Restart
    if ($LASTEXITCODE -ne 0) { throw 'The key was saved, but the server did not restart. Run Start MangaMori.cmd.' }
    Write-Host 'Open Mori-tyan and click Check. The first message you send will make a real API request.'
} catch { Write-Host $_.Exception.Message -ForegroundColor Red; exit 1 }
