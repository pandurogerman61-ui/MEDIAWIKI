"""Prepara ClamAV portátil y actualiza firmas oficiales, sin instalar servicios de Windows."""
from pathlib import Path
import hashlib
import subprocess
import urllib.request
import zipfile
import local

root = local.RUNTIME / "clamav/clamav-1.5.5.win.x64"
archive = local.RUNTIME / "clamav.zip"
local.RUNTIME.mkdir(exist_ok=True)
(local.RUNTIME/'logs').mkdir(exist_ok=True)
sha = "90169f5e551010bfbd0208b50d9b2fa8988ef396cccbd46b0cc8cae03e22a4a4"
if not (root / "clamd.exe").exists():
    if not archive.exists():
        partial=archive.with_suffix('.zip.part')
        with urllib.request.urlopen("https://github.com/Cisco-Talos/clamav/releases/download/clamav-1.5.5/clamav-1.5.5.win.x64.zip",timeout=180) as source, partial.open("wb") as target:
            import shutil
            shutil.copyfileobj(source,target)
        if hashlib.sha256(partial.read_bytes()).hexdigest()!=sha:
            raise SystemExit('La descarga de ClamAV está incompleta o no coincide con el paquete oficial.')
        partial.replace(archive)
    if hashlib.sha256(archive.read_bytes()).hexdigest() != sha:
        raise SystemExit("ClamAV no pasó la comprobación SHA256. No se ejecutó.")
    with zipfile.ZipFile(archive) as package:
        package.extractall(root.parent)
database = root / "database"
database.mkdir(exist_ok=True)
dbpath = str(database).replace("\\","/")
(root / "freshclam.conf").write_text('DatabaseDirectory "'+dbpath+'"\nDatabaseMirror database.clamav.net\nDNSDatabaseInfo current.cvd.clamav.net\nConnectTimeout 20\nReceiveTimeout 120\nChecks 4\n',encoding="utf-8")
(root / "clamd.conf").write_text('DatabaseDirectory "'+dbpath+'"\nTCPSocket 3310\nTCPAddr 127.0.0.1\nForeground yes\nMaxThreads 2\nMaxConnectionQueueLength 8\nMaxQueue 4\nStreamMaxLength 11M\nMaxFileSize 11M\nMaxScanSize 30M\nMaxScanTime 30000\nMaxRecursion 8\nMaxFiles 100\nSelfCheck 300\n',encoding="utf-8")
with (local.RUNTIME/"logs/freshclam-update.log").open("ab") as log:
    result = subprocess.run([str(root/"freshclam.exe"),"--config-file="+str(root/"freshclam.conf"),"--stdout"],cwd=root,stdout=log,stderr=subprocess.STDOUT)
if result.returncode:
    raise SystemExit("No se pudieron actualizar las firmas oficiales. No se deshabilitará el análisis para aceptar cargas.")
print("ClamAV y sus firmas oficiales están preparados.")

