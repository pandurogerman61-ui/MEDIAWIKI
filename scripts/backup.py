"""Respaldo de MariaDB e imágenes; excluye .env y claves API. El volcado contiene datos de cuentas y debe protegerse."""
import argparse
from datetime import datetime
import json
from pathlib import Path
import subprocess
import tarfile
import local
from backup_validation import sha256, validate_backup

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("command",choices=("create","restore"))
parser.add_argument("--source",type=Path)
parser.add_argument("--confirm-restore",action="store_true",help="Confirmación explícita para reemplazar la base de datos actual.")
args = parser.parse_args()
env = local.configuration()


def client_config():
    target = local.RUNTIME / "backup-client.cnf"
    # Sólo valores controlados de la instalación; no se admiten saltos de línea en secretos.
    for key in ("DB_USER","DB_PASSWORD"):
        if any(char in env[key] for char in "\r\n\x00"):
            raise SystemExit("Credenciales de formato no válido.")
    password = env["DB_PASSWORD"].replace("\\","\\\\").replace('"','\\"')
    target.write_text('[client]\nhost=127.0.0.1\nport=3307\nskip-ssl=1\nuser='+env['DB_USER']+'\npassword="'+password+'"\n',encoding="utf-8")
    target.chmod(0o600)
    return target


def create():
    was_running = local.listen(8080)
    if was_running:
        local.stop()
        import time
        for _ in range(40):
            if not any(local.listen(port) for port in (8080,8091,3307)):
                break
            time.sleep(.25)
        else:
            raise SystemExit("No se pudo confirmar el apagado antes del respaldo.")
        local.database(env)
    elif not local.listen(3307):
        local.database(env)
    target = local.ROOT / "backups" / datetime.now().strftime("%Y%m%d-%H%M%S-%f")
    target.mkdir(parents=True,exist_ok=False)
    config = client_config()
    try:
        with (target / "database.sql").open("wb") as output:
            subprocess.run([str(local.MDB/"mariadb-dump.exe"),"--defaults-extra-file="+str(config),"--single-transaction","--routines","--triggers","--hex-blob","--default-character-set=utf8mb4",env["DB_NAME"]],stdout=output,check=True)
        # El servidor debe estar sin escrituras durante la captura conjunta de DB y archivos.
        with tarfile.open(target/"images.tar.gz","w:gz") as bundle:
            bundle.add(local.WIKI/"images",arcname="images")
        private = local.RUNTIME / 'private'
        if private.is_dir():
            with tarfile.open(target/'private.tar.gz','w:gz') as bundle:
                bundle.add(private,arcname='private')
        snapshot = subprocess.check_output([str(local.MDB/'mariadb.exe'),'--defaults-extra-file='+str(config),'-N','-B',env['DB_NAME'],'-e',"SELECT JSON_OBJECT('pages',(SELECT COUNT(*) FROM page),'users',(SELECT COUNT(*) FROM user),'revisions',(SELECT COUNT(*) FROM revision),'images',(SELECT COUNT(*) FROM image),'private_documents',(SELECT COUNT(*) FROM guiawiki_document))"])
        (target/'snapshot.json').write_bytes(snapshot)
        checksums = {name:sha256(target/name) for name in ('database.sql','images.tar.gz','private.tar.gz') if (target/name).is_file()}
        (target/"manifest.json").write_text(json.dumps({"database":env["DB_NAME"],"mediawiki":"1.43.13","files_sha256":checksums,"note":"No contiene .env. Conserva sus claves por separado y mantén el wiki sin escrituras durante el respaldo."},ensure_ascii=False,indent=2),encoding="utf-8")
    finally:
        config.unlink(missing_ok=True)
        if was_running:
            local.start()
    print("Respaldo creado: "+str(target))
    return target


if args.command == "create":
    create()
else:
    if not args.confirm_restore:
        raise SystemExit("La restauración reemplaza información. Requiere --source y --confirm-restore después de revisar el respaldo.")
    if not args.source or not (args.source/"database.sql").is_file() or not (args.source/"images.tar.gz").is_file():
        raise SystemExit("El respaldo seleccionado está incompleto.")
    try:
        validate_backup(args.source)
    except (ValueError,OSError,tarfile.TarError) as error:
        raise SystemExit('No se modificó la base: '+str(error)) from None
    if local.listen(8080):
        raise SystemExit("Detén MediaWiki antes de restaurar y mantén MariaDB disponible.")
    create()  # Respaldo previo obligatorio, incluso con confirmación.
    config = client_config()
    try:
        with (args.source/"database.sql").open("rb") as data:
            subprocess.run([str(local.MDB/"mariadb.exe"),"--defaults-extra-file="+str(config),env["DB_NAME"]],stdin=data,check=True)
        target = local.WIKI.resolve()
        with tarfile.open(args.source/"images.tar.gz","r:gz") as bundle:
            # No se borran carpetas. Se valida cada destino antes de extraer.
            for member in bundle.getmembers():
                destination = (target/member.name).resolve()
                if not destination.is_relative_to(target/"images") or member.issym() or member.islnk():
                    raise SystemExit("Ruta no permitida en el respaldo.")
            bundle.extractall(target,filter="data")
        if (args.source/'private.tar.gz').is_file():
            private_root=local.RUNTIME.resolve()
            with tarfile.open(args.source/'private.tar.gz','r:gz') as bundle:
                for member in bundle.getmembers():
                    if not (private_root/member.name).resolve().is_relative_to(private_root/'private') or member.issym() or member.islnk():
                        raise SystemExit('Ruta no permitida en el respaldo privado.')
                bundle.extractall(private_root,filter='data')
    finally:
        config.unlink(missing_ok=True)
    print("Restauración terminada. Revisa permisos, archivos y versiones antes de reabrir el sistema.")

