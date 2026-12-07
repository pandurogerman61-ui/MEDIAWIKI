"""Genera contenido académico versionado. No publica ni modifica la base de datos."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEMO = "'''Demostración académica.''' Amazonía Expediciones S.A.C. y sus integrantes son ficticios. Este contenido muestra el funcionamiento de la plataforma y no constituye un procedimiento oficial.\n\n"
categories = ["Rutas turísticas", "Destinos amazónicos", "Flora", "Fauna", "Cultura local", "Atención al turista", "Buenas prácticas", "Equipamiento", "Capacitación", "Procedimientos empresariales", "Experiencias de los guías", "Preguntas frecuentes"]
users = [
    ("Ana Bosque Demo", "Interpretación ambiental", "guia"), ("Luis Río Demo", "Observación de aves", "guia"),
    ("María Sendero Demo", "Atención al visitante", "guia"), ("Carlos Collpa Demo", "Logística de recorridos", "coordinador"),
    ("Elena Hoja Demo", "Capacitación", "coordinador"), ("Pedro Guacamayo Demo", "Comunidad y convivencia", "moderador"),
    ("Rosa Tambopata Demo", "Patrimonio cultural", "guia"), ("Diego Selva Demo", "Documentación colaborativa", "guia"),
]
pages = []


def add(title, text, category=None):
    pages.append({"title": title, "text": ("" if title.startswith("MediaWiki:") else DEMO) + text + ("\n\n[[Categoría:" + category + "]]" if category else "")})


for category in categories:
    add("Categoría:" + category, "Aquí se reúnen aportes de demostración relacionados con " + category.lower() + ". Puedes consultar el historial de cada artículo y proponer mejoras desde su discusión.")
add("Categoría:Avisos", "Comunicados académicos de la comunidad. Las fechas corresponden a la creación real de las páginas; no anuncian actividades empresariales reales.")
add("Plantilla:Destino", "{| class=\"wikitable\"\n! Destino !! {{{nombre|Por documentar}}}\n|-\n! Descripción\n| {{{descripcion|Ficha de demostración.}}}\n|-\n! Fuentes\n| {{{fuentes|Añadir fuentes oficiales antes de usar para planificar una visita.}}}\n|}")
for title in ["Lago Sandoval", "Reserva Nacional Tambopata", "Collpas de guacamayos", "Río Madre de Dios", "Bosques amazónicos", "Senderos interpretativos"]:
    add(title, "{{Destino|nombre=" + title + "|descripcion=Ficha de ejemplo para organizar conocimientos de los guías.}}\n\n== Antes de completar esta ficha ==\nDocumenta la descripción y la ubicación con fuentes verificables. No añadas tarifas, horarios, coordenadas, restricciones o condiciones de acceso sin comprobarlas.\n\n== Aportes de la comunidad ==\nUtiliza la página de discusión para proponer información y conserva las referencias del aporte.\n\n== Consulta y verificación ==\n* [https://www.gob.pe/sernanp Servicio Nacional de Áreas Naturales Protegidas por el Estado]\n* [https://www.gob.pe/mincetur Ministerio de Comercio Exterior y Turismo]\n\nEstos enlaces orientan hacia instituciones; no acreditan datos específicos de esta ficha aún pendientes de documentación.\n\n[[Categoría:Destinos amazónicos]]", "Rutas turísticas")
articles = [
    ("Preparar una ficha de ruta", "Rutas turísticas", "Describe el propósito del recorrido y separa los datos comprobados de las experiencias personales. Añade referencias y fecha de consulta. Revisa la ficha con un coordinador antes de usarla en una actividad real."),
    ("Registrar observaciones de flora", "Flora", "Anota el nombre conocido y describe los rasgos observados. Si la identificación no está confirmada, indícalo. No inventes nombres científicos ni usos medicinales. Adjunta únicamente fotografías propias o autorizadas."),
    ("Compartir observaciones de fauna", "Fauna", "Distingue la observación directa de los comentarios de terceros. Evita publicar ubicaciones sensibles y añade fuentes al identificar especies. Las recomendaciones deben revisarse antes de aplicarse."),
    ("Aprender de la cultura local", "Cultura local", "Solicita autorización antes de publicar fotografías o relatos de personas. Atribuye el contenido a la fuente autorizada y evita presentar una experiencia individual como descripción de toda una comunidad."),
    ("Responder consultas de visitantes", "Atención al turista", "Lee la consulta completa, responde con información comprobada y enlaza el artículo pertinente. Si falta un dato, reconoce la limitación y solicita revisión del coordinador."),
    ("Comunicación respetuosa", "Buenas prácticas", "Comenta la idea y evita atacar a la persona. Formula preguntas concretas y usa la discusión para resolver diferencias. El filtro de lenguaje puede advertir o bloquear términos definidos; los moderadores revisan el contexto."),
    ("Lista colaborativa de equipamiento", "Equipamiento", "Registra el elemento, su función y la persona que revisó la lista. Esta es una plantilla académica; no contiene un inventario real ni una lista suficiente para realizar una expedición."),
    ("Primeros pasos en GuíaWiki", "Capacitación", "Inicia sesión, abre un artículo y revisa su historial. Utiliza la discusión para preguntar. Para practicar, crea un artículo cuyo título indique que es una prueba y revisa la previsualización antes de publicarlo."),
    ("Organizar los procedimientos", "Procedimientos empresariales", "Asigna a cada propuesta un responsable y registra sus fuentes. Marca las propuestas pendientes de revisión. La IA no aprueba procedimientos y un texto generado no adquiere carácter oficial por publicarse en la wiki."),
    ("Registrar una experiencia profesional", "Experiencias de los guías", "Explica qué aprendiste, cuándo ocurrió y qué parte es interpretación personal. Omite datos personales de visitantes. Relaciona el relato con una ruta sin añadir información operativa no comprobada."),
    ("Preguntas frecuentes de la comunidad", "Preguntas frecuentes", "Para editar necesitas iniciar sesión. El historial permite ver quién cambió una página. Los documentos se publican desde Subir archivo. El botón GuíaIA permite encontrar las herramientas disponibles sin abrir un chat."),
    ("Añadir referencias a un artículo", "Capacitación", "Copia la URL de una fuente verificable e indica qué afirmación respalda. Puedes escribir <nowiki><ref>Fuente consultada</ref></nowiki> y añadir <nowiki><references /></nowiki> al final. Revisa que el enlace funcione."),
    ("Revisar el historial de cambios", "Capacitación", "Abre la pestaña Historial. Selecciona dos revisiones para comparar sus diferencias. Una restauración genera una nueva revisión; no borra el historial anterior."),
    ("Publicar documentos autorizados", "Procedimientos empresariales", "Comprueba que tienes permiso para compartir el archivo. Se admiten PDF e imágenes de hasta 10 MB. Añade una descripción y una categoría. No subas documentos de identidad, contraseñas ni datos privados."),
    ("Dar la bienvenida a nuevos guías", "Capacitación", "Comparte el enlace al portal y explica cómo buscar, preguntar y revisar fuentes. Acompaña la primera edición y distingue los perfiles ficticios de esta demostración de los trabajadores reales."),
    ("Proponer mejoras a la comunidad", "Buenas prácticas", "Describe el problema, añade un ejemplo sin datos personales y propón un cambio concreto. Usa el foro de sugerencias y conserva la discusión para que otros integrantes puedan participar."),
    ("Organizar una discusión", "Procedimientos empresariales", "Elige un título específico, plantea una pregunta y enlaza los artículos relacionados. Firma las respuestas mediante la herramienta de MediaWiki. Un foro conserva temas y respuestas; no es mensajería instantánea."),
    ("Comprobar información turística", "Buenas prácticas", "Revisa las fuentes oficiales y registra la fecha de consulta. Evita copiar horarios, restricciones o tarifas de textos antiguos. Cuando no puedas verificar un dato, márcalo como pendiente."),
    ("Usar GuíaIA con criterio", "Capacitación", "La ayuda de uso, la búsqueda y el filtro de términos funcionan mediante reglas. Resumir, explicar, mejorar la redacción y traducir requieren un proveedor generativo real. Revisa sus respuestas y confirma cada cambio antes de publicar."),
]
for title, category, body in articles:
    add(title, "== Propuesta para la demostración ==\n" + body + "\n\n== Colaborar ==\nPropón mejoras en la discusión de este artículo y documenta las fuentes de cualquier dato real que incorpores.", category)
for name, specialty, group in users:
    add("Usuario:" + name, "== Perfil ficticio ==\n'''Especialidad declarada en la demostración:''' " + specialty + ".\n\n'''Idiomas de ejemplo:''' español.\n\nEste perfil fue creado exclusivamente para demostrar el directorio y las contribuciones. No describe a una persona real.\n\n[[:Especial:Contribuciones/" + name + "|Consultar contribuciones]]")
add("Ayuda:Publicar conocimientos", "== Crear o editar ==\n# Inicia sesión.\n# Usa GuíaIA y selecciona Crear un artículo, o abre un artículo y pulsa Editar.\n# Redacta, añade referencias y categorías.\n# Revisa la previsualización y el resumen de edición.\n# Confirma Guardar cambios.\n\n== Moderación ==\nLa advertencia local facilita corregir el borrador. El filtro del servidor impide guardar lenguaje prohibido incluso mediante la API. Puedes preparar un reemplazo por asteriscos, revisar y guardar después.\n\n== Herramientas generativas ==\nGuíaIA ofrece propuestas; no publica automáticamente. Si no hay proveedor configurado, informa del bloqueo.")
add("MediaWiki:Mainpage", "Especial:GuiaWiki")
add("MediaWiki:Group-guia", "Guías turísticos")
add("MediaWiki:Group-coordinador", "Coordinadores")
add("MediaWiki:Group-moderador", "Moderadores")
add("MediaWiki:Sidebar", "* GuíaWiki Amazonía\n** Especial:GuiaWiki|Inicio\n** Categoría:Rutas turísticas|Rutas y destinos\n** GuíaWiki:Foros|Foros\n** Especial:GuiaWiki/comunidad|Comunidad\n** Especial:GuiaWiki/documentos|Documentos\n** Especial:GuiaWiki/ayuda|GuíaIA · herramientas\n* TOOLBOX")
topics = ["Consultas generales", "Rutas y destinos", "Experiencias profesionales", "Flora y fauna", "Equipamiento turístico", "Atención a visitantes", "Capacitación", "Sugerencias para la empresa", "Avisos de la comunidad", "Referencias para nuevas fichas", "Organización de documentos", "Mejorar un artículo", "Primer aporte a la wiki", "Preguntas sobre el historial", "Convivencia y moderación"]
forum = "== Conversaciones ==\nEstas son páginas de discusión de MediaWiki organizadas por tema. Usa Añadir tema o Responder para participar; las fechas y los autores de nuevas intervenciones los registra el sistema.\n\n"
for index, topic in enumerate(topics):
    title = "Discusión:Comunidad/" + topic
    add(title, "== Pregunta de demostración ==\n¿Cómo podemos compartir conocimientos sobre " + topic.lower() + " de forma clara y verificable?\n\nEsta pregunta y las respuestas siguientes son ejemplos ficticios publicados por el script de inicialización. No representan una conversación real.\n\n: Propuesta de ejemplo: enlazar el artículo relacionado y revisar juntos sus fuentes.\n:: Respuesta de ejemplo: podemos anotar lo que falta verificar antes de proponer una actualización.\n\n[[Categoría:Foros]]")
    forum += "* [[" + title + "|" + topic + "]]\n"
add("GuíaWiki:Foros", forum)
add("Categoría:Foros", "Discusiones académicas de la comunidad. No son un servicio de mensajería instantánea.")
add("GuíaWiki:Acerca de", "GuíaWiki Amazonía es un proyecto académico construido sobre MediaWiki. La empresa, los perfiles y los procedimientos iniciales son ficticios. MediaWiki es software existente; la extensión GuiaWiki incorpora la personalización y las herramientas contextuales.")
add("GuíaWiki:Política de privacidad", "Esta instalación es una demostración local. MediaWiki conserva usuarios, revisiones, contribuciones y registros necesarios para la colaboración. No publiques información personal sensible. Las claves de servicios se conservan en el servidor. El backend de GuíaIA no guarda conversaciones. El envío a proveedores externos está deshabilitado inicialmente y requiere habilitación del responsable de la instalación.")
add("GuíaWiki:Limitación general de responsabilidad", "El contenido inicial es académico y no describe condiciones actuales de acceso, tarifas, protocolos médicos o procedimientos oficiales. Comprueba las fuentes oficiales antes de utilizar información para actividades reales. Revisa todas las propuestas generadas por IA.")
for title, text in [
    ("Bienvenida a la comunidad", "Explora el portal, consulta un artículo y revisa el historial para conocer cómo se conserva el conocimiento."),
    ("Práctica de edición colaborativa", "Actividad de demostración sin fecha de convocatoria: dos integrantes pueden proponer cambios y comparar revisiones."),
    ("Materiales para comenzar", "Consulta [[Primeros pasos en GuíaWiki]] y [[Ayuda:Publicar conocimientos]]."),
    ("Revisión de referencias", "Las fichas de destinos iniciales son ejemplos pendientes de documentación, sin horarios ni tarifas oficiales."),
    ("Convivencia en los foros", "Publica con respeto, revisa el tono del borrador y consulta al moderador ante un desacuerdo."),
]:
    add("GuíaWiki:" + title, text, "Avisos")
(ROOT / "data/demo.json").write_text(json.dumps({"users": [{"name": n, "specialty": s, "group": g} for n, s, g in users], "pages": pages}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Contenido generado: {len(pages)} páginas; 25 artículos, 15 discusiones y 8 perfiles ficticios.")

# PDF original de una página, sin dependencias externas ni contenido de terceros.
documents = ROOT / "data/documentos"
documents.mkdir(exist_ok=True)
lines = ["GUIAWIKI AMAZONIA", "Guia de demostracion para nuevos integrantes", "", "Empresa ficticia: Amazonia Expediciones S.A.C.", "Uso exclusivamente academico. No es un procedimiento oficial.", "", "1. Inicia sesion en MediaWiki y busca un tema de interes.", "2. Revisa las fuentes y el historial antes de proponer cambios.", "3. Usa la discusion para preguntar y compartir experiencias.", "4. Redacta con respeto y revisa la previsualizacion.", "5. Confirma la publicacion para crear una nueva revision.", "", "GuiaIA ofrece ayuda contextual y busqueda en la plataforma.", "Las herramientas generativas requieren un proveedor configurado.", "No compartas datos personales ni documentos no autorizados."]
stream = "BT /F1 13 Tf 48 790 Td 19 TL\n" + "\n".join("(" + line.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)") + ") Tj T*" for line in lines) + "\nET\n"
objects = [b"<< /Type /Catalog /Pages 2 0 R >>", b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>", b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>", b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", b"<< /Length " + str(len(stream.encode())).encode() + b" >>\nstream\n" + stream.encode() + b"endstream"]
pdf = bytearray(b"%PDF-1.4\n")
offsets = [0]
for index, obj in enumerate(objects,1):
    offsets.append(len(pdf))
    pdf += f"{index} 0 obj\n".encode() + obj + b"\nendobj\n"
start = len(pdf)
pdf += f"xref\n0 {len(objects)+1}\n0000000000 65535 f \n".encode()
pdf += b"".join(f"{offset:010d} 00000 n \n".encode() for offset in offsets[1:])
pdf += f"trailer\n<< /Size {len(objects)+1} /Root 1 0 R >>\nstartxref\n{start}\n%%EOF\n".encode()
(documents / "Guia-de-bienvenida-demo.pdf").write_bytes(pdf)

