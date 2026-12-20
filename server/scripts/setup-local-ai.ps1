param(
    [ValidateSet("qwen3:4b", "qwen3:8b")]
    [string]$Model = "qwen3:8b"
)

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "HACKATHON LOCAL AI SETUP" -ForegroundColor Cyan
Write-Host "This downloads model weights to this PC. No API key or paid inference account is used."
Write-Host "Selected model: $Model"
Write-Host ""

$ollama = Get-Command ollama -ErrorAction SilentlyContinue
if (-not $ollama) {
    Write-Host "Ollama is not installed or is not on PATH." -ForegroundColor Yellow
    Write-Host "Install the local Ollama application first: https://ollama.com/download"
    exit 1
}

try {
    $tags = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 4
} catch {
    Write-Host "Ollama is installed but its local server is not responding." -ForegroundColor Yellow
    Write-Host "Open Ollama, wait for it to start, then run this setup again."
    exit 1
}

$alreadyInstalled = @($tags.models | ForEach-Object { $_.name }) -contains $Model
if ($alreadyInstalled) {
    Write-Host "$Model is already installed." -ForegroundColor Green
} else {
    Write-Host "The model download can use several gigabytes of disk space."
    $confirm = Read-Host "Do you have enough free space and want to download $Model now? Type YES"
    if ($confirm -cne "YES") {
        Write-Host "Download cancelled. Nothing was downloaded."
        exit 0
    }

    & ollama pull $Model
    if ($LASTEXITCODE -ne 0) {
        throw "Ollama could not download $Model."
    }
}

Write-Host ""
Write-Host "Installed local models:" -ForegroundColor Green
& ollama list
Write-Host ""
Write-Host "Next: in server/.env set AI_CHAT_ENABLED=true and OLLAMA_MODEL=$Model."
Write-Host "Then restart the HACKATHON server. The game will use this PC's local model."
