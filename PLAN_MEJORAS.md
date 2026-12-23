# Plan de mejoras — GuíaWiki Amazonía

## Cierre del alcance local — 23 de diciembre de 2026

El usuario confirmó «Entrega local completa, como pidió el ingeniero». Cloud deja de ser un requisito de esta entrega. Se incorporaron once páginas bibliográficas sin sobrescribir datos, con taxonomía consultada en GBIF, botánica de Kew y destinos respaldados por SERNANP. La importación se previsualizó por API y se comprobó idempotencia.

Docker Desktop pudo iniciarse: se construyeron las imágenes, se detectaron/corrigieron problemas del instalador y la salud del trabajador, se instaló una base nueva en el proyecto aislado `guiawiki-verificacion` (8084) y se verificaron autenticación, colaboración, permisos, IA real y persistencia tras reinicio. Los cinco servicios alcanzaron estado saludable. Repetir la instalación conservó usuarios, páginas, revisiones y archivos. Resultado y límites: [ENTREGA_LOCAL.md](docs/ENTREGA_LOCAL.md).

## Revisión del 22 de diciembre de 2026

Aplicación del documento «Diseño visual / Rediseño profesional y desarrollo integral». Esta revisión cambia la composición visual y la consulta de GuíaIA; los resultados anteriores conservan su fecha.

| Componente | Decisión | Cambio |
| --- | --- | --- |
| MediaWiki, Citizen, VisualEditor, DiscussionTools, Echo, Cite | Conservar | Núcleo sin modificaciones; editores y permisos nativos. |
| Columna permanente de GuíaIA y conversación duplicada | Reemplazar/eliminar | Botón compacto, panel a petición, saludo una vez por sesión, consejos breves y pausables. |
| Portada con dos introducciones | Reemplazar | Composición editorial única, búsqueda prioritaria y datos reales. |
| Navegación, biblioteca y naturaleza | Mejorar | Rutas de destinos/capacitación, filtros y estructuras de fichas nuevas. |
| Capacitación | Desarrollar | Materiales publicados y práctica con herramientas por artículo. |
| IA local | Corregir | Una cita válida acompañaba afirmaciones inventadas. Consultas locales ahora muestran sólo un fragmento literal verificado seleccionado por el modelo; aviso por reglas si la ficha está incompleta. |
| Resumen, traducción y redacción | Conservar | Propuestas identificadas para revisión humana; sin publicación automática. |
| Documentos y fotografías | Mejorar | Metadatos públicos filtrables; permisos administrativos; fotografías WebP con créditos. |
| Datos e informe académico | Conservar | Ninguna reinicialización; el DOCX pendiente no forma parte de los cambios de software. |
| Cloud, mapas, OCR y embeddings | No simular | Sin servidor ni geodatos verificados; no se añaden servicios para aparentar cobertura. |

Respaldo previo: `backups/20261222-173256-524133`. Escrituras de regresión sólo en la copia restaurada en 8083. Clasificación y evidencias: [REDISENO_20261222.md](docs/REDISENO_20261222.md). No se acredita «100 %» mientras existan requisitos bloqueados o no comprobados.

Validación final del 23 de diciembre: 18 muestras de carga bajo dos segundos (máximo 1561 ms); foro nativo y herramientas de IA/PDF comprobadas. La revisión automática bloqueó temporalmente una ejecución por límite de uso; el usuario indicó continuar y la comprobación pendiente pudo completarse. No se contrató ningún servicio.

Fecha: 15 de diciembre de 2026. Especificación: archivo aportado por el usuario «REDISEÑO Y MEJORA INTEGRAL». El producto es una plataforma de conocimiento basada en MediaWiki; turismo es su contexto académico, no un sistema de reservas.

## Punto de restauración e inspección

Estado inicial: commit `5808e0a`, etiqueta local `respaldo-pre-mejoras-20261215`. Se solicita un respaldo consistente mediante `scripts/backup.py create` antes de modificar programas o datos. El respaldo contiene información privada y queda fuera de Git. Su resultado se registra en PROGRESS.md.

Se inspeccionan los archivos versionados, las clases de la extensión, los módulos ResourceLoader, las plantillas, configuración, backend, instaladores y pruebas. Las evidencias previas son registros históricos: no se presentan como pruebas nuevas. Los ejecutables y almacenes ignorados se comprueban como instalación, sin publicar secretos ni modificar el núcleo.

## Clasificación inicial

| Componente | Decisión | Trabajo |
| --- | --- | --- |
| MediaWiki 1.43, MariaDB, revisiones, categorías, Cite, VisualEditor | Conservar | Comprobar versiones y controles nativos; mantener datos. |
| DiscussionTools, Echo, directorio de foros | Conservar y mejorar | Similares antes de crear temas; resumen y conversión en propuesta de artículo. |
| WikiForum | No instalar en paralelo | Compatible según su documentación, pero duplicaría tablas y flujos de un foro nativo existente. |
| Citizen, Mustache y estilos propios | Mejorar | Priorizar búsqueda y actividad sobre el banner, aplicar paleta solicitada y conservar adaptación. |
| Búsqueda nativa y recuperación de fuentes | Mejorar | Consultas naturales por términos, títulos y contenido; metadatos de revisión; no afirmar embeddings inexistentes. |
| GuíaIA y backend Ollama local | Conservar y ampliar | Traducción de artículos, preguntas de aprendizaje, organización y síntesis de discusión; fuentes verificadas. |
| Editor asistido | Mejorar | Sugerencia editable, comparación, confirmación, categorías y duplicados; no guardar automáticamente. |
| Comunidad y perfiles | Mejorar | Espacio de trabajo con seguimiento nativo e intereses voluntarios y desactivables. |
| Biblioteca documental y ACL | Conservar y ampliar | Mantener antivirus y extracción; consultas fundamentadas en PDF con confirmación para privados. |
| Administración | Mejorar | Indicadores y necesidades de revisión calculados; métricas agregadas sin textos de consultas ni evaluación laboral. |
| Componentes de venta/reservas | No existen | No añadirlos ni borrar componentes útiles por una suposición. |
| Historial y datos actuales | Conservar | Nada de reinicialización, ediciones masivas ni sustitución de artículos del usuario por semillas. |
| Docker, Caddy, backup y despliegue | Conservar | Validar archivos; ejecución cloud bloqueada sin servidor y acceso. No contratar recursos. |

