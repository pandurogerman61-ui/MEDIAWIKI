"""Descarga explícita de referencias públicas y prepara fichas; no publica ni sobrescribe la wiki."""
import hashlib, html, io, json, re, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DATE = '2026-12-23'
OUT = ROOT / 'data/field-images'
OUT.mkdir(exist_ok=True)

def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'GuiaWikiAmazonia/1.0 (academic bibliography)'}), timeout=40) as response:
        return response.read()

def source(label, url, kind):
    return {'label': label, 'url': url, 'kind': kind}

sernanp = source('SERNANP · Reserva Nacional Tambopata', 'https://visitaareasnaturales.sernanp.gob.pe/anps/reserva-nacional-tambopata/', 'Oficial · Perú')
bdpi = source('Ministerio de Cultura · BDPI', 'https://bdpi.cultura.gob.pe/', 'Oficial · Perú')
kew = source('Royal Botanic Gardens, Kew · Mauritia flexuosa', 'https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:668158-1', 'Institución científica')
unt = source('Universidad Nacional de Trujillo · Museo de Zoología', 'https://museozoo.unitru.edu.pe/index.php?Itemid=75&id=60&option=com_content&view=article', 'Universidad pública · Perú')
nps = source('National Park Service · perfil de Anhinga', 'https://www.nps.gov/ever/learn/nature/anhinga.htm', 'Organismo oficial · EE. UU.')
directory = [sernanp, bdpi, source('GBIF · datos de biodiversidad', 'https://www.gbif.org/', 'Infraestructura científica'), source('Kew · Plants of the World Online', 'https://powo.science.kew.org/', 'Institución científica'), unt]
entries, pages, provenance = [], [], []

