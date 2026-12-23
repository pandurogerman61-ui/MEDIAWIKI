# Entrega local — GuíaWiki Amazonía

**Alcance confirmado por el usuario el 23 de diciembre de 2026:** entrega local completa para la evaluación del ingeniero. Cloud y funcionamiento con la laptop apagada quedan fuera de este alcance. La empresa y los perfiles de demostración son ficticios.

## Puesta en marcha

Ejecuta `main.py` con Run o `python main.py start`. Abre `http://localhost:8080/index.php?title=Especial:GuiaWiki`. Las cuentas se administran en MediaWiki; las credenciales locales están en archivos privados, nunca en este documento ni en GitHub.

## Criterios de aceptación

| Funcionalidad local | Resultado comprobado |
| --- | --- |
| Motor real y colaboración | MediaWiki, dos autores, edición, historial, comparación y restauración. |
| Foro | DiscussionTools oficial, preguntas/respuestas, firma, historial y conversión revisada a artículo. |
| Comunidad | Perfiles ficticios, especialidad/idiomas publicados y contribuciones nativas. |
| Roles y moderación | Comprobados en servidor; CSRF, bloqueo de lenguaje antes de guardar y administración restringida. |
| Biblioteca, destinos y naturaleza | Filtros y categorías; catálogo inicial documentado con dos referencias de destinos y cuatro fichas de especies. |
| Contenido bibliográfico | SERNANP, GBIF y Kew; nombre/familia verificados contra las fuentes, sin inventar observaciones de campo. |
| GuíaIA | Modelo local real, acceso contextual compacto, búsqueda y fragmentos verificables; propuestas de resumen, traducción, aprendizaje y redacción. |
| Editor | Estructuras iniciales, comparación de propuestas, vista previa y publicación nativa confirmada. |
| Archivos | PDF e imágenes admitidos; antivirus, extracción de PDF con texto, permisos y revocación en documentos privados. |
| Diseño | Citizen, identidad amazónica, fotografías locales optimizadas, pantallas móviles y controles sin superposición. |
| Persistencia | Datos y archivos en disco, respaldo previo, restauración aislada y persistencia Docker tras reinicio real. |
| Docker Compose | Construcción e instalación ejecutadas en 8084; cinco servicios saludables y prueba de reinstalación idempotente. |

Las comprobaciones de escritura se realizaron en la copia restaurada o Docker aislado. En la instalación principal se añadieron once páginas bibliográficas previsualizadas, sin sobrescribir artículos; la segunda importación creó cero páginas/revisiones. Se preservan los perfiles, documentos y aportes anteriores.

## Evidencias actuales

Verificación final del 23 de diciembre: 32 pruebas unitarias del backend correctas, catálogo de once páginas comprobado, recorridos visuales/asistente correctos y Docker con cinco servicios saludables durante su prueba. La medición final de carga pasó 18 muestras, máximo 1246 ms, y cuatro acciones, máximo 380 ms, con servicios preparados. La consulta real del último recorrido del asistente tardó 888 ms; ese valor no garantiza la latencia de cualquier generación.

El proyecto Docker de verificación se dejó detenido tras las pruebas para liberar recursos; sus volúmenes permanecen conservados. La instalación principal en 8080 sigue activa. El informe Docker documenta el estado saludable observado durante la ejecución, no afirma que los contenedores estén siempre encendidos.

- [Contenido publicado comprobado por API y parser nativo](evidencias/contenido-verificado.json).
- [Contenido previsualizado antes de publicar](evidencias/contenido-vista-previa.json).
- [Docker real, colaboración, IA y reinicio de persistencia](evidencias/docker-results.json).
- [Regresión de MediaWiki y documentos](evidencias/regresion-20261222.json).
- [Asistente y pantallas adaptables](evidencias/assistant-results.json).
- [Foro oficial](evidencias/foro-nativo.json) y [ciclo discusión a Wiki](evidencias/knowledge-cycle-results.json).
- [Carga de páginas](evidencias/performance-budget.json).

## Demostración sugerida

1. Buscar «Lago Sandoval» y abrir la referencia documentada, sus fuentes y su historial.
2. Con una cuenta autorizada, consultar GuíaIA y comprobar el fragmento literal y la revisión de origen.
3. Abrir una discusión, previsualizar y publicar. Responder desde otra cuenta; contrastar el historial.
4. Preparar una propuesta Wiki desde la conversación, revisarla y publicarla mediante el editor nativo.
5. Abrir una ficha taxonómica y las categorías Aves, Mamíferos o Plantas; mostrar referencias y edición colaborativa.
6. Mostrar un documento permitido y comprobar que una cuenta sin acceso no puede descargar un documento privado.

## Límites explícitos del producto

El catálogo es introductorio, no una enciclopedia exhaustiva. La bibliografía no confirma un avistamiento ni sustituye una identificación especializada. Tarifas, horarios, itinerarios y condiciones actuales deben contrastarse con la autoridad competente. El sistema no ofrece reservas ni certificaciones de capacitación.

PDF compatibles significa documentos con texto extraíble; OCR de escaneos no forma parte de esta entrega. La búsqueda ampliada y los consejos son reglas identificadas; no se presentan como embeddings. Las consultas locales seleccionan citas reales; las otras propuestas generadas requieren revisión humana. Los tiempos medidos no garantizan dos segundos durante arranque, concurrencia, generación ni en cualquier equipo.

Docker se verificó con el proveedor Ollama del equipo, mediante `host.docker.internal`. Para un modelo dentro de Linux existe `deploy/compose.ollama.yml`; esa variante no se declara probada por esta ejecución. GitHub almacena el código y no es el servidor de MediaWiki.
