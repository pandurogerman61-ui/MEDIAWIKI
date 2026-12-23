"""Prepara material académico documentado; no publica ni sobrescribe artículos."""
import json
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
DATE='2026-12-23'
SERNANP='https://visitaareasnaturales.sernanp.gob.pe/anps/reserva-nacional-tambopata/'
KEW='https://powo.science.kew.org/taxon/urn:lsid:ipni.org:names:668158-1'
pages=[]
NOTICE="'''Material académico de GuíaWiki Amazonía.''' La empresa es ficticia; los datos bibliográficos siguientes se distinguen de las experiencias de los guías.\n\n"
def add(title,text,categories=()):
    pages.append({'title':title,'text':text+'\n'+''.join('[[Categoría:'+c+']]\n' for c in categories)})
def ref(url,label):return '<ref>['+url+' '+label+']. Consulta: '+DATE+'.</ref>'
add('Plantilla:Ficha de especie','{| class="wikitable"\n! Nombre científico\n| {{{cientifico|No documentado}}}\n|-\n! Familia\n| {{{familia|No documentada}}}\n|-\n! Grupo\n| {{{grupo|No documentado}}}\n|-\n! Alcance de la ficha\n| Referencia bibliográfica; no confirma una observación de campo.\n|}')
for name,parent in [('Contenido documentado',''),('Mamíferos','Fauna'),('Aves','Fauna'),('Plantas','Flora')]:
    add('Categoría:'+name,'Material bibliográfico de la comunidad. Comprueba las referencias y sus fechas; la pertenencia a esta categoría no equivale a una certificación científica.',[parent] if parent else [])
add('Lago Sandoval — referencia documentada',NOTICE+
    'El portal de SERNANP incluye el lago Sandoval entre las rutas del sector Sandoval de la Reserva Nacional Tambopata.'+ref(SERNANP,'SERNANP: Reserva Nacional Tambopata')+
    '\n\n== Contexto territorial ==\nLa reserva se encuentra en la provincia de Tambopata, departamento de Madre de Dios. Su presentación oficial relaciona el territorio con bosques, cochas y diversidad de fauna.'+
    '\n\n== Uso en la comunidad ==\nUtiliza esta ficha para iniciar una explicación y enlaza [[Reserva Nacional Tambopata — referencia documentada]]. Registra las experiencias en la discusión, diferenciándolas de la bibliografía.'+
    '\n\n== Condiciones de una visita ==\nConsulta al responsable del área las condiciones vigentes antes de planificar una salida. Esta ficha no mantiene tarifas, horarios, coordenadas ni itinerarios operativos.'+
    '\n\n== Referencias ==\n<references/>',['Destinos amazónicos','Rutas turísticas','Contenido documentado'])
add('Reserva Nacional Tambopata — referencia documentada',NOTICE+
    'SERNANP sitúa la Reserva Nacional Tambopata en la provincia de Tambopata, Madre de Dios. Su portal distingue los sectores turísticos Sandoval, Medio Tambopata y Alto Tambopata.'+ref(SERNANP,'SERNANP: información y sectores de Tambopata')+
    '\n\n== Naturaleza y lectura del territorio ==\nLa presentación oficial menciona cochas, collpas y fauna como lobos de río, jaguares, monos y guacamayos. Una descripción general no garantiza avistamientos en una salida concreta.'+
    '\n\n== Colaboración ==\nRelaciona los aportes con [[Lago Sandoval — referencia documentada]]. Añade fuente y fecha al proponer información nueva; conserva el historial y utiliza la discusión para contrastar observaciones.'+
    '\n\n== Referencias ==\n<references/>',['Destinos amazónicos','Contenido documentado'])
taxonomy=json.loads((ROOT/'data/taxonomy-sources.json').read_text(encoding='utf-8'))
for source in taxonomy:
    record=source['record'];name=record['canonicalName'];group='Aves' if record['class']=='Aves' else 'Mamíferos'
    add(name+' — ficha taxonómica',NOTICE+'{{Ficha de especie|cientifico='+record['scientificName']+'|familia='+record['family']+'|grupo='+group+'}}\n\n'+
        'La consulta taxonómica de GBIF registra '+name+' como especie aceptada y la sitúa en la familia '+record['family']+'.'+ref(source['source'],'GBIF: consulta taxonómica de '+name)+
        '\n\n== Interpretación y límites ==\nEsta ficha comprueba el nombre bibliográfico, no la identidad de un animal observado ni su presencia en una ruta específica. Registra por separado fecha, evidencia y lugar de una observación y solicita revisión especializada cuando sea necesaria.'+
        '\n\n== Relación con la Wiki ==\nConsulta [[Reserva Nacional Tambopata — referencia documentada]] y contrasta las experiencias en su discusión.\n\n== Referencias ==\n<references/>',['Fauna',group,'Contenido documentado'])
add('Mauritia flexuosa — ficha botánica',NOTICE+'{{Ficha de especie|cientifico=Mauritia flexuosa L.f.|familia=Arecaceae|grupo=Plantas}}\n\n'+
    'Plants of the World Online, de Kew, acepta el nombre Mauritia flexuosa L.f. y la incluye en Arecaceae. La fuente describe un árbol del bioma tropical húmedo y recoge Perú entre sus países de distribución nativa.'+ref(KEW,'Kew: Mauritia flexuosa')+
    '\n\n== Uso de esta referencia ==\nEl registro bibliográfico no identifica automáticamente una planta fotografiada ni demuestra presencia en un punto de visita. Separa la referencia taxonómica de las observaciones de campo.'+
    '\n\n== Referencias ==\n<references/>',['Flora','Plantas','Contenido documentado'])
pack={'version':1,'reviewed_at':DATE,'scope':'Bibliografía introductoria; empresa ficticia, sin observaciones inventadas ni condiciones operativas. Sólo páginas nuevas.','pages':pages}
(ROOT/'data/documented-content.json').write_text(json.dumps(pack,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Preparadas',len(pages),'páginas; no se publicó nada.')
