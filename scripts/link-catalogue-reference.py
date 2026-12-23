"""Adjunta el PDF aportado y enlaza sólo el bloque de referencia, con previsualización y CSRF."""
import argparse, hashlib, json, sys, urllib.request, uuid
from pathlib import Path
import local
ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'tests'))
from integration import Client
import integration
if integration.BASE!='http://127.0.0.1:8080':raise SystemExit('Esta herramienta sólo modifica la instalación principal 127.0.0.1:8080; retira GUIAWIKI_TEST_BASE_URL para continuar.')
import pymupdf

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--pdf',type=Path,required=True)
parser.add_argument('--apply',action='store_true')
parser.add_argument('--confirm',default='')
args=parser.parse_args()
if args.apply and args.confirm!='ADJUNTAR Y ENLAZAR REFERENCIA':parser.error('Confirma la publicación de la referencia revisada.')
manifest=json.loads((ROOT/'data/catalogue-reference.json').read_text(encoding='utf-8'))
assert hashlib.sha256(args.pdf.read_bytes()).hexdigest()==manifest['source_sha256'],'El original no coincide con la referencia revisada.'
folder=ROOT/'.runtime/catalogue-reference';folder.mkdir(exist_ok=True)
filename='Catalogo actividades Puerto Maldonado Tambopata.pdf'
copy=folder/filename
with pymupdf.open(args.pdf) as original:
    assert len(original)==manifest['pages']==8
    with pymupdf.open() as sanitized:
        sanitized.insert_pdf(original,links=False,annots=False)
        sanitized.set_metadata({})
        sanitized.save(copy,garbage=4,deflate=True)
with pymupdf.open(copy) as checked:
    assert len(checked)==8
    assert not any(checked.metadata.get(k) for k in ('author','creator','producer','subject','keywords'))
    with pymupdf.open(args.pdf) as original:
        assert all(a.get_pixmap(matrix=pymupdf.Matrix(.5,.5),annots=False).samples==b.get_pixmap(matrix=pymupdf.Matrix(.5,.5),annots=False).samples for a,b in zip(original,checked)),'La copia cambió la presentación de las páginas.'
env=local.configuration();client=Client();client.login(env['WIKI_ADMIN'],env['WIKI_ADMIN_PASSWORD'])
pack=json.loads((ROOT/'data/catalogue-content.json').read_text(encoding='utf-8'))
updates=[]
for entry in pack['pages']:
    if '== Referencia documental ==' not in entry['text']:continue
    native=client.api(action='query',prop='revisions',titles=entry['title'],rvprop='ids|timestamp|content',rvslots='main')['query']['pages'][0]
    revision=native['revisions'][0];old=revision['slots']['main']['content']
    start=old.index('== Referencia documental ==');end=old.index('[[Categoría:Fuentes aportadas]]',start)
    new_start=entry['text'].index('== Referencia documental ==');new_end=entry['text'].index('[[Categoría:Fuentes aportadas]]',new_start)
    text=old[:start]+entry['text'][new_start:new_end]+old[end:]
    preview=client.api(action='parse',title=entry['title'],text=text,contentmodel='wikitext',prop='text')
    assert 'parse' in preview and any(label in preview['parse']['text'] for label in ('Abrir catálogo PDF','PDF pendiente de adjuntar.'))
    updates.append((entry['title'],revision['revid'],text,old!=text))
report={'applied':args.apply,'previewed':len(updates),'original_sha256':manifest['source_sha256'],'pages':[],'pdf_pages':8,'metadata_removed':True,'visual_pages_unchanged':True,'github_upload':False}
if args.apply:
    existing=client.api(action='query',titles='Archivo:'+filename,prop='imageinfo|revisions',iiprop='url',rvprop='content',rvslots='main')['query']['pages'][0]
    if existing.get('missing'):
        description="PDF aportado por el usuario para consulta académica. Denominación visible: Tambopata Rainforest Tour. Sin fecha de publicación identificada. La copia conserva las ocho páginas y elimina metadatos personales; no se atribuye su autoría al proyecto. Conserva los derechos de sus autores originales; no se relicencia bajo la licencia del software o de la Wiki.\n\nSHA-256 del original: <code>"+manifest['source_sha256']+"</code>.\n\nNo confirma disponibilidad, condiciones vigentes ni permisos de visita.\n[[Categoría:Fuentes aportadas]]"
        boundary='guiawiki'+uuid.uuid4().hex;body=bytearray()
        fields={'action':'upload','filename':filename,'text':description,'comment':'Adjunta la referencia documental solicitada.','token':client.csrf(),'format':'json','formatversion':'2'}
        for key,value in fields.items():body.extend(('--'+boundary+'\r\nContent-Disposition: form-data; name="'+key+'"\r\n\r\n'+value+'\r\n').encode())
        body.extend(('--'+boundary+'\r\nContent-Disposition: form-data; name="file"; filename="'+filename+'"\r\nContent-Type: application/pdf\r\n\r\n').encode());body.extend(copy.read_bytes());body.extend(('\r\n--'+boundary+'--\r\n').encode())
        with client.http.open(urllib.request.Request('http://127.0.0.1:8080/api.php',data=bytes(body),headers={'Content-Type':'multipart/form-data; boundary='+boundary}),timeout=90) as response:result=json.load(response)
        assert result.get('upload',{}).get('result')=='Success','MediaWiki rechazó la carga del PDF.'
        report['file']='uploaded'
    else:
        assert existing.get('imageinfo'),'El título existe sin archivo; se conserva y no se sobrescribe.'
        assert manifest['source_sha256'] in existing['revisions'][0]['slots']['main']['content'],'El archivo existente no acredita esta referencia; no se enlaza ni se reemplaza.'
        report['file']='existing-preserved'
for title,revid,text,changed in updates:
    row={'title':title,'base_revision':revid,'status':'previewed' if changed else 'unchanged'}
    if args.apply and changed:
        result=client.api(action='edit',title=title,text=text,baserevid=revid,nocreate=1,token=client.csrf(),summary='Enlaza el PDF de referencia aportado y su ficha nativa; conserva el resto del artículo.')
        assert result.get('edit',{}).get('result')=='Success','No se guardó el artículo; revisar conflicto o permisos.'
        row.update(status='updated',revision=result['edit']['newrevid'])
    report['pages'].append(row)
if args.apply:
    purged=client.api(action='purge',titles='|'.join(t for t,_,_,_ in updates))
    assert len(purged.get('purge',[]))==len(updates),'Revisar actualización de caché de los artículos.'
name='catalogue-link-applied.json' if args.apply else 'catalogue-link-preview.json'
(ROOT/'docs/evidencias'/name).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'applied':args.apply,'previewed':len(updates),'updated':sum(p['status']=='updated' for p in report['pages']),'file':report.get('file','not-uploaded')}))
