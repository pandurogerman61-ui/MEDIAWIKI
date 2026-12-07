"""Descarga pública reanudable por rangos; verifica todas las partes con SHA256."""
from concurrent.futures import ThreadPoolExecutor, wait
import hashlib
import json
import shutil
import socket
import time
import urllib.request


def sha256(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream,"sha256").hexdigest()


def install(runtime, expected_model, repository, tag):
    # Sólo este proceso usa IPv4; no cambia interfaces, DNS ni opciones de Windows.
    original = socket.getaddrinfo
    def ipv4(host, port, family=0, *args, **kwargs):
        return original(host, port, socket.AF_INET if family == 0 else family, *args, **kwargs)
    socket.getaddrinfo = ipv4
    try:
        base = "https://registry.ollama.ai/v2/library/"+repository
        destination = runtime/"ollama-models/manifests/registry.ollama.ai/library"/repository/tag
        if destination.exists():
            manifest_bytes = destination.read_bytes()
        else:
            with urllib.request.urlopen(base+"/manifests/"+tag,timeout=40) as response:
                manifest_bytes = response.read(100000)
        manifest = json.loads(manifest_bytes)
        if manifest["layers"][0]["digest"] != "sha256:"+expected_model:
            raise SystemExit("La versión oficial del modelo cambió. No se activó.")
        blobs = runtime/"ollama-models/blobs"
        blobs.mkdir(parents=True,exist_ok=True)
        for item in [manifest["config"],*manifest["layers"]]:
            expected = item["digest"].split(":",1)[1]
            target = blobs/("sha256-"+expected)
            if target.exists() and sha256(target) == expected:
                continue
            url = base+"/blobs/sha256:"+expected
            if item["size"] < 1024*1024:
                with urllib.request.urlopen(url,timeout=40) as response:
                    content = response.read(1024*1024)
                if len(content) != item["size"] or hashlib.sha256(content).hexdigest() != expected:
                    raise SystemExit("La huella de un componente del modelo es incorrecta.")
                target.write_bytes(content)
                continue
            directory = runtime/"model-downloads"/expected/"ranges-4m"
            directory.mkdir(parents=True,exist_ok=True)
            block = 4*1024*1024
            chunks = [(index,start,min(start+block,item["size"])-1) for index,start in enumerate(range(0,item["size"],block))]
            def fetch(chunk):
                index,start,end = chunk
                part = directory/f"{index:04d}.part"
                for attempt in range(12):
                    written = part.stat().st_size if part.exists() else 0
                    if written == end-start+1:
                        return
                    if written > end-start+1:
                        raise RuntimeError("Un fragmento tiene un tamaño inesperado.")
                    begin = start+written
                    request = urllib.request.Request(url,headers={"Range":f"bytes={begin}-{end}"})
                    try:
                        started = time.monotonic()
                        with urllib.request.urlopen(request,timeout=15) as response:
                            if response.status != 206 or response.headers.get("Content-Range") != f"bytes {begin}-{end}/{item['size']}":
                                raise RuntimeError("El servidor no respetó el rango solicitado.")
                            with part.open("ab") as output:
                                remaining = end-begin+1
                                while remaining:
                                    data = response.read1(min(65536,remaining))
                                    if not data:
                                        raise OSError("Descarga interrumpida.")
                                    output.write(data)
                                    remaining -= len(data)
                                    if remaining and time.monotonic()-started > 20:
                                        raise TimeoutError("Reconectando un fragmento lento.")
                        return
                    except (OSError, ValueError):
                        if attempt == 11:
                            raise RuntimeError("No se pudo completar un fragmento. Ejecuta otra vez el instalador para reanudarlo.") from None
                        time.sleep(min(2**attempt,10))
            print("Descargando "+repository+":"+tag+" por fragmentos reanudables…",flush=True)
            with ThreadPoolExecutor(max_workers=12) as pool:
                pending = {pool.submit(fetch,chunk) for chunk in chunks}
                last = 0
                while pending:
                    complete,pending = wait(pending,timeout=1)
                    for future in complete:
                        future.result()
                    if time.monotonic()-last > 15:
                        count = sum(part.stat().st_size for part in directory.glob("*.part"))
                        print(f"Modelo: {count//1024**2} de {item['size']//1024**2} MB",flush=True)
                        last = time.monotonic()
            assembled = target.with_suffix(".download")
            with assembled.open("wb") as output:
                for index,_,_ in chunks:
                    with (directory/f"{index:04d}.part").open("rb") as source:
                        shutil.copyfileobj(source,output)
            if sha256(assembled) != expected:
                raise SystemExit("SHA256 del modelo incorrecto. No se activó ni se cambió .env.")
            assembled.replace(target)
        destination.parent.mkdir(parents=True,exist_ok=True)
        destination.write_bytes(manifest_bytes)
    finally:
        socket.getaddrinfo = original
