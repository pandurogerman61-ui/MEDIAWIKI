"""Prevalidación de respaldos propios antes de modificar la base o extraer archivos."""
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import tarfile


def sha256(path):
    with Path(path).open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def validate_backup(source):
    source = Path(source).resolve(strict=True)
    for name in ('database.sql', 'images.tar.gz', 'manifest.json'):
        file = source / name
        if not file.is_file() or file.is_symlink():
            raise ValueError('Respaldo incompleto o con enlaces no permitidos: ' + name)
    manifest = json.loads((source / 'manifest.json').read_text(encoding='utf-8'))
    if not isinstance(manifest, dict):
        raise ValueError('El manifiesto del respaldo no es válido.')
    checksums = manifest.get('files_sha256', {})
    if not isinstance(checksums, dict):
        raise ValueError('El manifiesto contiene huellas de formato no válido.')
    for name, expected in checksums.items():
        if name not in ('database.sql', 'images.tar.gz', 'private.tar.gz') or not isinstance(expected,str) or not re.fullmatch(r'[a-f0-9]{64}', expected):
            raise ValueError('El manifiesto contiene una huella no válida.')
        file = source / name
        if not file.is_file() or file.is_symlink() or sha256(file) != expected:
            raise ValueError('El respaldo no coincide con su huella: ' + name)
    required = {'database.sql', 'images.tar.gz'}
    if (source/'private.tar.gz').exists():
        required.add('private.tar.gz')
    if 'files_sha256' in manifest and not required.issubset(checksums):
        raise ValueError('Faltan huellas obligatorias en el manifiesto.')
    for name, folder in (('images.tar.gz', 'images'), ('private.tar.gz', 'private')):
        file = source / name
        if name == 'private.tar.gz' and not file.exists():
            continue
        if file.is_symlink():
            raise ValueError('El respaldo no admite enlaces.')
        with tarfile.open(file, 'r:gz') as archive:
            seen = set()
            for member in archive.getmembers():
                path = PurePosixPath(member.name)
                if path.is_absolute() or '\\' in member.name or '..' in path.parts or not path.parts or path.parts[0] != folder or ':' in member.name or not (member.isfile() or member.isdir()) or (len(path.parts)==1 and not member.isdir()):
                    raise ValueError('Ruta o tipo de archivo no permitido en el respaldo.')
                normalized = str(path).casefold()
                if normalized in seen:
                    raise ValueError('El respaldo contiene rutas duplicadas.')
                seen.add(normalized)
    # Sólo se restauran volcados propios: este control no es un analizador SQL.
    with (source / 'database.sql').open('r', encoding='utf-8') as stream:
        for line in stream:
            if re.match(r'\s*(?:USE\b|(?:CREATE|DROP)\s+DATABASE\b)', line, re.I):
                raise ValueError('El volcado selecciona o modifica bases de datos por su cuenta.')
    return manifest
