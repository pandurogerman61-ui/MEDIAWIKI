"""Reinicio de los servicios propios y comprobación de persistencia de datos reales."""
import hashlib
import json
from pathlib import Path
import sys
import time
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/"scripts"))
sys.path.insert(0,str(ROOT/"tests"))
import local
from integration import Client, BASE


def snapshot():
    client = Client()
    stats = client.api(action="query",meta="siteinfo",siprop="statistics")["query"]["statistics"]
    file = client.api(action="query",prop="imageinfo",iiprop="url|sha1",titles="Archivo:Guia-de-bienvenida-demo.pdf")["query"]["pages"][0]["imageinfo"][0]
    with urllib.request.urlopen(file["url"],timeout=10) as response:
        digest = hashlib.sha256(response.read()).hexdigest()
    revision = client.api(action="query",prop="info",titles="Lago Sandoval")["query"]["pages"][0]["lastrevid"]
    return {"pages":stats["pages"],"users":stats["users"],"images":stats["images"],"sample_revision":revision,"pdf_sha256":digest}


before = snapshot()
local.stop()
for _ in range(40):
    if not any(local.listen(port) for port in (8080,8091,3307)):
        break
    time.sleep(.25)
else:
    raise SystemExit("No se confirmó el apagado de todos los servicios propios.")
local.start()
after = snapshot()
if before != after:
    raise SystemExit("La comprobación de persistencia detectó diferencias.")
report = {"passed":True,"before":before,"after":after,"scope":"Reinicio real de MediaWiki, MariaDB y backend local; no es una prueba con laptop apagada ni de despliegue público."}
(ROOT/"docs/evidencias/persistence-results.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps(report,ensure_ascii=False,indent=2))