def image(local, commons):
    query = {'action': 'query', 'format': 'json', 'formatversion': 2, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata', 'iiurlwidth': 640, 'titles': commons}
    data = json.loads(fetch('https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(query)))['query']['pages'][0]['imageinfo'][0]
    meta = data['extmetadata']
    clean = lambda key: html.unescape(re.sub('<[^>]*>', '', meta.get(key, {}).get('value', ''))).strip()
    license_name = clean('LicenseShortName')
    assert license_name in ('CC BY-SA 4.0', 'CC BY-SA 3.0', 'CC BY-SA 2.5', 'CC BY-SA 2.0', 'CC BY 4.0', 'Public domain'), license_name
    im = Image.open(io.BytesIO(fetch(data.get('thumburl', data['url'])))).convert('RGB')
    im.thumbnail((640, 640))
    path = OUT / local
    im.save(path, 'JPEG', quality=84, optimize=True)
    author = clean('Artist')
    credit = f'{author} · {license_name} · reducida a JPEG; foto de referencia, no acredita un avistamiento local.'
    result = {'file': 'Archivo:' + local, 'sha1': hashlib.sha1(path.read_bytes()).hexdigest(), 'credit': credit, 'source': data['descriptionurl'], 'license': clean('LicenseUrl')}
    description = f"Fotografía de referencia para consulta bibliográfica. No acredita un avistamiento en Madre de Dios.\n\n* Autor: {author}\n* Fuente: [{result['source']} Wikimedia Commons: ficha original]\n* Licencia: {license_name}" + (f" ([{result['license']} condiciones])" if result['license'] else '') + '\n* Cambios: reducción y recodificación JPEG.\n[[Categoría:Contenido documentado]]\n'
    (OUT / (local.rsplit('.', 1)[0] + '.txt')).write_text(description, encoding='utf-8')
    provenance.append({'local': local, 'commons': commons, 'description': clean('ImageDescription'), 'image': result, 'retrieved_at': DATE})
    return result

images = {}
for key, local, commons in [
    ('anhinga', 'Referencia-Anhinga-anhinga.jpg', 'File:Anhinga.jpg'),
    ('macao', 'Referencia-Ara-macao.jpg', 'File:Scarlet macaw (Ara macao cyanopterus) Copan.jpg'),
    ('jaguar', 'Referencia-Panthera-onca.jpg', 'File:Panthera onca.jpg'),
    ('otter', 'Referencia-Pteronura-brasiliensis.jpg', 'File:Giant otters (Pteronura brasiliensis).jpg'),
    ('aguaje', 'Referencia-Mauritia-flexuosa.jpg', 'File:Mauritia flexuosa MHNT.BOT.2005.0.974.jpg'),
    ('sandoval', 'Referencia-Lago-Sandoval.jpg', 'File:Lago Sandoval 4.JPG'),
]:
    images[key] = image(local, commons)
    print('Preparada imagen:', key, flush=True)

taxonomy_url = 'https://api.gbif.org/v1/species/match?name=Anhinga%20anhinga'
taxonomy = json.loads(fetch(taxonomy_url))
assert taxonomy['canonicalName'] == 'Anhinga anhinga' and taxonomy['matchType'] == 'EXACT' and taxonomy['status'] == 'ACCEPTED'
provenance.append({'source': taxonomy_url, 'retrieved_at': DATE, 'record': taxonomy})

def add(title, name, scientific, aliases, summary, facts, sources, image_key=None, caution=''):
    entries.append({'title': title, 'name': name, 'scientific': scientific, 'aliases': aliases, 'summary': summary, 'facts': facts, 'sources': sources, 'image': images.get(image_key), 'caution': caution, 'reviewed_at': DATE})

anhinga = 'Anhinga anhinga — pato aguja'
add(anhinga, 'Pato aguja / anhinga americana', 'Anhinga anhinga', ['pato aguja', 'ave aguja', 'pájaro aguja', 'pajaro aguja', 'anhinga', 'anhinga americana', 'anhinga anhinga'],
    'Ave acuática de cuello largo y pico fino y puntiagudo. Se alimenta de presas acuáticas, entre ellas peces.',
    ['Grupo: aves; familia Anhingidae.', 'Ambiente de referencia: aguas someras, tranquilas y resguardadas.', 'Suele extender las alas al posarse.'],
    [unt, nps, source('GBIF · taxonomía de Anhinga anhinga', taxonomy_url, 'Infraestructura científica')], 'anhinga',
    '“Ave aguja” es un nombre común ambiguo: esta es una posible coincidencia con pato aguja. La foto fue tomada en Florida; no confirma presencia ni avistamiento en una ruta de Madre de Dios.')
new_text = "'''Referencia bibliográfica para trabajadores de GuíaWiki Amazonía; empresa ficticia.'''\n\n[[Archivo:Referencia-Anhinga-anhinga.jpg|miniaturadeimagen|Pato aguja, foto de referencia tomada en Florida. Daniel Schwen, CC BY-SA 4.0; ver ficha del archivo.]]\n\nEl Museo de Zoología de la Universidad Nacional de Trujillo relaciona el nombre Anhinga anhinga con “pato aguja”.<ref>[" + unt['url'] + ' UNT: Aves]. Consulta: ' + DATE + '.</ref> GBIF acepta este nombre y lo incluye en Anhingidae.<ref>[' + taxonomy_url + ' GBIF: consulta taxonómica]. Consulta: ' + DATE + '.</ref>\n\n== Información básica ==\n' + entries[-1]['summary'] + ' El perfil del National Park Service describe aguas tranquilas y someras y la postura con las alas extendidas.<ref>[' + nps['url'] + ' NPS: Anhinga, perfil de especie]. Consulta: ' + DATE + '.</ref>\n\n== Uso profesional y límites ==\n' + entries[-1]['caution'] + ' Para identificar un ejemplar registra evidencia y solicita revisión especializada. No se garantizan avistamientos.\n\n== Referencias ==\n<references/>\n[[Categoría:Aves]]\n[[Categoría:Contenido documentado]]\n'
pages.append({'title': anhinga, 'text': new_text})
for key, scientific, common, aliases, family in [
    ('macao', 'Ara macao', 'Guacamayo escarlata', ['ara macao', 'guacamayo escarlata', 'guacamayo rojo'], 'Psittacidae'),
    ('jaguar', 'Panthera onca', 'Jaguar / otorongo', ['panthera onca', 'jaguar', 'otorongo'], 'Felidae'),
    ('otter', 'Pteronura brasiliensis', 'Lobo de río / nutria gigante', ['pteronura brasiliensis', 'lobo de río', 'lobos de río', 'nutria gigante'], 'Mustelidae'),
]:
    url = 'https://api.gbif.org/v1/species/match?' + urllib.parse.urlencode({'name': scientific})
    add(scientific + ' — ficha taxonómica', common, scientific, aliases, 'Referencia taxonómica: nombre aceptado y familia documentados en GBIF.', ['Nombre científico: ' + scientific + '.', 'Familia: ' + family + '.', 'No identifica automáticamente un ejemplar ni garantiza avistamientos.'], [source('GBIF · ' + scientific, url, 'Infraestructura científica'), sernanp], key)
add('Mauritia flexuosa — ficha botánica', 'Aguaje', 'Mauritia flexuosa', ['aguaje', 'mauritia flexuosa'], 'Kew registra esta planta en Arecaceae y recoge Perú en su distribución nativa.', ['Grupo: plantas; familia Arecaceae.', 'Bioma: tropical húmedo.', 'La fotografía muestra frutos de referencia.'], [kew], 'aguaje')
add('Lago Sandoval — referencia documentada', 'Lago Sandoval', '', ['lago sandoval', 'sandoval', 'cocha sandoval'], 'El portal oficial de SERNANP incluye el lago Sandoval en los recorridos de Tambopata.', ['Departamento: Madre de Dios.', 'Área: Reserva Nacional Tambopata.', 'Verificar acceso y condiciones vigentes con el responsable del área.'], [sernanp], 'sandoval')
add('Reserva Nacional Tambopata — referencia documentada', 'Reserva Nacional Tambopata', '', ['reserva nacional tambopata', 'reserva tambopata'], 'Área natural protegida presentada por SERNANP para la consulta de sectores turísticos y naturaleza.', ['Provincia: Tambopata; departamento: Madre de Dios.', 'Sectores: Sandoval, Medio Tambopata y Alto Tambopata.', 'La fotografía ilustra el lago Sandoval, dentro de la reserva.'], [sernanp], 'sandoval')
ese = source('Ministerio de Cultura · pueblo Ese Eja', 'https://bdpi.cultura.gob.pe/index.php/pueblos/ese-eja', 'Oficial · Perú')
add('Pueblo Ese Eja — referencia institucional', 'Pueblo Ese Eja', '', ['ese eja', 'pueblo ese eja', 'comunidades nativas', 'comunidad nativa'], 'La BDPI del Ministerio de Cultura documenta el pueblo Ese Eja y su relación histórica con las cuencas de Madre de Dios y Beni.', ['Fuente: Ministerio de Cultura del Perú.', 'Consulta de información cultural; no es un catálogo de comunidades abiertas al turismo.', 'Una visita necesita coordinación y autorización de la comunidad.'], [ese, bdpi], caution='No confundir pertenencia a un pueblo con autorización de ingreso, oferta turística ni disponibilidad de una comunidad concreta.')
pages.append({'title': entries[-1]['title'], 'text': "'''Referencia institucional para GuíaWiki Amazonía; empresa ficticia.'''\n\n" + entries[-1]['summary'] + '<ref>[' + ese['url'] + ' Ministerio de Cultura: Ese Eja]. Consulta: ' + DATE + '.</ref>\n\n== Consulta para trabajadores ==\n' + entries[-1]['caution'] + ' Verifica directamente las condiciones de cualquier visita con los representantes correspondientes.\n\n== Referencias ==\n<references/>\n[[Categoría:Contenido documentado]]\n'})
directory_text = "'''Directorio bibliográfico de GuíaWiki Amazonía. Empresa ficticia.'''\n\nUtiliza estos enlaces para contrastar información. Abrir un enlace externo es voluntario; el sistema no envía automáticamente tus consultas a estos portales.\n\n" + '\n'.join('* [' + s['url'] + ' ' + s['label'] + '] — ' + s['kind'] + '.' for s in directory) + '\n\n== Uso profesional ==\nRegistra fuente y fecha en cada aporte. Consulta condiciones de visita en el organismo responsable. La taxonomía no acredita un avistamiento; un registro cultural no autoriza una visita. La colección local es inicial y no cubre todas las especies de Madre de Dios.\n\nConsulta: ' + DATE + '.\n[[Categoría:Contenido documentado]]\n'
pages.append({'title': 'GuíaWiki:Fuentes institucionales', 'text': directory_text})
existing = json.loads((ROOT / 'data/documented-content.json').read_text(encoding='utf-8'))['pages']
snapshots = {p['title']: p['text'] for p in existing + pages}
for entry in entries:
    entry['content_sha256'] = hashlib.sha256(snapshots[entry['title']].rstrip().encode()).hexdigest()
for name, value in [('field-guide.json', {'version': 1, 'reviewed_at': DATE, 'directory': directory, 'entries': entries}), ('field-content.json', {'version': 1, 'reviewed_at': DATE, 'pages': pages}), ('field-image-provenance.json', provenance)]:
    (ROOT / 'data' / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('Preparadas ocho fichas y tres páginas nuevas. No se publicó nada.')
