"""Comprueba etiquetas y digest en el registro oficial sin descargar capas ni usar Docker Engine."""
import json
import urllib.parse
import urllib.request
from pathlib import Path

images = {"php":"8.3.37-apache", "python":"3.11.18-slim", "mariadb":"11.4.14", "caddy":"2.11.9-alpine"}
results = []
for image, tag in images.items():
    scope = urllib.parse.urlencode({"service":"registry.docker.io", "scope":"repository:library/"+image+":pull"})
    with urllib.request.urlopen("https://auth.docker.io/token?"+scope, timeout=20) as response:
        token = json.load(response)["token"]
    request = urllib.request.Request("https://registry-1.docker.io/v2/library/"+image+"/manifests/"+tag, headers={"Authorization":"Bearer "+token, "Accept":"application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json"})
    with urllib.request.urlopen(request, timeout=20) as response:
        data = json.load(response)
        results.append({"image":image+":"+tag, "digest":response.headers.get("Docker-Content-Digest"), "platforms":[item.get("platform",{}).get("architecture") for item in data.get("manifests",[])]})
target = Path(__file__).resolve().parent.parent / "docs/evidencias/docker-images.json"
target.parent.mkdir(exist_ok=True)
target.write_text(json.dumps(results, indent=2)+"\n",encoding="utf-8")
print(json.dumps(results,indent=2))

