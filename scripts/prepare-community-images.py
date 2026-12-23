"""Prepara tres imágenes libres de Internet para la demostración; no publica en MediaWiki."""
import hashlib,html,io,json,re,urllib.parse,urllib.request
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent
folder=ROOT/'data/community-images';folder.mkdir(exist_ok=True)
records=[]
for filename,title,caption in [
 ('Comunidad-Puerto-Maldonado.jpg','File:Puerto Maldonado New Interoceanic Highway Bridge.jpg','Puente sobre el río Madre de Dios, Puerto Maldonado. Foto de referencia.'),
 ('Comunidad-Aves-del-rio.jpg','File:Atalaya to Pantiacolla Lodge (23526032190).jpg','Aves en un paisaje fluvial. Foto de referencia; no es un registro de la experiencia ficticia.'),
 ('Comunidad-Vegetacion-Tambopata.jpg','File:Rio Tambopata unknown species 2017 (03).jpg','Vegetación fotografiada en el entorno del río Tambopata. Sin identificación de especie.'),
]:
 query={'action':'query','format':'json','formatversion':2,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':640,'titles':title}
 def read(url):
  with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'GuiaWikiAmazonia/1.0 (academic illustrated demo)'}),timeout=40) as r:return r.read()
 info=json.loads(read('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(query)))['query']['pages'][0]['imageinfo'][0]
 meta=info['extmetadata'];clean=lambda key:html.unescape(re.sub('<[^>]*>','',meta.get(key,{}).get('value',''))).strip()
 license_name=clean('LicenseShortName');assert license_name in ['CC BY 2.0','CC BY-SA 2.0','CC BY-SA 3.0']
 image=Image.open(io.BytesIO(read(info.get('thumburl',info['url'])))).convert('RGB');image.thumbnail((640,640));image.save(folder/filename,'JPEG',quality=82,optimize=True)
 author=clean('Artist')
 if 'Photo by Steve Kessler' in clean('ImageDescription'):author+='; fotografía de Steve Kessler'
 text=caption+'\n\n* Autor: '+author+'\n* Fuente: ['+info['descriptionurl']+' Wikimedia Commons]\n* Licencia: ['+clean('LicenseUrl')+' '+license_name+']\n* Cambios: reducción y recodificación JPEG. No se atribuye la fotografía a los personajes ficticios.\n[[Categoría:Contenido documentado]]\n'
 (folder/(Path(filename).stem+'.txt')).write_text(text,encoding='utf-8')
 records.append({'file':filename,'source':info['descriptionurl'],'author':author,'license':license_name,'license_url':clean('LicenseUrl'),'caption':caption,'sha1':hashlib.sha1((folder/filename).read_bytes()).hexdigest(),'retrieved_at':'2026-12-23'})
 print('Preparada '+filename,flush=True)
(ROOT/'data/community-image-provenance.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
