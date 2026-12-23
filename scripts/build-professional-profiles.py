"""Perfiles profesionales del caso empresarial: biografías ficticias y contribuciones nativas separadas."""
import hashlib,json
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
community=json.loads((ROOT/'data/community-demo.json').read_text(encoding='utf-8'))['entries']
members=[
 ('Ana Bosque Demo','Guía de interpretación ambiental','Interpretación del paisaje y educación ambiental','Español · Inglés intermedio','5 años en interpretación y acompañamiento de grupos',
  'Me interesa que cada recorrido deje una pregunta y un aprendizaje. Organizo explicaciones sencillas sobre el paisaje y ayudo al equipo a convertir sus observaciones en fichas que otros guías puedan consultar.',
  ['Interpretación ambiental','Comunicación con grupos','Diseño de actividades educativas','Lectura del paisaje','Redacción de fichas'],
  'Comencé apoyando actividades de orientación y preparación de materiales. Con el tiempo asumí la coordinación de explicaciones para grupos con intereses distintos. Actualmente combino el acompañamiento de visitantes con la revisión de contenidos de la biblioteca.',
  ['Preparar materiales de interpretación y preguntas para los recorridos.','Acompañar a integrantes nuevos en la elaboración de sus primeras fichas.','Revisar la claridad de los artículos de paisaje y destinos.']),
 ('Luis Río Demo','Guía de observación de aves','Observación de aves y documentación de fauna','Español · Inglés intermedio','4 años en actividades de interpretación de fauna',
  'Disfruto compartir la observación de aves con personas que recién comienzan. Mi aporte al equipo consiste en formular buenas preguntas, registrar dudas de identificación y relacionar los nombres comunes con fuentes que puedan revisarse.',
  ['Observación de aves','Registro de observaciones','Búsqueda de fuentes taxonómicas','Comunicación descriptiva','Revisión de identificaciones'],
  'Inicié colaborando con notas de observación y listas de consulta para los guías. Después me especialicé en organizar información sobre aves para públicos no especializados. En la comunidad reviso cómo se distingue una observación de una identificación confirmada.',
  ['Organizar fichas de aves con fuentes y nombres científicos.','Apoyar la revisión de descripciones de fauna compartidas por el equipo.','Proponer actividades de observación y preguntas para la capacitación.']),
 ('María Sendero Demo','Responsable de atención al visitante','Atención al visitante y comunicación de servicios','Español · Inglés intermedio','4 años en orientación y atención de consultas',
  'Mi prioridad es entender qué necesita saber cada visitante antes de ofrecer una explicación. Me gusta trabajar con preguntas abiertas, mensajes claros y registros que permitan a otro compañero continuar una consulta sin perder su contexto.',
  ['Escucha activa','Atención al visitante','Comunicación intercultural','Organización de consultas','Trabajo en equipo'],
  'Mi trayectoria comenzó en recepción y orientación de grupos. Luego asumí el seguimiento de consultas y la preparación de materiales de bienvenida. Hoy colaboro con los guías para que la información del equipo sea comprensible y mantenga un tono cercano.',
  ['Preparar guiones de bienvenida y respuestas de referencia.','Canalizar preguntas que necesitan verificación por un responsable.','Revisar la claridad de los contenidos destinados a visitantes.']),
 ('Carlos Collpa Demo','Coordinador de operaciones y documentación','Coordinación del equipo y organización documental','Español · Inglés básico','6 años en coordinación y seguimiento de actividades',
  'Me enfoco en que el equipo encuentre la información que necesita y sepa quién puede resolver una duda. Coordino el relevo documental, organizo listas compartidas y procuro que las versiones vigentes estén claramente identificadas.',
  ['Coordinación de equipos','Organización documental','Planificación de tareas','Seguimiento de pendientes','Comunicación operativa'],
  'Trabajé primero en el apoyo documental de actividades y en la preparación de listas de consulta. Más adelante asumí la coordinación de entregas entre compañeros. Actualmente impulso una forma de trabajo con responsables definidos, referencias enlazadas e historial de cambios.',
  ['Mantener organizadas las listas y referencias del equipo.','Coordinar la revisión de documentos compartidos entre turnos.','Dar seguimiento a dudas y propuestas que necesitan un responsable.']),
 ('Elena Hoja Demo','Coordinadora de capacitación','Aprendizaje entre compañeros y mejora de contenidos','Español · Inglés intermedio','5 años en acompañamiento y capacitación interna',
  'Acompaño a los integrantes nuevos para que participen con confianza en la comunidad. Diseño prácticas breves, reviso materiales de aprendizaje y promuevo que cada persona pueda explicar lo que aprendió con sus propias palabras.',
  ['Diseño de prácticas formativas','Acompañamiento de nuevos integrantes','Revisión de materiales','Retroalimentación constructiva','Facilitación de talleres'],
  'Empecé apoyando la preparación de ejercicios y materiales internos. Después coordiné sesiones de lectura y revisión entre compañeros. Mi trabajo actual se centra en transformar preguntas frecuentes en actividades pequeñas y fáciles de continuar.',
  ['Preparar recorridos de aprendizaje para nuevos integrantes.','Coordinar segundas lecturas y revisiones de artículos.','Organizar materiales de consulta y actividades de capacitación.']),
 ('Pedro Guacamayo Demo','Facilitador de comunidad y convivencia','Comunidad, moderación y colaboración','Español · Inglés básico','5 años en facilitación y coordinación de comunidades',
  'Me gusta crear espacios donde todas las personas puedan aportar sin temor a equivocarse. Acompaño conversaciones del equipo, ayudo a ordenar propuestas y promuevo acuerdos que se apoyen en fuentes y en una comunicación respetuosa.',
  ['Facilitación de conversaciones','Mediación de desacuerdos','Moderación de foros','Escucha activa','Síntesis de propuestas','Retroalimentación constructiva'],
  'Comencé apoyando reuniones de intercambio entre guías y la organización de preguntas frecuentes. Posteriormente asumí el acompañamiento de debates y la revisión del tono de las comunicaciones. Actualmente colaboro con las áreas de capacitación y documentación para que las conversaciones terminen en aportes claros para la wiki.',
  ['Acompañar las conversaciones de los foros y orientar a nuevos participantes.','Ayudar a separar las diferencias de redacción de las dudas que requieren evidencia.','Resumir propuestas y dejar visibles los acuerdos y asuntos pendientes.','Promover el respeto y la participación equilibrada del equipo.']),
 ('Rosa Tambopata Demo','Guía de interpretación cultural','Patrimonio cultural y comunicación intercultural','Español · Inglés intermedio','5 años en interpretación cultural y elaboración de materiales',
  'Me interesa comunicar el territorio con respeto por sus habitantes y por la diversidad de sus conocimientos. Colaboro en la revisión de referencias culturales y en la preparación de preguntas para una coordinación cuidadosa con las comunidades.',
  ['Comunicación intercultural','Interpretación cultural','Revisión de fuentes institucionales','Redacción de materiales','Escucha y coordinación'],
  'Mi trabajo comenzó con la preparación de materiales de contexto para los guías. Después participé en la revisión de descripciones culturales y en ejercicios de comunicación intercultural. Actualmente apoyo al equipo para distinguir información pública, propuestas de consulta y condiciones que requieren coordinación.',
  ['Revisar cómo se presenta el contexto cultural del territorio.','Enlazar referencias institucionales y señalar sus límites.','Preparar preguntas para coordinar consultas sin dar por autorizada una visita.']),
 ('Diego Selva Demo','Responsable de documentación colaborativa','Gestión del conocimiento y documentación en la wiki','Español · Inglés básico','4 años en documentación y organización de conocimientos',
  'Transformo notas dispersas en contenidos que otro compañero pueda encontrar y continuar. Me gusta ordenar las fuentes, mejorar la estructura de los artículos y aprovechar el historial para que las revisiones tengan contexto.',
  ['Redacción colaborativa','Organización de artículos','Gestión de referencias','Control de versiones','Síntesis de información','Acompañamiento editorial'],
  'Empecé organizando notas y materiales de consulta del equipo. Después me encargué de relacionar documentos, conversaciones y artículos para reducir las copias aisladas. Actualmente acompaño la publicación de fichas y la revisión de sus versiones.',
  ['Organizar artículos mediante categorías y enlaces relacionados.','Ayudar a convertir conversaciones en propuestas documentadas.','Revisar referencias, estructura y trazabilidad de los cambios.']),
]
entries=[]
for name,role,specialty,languages,experience,bio,skills,history,responsibilities in members:
 old=next(p for p in community if p['title']=='Usuario:'+name)
 baseline=old['stages'][0]['text']+old['stages'][0].get('append','')
 case=next(p for p in community if p['key'].startswith('case-') and p['stages'][0]['author']==name)
 display=name.removesuffix(' Demo');initials=''.join(word[0] for word in display.split()[:2])
 text='<!-- gw-professional-profile -->\n<div class="gw-professional-heading"><span class="gw-professional-initials">'+initials+'</span><div><p class="gw-professional-kicker">EQUIPO AMAZONÍA EXPEDICIONES</p><h2>'+display+'</h2><p>'+role+'</p></div></div>\n\n<div class="gw-card-summary">'+bio+'</div>\n\n'
 text+="'''Cargo:''' "+role+"\n\n'''Especialidad:''' "+specialty+"\n\n'''Idiomas:''' "+languages+"\n\n'''Trayectoria:''' "+experience+"\n\n'''Base de trabajo:''' Puerto Maldonado, Madre de Dios\n\n"
 text+='== Habilidades ==\n'+'\n'.join('* '+skill for skill in skills)+'\n\n== Trayectoria profesional ==\n'+history+'\n\n== Responsabilidades en el equipo ==\n'+'\n'.join('* '+line for line in responsibilities)+'\n\n== Conocimiento que comparto ==\nMi especialidad se conecta con las preguntas del equipo y con materiales que puedan revisarse entre compañeros. Puedes leer [['+case['title']+']] para conocer un ejemplo de mi forma de documentar y conversar.\n\n== Participación en la comunidad ==\n* [[Discusión:Comunidad/Experiencias profesionales|Compartir experiencias y aprendizajes]].\n* [[Discusión:Comunidad/Capacitación|Proponer actividades de aprendizaje]].\n* [[:Especial:Contribuciones/'+name+'|Consultar mis contribuciones en MediaWiki]].\n\n<div class="gw-profile-disclaimer">Perfil de demostración académica: la biografía, trayectoria e idiomas son ficticios y pertenecen al caso empresarial Amazonía Expediciones S.A.C. Las contribuciones enlazadas corresponden al historial real de esta cuenta en la wiki.</div>\n\n<!-- gw-community:'+old['key']+':final -->\n'
 key='professional-'+old['key'].removeprefix('profile-')
 entries.append({'key':key,'title':'Usuario:'+name,'base_sha256':hashlib.sha256(baseline.rstrip().encode()).hexdigest(),'stages':[{'author':name,'text':text,'append':'\n<!-- gw-community:'+key+':final -->\n'}]})
(ROOT/'data/professional-profiles.json').write_text(json.dumps({'version':1,'scope':'Biografías laborales ficticias con una nota explícita y discreta; no modifica las contribuciones reales.','entries':entries},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Preparados ocho perfiles; no se publicó contenido.')
