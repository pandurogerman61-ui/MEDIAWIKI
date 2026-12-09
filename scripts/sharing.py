"""Comparte una vista anónima de sólo lectura; no cambia el servidor local normal."""
import hashlib
import json
import os
from pathlib import Path
import re
import socket
import subprocess
import time
import urllib.error
import urllib.request
import uuid
import local

DIRECTORY = local.RUNTIME / "share"
STATE = DIRECTORY / "state.json"
BINARY = local.RUNTIME / "cloudflared/cloudflared.exe"
PREVIEW_PORT = 8082


def ensure_binary():
    item = json.loads((local.ROOT / "scripts/share-dependencies.json").read_text(encoding="utf-8"))
    BINARY.parent.mkdir(parents=True, exist_ok=True)
    if not BINARY.exists():
        temporary = BINARY.parent / (uuid.uuid4().hex + ".part")
        try:
            request = urllib.request.Request(item["url"], headers={"User-Agent":"GuiaWiki-share-installer"})
            print("Descargando cloudflared gratuito desde su publicación oficial…", flush=True)
            with urllib.request.urlopen(request, timeout=90) as source, temporary.open("wb") as output:
                import shutil
                shutil.copyfileobj(source, output)
            with temporary.open("rb") as stream:
                if hashlib.file_digest(stream,"sha256").hexdigest() != item["sha256"]:
                    raise SystemExit("La descarga no coincide con la huella oficial.")
            temporary.replace(BINARY)
        finally:
            temporary.unlink(missing_ok=True)
    with BINARY.open("rb") as stream:
        if hashlib.file_digest(stream,"sha256").hexdigest() != item["sha256"]:
            raise SystemExit("El ejecutable cloudflared no coincide con la versión fijada. Se conserva sin ejecutarlo.")


def state():
    return json.loads(STATE.read_text(encoding="utf-8")) if STATE.exists() else {}


def active():
    saved = local.state()
    return bool(state().get("origin") and all(name in saved and local.listen(saved[name]["port"]) for name in ("share-tunnel", "share-preview")) and tunnel_ready(saved["share-tunnel"]["port"]))


def tunnel_ready(port):
    try:
        client=urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with client.open("http://127.0.0.1:"+str(port)+"/ready",timeout=2) as response:
            return response.status==200
    except (OSError,urllib.error.URLError):
        return False


def stop():
    # Comprobar imagen ejecutable y PID, igual que el lanzador local. No detener otros servicios.
    saved = local.state()
    for name in ("share-tunnel", "share-preview"):
        entry = saved.get(name)
        if not entry:
            continue
        if os.name == "nt":
            import ctypes
            from ctypes import wintypes
            kernel = ctypes.WinDLL("kernel32", use_last_error=True)
            kernel.OpenProcess.argtypes = [wintypes.DWORD,wintypes.BOOL,wintypes.DWORD]
            kernel.OpenProcess.restype = wintypes.HANDLE
            kernel.QueryFullProcessImageNameW.argtypes = [wintypes.HANDLE,wintypes.DWORD,wintypes.LPWSTR,ctypes.POINTER(wintypes.DWORD)]
            kernel.TerminateProcess.argtypes = [wintypes.HANDLE,wintypes.UINT]
            kernel.CloseHandle.argtypes = [wintypes.HANDLE]
            handle = kernel.OpenProcess(0x1000 | 0x0001,False,entry["pid"])
            if handle:
                length = wintypes.DWORD(32768)
                image = ctypes.create_unicode_buffer(length.value)
                if kernel.QueryFullProcessImageNameW(handle,0,image,ctypes.byref(length)) and Path(image.value).resolve() == Path(entry["executable"]).resolve():
                    kernel.TerminateProcess(handle,0)
                kernel.CloseHandle(handle)
        saved.pop(name,None)
    local.STATE.write_text(json.dumps(saved,indent=2),encoding="utf-8")
    STATE.unlink(missing_ok=True)
    print("Enlace externo detenido. La instalación local y sus datos se conservan.", flush=True)


