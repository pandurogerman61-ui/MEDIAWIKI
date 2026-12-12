"""Comprueba etiquetas y digest en el registro oficial sin descargar capas ni usar Docker Engine."""
import hashlib
import json
import re
import urllib.parse
import urllib.request
from pathlib import Path

root = Path(__file__).resolve().parent.parent
images = {}
for file in [root/'Dockerfile',root/'ai-service/Dockerfile',root/'antivirus/Dockerfile',root/'docker-compose.yml',*sorted((root/'deploy').glob('compose.*.yml'))]:
    for reference in re.findall(r'^\s*(?:FROM\s+|image:\s*)([^\s]+)',file.read_text(encoding='utf-8'),re.M):
        match = re.fullmatch(r'([a-z0-9./_-]+):([A-Za-z0-9._-]+)@(sha256:[a-f0-9]{64})',reference)
        if not match:
            raise SystemExit('Imagen sin etiqueta y huella válidas: '+reference)
        image,tag,digest = match.groups()
        images[image] = (tag,digest)
results = []
for image, (tag,digest) in images.items():
    repository = image if '/' in image else 'library/'+image
    scope = urllib.parse.urlencode({"service":"registry.docker.io", "scope":"repository:"+repository+":pull"})
    with urllib.request.urlopen("https://auth.docker.io/token?"+scope, timeout=20) as response:
        token = json.load(response)["token"]
    request = urllib.request.Request("https://registry-1.docker.io/v2/"+repository+"/manifests/"+digest, headers={"Authorization":"Bearer "+token, "Accept":"application/vnd.oci.image.index.v1+json, application/vnd.docker.distribution.manifest.list.v2+json"})
    with urllib.request.urlopen(request, timeout=20) as response:
        raw = response.read(4*1024*1024)
        if 'sha256:'+hashlib.sha256(raw).hexdigest()!=digest or response.headers.get('Docker-Content-Digest')!=digest:
            raise SystemExit('El manifiesto no coincide con su huella: '+image)
        data = json.loads(raw)
        platforms = sorted({item.get('platform',{}).get('architecture') for item in data.get('manifests',[]) if item.get('platform',{}).get('os')=='linux'})
        results.append({"image":image+":"+tag,"digest":digest,"verified_pin":True,"platforms":platforms,"layers_downloaded":False})
target = Path(__file__).resolve().parent.parent / "docs/evidencias/docker-images.json"
target.parent.mkdir(exist_ok=True)
target.write_text(json.dumps(results, indent=2)+"\n",encoding="utf-8")
print(json.dumps(results,indent=2))

