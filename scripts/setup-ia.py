"""Instala Ollama y Qwen localmente, sin cuenta, claves, servicios de Windows ni pago."""
from __future__ import annotations
import hashlib
import json
import os
import shutil
import time
import urllib.request
import zipfile
import local
import model_download

VERSION = "0.40.21"
URL = f"https://github.com/ollama/ollama/releases/download/v{VERSION}/ollama-windows-amd64.zip"
SHA256 = "fa72024c5efea1161a595d09838e045f2a100feb8ab0c01f4d5b3c9d92c64130"
MODEL = "qwen2.5:1.5b"
MODEL_BLOB = "183715c435899236895da3869489cc30ac241476b4971a20285b1a462818a5b4"


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def main():
    if os.name != "nt":
        raise SystemExit("Este instalador es para Windows. En Linux utiliza Ollama y la guía docs/IA_LOCAL.md.")
    if shutil.disk_usage(local.ROOT).free < 10 * 1024**3 and not local.OLLAMA.exists():
        raise SystemExit("Se necesitan al menos 10 GB libres para descargar, extraer y guardar el modelo.")
    local.RUNTIME.mkdir(exist_ok=True)
    (local.RUNTIME/"logs").mkdir(exist_ok=True)
    archive = local.RUNTIME/f"ollama-{VERSION}-windows-amd64.zip"
    marker = local.RUNTIME/"ollama/verified-version.txt"
    if not local.OLLAMA.exists() or not marker.exists() or marker.read_text() != VERSION:
        if not archive.exists():
            part = archive.with_suffix(".zip.part")
            print("Descargando Ollama portátil desde su publicación oficial (1,7 GB)…", flush=True)
            last = time.monotonic()
            with urllib.request.urlopen(URL, timeout=120) as response, part.open("wb") as target:
                total = 0
                while chunk := response.read(4 * 1024 * 1024):
                    target.write(chunk)
                    total += len(chunk)
                    if time.monotonic() - last > 15:
                        print(f"Ollama: {total//1024**2} MB descargados", flush=True)
                        last = time.monotonic()
            if digest(part) != SHA256:
                raise SystemExit("La descarga no coincide con la huella oficial. No se ejecutó.")
            part.replace(archive)
        if digest(archive) != SHA256:
            raise SystemExit("SHA256 de Ollama incorrecto. No se ejecutó.")
        print("Extrayendo Ollama verificado…", flush=True)
        with zipfile.ZipFile(archive) as bundle:
            for item in bundle.infolist():
                target = (local.RUNTIME/"ollama"/item.filename).resolve()
                if not target.is_relative_to((local.RUNTIME/"ollama").resolve()):
                    raise SystemExit("Ruta no válida en el paquete oficial.")
            bundle.extractall(local.RUNTIME/"ollama")
        marker.write_text(VERSION)
    env = local.configuration()
    env.update(AI_PROVIDER="ollama", AI_MODEL=MODEL, OLLAMA_URL="http://127.0.0.1:11434")
    repository, tag = MODEL.split(":",1)
    model_download.install(local.RUNTIME, MODEL_BLOB, repository, tag)
    manifest = local.RUNTIME/"ollama-models/manifests/registry.ollama.ai/library"/repository/tag
    if not manifest.exists():
        raise SystemExit("La instalación del modelo no terminó. No se cambió .env.")
    info = json.loads(manifest.read_text())
    if info["layers"][0]["digest"] != "sha256:"+MODEL_BLOB:
        raise SystemExit("El modelo publicado cambió. Revisa su versión antes de activarlo.")
    for item in [info["config"], *info["layers"]]:
        blob = local.RUNTIME/"ollama-models/blobs"/item["digest"].replace(":","-")
        if digest(blob) != item["digest"].split(":",1)[1]:
            raise SystemExit("La huella de una parte del modelo es incorrecta. No se activó.")
    local.start_ollama(env)
    changes = {"AI_PROVIDER":"ollama", "AI_MODEL":MODEL, "AI_ALLOW_EXTERNAL":"false",
               "OLLAMA_URL":"http://127.0.0.1:11434", "AI_TIMEOUT":"85", "OLLAMA_NUM_GPU":"-1"}
    env_file = local.ROOT/".env"
    lines, seen = [], set()
    for line in env_file.read_text(encoding="utf-8-sig").splitlines():
        key = line.split("=",1)[0].strip()
        if key in changes:
            if key not in seen:
                lines.append(key+"="+changes[key])
                seen.add(key)
        else:
            lines.append(line)
    lines.extend(key+"="+value for key,value in changes.items() if key not in seen)
    next_env = local.ROOT/".env.ai-tmp"
    next_env.write_text("\n".join(lines)+"\n",encoding="utf-8")
    next_env.replace(env_file)
    print("IA local instalada y configurada. Reinicia GuíaWiki con python main.py stop y python main.py.", flush=True)


if __name__ == "__main__":
    main()
