"""Entorno Windows aislado en .runtime; no instala servicios del sistema ni usa MySQL existente."""
from __future__ import annotations
import argparse
import hashlib
import json
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
import sys
import tarfile
import time
import urllib.request
import zipfile

ROOT = Path(__file__).resolve().parent.parent
RUNTIME = ROOT / ".runtime"
ARTIFACTS = json.loads((ROOT / "scripts/artifacts.json").read_text(encoding="utf-8"))
WIKI = RUNTIME / ("mediawiki-" + ARTIFACTS["mediawiki"]["version"])
PHP = RUNTIME / "php/php.exe"
MDB = RUNTIME / ("mariadb-" + ARTIFACTS["mariadb"]["version"] + "-winx64/bin")
STATE = RUNTIME / "processes.json"
OLLAMA = RUNTIME / "ollama/ollama.exe"


def configuration():
    env_file = ROOT / ".env"
    if not env_file.exists():
        values = {
            "WIKI_SERVER": "http://localhost:8080", "WIKI_PORT": "8080", "DB_NAME": "guiawiki",
            "DB_USER": "guiawiki", "DB_PASSWORD": secrets.token_hex(24), "DB_ROOT_PASSWORD": secrets.token_hex(24),
            "WIKI_SECRET_KEY": secrets.token_hex(32), "WIKI_UPGRADE_KEY": secrets.token_hex(16),
            "WIKI_ADMIN": "Administrador", "WIKI_ADMIN_PASSWORD": "Gw!" + secrets.token_hex(20),
            "GUIAWIKI_ALLOW_ANONYMOUS_EDITS": "true",
            "GUIAIA_SHARED_TOKEN": secrets.token_hex(32), "AI_PROVIDER": "ollama", "AI_MODEL": "qwen2.5:1.5b", "AI_API_KEY": "",
            "AI_ALLOW_EXTERNAL": "false", "AI_RATE_LIMIT": "10", "AI_TIMEOUT": "85",
            "OLLAMA_URL": "http://127.0.0.1:11434",
            "OLLAMA_NUM_GPU": "-1",
        }
        env_file.write_text("\n".join(k + "=" + v for k, v in values.items()) + "\n", encoding="utf-8")
    env = os.environ.copy()
    for line in env_file.read_text(encoding="utf-8-sig").splitlines():
        if line and not line.lstrip().startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            env[key.strip()] = value.strip()
    env.setdefault("GUIAWIKI_ALLOW_ANONYMOUS_EDITS", "true")
    env.update({"DB_HOST": "127.0.0.1:3307", "DB_PORT": "3307", "GUIAIA_URL": "http://127.0.0.1:8091", "AI_BIND": "127.0.0.1", "AI_PORT": "8091", "GUIAWIKI_PRIVATE_DIR": str(RUNTIME/"private"), "GUIAWIKI_CACHE_DIR":str(RUNTIME/"cache/mediawiki"), "GUIAWIKI_HTTP_CACHE_DIR":str(RUNTIME/"cache/resources"), "CLAMAV_HOST":"127.0.0.1", "CLAMAV_PORT":"3310", "PYTHONPATH":str(RUNTIME/"python-deps")})
    return env


def start_ollama(env):
    if env.get("AI_PROVIDER") != "ollama" or env.get("OLLAMA_URL") != "http://127.0.0.1:11434":
        return
    if not OLLAMA.exists():
        raise SystemExit("Instala la IA gratuita con python scripts/setup-ia.py")
    model_env = env.copy()
    model_env.update(OLLAMA_HOST="127.0.0.1:11434", OLLAMA_MODELS=str(RUNTIME/"ollama-models"),
                     OLLAMA_NO_CLOUD="1", OLLAMA_NUM_PARALLEL="1", OLLAMA_MAX_LOADED_MODELS="1", OLLAMA_GO_TEMPLATE="1")
    # El proceso de inferencia no necesita credenciales de MediaWiki ni de proveedores.
    for key in tuple(model_env):
        if key.startswith(("DB_", "WIKI_", "AI_API_", "GUIAIA_")):
            del model_env[key]
    launch("ollama", [str(OLLAMA), "serve"], model_env, 11434, wait_seconds=30)


