"""Instala únicamente el skin Citizen fijado, sin modificar el núcleo ni otros skins."""
import hashlib
import json
from pathlib import Path
import shutil
import tarfile
import urllib.request
import uuid


def ensure(root, runtime, wiki):
    item = json.loads((root / "scripts/ui-dependencies.json").read_text(encoding="utf-8"))["Citizen"]
    directory = runtime / "ui-dependencies"
    directory.mkdir(parents=True, exist_ok=True)
    target = wiki / "skins/Citizen"
    receipt = directory / "installed.json"
    expected = {"version": item["version"], "sha256": item["sha256"]}
    if (target / "skin.json").exists():
        installed = json.loads((target / "skin.json").read_text(encoding="utf-8"))
        if receipt.exists() and json.loads(receipt.read_text(encoding="utf-8")) == expected and installed.get("version") == item["version"]:
            return
        raise SystemExit("Ya existe un skin Citizen sin el recibo esperado. Se conserva; revisa su versión antes de actualizarlo.")
    archive = directory / ("citizen-" + item["version"] + ".tar.gz")
    if not archive.exists():
        print("Descargando Citizen " + item["version"], flush=True)
        request = urllib.request.Request(item["url"], headers={"User-Agent": "GuiaWiki-installer"})
        with urllib.request.urlopen(request, timeout=90) as response, archive.open("wb") as output:
            shutil.copyfileobj(response, output)
    with archive.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != item["sha256"]:
            raise SystemExit("El paquete Citizen no coincide con el SHA256 fijado.")
    stage = (directory / ("install-" + uuid.uuid4().hex)).resolve()
    if not stage.is_relative_to(runtime.resolve()) or not target.resolve().is_relative_to(wiki.resolve() / "skins"):
        raise SystemExit("Destino de instalación no permitido.")
    stage.mkdir()
    try:
        with tarfile.open(archive) as bundle:
            if any(member.issym() or member.islnk() for member in bundle.getmembers()):
                raise SystemExit("El paquete Citizen contiene enlaces no admitidos.")
            bundle.extractall(stage, filter="data")
        source = stage / ("mediawiki-skins-Citizen-" + item["version"])
        manifest = json.loads((source / "skin.json").read_text(encoding="utf-8"))
        if manifest.get("version") != item["version"]:
            raise SystemExit("El manifiesto Citizen no coincide con la versión fijada.")
        shutil.copytree(source, target)
        receipt.write_text(json.dumps(expected, indent=2) + "\n", encoding="utf-8")
    finally:
        # Sólo se elimina el directorio temporal nuevo, validado dentro de .runtime.
        shutil.rmtree(stage)


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    artifacts = json.loads((root / "scripts/artifacts.json").read_text(encoding="utf-8"))
    ensure(root, root / ".runtime", root / ".runtime" / ("mediawiki-" + artifacts["mediawiki"]["version"]))
    print("Citizen instalado y verificado.")