## Secuencia de implementación

1. Respaldo, inventario y comprobación de servicios, motor, permisos y extensiones.
2. Servicio reutilizable de recuperación y recomendaciones con controles de lectura, identificación de página/revisión/fecha/categorías y búsqueda nativa como alternativa sin IA.
3. Sugerencias de temas similares y categorías antes de abrir el editor. Comparación de borradores y acciones contextuales en artículos y discusiones.
4. Ciclo discusión → propuesta identificada como IA → revisión y edición humana → editor nativo → publicación confirmada con CSRF e historial. Conservar enlace permanente y atribución de la discusión de origen.
5. Espacio de trabajo, recomendaciones voluntarias, capacitación, mejoras documentales y administración basada en datos comprobables.
6. Portal editorial y búsqueda destacada, sin rehacer Wiki o foro ni ocultar funciones nativas.
7. Al menos veinte consultas de evaluación: referencia esperada, búsqueda tradicional y ampliada, relevancia, fuentes, límites, tiempos reales y errores. Pruebas de interfaz, permisos, degradación y persistencia. Escrituras de prueba exclusivamente en una copia restaurada.
8. Actualizar este plan con resultados, README, PROGRESS y capturas; registrar lo que no pueda verificarse.

## Límites y decisiones

- Presupuesto cero: conservar el proveedor local real; Gemini/OpenAI son opcionales y permanecen deshabilitados. No enviar contenido externo por el texto genérico de la especificación.
- La recuperación empieza en las API y servicios de MediaWiki. Clasificación, similitud léxica y recomendaciones se identifican como reglas; los embeddings sólo se incorporarían tras demostrar su utilidad.
- No hay servidor independiente disponible. Preparar Linux/HTTPS no equivale a desplegar ni permite afirmar acceso con la laptop apagada. El nuevo requisito cloud queda bloqueado hasta disponer de un recurso gratuito autorizado y credenciales de acceso.
- El objetivo de dos segundos se vuelve a medir en esta laptop, con servicios y modelo preparados; arranque, entradas extensas y concurrencia no tienen una garantía universal.
- La calidad del corpus actual y del modelo pequeño se evalúa, no se presume. Si no hay contenido suficiente, se debe comunicar.

## Resultados

Revisión del 15 de diciembre de 2026:

| Alcance | Resultado y evidencia en docs/evidencias |
| --- | --- |
| Protección de datos | Respaldo completo y restauración independiente: restore-results.json. Escrituras de ensayo sólo en 8083. |
| Colaboración | Verificado: dos autores, historial, comparación, restauración, similitud previa, propuesta desde discusión, revisión humana y publicación nativa: knowledge-cycle-results.json. |
| Foro nativo | DiscussionTools, respuesta firmada y dos autores: foro-nativo.json. Sin foro paralelo. |
| Recuperación | API por título/texto, expansión léxica, alternativa ortográfica y fuentes con revisión. No usa embeddings. |
| Generación | Ollama local real: consulta, síntesis, organización, preguntas, traducción y consulta de PDF: knowledge-tools-results.json. |
| Evaluación | Veinte casos técnicos superados: knowledge-evaluation.json. Intentos previos fallidos conservados. No equivale a evaluación humana de exactitud o productividad. |
| Personalización | Preferencias voluntarias por API nativa con CSRF y recomendaciones por categorías; verificadas con recarga y desactivación. |
| Administración | Indicadores reales y métricas agregadas del proceso; acceso denegado al guía. Sugerencias heurísticas, no juicios de desempeño. |
| Diseño | Citizen y Mustache, búsqueda destacada, propuestas editables. Carga sin destellos de contenido sin estilos y adaptación verificadas. |
| Corpus | Parcial: contenido académico ficticio y algunas fichas incompletas; requiere documentación turística validada. |
| Documentos | Parcial: operaciones sobre el documento seleccionado, sin OCR ni índice global del contenido binario de PDF privados. |
| Cloud/HTTPS | Bloqueado: no hay servidor independiente ni acceso. Sin contratación ni publicación cloud. |
| Docker | Configuración conservada; ejecución no verificada en esta revisión porque el motor no está disponible. |

La primera medición tras modificar recursos excedió dos segundos en portada e historial: performance-mejoras-first.json. La repetición después del calentamiento normal está en performance-budget.json. No hay garantía universal de latencia durante arranque, concurrencia o en otro equipo.

Se priorizan [DiscussionTools](https://www.mediawiki.org/wiki/Extension:DiscussionTools) y [API Search](https://www.mediawiki.org/wiki/API:Search/en). Se revisó [WikiForum](https://www.mediawiki.org/wiki/Extension:WikiForum), pero instalarlo duplicaría el foro probado.