def launch_preview(origin):
    if not re.fullmatch(r"https://[a-z0-9-]+\.trycloudflare\.com",origin):
        raise SystemExit("El origen compartido no es válido.")
    if local.listen(PREVIEW_PORT):
        raise SystemExit("El puerto de la vista compartida ya está ocupado; no se modificó.")
    env = local.configuration()
    env.update(WIKI_SERVER=origin, WIKI_PORT=str(PREVIEW_PORT), GUIAWIKI_PUBLIC_PREVIEW_ORIGIN=origin)
    local.prepare()
    local.launch("share-preview",[str(local.PHP),"-S","127.0.0.1:"+str(PREVIEW_PORT),"-t",str(local.WIKI),str(local.ROOT/"scripts/share-router.php")],env,PREVIEW_PORT)


def start():
    if os.name != "nt":
        raise SystemExit("Este lanzador temporal es para Windows.")
    if active():
        print("Enlace activo: " + state()["origin"], flush=True)
        return state()["origin"]
    if local.listen(PREVIEW_PORT):
        raise SystemExit("El puerto 8082 está ocupado. No se modificó el servicio existente.")
    ensure_binary()
    if not local.listen(8080):
        local.start()
    DIRECTORY.mkdir(parents=True,exist_ok=True)
    config = DIRECTORY / "quick.yml"
    config.write_text("{}\n",encoding="utf-8")
    log = DIRECTORY / ("tunnel-"+uuid.uuid4().hex+".log")
    with socket.socket() as selection:
        selection.bind(("127.0.0.1",0))
        metrics_port = selection.getsockname()[1]
    # El túnel no necesita ni recibe secretos del proyecto ni de proveedores de IA.
    allowed = {"systemroot","windir","path","temp","tmp","userprofile","localappdata","appdata","homedrive","homepath","programdata","processor_architecture","number_of_processors","https_proxy","http_proxy","all_proxy","no_proxy"}
    tunnel_env = {key:value for key,value in os.environ.items() if key.lower() in allowed}
    command = [str(BINARY),"--no-autoupdate","--config",str(config),"tunnel","--url","http://127.0.0.1:"+str(PREVIEW_PORT),"--metrics","127.0.0.1:"+str(metrics_port),"--protocol","http2"]
    print("Creando un enlace temporal de sólo lectura…", flush=True)
    with log.open("wb") as stream:
        process = subprocess.Popen(command,cwd=local.ROOT,env=tunnel_env,stdin=subprocess.DEVNULL,stdout=stream,stderr=stream,creationflags=subprocess.CREATE_NO_WINDOW)
    saved = local.state()
    saved["share-tunnel"]={"pid":process.pid,"port":metrics_port,"executable":str(BINARY)}
    local.STATE.write_text(json.dumps(saved,indent=2),encoding="utf-8")
    try:
        deadline = time.monotonic()+90
        origin = None
        while time.monotonic()<deadline:
            if process.poll() is not None:
                raise SystemExit("El túnel no arrancó. Revisa el registro local " + str(log.relative_to(local.ROOT)))
            match = re.search(r"https://[a-z0-9-]+\.trycloudflare\.com",log.read_text(encoding="utf-8",errors="replace"))
            if match:
                origin=match.group(); break
            time.sleep(.25)
        if not origin:
            raise SystemExit("No llegó una dirección del servicio gratuito. Se cerró el intento.")
        launch_preview(origin)
        while time.monotonic()<deadline and not tunnel_ready(metrics_port):
            if process.poll() is not None:
                raise SystemExit("El túnel se cerró antes de conectar.")
            time.sleep(.25)
        if not tunnel_ready(metrics_port):
            raise SystemExit("No se confirmó la conexión externa. Se cerró el intento.")
        STATE.write_text(json.dumps({"origin":origin,"readonly":True,"log":str(log.relative_to(local.ROOT)),"version":"2026.12.0"},indent=2),encoding="utf-8")
        print("Comparte este enlace: " + origin, flush=True)
        print("Cualquier persona con el enlace puede ver el contenido público. Mantén este equipo encendido y conectado.", flush=True)
        print("Para cerrarlo: python compartir.py stop", flush=True)
        return origin
    except BaseException:
        if process.poll() is None:
            process.terminate()
        stop()
        raise


def main(argv=None):
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command",nargs="?",default="start",choices=("start","stop","status"))
    args=parser.parse_args(argv)
    if args.command=="start": start()
    elif args.command=="stop": stop()
    else: print("Enlace activo: "+state()["origin"] if active() else "No hay enlace externo activo.")


if __name__=="__main__": main()
