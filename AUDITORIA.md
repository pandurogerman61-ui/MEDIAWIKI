# Auditoría técnica y funcional — GuíaWiki Amazonía

**Demostración ampliada, 23 de diciembre:** 40 páginas enriquecidas o creadas, ocho experiencias con revisión de otro autor, quince conversaciones y 45 intervenciones firmadas e indexadas, ocho perfiles ficticios ampliados y tres fotografías libres adicionales. La portada y cuatro módulos muestran contenido e imágenes autorizados; la ficción se identifica también en las fuentes de GuíaIA. Verificados autores, comparación real, consulta con Ollama, adaptación y carga local; sin reemplazar ediciones ajenas. [Guía](docs/DEMOSTRACION_PRACTICA.md), [resultados](docs/evidencias/community-demo-results.json), [semilla aislada e idempotencia](docs/evidencias/community-seed-results.json).

**Ampliación del 23 de diciembre:** la consulta para trabajadores incorpora ocho fichas bibliográficas revisadas, siete ilustradas con seis JPEG nativos acreditados, alias por nombres comunes y enlaces HTTPS institucionales. Verificación real en búsqueda y GuíaIA, seis tamaños, modelo Ollama, permisos de lectura e invalidación de fichas/imágenes desactualizadas. El directorio no representa una búsqueda automática en Internet ni cobertura exhaustiva. [Alcance y mantenimiento](docs/GUIA_CONSULTA_TRABAJADORES.md), [prueba de navegador](docs/evidencias/field-guide-results.json), [permisos y vigencia](docs/evidencias/field-guide-permissions.json). No se reinicializó ni sustituyó contenido existente; las tres páginas nuevas y las seis imágenes conservan historial nativo.

**Estado vigente, 23 de diciembre:** el usuario confirmó alcance exclusivamente local. [Entrega y evidencias](docs/ENTREGA_LOCAL.md). El bloqueo anterior de Docker se resolvió: construcción, instalación, roles, colaboración, IA y persistencia tras reinicio comprobados en el proyecto aislado 8084. Se añadió contenido bibliográfico con referencias de SERNANP, GBIF y Kew sin sustituir artículos existentes. Cloud queda fuera del alcance acordado; las observaciones históricas posteriores conservan sus fechas.

Revisión del 22–23 de diciembre de 2026: [matriz actual de 27 requisitos](docs/REDISENO_20261222.md). Incluye rediseño, destinos y capacitación, GuíaIA a petición y corrección de afirmaciones inventadas mediante respuesta literal verificada. Las evidencias históricas siguientes no equivalen a una ejecución nueva. Docker valida su configuración, pero no dispone de motor activo; cloud continúa bloqueado. El corpus turístico y científico conserva fichas incompletas identificadas como tales.

Actualización del 15 de diciembre de 2026: se aplicaron mejoras de colaboración y conocimiento con resultados verificables en [PLAN_MEJORAS.md](PLAN_MEJORAS.md) y [PROGRESS.md](PROGRESS.md). Incluyen publicación nativa desde una propuesta revisada, preferencias voluntarias, fuentes por revisión y veinte consultas técnicas con Ollama. El dictamen histórico siguiente conserva su fecha; cloud sigue bloqueado y la ejecución Docker no se acredita en esta revisión. No se afirma cobertura total ni exactitud universal de la IA.

**Fecha:** 12 de diciembre de 2026, America/Lima. **Base revisada:** commit `66f6c93`, más las correcciones de esta auditoría. **Presupuesto autorizado:** cero.

## Dictamen

**La versión local está lista para presentar y demostrar las funciones comprobadas.** El usuario aclaró que el docente considera suficiente la ejecución local. La entrega académica se centra en Wikis, Foros y Comunidades utilizando MediaWiki real, aplicado a la empresa ficticia de turismo amazónico. No exige un servidor cloud ni disponibilidad con la laptop apagada.

La matriz conserva la evaluación técnica del listado original: **17 requisitos verificados localmente, dos parciales y uno bloqueado para el alcance remoto anterior**. Ese recuento no representa un porcentaje de cumplimiento de la entrega local. La creación y edición colaborativa, el historial, los foros nativos, la comunidad, los permisos, los documentos, la IA local y el respaldo y recuperación locales tienen evidencias de funcionamiento. Docker, la publicación cloud y la operación de copias externas quedan como ampliaciones futuras y no bloquean la presentación local aceptada.

