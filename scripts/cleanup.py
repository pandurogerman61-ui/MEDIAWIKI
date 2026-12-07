"""Revisa o elimina sólo cachés y auxiliares conocidos del proyecto; conserva datos y respaldos."""
from __future__ import annotations
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import local

ROOT = local.ROOT.resolve()
RUNTIME = local.RUNTIME.resolve()
PROTECTED = [ROOT/'.env', ROOT/'backups', RUNTIME/'db', RUNTIME/'private', RUNTIME/'uploads',
             RUNTIME/'restore-drill', RUNTIME/'sessions', RUNTIME/'tmp', RUNTIME/'logs',
             local.WIKI, local.PHP.parent, local.MDB.parent, RUNTIME/'ollama', RUNTIME/'clamav',
             RUNTIME/'python-deps', RUNTIME/'qa', RUNTIME/'demo-credentials.json', RUNTIME/'installed.json']
SCRATCH = ('check.json','clamav-release.json','EmptySettings.php','home.html','integration-results.txt',
           'mariadb-index.html','mariadb-releases.html','mariadb.sha256','php-releases.json',
           'private-page.html','probe-local-ai.py','rl-guiawiki.js')


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()


def checked(path):
    path = Path(path)
    if path.is_symlink() or getattr(path.lstat(),'st_file_attributes',0) & 0x400:
        raise RuntimeError('No se limpia un enlace o unión: '+str(path))
    resolved = path.resolve(strict=True)
    if resolved == ROOT or not resolved.is_relative_to(ROOT):
        raise RuntimeError('Destino fuera del proyecto: '+str(resolved))
    for protected in PROTECTED:
        protected = protected.resolve()
        if resolved == protected or resolved.is_relative_to(protected) or protected.is_relative_to(resolved):
            raise RuntimeError('Destino protegido: '+str(resolved))
    return resolved


def walk(path):
    pending = [path]
    while pending:
        node = pending.pop()
        if node.is_symlink() or getattr(node.lstat(),'st_file_attributes',0) & 0x400:
            raise RuntimeError('Enlace inesperado en una caché: '+str(node))
        if node.is_dir():
            pending.extend(node.iterdir())
        else:
            yield node


def data_fingerprint():
    result = {}
    for path in (ROOT/'.env', ROOT/'backups', RUNTIME/'db', RUNTIME/'private', RUNTIME/'uploads',
                 RUNTIME/'restore-drill', local.WIKI/'images', RUNTIME/'demo-credentials.json'):
        if not path.exists():
            continue
        files = sorted(walk(path),key=str) if path.is_dir() else [path]
        checksum = hashlib.sha256()
        for file in files:
            checksum.update(str(file.relative_to(ROOT)).encode())
            checksum.update(digest(file).encode())
        result[str(path.relative_to(ROOT))] = checksum.hexdigest()
    return result


def candidates():
    paths = []
    def add(path):
        if path.exists():
            paths.append(checked(path))
    for name in SCRATCH:
        add(RUNTIME/name)
    for path in RUNTIME.glob('guiawiki-source-*.tar.gz'):
        add(path)
    for folder in ('scripts','tests','ai-service'):
        add(ROOT/folder/'__pycache__')
    receipts = RUNTIME/'artifacts-installed.json'
    receipts = json.loads(receipts.read_text(encoding='utf-8')) if receipts.exists() else {}
    for name,item in local.ARTIFACTS.items():
        if receipts.get(name) == {'version':item['version'],'sha256':item['sha256']}:
            add(RUNTIME/item['archive'])
    if local.OLLAMA.exists() and (RUNTIME/'ollama/verified-version.txt').exists():
        add(RUNTIME/('ollama-'+(RUNTIME/'ollama/verified-version.txt').read_text().strip()+'-windows-amd64.zip'))
    if (RUNTIME/'clamav/clamav-1.5.5.win.x64/clamd.exe').exists():
        add(RUNTIME/'clamav.zip')
    blobs = RUNTIME/'ollama-models/blobs'
    cache = RUNTIME/'model-downloads'
    if cache.exists():
        for group in cache.iterdir():
            if re.fullmatch(r'[a-f0-9]{64}',group.name):
                installed = blobs/('sha256-'+group.name)
                if installed.is_file() and digest(installed) == group.name:
                    add(group)
    manifest_root = RUNTIME/'ollama-models/manifests'
    manifests = {p:json.loads(p.read_text(encoding='utf-8')) for p in manifest_root.rglob('*') if p.is_file()}
    model = local.configuration().get('AI_MODEL','') if (ROOT/'.env').exists() else ''
    retired = {p for p in manifests if p.parent.name in ('qwen3','guiawiki-qwen3') and p.name == '4b' and model != p.parent.name+':'+p.name}
    def references(manifest):
        return {item['digest'] for item in [manifest['config'],*manifest['layers']]}
    keep = set().union(*(references(m) for p,m in manifests.items() if p not in retired))
    for manifest in retired:
        add(manifest)
        for ref in references(manifests[manifest])-keep:
            if not re.fullmatch(r'sha256:[a-f0-9]{64}',ref):
                raise RuntimeError('Huella de modelo no válida.')
            add(blobs/ref.replace(':','-'))
    return sorted(set(paths),key=str)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply',action='store_true',help='Eliminar los candidatos revisados; sin esta opción sólo muestra el inventario.')
    args = parser.parse_args()
    paths = candidates()
    items = [{'path':str(p.relative_to(ROOT)), 'bytes':sum(f.stat().st_size for f in walk(p))} for p in paths]
    report = {'applied':False,'files':items,'bytes':sum(x['bytes'] for x in items)}
    if args.apply:
        if any(local.listen(e['port']) for e in local.state().values()):
            raise SystemExit('Detén los servicios propios antes de limpiar. No se eliminó ningún archivo.')
        before = data_fingerprint()
        for path in paths:
            target = checked(path)
            list(walk(target))  # Verificar también los descendientes antes de borrar una carpeta.
            if target.is_dir():
                shutil.rmtree(target)
            else:
                target.unlink()
        if data_fingerprint() != before:
            raise RuntimeError('La comprobación de conservación de datos no coincide. Revisa el inventario.')
        report.update(applied=True,protected_data_unchanged=True)
        (ROOT/'docs/evidencias/cleanup-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(report,ensure_ascii=False,indent=2))


if __name__ == '__main__':
    main()
