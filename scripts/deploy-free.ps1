param(
    [Parameter(Mandatory=$true)][string]$ServerIp,
    [Parameter(Mandatory=$true)][string]$KeyPath,
    [Parameter(Mandatory=$true)][string]$AcmeEmail,
    [string]$SshUser = 'ubuntu'
)
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $taskRoot
$taskAddress = $null
if (-not [System.Net.IPAddress]::TryParse($ServerIp,[ref]$taskAddress) -or $taskAddress.AddressFamily -ne [System.Net.Sockets.AddressFamily]::InterNetwork) { throw 'Indica la IPv4 pública de tu servidor gratuito existente.' }
if ($SshUser -notmatch '^[a-z_][a-z0-9_-]*$') { throw 'Usuario SSH no válido.' }
$taskKey = (Resolve-Path -LiteralPath $KeyPath).Path
$taskEmail = [System.Net.Mail.MailAddress]::new($AcmeEmail)
$taskHost = $SshUser + '@' + $ServerIp
$taskSsh = @('-i',$taskKey,'-o','BatchMode=yes','-o','StrictHostKeyChecking=yes')
& ssh @taskSsh $taskHost 'test ! -e "$HOME/guiawiki"'
if ($LASTEXITCODE -ne 0) { throw 'No se pudo confirmar una conexión SSH confiable y un destino nuevo. No se reemplazó ningún despliegue.' }
$taskArchive = (& python scripts/package-source.py).Trim()
if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear el paquete de código.' }
$taskDomain = 'guiawiki.' + $ServerIp + '.sslip.io'
$taskConfig = Join-Path $taskRoot '.runtime\production.env'
function New-GuiaWikiSecret {
    $taskRandomBytes = New-Object byte[] 32
    $taskRandom = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $taskRandom.GetBytes($taskRandomBytes) } finally { $taskRandom.Dispose() }
    return [BitConverter]::ToString($taskRandomBytes).Replace('-','').ToLowerInvariant()
}
$taskValues = [ordered]@{ DB_NAME='guiawiki'; DB_USER='guiawiki'; WIKI_ADMIN='Administrador'; GUIAWIKI_ALLOW_REGISTRATION='false' }
foreach ($taskSecretName in @('DB_PASSWORD','DB_ROOT_PASSWORD','WIKI_SECRET_KEY','WIKI_UPGRADE_KEY','WIKI_ADMIN_PASSWORD','GUIAIA_SHARED_TOKEN')) {
    $taskValues[$taskSecretName] = New-GuiaWikiSecret
}
$taskValues['WIKI_SERVER'] = 'https://' + $taskDomain
$taskValues['WIKI_DOMAIN'] = $taskDomain
$taskValues['ACME_EMAIL'] = $taskEmail.Address
$taskValues['AI_PROVIDER'] = 'ollama'
$taskValues['AI_MODEL'] = 'qwen2.5:1.5b'
$taskValues['AI_API_KEY'] = ''
$taskValues['AI_ALLOW_EXTERNAL'] = 'false'
$taskValues['OLLAMA_NUM_GPU'] = '0'
try {
    $taskLines = $taskValues.GetEnumerator() | ForEach-Object { $_.Key + '=' + $_.Value }
    [System.IO.File]::WriteAllLines($taskConfig,$taskLines,[System.Text.UTF8Encoding]::new($false))
    & ssh @taskSsh $taskHost 'mkdir "$HOME/guiawiki" && chmod 700 "$HOME/guiawiki"'
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo preparar la carpeta remota.' }
    & scp @taskSsh $taskArchive ($taskHost + ':guiawiki/source.tar.gz')
    if ($LASTEXITCODE -ne 0) { throw 'No se transfirió el paquete.' }
    & scp @taskSsh $taskConfig ($taskHost + ':guiawiki/.env')
    if ($LASTEXITCODE -ne 0) { throw 'No se transfirió la configuración privada.' }
    & ssh @taskSsh $taskHost 'chmod 600 "$HOME/guiawiki/.env" && cd "$HOME/guiawiki" && tar -xzf source.tar.gz && bash deploy/bootstrap-free.sh'
    if ($LASTEXITCODE -ne 0) { throw 'El despliegue no terminó. Conserva los datos y revisa los registros del servidor.' }
    Write-Output ('Servidor iniciado. Verifica desde otra red: https://' + $taskDomain)
    Write-Output 'Las credenciales nuevas se conservan en ~/guiawiki/.env del servidor; no se reutilizaron las claves del equipo local.'
} finally {
    if (Test-Path -LiteralPath $taskConfig) { Remove-Item -LiteralPath $taskConfig }
}