No se afirma una aprobación académica ni ausencia absoluta de fallos. Los límites de las pruebas y el carácter ficticio de los datos se conservan en este informe.

## Alcance y método

- Se inventariaron los archivos versionables, sus tamaños y SHA256, y se analizaron fuentes, configuración, manifiestos, recursos, instaladores, pruebas y documentación. El [inventario](docs/evidencias/auditoria-2026-12-12/inventario.json) conserva el detalle y los resultados de sintaxis.
- Se recorrió también el árbol local, incluidos dependencias, instalación, respaldos y Git, sin publicar contenidos privados. Los binarios y el código de terceros se identificaron por versiones y manifiestos; no se afirma una revisión manual de cada línea de las decenas de miles de archivos de terceros.
- Se ejecutaron los servicios y pruebas reales. Las escrituras de integración, documentos y foros se realizaron en copias restauradas en bases y carpetas nuevas, mediante el puerto loopback 8083. La instalación original permanece en 8080.
- Se conservaron respaldos previos y las instalaciones de ensayo. Las pruebas no borraron ni restauraron sobre la base del usuario. Los registros publicados se depuraron de los valores secretos conocidos.
- Los contratos con transportes simulados se distinguen de las llamadas reales a Ollama. No se realizaron llamadas reales a Gemini ni se habilitaron proveedores externos.

Esta revisión no certifica ausencia universal de vulnerabilidades, resistencia a toda inyección de instrucciones, capacidad para muchos usuarios simultáneos ni disponibilidad continua. No se ejecutó una prueba de carga, una auditoría exhaustiva de dependencias por CVE o un ensayo de recuperación de producción en la nube.

## Motor y compatibilidad observados

La [consulta de ejecución](docs/evidencias/auditoria-2026-12-12/runtime.json) confirmó:

| Componente | Resultado observado |
| --- | --- |
| Motor | MediaWiki 1.43.13, declarado por su API nativa y ejecutando artículos, revisiones, usuarios y archivos reales |
| PHP | 8.3.37; módulos necesarios presentes, incluidos intl, mbstring, mysqli, XML, DOM, fileinfo y GD |
| Base de datos | MariaDB 11.4.14; tablas nativas de MediaWiki y tabla propia de documentos privados |
| Skin | Citizen 3.25.2 predeterminado; Vector disponible como alternativa |
| Extensiones cargadas | Cite, ParserFunctions, VisualEditor, Linter, DiscussionTools, Echo y GuiaWiki |
| Servicio de IA | Backend privado con Ollama y Qwen2.5 1.5B; cinco operaciones reales y conversación con seguimiento verificadas |
| Antivirus | ClamAV accesible, con pruebas reales de aceptación y rechazo |
| Trabajos nativos | Cola original observada sin trabajos pendientes al consultar; procesamiento local habilitado y servicio jobs en Compose |