def warmup_ollama(env):
    if env.get("AI_PROVIDER") != "ollama" or env.get("OLLAMA_URL") != "http://127.0.0.1:11434":
        return
    gpu_layers = max(-1, min(int(env.get("OLLAMA_NUM_GPU", "-1")), 200))
    payload = {
        "model": env["AI_MODEL"],
        "messages": [{"role": "user", "content": "Responde únicamente: listo."}],
        "stream": False,
        "keep_alive": -1,
        "options": {"num_gpu": gpu_layers, "num_ctx": 16384, "num_predict": 1, "temperature": 0.2},
    }
    request = urllib.request.Request(
        env["OLLAMA_URL"].rstrip("/") + "/api/chat",
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"},
    )
    started = time.monotonic()
    with urllib.request.urlopen(request, timeout=120) as response:
        result = json.load(response)
    if result.get("done") is not True:
        raise SystemExit("No se pudo preparar el modelo local antes de abrir GuíaWiki.")
    print("Modelo local preparado en " + str(round(time.monotonic() - started, 2)) + " s.", flush=True)


def download(only=None):
    if os.name != "nt":
        raise SystemExit("Para Linux utiliza Docker Compose. Este instalador portátil es para Windows.")
    RUNTIME.mkdir(exist_ok=True)
    receipt_file = RUNTIME / "artifacts-installed.json"
    receipts = json.loads(receipt_file.read_text(encoding="utf-8")) if receipt_file.exists() else {}
    for name, item in ARTIFACTS.items():
        if only is not None and name not in only:
            continue
        expected = {"php": PHP, "mariadb": MDB / "mariadbd.exe", "mediawiki": WIKI / "index.php", "apcu":PHP.parent / "ext/php_apcu.dll"}[name]
        receipt = {"version":item["version"], "sha256":item["sha256"]}
        if expected.exists() and receipts.get(name) == receipt:
            continue
        archive = RUNTIME / item["archive"]
        if not archive.exists():
            print("Descargando " + name + " " + item["version"], flush=True)
            with urllib.request.urlopen(item["url"], timeout=60) as response, archive.open("wb") as target:
                shutil.copyfileobj(response, target)
        with archive.open("rb") as stream:
            digest = hashlib.file_digest(stream, "sha256").hexdigest()
        if digest != item["sha256"]:
            raise SystemExit("Verificación SHA256 incorrecta: " + name)
        if not expected.exists():
            print("Extrayendo " + name, flush=True)
            if name == "mediawiki":
                with tarfile.open(archive, "r:gz") as bundle:
                    bundle.extractall(RUNTIME, filter="data")
            elif name == "apcu":
                expected.parent.mkdir(parents=True, exist_ok=True)
                with zipfile.ZipFile(archive) as bundle:
                    expected.write_bytes(bundle.read("php_apcu.dll"))
            else:
                target = RUNTIME / "php" if name == "php" else RUNTIME
                with zipfile.ZipFile(archive) as bundle:
                    bundle.extractall(target)
        receipts[name] = receipt
        receipt_file.write_text(json.dumps(receipts,indent=2)+"\n",encoding="utf-8")


