"""Restaura el respaldo en una base y carpetas nuevas; nunca reemplaza la instalación activa."""
import hashlib
import json
from pathlib import Path
import re
import secrets
import subprocess
import tarfile
import time
import urllib.request
import local
from backup_validation import validate_backup

if local.listen(8083):
    raise SystemExit('El puerto del ensayo ya está ocupado. Conserva o detén esa instancia antes de crear otra.')
local.start()
before=set(local.ROOT.glob('backups/*/manifest.json'))
subprocess.run([__import__('sys').executable,str(local.ROOT/'scripts/backup.py'),'create'],check=True)
new=set(local.ROOT.glob('backups/*/manifest.json'))-before
if len(new)!=1:
    raise SystemExit('No se pudo identificar una copia nueva para el ensayo.')
backup=new.pop().parent
validate_backup(backup)
env=local.configuration()
name='guiawiki_restore_'+secrets.token_hex(6)
assert re.fullmatch(r'guiawiki_restore_[a-f0-9]{12}',name) and name!=env['DB_NAME']
directory=local.RUNTIME/'restore-drill'/name
directory.mkdir(parents=True,exist_ok=False)
client=directory/'client.cnf'
password=env['DB_ROOT_PASSWORD'].replace('\\','\\\\').replace('"','\\"')
client.write_text('[client]\nhost=127.0.0.1\nport=3307\nskip-ssl=1\nuser=root\npassword="'+password+'"\n',encoding='utf-8')
command=[str(local.MDB/'mariadb.exe'),'--defaults-extra-file='+str(client)]
try:
    subprocess.run(command+['-e',f'CREATE DATABASE `{name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'],check=True)
    sql=(backup/'database.sql').read_bytes()
    if re.search(rb'^\s*(USE\s|CREATE\s+DATABASE|DROP\s+DATABASE)',sql,re.I|re.M):
        raise SystemExit('El volcado selecciona bases por su cuenta; no se importará en este ensayo.')
    with (backup/'database.sql').open('rb') as source:
        subprocess.run(command+[name],stdin=source,check=True)
    for filename,folder in (('images.tar.gz','images'),('private.tar.gz','private')):
        with tarfile.open(backup/filename,'r:gz') as bundle:
            for member in bundle.getmembers():
                target=(directory/member.name).resolve()
                if not target.is_relative_to((directory/folder).resolve()) or member.issym() or member.islnk():
                    raise SystemExit('Ruta de extracción no permitida.')
            bundle.extractall(directory,filter='data')
    query="SELECT JSON_OBJECT('pages',(SELECT COUNT(*) FROM page),'users',(SELECT COUNT(*) FROM user),'revisions',(SELECT COUNT(*) FROM revision),'images',(SELECT COUNT(*) FROM image),'private_documents',(SELECT COUNT(*) FROM guiawiki_document))"
    restored=json.loads(subprocess.check_output(command+['-N','-B',name,'-e',query]))
    expected=json.loads((backup/'snapshot.json').read_text())
    assert restored==expected, 'Los registros restaurados no coinciden.'
    subprocess.run(command+['-e',f"GRANT ALL PRIVILEGES ON `{name}`.* TO '{env['DB_USER']}'@'localhost'"],check=True)
finally:
    client.unlink(missing_ok=True)

def hashes(folder):
    return {str(p.relative_to(folder)).replace('\\','/'):hashlib.sha256(p.read_bytes()).hexdigest() for p in folder.rglob('*') if p.is_file()}

# Comparar los bytes con el respaldo, no con archivos que pudieran cambiar después.
file_counts={}
for filename,folder in (('images.tar.gz','images'),('private.tar.gz','private')):
    observed=hashes(directory/folder)
    with tarfile.open(backup/filename,'r:gz') as bundle:
        expected_files={str(Path(member.name).relative_to(folder)).replace('\\','/'):hashlib.sha256(bundle.extractfile(member).read()).hexdigest() for member in bundle.getmembers() if member.isfile()}
    assert observed==expected_files, 'Los archivos restaurados no coinciden.'
    file_counts[folder]=len(observed)

clone=env.copy()
clone.update(DB_NAME=name,WIKI_SERVER='http://localhost:8083',WIKI_UPLOAD_DIR=str(directory/'images'),GUIAWIKI_PRIVATE_DIR=str(directory/'private'))
local.launch('restore-web',[str(local.PHP),'-S','127.0.0.1:8083','-t',str(local.WIKI),str(local.ROOT/'scripts/router.php')],clone,8083)
with urllib.request.urlopen('http://localhost:8083/api.php?action=query&meta=siteinfo&siprop=statistics&format=json',timeout=20) as response:
    data=json.load(response)
    assert data['query']['statistics']['pages']==restored['pages']
import sys
sys.path.insert(0,str(local.ROOT/'tests'))
import integration
old=integration.BASE
integration.BASE='http://localhost:8083'
try:
    account=integration.Client()
    account.login(env['WIKI_ADMIN'],env['WIKI_ADMIN_PASSWORD'])
    records=account.api(action='query',prop='imageinfo',iiprop='url',titles='Archivo:Guia-de-bienvenida-demo.pdf')['query']['pages'][0]
    with account.http.open(records['imageinfo'][0]['url']) as response:
        assert response.read()==(local.ROOT/'data/documentos/Guia-de-bienvenida-demo.pdf').read_bytes()
finally:
    integration.BASE=old
report={'passed':True,'target_database':name,'live_database_untouched':True,'records':restored,'files_verified':file_counts,'mediawiki_api':True,'restored_login':True,'restored_pdf_download':True,'scope':'Restauración real en base y carpetas nuevas. Conservadas para revisión; no se sustituyó la base activa.'}
(local.ROOT/'docs/evidencias/restore-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=2))

