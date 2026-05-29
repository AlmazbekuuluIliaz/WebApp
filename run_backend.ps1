$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot

$Python = Join-Path $ProjectRoot ".venv\Scripts\python.exe"

if (-not (Test-Path -LiteralPath $Python)) {
    Write-Error "Virtual environment Python was not found. Create it with: python -m venv .venv"
}

& $Python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
