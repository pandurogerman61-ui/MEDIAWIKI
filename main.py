"""Pulsa Run en este archivo para iniciar GuíaWiki Amazonía en Windows."""
import argparse
import os
from pathlib import Path
import subprocess
import sys
import webbrowser


ROOT = Path(__file__).resolve().parent
PORTAL_URL = "http://localhost:8080/index.php?title=Especial:GuiaWiki"
COMMANDS = {
    "start": ("local.py", "start"),
    "stop": ("local.py", "stop"),
    "setup": ("local.py", "setup"),
    "status": ("local.py", "status"),
    "share": ("sharing.py", "start"),
    "unshare": ("sharing.py", "stop"),
    "share-status": ("sharing.py", "status"),
    "install-ai": ("setup-ia.py",),
}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", nargs="?", default="start", choices=tuple(COMMANDS),
                        help="Iniciar, detener, instalar, consultar estado o compartir el sistema.")
    parser.add_argument("--no-browser", action="store_true",
                        help="Inicia los servicios sin abrir el navegador.")
    args = parser.parse_args(argv)

    if os.name != "nt":
        print("Este lanzador es para Windows. En Linux usa Docker Compose; consulta README.md.", file=sys.stderr)
        return 1
    if sys.version_info < (3, 11, 8):
        print("Selecciona Python 3.11.8 o posterior en tu editor.", file=sys.stderr)
        return 1
    if args.command in ("start", "share") and not (ROOT / ".runtime/installed.json").is_file():
        print("Primera instalación: ejecuta python main.py setup desde la carpeta del proyecto.", file=sys.stderr)
        return 1

    script, *arguments = COMMANDS[args.command]
    try:
        result = subprocess.run(
            [sys.executable, "-B", str(ROOT / "scripts" / script), *arguments],
            cwd=ROOT,
        )
    except KeyboardInterrupt:
        print("\nEjecución interrumpida. Usa python main.py stop si llegaron a iniciarse servicios.")
        return 130
    if result.returncode:
        return result.returncode

    if args.command in ("start", "setup"):
        print("GuíaWiki está disponible en " + PORTAL_URL, flush=True)
        if not args.no_browser:
            try:
                opened = webbrowser.open(PORTAL_URL, new=2)
            except webbrowser.Error:
                opened = False
            if not opened:
                print("Abre la dirección anterior en tu navegador.")
        print("Los servicios siguen activos al terminar Run. Para detenerlos, usa python main.py stop o accesos/Detener.cmd.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
