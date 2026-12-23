# Consulta bibliográfica para trabajadores

En la búsqueda de la portada o en GuíaIA puedes escribir **«¿Qué es el pájaro aguja?»**, **«ave aguja»**, **«otorongo»**, **«lobo de río»**, **«aguaje»**, **«Lago Sandoval»**, **«reserva Tambopata»** o **«comunidades nativas»**.

La colección inicial contiene ocho fichas revisadas: pato aguja, Ara macao, jaguar, lobo de río, aguaje, lago Sandoval, Reserva Nacional Tambopata y pueblo Ese Eja. Siete fichas muestran fotografía; la ficha cultural no utiliza una imagen genérica para representar a una comunidad. Seis fotografías únicas se almacenan en el repositorio nativo de MediaWiki y conservan sus créditos y licencias. La de Sandoval ilustra también esa zona dentro de la reserva.

Cada ficha muestra información básica, enlaces al artículo y su historial, fecha de revisión y fuentes. **Contrastar en la fuente** abre voluntariamente una pestaña externa. El directorio permite continuar en SERNANP, Ministerio de Cultura, Universidad Nacional de Trujillo, GBIF y Kew. Los perfiles de Anhinga enlazan además al National Park Service; se identifica como organismo estadounidense, sin presentarlo como acreditación peruana de presencia.

“Ave aguja” no identifica inequívocamente una especie: se ofrece Anhinga anhinga, llamada pato aguja en la fuente universitaria, como posible coincidencia. La fotografía de esa ficha fue tomada en Florida. Otras fotos proceden de distintos países; no demuestran avistamientos en una excursión. Para un ejemplar real se debe contrastar la identificación y la evidencia de campo. Los nombres comunes pueden variar.

La BDPI documenta pueblos indígenas; no equivale a una oferta de tours. Una visita requiere coordinación y autorización de la comunidad correspondiente. La wiki no inventa disponibilidad, precios, horarios ni permisos de ingreso.

## Búsqueda y generación

La ficha ilustrada y las coincidencias por nombres comunes son **búsqueda determinista**, disponibles sin sesión y sin ejecutar IA. No se presentan como respuestas generadas. Con sesión, GuíaIA puede consultar el contenido autorizado mediante el backend y Ollama: actualmente selecciona un fragmento literal verificado y cita el artículo. La búsqueda puede mostrar la ficha mientras el modelo termina; una falla del modelo no convierte esa ficha en una respuesta de IA.

No se consulta toda Internet ni se envían automáticamente las preguntas a los portales enlazados. No hay claves de un proveedor externo en esta función ni un servicio de imágenes contratado. El tiempo de generación del modelo se mide por separado de la carga de la página.

## Añadir y mantener conocimiento

1. Un colaborador redacta un artículo en MediaWiki con fuente, fecha, categorías y límites. Previsualiza y confirma la publicación mediante el editor nativo.
2. El responsable revisa la taxonomía, las afirmaciones y la pertinencia regional. Una página puede existir sin una ficha ilustrada especial y seguirá participando en la búsqueda nativa.
3. Para una nueva ficha revisada, el mantenedor añade sus nombres/alias, datos básicos y fuentes al registro privado `data/field-guide.json`. La revisión bibliográfica debe coincidir con el contenido publicado: su huella SHA-256 se calcula sobre el texto UTF-8 sin espacios finales. La imagen se importa como Archivo de MediaWiki con sus propios créditos y licencia; el registro conserva la huella SHA-1 del JPEG.
4. Si se edita el artículo, se oculta la ficha resumida hasta revisar y actualizar la huella y los datos. El artículo vigente sigue disponible; no se altera su historial. Si cambia o deja de estar autorizado el archivo, se omite la foto. Los permisos del artículo se comprueban antes de entregar cualquier dato de la ficha.
5. Actualizar también los paquetes de páginas/imágenes de instalación para que una instalación nueva sea reproducible. La semilla conserva las páginas y archivos ya existentes. `scripts/prepare-field-guide.py` es una herramienta de preparación con descargas explícitas: no es un actualizador diario y nunca publica; no ejecutarla sin revisar las nuevas versiones y licencias.

Las fuentes externas aceptadas se limitan a hosts HTTPS definidos en servidor y navegador. Al incorporar otra institución debe revisarse su dominio y su naturaleza: oficial, universidad o infraestructura científica. Una foto libre de Commons se acredita como ilustración; Commons no certifica los hechos biológicos.

## Verificación

`tests/field_guide_browser.cjs` comprueba las ocho búsquedas, las imágenes, los enlaces, seis tamaños de pantalla, el directorio sin coincidencias y una consulta real con Ollama. `tests/field_guide_permissions.php` utiliza MediaWiki real con denegaciones de lectura sólo en memoria del proceso de pruebas: no cambia los permisos persistentes ni publica revisiones. Comprueba además la invalidación por cambio de contenido y el rechazo de URLs no permitidas.

No es un catálogo exhaustivo de la biodiversidad de Madre de Dios ni una certificación profesional de identificación. Su cobertura crece mediante artículos y referencias revisadas de la comunidad.