La configuración satisface los mínimos de PHP y MariaDB de la [rama MediaWiki 1.43](https://www.mediawiki.org/wiki/Release_notes/1.43). El manifiesto instalado de Citizen exige MediaWiki 1.43 o posterior. DiscussionTools utiliza las dependencias VisualEditor y Linter que documenta su [página oficial](https://www.mediawiki.org/wiki/Extension:DiscussionTools), ambas cargadas en esta instalación.

No se modificó el código interno del motor. Las correcciones se realizaron en configuración, scripts, pruebas y la extensión propia mediante hooks y APIs.

## Matriz de los 20 requisitos del alcance original

La expresión «implementado y verificado» se refiere a las comprobaciones ejecutadas y al alcance indicado; no convierte una prueba local en una prueba cloud. Las clasificaciones de los puntos 3, 18 y 19 incluyen objetivos de despliegue y operación externos que ya no condicionan la entrega académica local.

| N.º | Requisito | Clasificación | Evidencia y alcance |
| --- | --- | --- | --- |
| 1 | MediaWiki auténtico como motor principal | **Implementado y verificado** | [Versiones y tablas](docs/evidencias/auditoria-2026-12-12/runtime.json), escrituras, consultas, historial y restauración por API nativa. |
| 2 | Compatibilidad PHP, MariaDB, skins y extensiones | **Implementado y verificado** | Versiones y módulos cargados; interfaz Citizen, VisualEditor/Parsoid y DiscussionTools funcionando. La ejecución de imágenes Docker se distingue en el requisito 3. |
| 3 | Reproducción con Docker Compose | **Implementado parcialmente** | [Tres configuraciones válidas](docs/evidencias/auditoria-2026-12-12/compose.json) y [seis manifiestos de imágenes verificados](docs/evidencias/auditoria-2026-12-12/docker-images.json). Construcción y arranque no ejecutados: el motor Linux no responde y el entorno no expone las capacidades de virtualización necesarias. |
| 4 | Persistencia de base y archivos | **Implementado y verificado** | [Reinicio real](docs/evidencias/auditoria-2026-12-12/persistence-results.json): mismos contadores, revisión y SHA256 del PDF. Volúmenes declarados para DB, archivos, documentos privados y modelos; su ejecución en Docker queda dentro del requisito 3. |
| 5 | Creación y edición colaborativa | **Implementado y verificado** | [Integración](docs/evidencias/auditoria-2026-12-12/integration.txt): publicaciones y contribuciones de dos autores en un mismo artículo de ensayo, con identidad y token nativos. |
| 6 | Historial, comparación y restauración | **Implementado y verificado** | Revisiones con autores, comparación con `action=compare` y restauración nativa creando una nueva revisión, sin borrar el historial. |
| 7 | Foros reales | **Implementado y verificado** | [DiscussionTools en navegador](docs/evidencias/auditoria-2026-12-12/foro-nativo.json): tema con vista previa, respuesta desde el editor oficial por otro usuario, llamada nativa `discussiontoolsedit`, historial y aparición en el directorio. |
| 8 | Comunidad, perfiles y contribuciones | **Implementado y verificado** | [Plantillas y datos](docs/evidencias/auditoria-2026-12-12/design-results.json), perfiles públicos, filtros y contribuciones nativas. Los perfiles ficticios están identificados; no se consultan correos privados. |
| 9 | Autenticación, roles y permisos en servidor | **Implementado y verificado** | [Permisos nativos de cuatro roles](docs/evidencias/auditoria-2026-12-12/roles.json), rechazo anónimo, acceso administrativo restringido, permisos de avisos y CSRF. Registro público cerrado por defecto; creación de cuentas reservada al administrador. |
| 10 | Biblioteca de documentos y archivos | **Implementado y verificado** | [Siete pruebas reales](docs/evidencias/auditoria-2026-12-12/documents.txt): carga, descarga, MIME, antivirus, extracción, acceso por grupos y revocación. [Formulario en navegador](docs/evidencias/auditoria-2026-12-12/documents-browser-results.json). |
| 11 | Diseño profesional con Citizen | **Implementado y verificado** | Citizen real, nueve plantillas Mustache, componentes Tabler acotados y datos nativos. [Trece comprobaciones de diseño](docs/evidencias/auditoria-2026-12-12/design-results.json). |
| 12 | IA real con backend seguro | **Implementado y verificado** | [Cinco operaciones con Ollama](docs/evidencias/auditoria-2026-12-12/local-ai-results.json), [conversación contextual](docs/evidencias/auditoria-2026-12-12/assistant-results.json), autenticación del backend, límites, permisos y servicio no publicado por Docker. |
| 13 | Recuperación de conocimientos con API de MediaWiki | **Implementado y verificado** | Búsqueda real, lectura de revisiones autorizadas y recuperación por pregunta natural; los títulos del seguimiento se vuelven a leer en servidor con los permisos actuales. |
| 14 | Respuestas con fuentes verificables | **Implementado y verificado** | Enlaces construidos por MediaWiki, fragmentos contrastados en `answer` y `consult`, y rechazo de identificadores inexistentes en todas las herramientas de conocimiento. Esto verifica procedencia y referencias, no la exactitud semántica de todas las afirmaciones generadas. |
| 15 | Credenciales y claves protegidas | **Implementado y verificado** | [Escaneo del historial](docs/evidencias/auditoria-2026-12-12/secretos.json): 362 blobs y 14 valores secretos conocidos, sin coincidencias; archivos protegidos fuera de Git. HTML público sin esos secretos. El despliegue genera claves nuevas, sin reutilizar las locales. |
| 16 | Adaptación móvil | **Implementado y verificado** | [42 estados de pantalla y ampliación](docs/evidencias/auditoria-2026-12-12/responsive-results.json), conversación y documentos a 390 px. Son pruebas de navegador y emulación de área disponible, no pruebas físicas de todos los teléfonos o navegadores. |
| 17 | Panel administrativo con indicadores reales | **Implementado y verificado** | Cifras contrastadas con `siteinfo`, actividad de revisiones y estado real de backend, modelo y antivirus; acceso denegado sin permiso. No se usan métricas empresariales inventadas. |
| 18 | Cloud independiente y acceso con laptop apagada | **Bloqueado para alcance remoto; no requerido para entrega local** | No hay servidor, IP, acceso SSH ni HTTPS remoto verificados. Se conserva como ampliación futura, según la aclaración del docente transmitida por el usuario. |
| 19 | Copias de seguridad y recuperación | **Implementado parcialmente en alcance externo; verificado en local** | [Restauración local real](docs/evidencias/auditoria-2026-12-12/restore-results.json) con API, login y archivos; nuevas huellas y prevalidación probadas. La parte local está comprobada. Programar copias externas y recuperación en un servidor definitivo queda como mejora futura. |
| 20 | Documentación y pruebas funcionales | **Implementado y verificado** | Manuales actualizados, esta auditoría, registro de progreso y [evidencias nuevas fechadas](docs/evidencias/auditoria-2026-12-12/). Se separan pruebas ejecutadas, contratos simulados, omisiones y bloqueos. |

## Problemas detectados y corregidos

| Hallazgo inicial | Corrección aplicada | Comprobación |
| --- | --- | --- |
| El registro público otorgaba las capacidades de un usuario a cualquier nueva cuenta. | Registro público cerrado por defecto; el administrador conserva la creación nativa. Apertura opcional y explícita con `GUIAWIKI_ALLOW_REGISTRATION=true`. GuíaIA explica la política real. | Permisos consultados en servidor, caso de integración y pregunta de registro en el asistente. |
| No había procesamiento automático de trabajos en el entorno portátil; en Compose el trabajador requería un perfil opcional. | Trabajos nativos por petición en local y servicio `jobs` habilitado por defecto en Compose. Caché compartida nativa en DB para soportar los contadores y límites. | Cola original consultada, configuración Compose y operaciones nativas de edición y discusión. |
| La variable local `OLLAMA_URL=127.0.0.1` podía trasladarse al contenedor y apuntar al propio backend. | Variable separada `OLLAMA_DOCKER_URL`; el despliegue con Ollama en contenedor usa `http://ollama:11434`. | Aserciones sobre la configuración Compose resuelta, sin exportar secretos. |
| Un archivo ausente en el almacén alternativo del router podía caer al directorio original. | La selección del almacén alternativo falla de forma cerrada. | Tres pruebas HTTP aisladas: archivo correcto, archivo que sólo existe en el origen y rutas no permitidas. |
| La restauración validaba las rutas de los archivos después de importar SQL. | Prevalidación antes de importar: rutas, tipos, duplicados, selectores de bases y SHA256 cuando existen. Se conserva compatibilidad explícita con respaldos antiguos sin huellas. | Seis pruebas de respaldos y un ensayo real en otra base. Sólo deben usarse volcados propios y confiables; no se afirma analizar todo SQL malicioso. |
| Los respaldos no incluían huellas verificables y el comando podía fallar si MariaDB estaba detenido. | SHA256 de SQL y archivos en el manifiesto; arranque de la instancia propia cuando es necesario. | Respaldo nuevo con tres huellas y restauración comprobada. |
| El despliegue preparado reutilizaba los secretos de desarrollo. | Seis secretos criptográficos nuevos por instalación remota; credenciales conservadas en el `.env` remoto privado. | Sintaxis PowerShell y generación de seis valores distintos comprobadas, sin ejecutar SSH ni crear recursos. |
| El diagnóstico Docker se interrumpía ante stderr de un motor detenido. | El fallo del motor se registra como resultado y se completa el informe. | [Diagnóstico real](docs/evidencias/auditoria-2026-12-12/docker-diagnostic.json), sin modificar firmware ni reiniciar Windows. |
| La revisión de imágenes cubría cuatro etiquetas y omitía otros servicios. | Descubrimiento de las seis imágenes declaradas y comprobación de sus manifiestos por SHA256 en el registro oficial. | [Consulta real al registro](docs/evidencias/auditoria-2026-12-12/image-registry.txt); sin descargar capas. |
| Resúmenes y explicaciones podían devolver un identificador de cita que no correspondiera a las fuentes entregadas. | El backend rechaza referencias numéricas inexistentes en `summarize`, `explain`, `answer` y `consult`. | Contratos negativos y cinco operaciones generativas reales posteriores a la corrección. |
| La URL de Ollama podía señalar un destino externo aunque se anunciara un modelo local. | Se admiten únicamente loopback y los nombres internos previstos para Docker; se rechazan destinos remotos y etiquetas de nube `:cloud` y `-cloud` antes de enviar contenido. | Pruebas negativas sin llamadas externas y respuesta real con el destino local. |
| El filtro de edición no incluía el título y no cubría traslados. | Título comprobado antes de guardar y hook nativo `MovePageCheckPermissions` para título y motivo del traslado. | [Prueba real de títulos y traslados](docs/evidencias/auditoria-2026-12-12/moderation-titles.txt): rechazo antes de publicar o crear el destino. |
| Había aserciones y recuentos de pruebas de una interfaz anterior. | Pruebas adaptadas a la estructura actual, comparación y colaboración añadidas, aislamiento por URL loopback y recorridos nativos de foro. Documentación actualizada. | Ejecuciones nuevas; las correcciones de selectores de VisualEditor y mensajes se distinguieron de fallos de la plataforma. |

No se sustituyeron artículos, cuentas, discusiones, historial o administración por implementaciones paralelas. La única tabla propia funcional es la de documentos privados, cuyos archivos permanecen fuera del directorio público.

## Ejecuciones y evidencias de esta auditoría

Los archivos JSON de ejecución guardan comando, código de salida y tiempos UTC; sus transcripciones `.txt` contienen el detalle. Los tiempos observados corresponden a este equipo y no son garantías de servicio.

| Comprobación | Resultado final observado | Evidencia |
| --- | --- | --- |
| Backend de IA | 23 pruebas correctas; adaptadores probados con transportes simulados | [ai-unit.txt](docs/evidencias/auditoria-2026-12-12/ai-unit.txt) |
| Extracción PDF | 6 pruebas correctas, con PDF real, cifrado, texto ausente y límites | [pdf-unit.txt](docs/evidencias/auditoria-2026-12-12/pdf-unit.txt) |
| Seguridad de respaldos | 6 pruebas correctas sobre archivos temporales, rutas, tipos y huellas | [backup-unit.txt](docs/evidencias/auditoria-2026-12-12/backup-unit.txt) |
| Aislamiento del router | 3 pruebas HTTP correctas | [router.txt](docs/evidencias/auditoria-2026-12-12/router.txt) |
| Integración nativa | 21 casos: 20 correctos y 1 omitido porque el caso de proveedor desactivado no procede con Ollama configurado | [integration.txt](docs/evidencias/auditoria-2026-12-12/integration.txt) |
| Regresión de títulos y traslados | 2 casos correctos: control de edición válida y nuevo caso de bloqueo de título y traslados | [moderation-titles.txt](docs/evidencias/auditoria-2026-12-12/moderation-titles.txt) |
| Documentos, ACL y ClamAV | 7 pruebas correctas, incluido rechazo del patrón estándar EICAR en memoria | [documents.txt](docs/evidencias/auditoria-2026-12-12/documents.txt) |
| Foro desde navegador | 4 comprobaciones, publicación real mediante DiscussionTools y dos autores | [foro-nativo.json](docs/evidencias/auditoria-2026-12-12/foro-nativo.json) |
| Asistente contextual | 9 grupos, incluidas dos respuestas reales y seguimiento; ayuda preparada sin generación | [assistant-results.json](docs/evidencias/auditoria-2026-12-12/assistant-results.json) |
| Operaciones de IA | 5 operaciones reales: resumen, cita, redacción, traducción y resumen PDF; sin API externa | [local-ai-results.json](docs/evidencias/auditoria-2026-12-12/local-ai-results.json) |
| Diseño y administración | 13 comprobaciones correctas | [design-results.json](docs/evidencias/auditoria-2026-12-12/design-results.json) |
| Editor, API y Parsoid en navegador | 15 comprobaciones correctas | [browser-results.json](docs/evidencias/auditoria-2026-12-12/browser-results.json) |
| Documentos privados en navegador | 5 comprobaciones correctas sobre la copia aislada | [documents-browser-results.json](docs/evidencias/auditoria-2026-12-12/documents-browser-results.json) |
| Adaptación, carga y caché | 42 estados de adaptación, 5 comprobaciones de carga y 3 grupos de caché/rendimiento | [adaptación](docs/evidencias/auditoria-2026-12-12/responsive-results.json), [carga](docs/evidencias/auditoria-2026-12-12/loading-results.json), [caché](docs/evidencias/auditoria-2026-12-12/performance-results.json) |
| Persistencia y recuperación | Reinicio comparado y restauración en otra base correctos | [persistencia](docs/evidencias/auditoria-2026-12-12/persistence-results.json), [restauración](docs/evidencias/auditoria-2026-12-12/restore-results.json) |
| Vista compartida | 7 grupos correctos sobre loopback; sin abrir túnel por internet | [share-preview.txt](docs/evidencias/auditoria-2026-12-12/share-preview.txt) |

Para repetir las pruebas de escritura, crea primero el ensayo con `python -B scripts/restore-drill.py` y ejecuta integración y documentos con `GUIAWIKI_TEST_BASE_URL=http://localhost:8083`. El recorrido `tests/native_forum_browser.cjs` exige ese puerto aislado. Los comandos completos de cada ejecución constan en los JSON de evidencia. No ejecutes esas pruebas contra una instalación de producción.

## Conservación de datos

La instalación original conserva **95 páginas, 10 usuarios, 107 revisiones, cuatro archivos públicos y ocho documentos privados**. «Páginas» incluye espacios de nombres; no significa que existan 95 artículos turísticos completos. La API distingue los artículos de contenido según sus reglas nativas.

La persistencia comprobó también la revisión de una página y el SHA256 del PDF antes y después de reiniciar. El ensayo restauró 14 archivos del árbol público y ocho del privado; el número de archivos físicos incluye auxiliares y no sustituye el contador nativo de cuatro archivos públicos. Las escrituras de auditoría permanecen identificadas en las copias aisladas; no se eliminaron para ocultar sus efectos.

El corpus contiene fichas y perfiles académicos ficticios, y varias fichas de destinos siguen pendientes de documentación. La IA no convierte esas fichas en información oficial ni puede suplir con certeza los datos que faltan.

## Trabajo futuro fuera de la entrega local

Las acciones siguientes corresponden al objetivo remoto anterior. No son condiciones para presentar la versión local aceptada por el docente. Si más adelante se decide ofrecer disponibilidad independiente o un servicio empresarial en producción, deberán retomarse con sus pruebas reales.

| Etapa futura | Acción | Condición para darla por cumplida |
| --- | --- | --- |
| 1 | Obtener un servidor independiente autorizado y gratuito. | Cuenta y VM disponibles, IP y acceso SSH del propietario. No existen actualmente; no se contratará un plan de pago. |
| 2 | Ejecutar la construcción y el despliegue Linux real. | Motor Docker funcional, instalación y salud de los servicios; medir memoria y latencia con el modelo local. La validación de YAML y manifiestos no acredita este resultado. |
| 3 | Configurar dominio, HTTPS y migración de los datos que deban conservarse. | DNS real, puertos de red, certificado y comparación de base y archivos tras migrar. El script de despliegue nuevo instala código y semilla; no migra automáticamente los datos locales. |
| 4 | Probar acceso desde otra red con la laptop apagada. | Wiki, autenticación, foros, archivos e IA funcionando exclusivamente en el servidor; registrar la prueba y su URL real. |
| 5 | Programar copias externas, retención y recuperación periódica. | Almacenamiento autorizado separado del servidor, protección de los respaldos y ensayo de recuperación con datos comparados. No se configuró un servicio de pago ni se subieron documentos privados a un proveedor. |
| 6 | Preparar la operación empresarial. | Responsable de altas y moderación, revisión de las fichas publicadas, política de privacidad/retención y prueba de capacidad antes de comprometer disponibilidad a usuarios. |

La opción gratuita preparada debe comprobarse dentro de las [cuotas Always Free oficiales](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm), con capacidad y elegibilidad reales. Esa documentación no constituye una cuenta creada, una reserva de recursos ni una garantía de permanencia. No se activó facturación.

La entrega local se ejecuta mediante `main.py`. Los ensayos de restauración y las vistas temporales no constituyen un despliegue independiente, que queda como ampliación futura fuera del alcance académico confirmado.
