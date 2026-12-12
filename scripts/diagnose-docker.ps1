$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskCpu = Get-CimInstance Win32_Processor | Select-Object -First 1
$taskMachine = Get-CimInstance Win32_ComputerSystem
$taskResult = [ordered]@{
    FirmwareVirtualization = [bool]$taskCpu.VirtualizationFirmwareEnabled
    SecondLevelAddressTranslation = [bool]$taskCpu.SecondLevelAddressTranslationExtensions
    HypervisorPresent = [bool]$taskMachine.HypervisorPresent
    EngineResponds = $false
}
if (Get-Command docker -ErrorAction SilentlyContinue) {
    # En Windows PowerShell, stderr de un proceso nativo puede abortar con Stop.
    # Un motor detenido debe registrarse como resultado, no impedir el diagnóstico.
    $taskPreviousAction = $ErrorActionPreference
    try {
        $ErrorActionPreference = 'Continue'
        $taskDockerOutput = & docker info --format '{{.ServerVersion}}' 2>&1
        $taskResult.EngineResponds = $LASTEXITCODE -eq 0
    } finally {
        $ErrorActionPreference = $taskPreviousAction
    }
}
$taskResult | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $taskRoot 'docs\evidencias\docker-diagnostic.json') -Encoding UTF8
if (-not $taskResult.FirmwareVirtualization -or -not $taskResult.SecondLevelAddressTranslation) {
    Write-Output 'Windows no expone todas las capacidades que necesita WSL 2. Comprueba virtualización en firmware o virtualización anidada en el anfitrión. Este script no reinicia ni cambia el firmware.'
} elseif (-not $taskResult.EngineResponds) {
    Write-Output 'Las capacidades están disponibles; abre Docker Desktop y comprueba que el motor Linux inicia. Las características de Windows pueden requerir una consola elevada y reinicio.'
}
$taskResult | ConvertTo-Json

