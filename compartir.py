"""Pulsa Run para obtener un enlace gratuito y temporal de sólo lectura."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent / "scripts"))
from sharing import main

if __name__ == "__main__": main()