def prepare():
    import ui_dependencies
    download(only={"apcu"})
    ui_dependencies.ensure(ROOT, RUNTIME, WIKI)
    for directory in ("logs", "sessions", "tmp", "uploads", "private", "cache/mediawiki/l10n", "cache/php-opcache", "cache/resources"):
        (RUNTIME / directory).mkdir(parents=True, exist_ok=True)
    ini = ["[PHP]", "extension_dir=" + str(PHP.parent / "ext").replace("\\", "/"),
           "memory_limit=256M", "max_execution_time=110", "upload_max_filesize=10M", "post_max_size=12M",
           "display_errors=Off", "log_errors=On", "error_log=" + str(RUNTIME / "logs/php-error.log").replace("\\", "/"),
           "date.timezone=America/Lima", "session.save_path=" + str(RUNTIME / "sessions").replace("\\", "/"),
           "upload_tmp_dir=" + str(RUNTIME / "tmp").replace("\\", "/"), "sys_temp_dir=" + str(RUNTIME / "tmp").replace("\\", "/")]
    ini += ["extension=" + ext for ext in ("curl", "fileinfo", "gd", "intl", "mbstring", "mysqli", "openssl", "sodium", "zip")]
    # Acelera la caché local nativa de ResourceLoader. Sesiones y datos siguen en MariaDB.
    ini += ["extension=php_apcu.dll", "apc.enable_cli=1", "apc.shm_size=128M"]
    ini += ["zend_extension=php_opcache.dll", "opcache.enable=1", "opcache.enable_cli=1",
            "opcache.memory_consumption=128", "opcache.interned_strings_buffer=16",
            "opcache.max_accelerated_files=20000", "opcache.validate_timestamps=1", "opcache.revalidate_freq=2",
            "opcache.file_cache=" + str(RUNTIME / "cache/php-opcache").replace("\\", "/")]
    (PHP.parent / "php.ini").write_text("\n".join(ini) + "\n", encoding="utf-8")
    shutil.copytree(ROOT / "extensions/GuiaWiki", WIKI / "extensions/GuiaWiki", dirs_exist_ok=True)
    revision = hashlib.sha256()
    for file in sorted((ROOT / "extensions/GuiaWiki").rglob("*")):
        if file.is_file():
            revision.update(file.relative_to(ROOT).as_posix().encode())
            revision.update(file.read_bytes())
    for name in ("scripts/artifacts.json", "scripts/resource-cache.php", "scripts/router.php", "config/LocalSettings.php", "config/php.ini"):
        revision.update((ROOT / name).read_bytes())
    (RUNTIME / "cache/resources/revision.txt").write_text(revision.hexdigest(),encoding="ascii")


def run_php(args, env, **kwargs):
    return subprocess.run([str(PHP), *map(str, args)], cwd=WIKI, env=env, check=True, **kwargs)


def listen(port):
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=0.5):
            return True
    except OSError:
        return False


def state():
    return json.loads(STATE.read_text()) if STATE.exists() else {}


def launch(name, command, env, port, wait_seconds=10):
    saved = state()
    if listen(port):
        if name not in saved:
            raise SystemExit("El puerto " + str(port) + " está ocupado por un servicio ajeno. No se modificó.")
        print(name + ": ya está escuchando en " + str(port), flush=True)
        return
    with (RUNTIME / ("logs/" + name + ".log")).open("ab") as log:
        process = subprocess.Popen(command, cwd=WIKI, env=env, stdin=subprocess.DEVNULL, stdout=log, stderr=log,
                                   creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0)
    saved[name] = {"pid": process.pid, "port": port, "executable": command[0]}
    STATE.write_text(json.dumps(saved, indent=2), encoding="utf-8")
    for _ in range(wait_seconds*4):
        if listen(port):
            print(name + ": iniciado en " + str(port), flush=True)
            return
        if process.poll() is not None:
            break
        time.sleep(0.25)
    raise SystemExit("No arrancó " + name + ". Revisa .runtime/logs/" + name + ".log")


def database(env):
    data = RUNTIME / "db"
    if not (data / "mysql").exists():
        if data.exists() and any(data.iterdir()):
            raise SystemExit("El directorio de datos ya contiene archivos. No se reinicializó.")
        subprocess.run([str(MDB / "mariadb-install-db.exe"), "--datadir=" + str(data), "--port=3307", "--silent"], check=True, env=env)
    cnf = RUNTIME / "mariadb.cnf"
    cnf.write_text("[mysqld]\nbasedir=" + str(MDB.parent).replace("\\", "/") + "\ndatadir=" + str(data).replace("\\", "/") + "\nport=3307\nbind-address=127.0.0.1\ncharacter-set-server=utf8mb4\ninnodb-buffer-pool-size=128M\nmax-connections=30\n", encoding="utf-8")
    launch("mariadb", [str(MDB / "mariadbd.exe"), "--defaults-file=" + str(cnf)], env, 3307)


