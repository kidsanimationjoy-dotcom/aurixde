param(
    [ValidateSet("smoke-test", "balanced", "high-quality")]
    [string]$Profile = "balanced"
)

$ErrorActionPreference = "Stop"

$models = @{
    "smoke-test" = "ggml-org/Qwen3-0.6B-GGUF:Q4_K_M"
    "balanced" = "AI-Engine/Qwen3-4B-Instruct-2507-GGUF:IQ4_XS"
    "high-quality" = "Qwen/Qwen3-8B-GGUF:Q4_K_M"
}
$model = $models[$Profile]

Write-Host ""
Write-Host "HACKATHON LOCAL AI SETUP" -ForegroundColor Cyan
Write-Host "Runtime: llama.cpp (no Ollama, no paid API, no API key)"
Write-Host "Model profile: $Profile"
Write-Host "Model candidate: $model"
Write-Host ""
Write-Host "Check the exact model card, quantization, licence, disk space and PC RAM/VRAM before continuing."
Write-Host "The 4B candidate is a third-party GGUF conversion; verify its provenance and licence independently."
Write-Host ""

$llama = Get-Command llama-server -ErrorAction SilentlyContinue
if (-not $llama) {
    $llama = Get-Command llama-server.exe -ErrorAction SilentlyContinue
}
if (-not $llama) {
    Write-Host "llama-server was not found on PATH." -ForegroundColor Yellow
    Write-Host "Install a verified Windows build from https://github.com/ggml-org/llama.cpp and run this script again."
    exit 1
}

$confirm = Read-Host "This may download several GB of model weights from Hugging Face. Type YES to continue"
if ($confirm -cne "YES") {
    Write-Host "Cancelled. No model download was started."
    exit 0
}

Write-Host "Starting local inference on 127.0.0.1:8080."
Write-Host "Keep this terminal open while HACKATHON uses the model."
Write-Host "Set LOCAL_LLM_BASE_URL=http://127.0.0.1:8080/v1 in server/.env."
Write-Host "Set LOCAL_LLM_MODEL to the model ID reported by the llama.cpp server."
Write-Host ""

& $llama.Source -hf $model --host 127.0.0.1 --port 8080
if ($LASTEXITCODE -ne 0) {
    throw "llama.cpp exited with an error. Verify the model repository, quantization and llama.cpp build."
}
