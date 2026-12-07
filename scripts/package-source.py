"""Empaqueta únicamente el código versionable; excluye claves, datos, respaldos y Git."""
from pathlib import Path
import subprocess
import tarfile
import uuid

root=Path(__file__).resolve().parent.parent
names=subprocess.check_output(['git','-c','safe.directory='+str(root),'ls-files','--cached','--others','--exclude-standard','-z'],cwd=root).decode().split('\0')
directory=root/'.runtime/packages'
directory.mkdir(parents=True,exist_ok=True)
target=directory/'guiawiki-source.tar.gz'
temporary=directory/('source-'+uuid.uuid4().hex+'.part.tar.gz')
with tarfile.open(temporary,'w:gz') as archive:
    for name in sorted(set(names)):
        if not name:
            continue
        original=root/name
        if original.is_symlink():
            continue
        file=original.resolve()
        if not file.is_relative_to(root) or not file.is_file():
            continue
        relative=Path(name)
        resolved_relative=file.relative_to(root)
        if any(part in ('.runtime','.git','.ssh','.oci','.aws','.agents','.codex','backups','.local','node_modules','__pycache__') for part in (*relative.parts,*resolved_relative.parts)):
            continue
        if any(path.name!='.env.example' and (path.name.startswith('.env') or path.suffix.lower() in ('.env','.pem','.key','.ppk','.p12','.pfx') or path.name.startswith(('id_rsa','id_ed25519'))) for path in (relative,resolved_relative)):
            continue
        with file.open('rb') as stream:
            header=stream.read(128).lstrip()
        if header.startswith(b'-----BEGIN ') and b'PRIVATE KEY-----' in header:
            continue
        archive.add(file,arcname=name,recursive=False)
temporary.replace(target)
print(target)