def setup():
    download()
    if not (RUNTIME/'python-deps/pypdf').exists():
        subprocess.run([sys.executable,'-m','pip','install','--target',str(RUNTIME/'python-deps'),'--disable-pip-version-check','-r',str(ROOT/'ai-service/requirements.txt')],check=True)
    if not (RUNTIME/'clamav/clamav-1.5.5.win.x64/database/daily.cvd').exists() and not (RUNTIME/'clamav/clamav-1.5.5.win.x64/database/daily.cld').exists():
        subprocess.run([sys.executable,str(ROOT/'scripts/setup-security.py')],check=True)
    env = configuration()
    prepare()
    database(env)
    run_php([ROOT / "scripts/setup-db.php"], env)
    installed = (RUNTIME / "installed.json").exists()
    if not installed:
        if (WIKI / "LocalSettings.php").exists():
            raise SystemExit("Ya existe LocalSettings.php. Comprueba la instalación antes de continuar; no se sobrescribió.")
        for key, filename in (("DB_PASSWORD", "db-pass.txt"), ("WIKI_ADMIN_PASSWORD", "admin-pass.txt")):
            (RUNTIME / filename).write_text(env[key], encoding="utf-8")
        try:
            run_php(["maintenance/run.php", "install", "--dbname=" + env["DB_NAME"], "--dbuser=" + env["DB_USER"],
                     "--dbserver=" + env["DB_HOST"], "--dbpassfile=" + str(RUNTIME / "db-pass.txt"),
                     "--passfile=" + str(RUNTIME / "admin-pass.txt"), "--server=" + env["WIKI_SERVER"],
                     "--scriptpath=", "--lang=es", "--confpath=" + str(WIKI), "GuíaWiki Amazonía", env["WIKI_ADMIN"]], env)
        finally:
            for name in ("db-pass.txt", "admin-pass.txt"):
                (RUNTIME / name).unlink(missing_ok=True)
        (RUNTIME / "installed.json").write_text(json.dumps({"mediawiki": ARTIFACTS["mediawiki"]["version"], "database": "MariaDB"}), encoding="utf-8")
    # Este es un archivo de configuración del despliegue, no código interno de MediaWiki.
    config = str(ROOT / "config/LocalSettings.php").replace("\\", "/").replace("'", "\\'")
    (WIKI / "LocalSettings.php").write_text("<?php\nrequire '" + config + "';\n", encoding="utf-8")
    run_php(["maintenance/run.php", "update", "--quick"], env)
    default_model = RUNTIME/"ollama-models/manifests/registry.ollama.ai/library/qwen2.5/1.5b"
    if env.get("AI_PROVIDER") == "ollama" and env.get("AI_MODEL") == "qwen2.5:1.5b" and ( not OLLAMA.exists() or not default_model.exists() ):
        subprocess.run([sys.executable, str(ROOT/"scripts/setup-ia.py")], check=True)
    start()
    run_php([ROOT / "scripts/seed.php"], env)
    with (RUNTIME / "logs/setup-jobs.log").open("w", encoding="utf-8") as log:
        run_php(["maintenance/run.php", "importImages", ROOT / "data/documentos", "--user=" + env["WIKI_ADMIN"], "--comment=Documento académico de demostración. No es un manual oficial."], env, stdout=log, stderr=subprocess.STDOUT)
        run_php(["maintenance/run.php", "importImages", ROOT / "data/field-images", "--user=" + env["WIKI_ADMIN"], "--comment-ext=txt", "--extensions=jpg"], env, stdout=log, stderr=subprocess.STDOUT)
        run_php(["maintenance/run.php", "importImages", ROOT / "data/community-images", "--user=" + env["WIKI_ADMIN"], "--comment-ext=txt", "--extensions=jpg"], env, stdout=log, stderr=subprocess.STDOUT)
        run_php([ROOT / "scripts/seed-community.php"], env, stdout=log, stderr=subprocess.STDOUT)
        run_php(["maintenance/run.php", "runJobs", "--maxjobs=1000"], env, stdout=log, stderr=subprocess.STDOUT)
        run_php(["maintenance/run.php", "initSiteStats", "--update"], env, stdout=log, stderr=subprocess.STDOUT)
    print("Documentos, tareas e indicadores actualizados. Detalles en .runtime/logs/setup-jobs.log", flush=True)
    start()


def start():
    if not (RUNTIME / "installed.json").exists():
        raise SystemExit("Primero ejecuta python scripts/local.py setup")
    env = configuration()
    prepare()
    database(env)
    start_ollama(env)
    warmup_ollama(env)
    scanner = RUNTIME / "clamav/clamav-1.5.5.win.x64/clamd.exe"
    if scanner.exists():
        daily = scanner.parent / 'database/daily.cvd'
        alternate = scanner.parent / 'database/daily.cld'
        stamp = max((file.stat().st_mtime for file in (daily, alternate) if file.exists()), default=0)
        if time.time() - stamp > 86400:
            print('Actualizando las firmas gratuitas del antivirus…',flush=True)
            with (RUNTIME/'logs/freshclam-update.log').open('ab') as log:
                subprocess.run([str(scanner.parent/'freshclam.exe'),'--quiet','--config-file='+str(scanner.parent/'freshclam.conf')],stdout=log,stderr=log,creationflags=subprocess.CREATE_NO_WINDOW,timeout=300)
        launch("clamav", [str(scanner), "--config-file="+str(scanner.parent/"clamd.conf")], env, 3310, wait_seconds=60)
    launch("guiaia", [sys.executable, "-B", str(ROOT / "ai-service/app.py")], env, 8091)
    launch("mediawiki", [str(PHP), "-S", "127.0.0.1:8080", "-t", str(WIKI), str(ROOT / "scripts/router.php")], env, 8080)
    import warmup
    print("Preparando los recursos de MediaWiki antes de abrir la página…",flush=True)
    result=warmup.prepare(ROOT)
    print("Recursos preparados en " + str(result['elapsed_ms']) + " ms. No se ejecutó IA.",flush=True)
    print("Abre " + env["WIKI_SERVER"] + "/index.php?title=Especial:GuiaWiki", flush=True)
    print("La cuenta de administración y su contraseña están en el archivo local .env. No lo compartas.", flush=True)


def stop():
    saved = state()
    # Detener primero HTTP y el backend. MariaDB recibe un apagado limpio por su cliente.
    env = configuration()
    for name in ("share-tunnel", "share-preview", "mediawiki", "guiaia", "clamav", "restore-web", "ollama"):
        entry = saved.get(name)
        if entry and listen(entry["port"]):
            if os.name == "nt":
                import ctypes
                from ctypes import wintypes
                kernel = ctypes.WinDLL("kernel32", use_last_error=True)
                kernel.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
                kernel.OpenProcess.restype = wintypes.HANDLE
                kernel.QueryFullProcessImageNameW.argtypes = [wintypes.HANDLE, wintypes.DWORD, wintypes.LPWSTR, ctypes.POINTER(wintypes.DWORD)]
                kernel.TerminateProcess.argtypes = [wintypes.HANDLE, wintypes.UINT]
                kernel.CloseHandle.argtypes = [wintypes.HANDLE]
                handle = kernel.OpenProcess(0x1000 | 0x0001, False, entry["pid"])
                if handle:
                    size = wintypes.DWORD(32768)
                    path = ctypes.create_unicode_buffer(size.value)
                    if kernel.QueryFullProcessImageNameW(handle, 0, path, ctypes.byref(size)) and Path(path.value).resolve() == Path(entry["executable"]).resolve():
                        if name == "ollama":
                            # Incluye el proceso hijo que conserva el modelo en la GPU.
                            subprocess.run(["taskkill", "/PID", str(entry["pid"]), "/T", "/F"], stdout=subprocess.DEVNULL,
                                           stderr=subprocess.DEVNULL, creationflags=subprocess.CREATE_NO_WINDOW, timeout=15, check=True)
                        else:
                            kernel.TerminateProcess(handle, 0)
                    kernel.CloseHandle(handle)
            else:
                os.kill(entry["pid"], 15)
    entry = saved.get("mariadb")
    if entry and listen(3307):
        run_php([ROOT / "scripts/setup-db.php", "shutdown"], env)
    print("Se detuvieron los servicios propios. Los datos se conservan.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("setup", "start", "stop", "status"))
    command = parser.parse_args().command
    if command == "status":
        for name, entry in state().items():
            print(name + ": " + ("escuchando" if listen(entry["port"]) else "detenido"))
    else:
        {"setup": setup, "start": start, "stop": stop}[command]()

