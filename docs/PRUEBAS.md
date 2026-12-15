# Pruebas y matriz de trazabilidad

## Auditoría del 12 de diciembre de 2026

El usuario aclaró después que el docente acepta una entrega local. Los pendientes de publicación cloud y operación externa se mantienen como ampliaciones futuras; no son bloqueos de la presentación local. No se modificaron los resultados de las pruebas para reflejar este cambio de alcance.

El estado vigente de los 20 requisitos está en [AUDITORIA.md](../AUDITORIA.md). Sus [evidencias fechadas](evidencias/auditoria-2026-12-12/) distinguen llamadas reales al modelo local, contratos con transportes simulados y verificaciones bloqueadas. Las escrituras de esta auditoría se realizaron en copias restauradas, no en la base del usuario.

- Backend: 23 pruebas correctas. PDF: seis. Prevalidación de respaldos: seis. Router aislado por HTTP: tres.
- Integración: 21 casos, con 20 correctos y uno omitido porque el escenario de proveedor desactivado no corresponde a Ollama configurado. El caso nuevo de títulos y traslados y su control de edición se ejecutaron además por separado, con dos resultados correctos.
- Documentos: siete pruebas reales; navegador privado: cinco comprobaciones. Foro: publicación y respuesta reales desde DiscussionTools con dos autores.
- Asistente: nueve grupos; diseño/administración: trece; editor/Parsoid: quince. Adaptación: 42 estados; carga inicial: cinco comprobaciones; caché/rendimiento: tres grupos.
- Reinicio de persistencia, recuperación en otra base y cinco operaciones reales de IA local comprobados. La vista compartida pasó siete grupos en loopback, sin abrir un túnel público.

La sintaxis Compose y los manifiestos de las seis imágenes están comprobados; no se ejecutaron contenedores. El motor no responde y Windows no expone las capacidades requeridas en este entorno. No hay servidor cloud independiente. Los apartados siguientes conservan las evidencias históricas y su alcance, sin convertirlas en verificaciones nuevas.

## Evidencia disponible

Tras mejorar la interacción del asistente el 12 de diciembre se ejecutó `node tests/assistant_browser.cjs`: diez grupos correctos. Incluye consejos proactivos, resultados reales, ausencia de inferencia automática, deduplicación del foco, pausa tras recargar, ocultación y reactivación, contexto de temas e historial, conservación del foco, móvil y movimiento reducido. Se comprobaron dos respuestas reales de Ollama con fuentes y seguimiento, y la recuperación ante un fallo de red provocado. Las estadísticas nativas antes y después fueron iguales; no se guardaron artículos ni documentos. Informe: [assistant-results.json](evidencias/assistant-results.json); captura: [asistente-proactivo.png](evidencias/asistente-proactivo.png).

El presupuesto local de 2 s se comprobó en Edge y en el modelo real: `node tests/performance_budget_browser.cjs` pasó 15 páginas y cuatro acciones (búsqueda, biblioteca, foros y comunidad); máximo de páginas 1.022 ms y acción 305 ms. `node tests/assistant_browser.cjs` midió 861 ms y 1.381 ms para dos respuestas reales en la interfaz. `python -B scripts/verify-local-ai.py` pasó cinco operaciones reales, de 203 a 875 ms; el resumen de PDF incluye análisis antivirus y extracción. Evidencias: [performance-budget.json](evidencias/performance-budget.json), [assistant-results.json](evidencias/assistant-results.json) y [local-ai-results.json](evidencias/local-ai-results.json). Se midió después del arranque y precarga; el inicio de los servicios no está dentro del presupuesto.

Con los cambios finales también se repitió `node tests/responsive_browser.cjs`: diez grupos y 42 estados correctos, incluyendo ventanas bajas, orientación horizontal, texto al 200% y áreas equivalentes a zoom de 80% a 400%. No se automatizó el zoom nativo. Informe: [responsive-results.json](evidencias/responsive-results.json). La auditoría fechada anterior conserva sus propias evidencias.

La verificación utiliza una instalación real de MediaWiki 1.43.13 con MariaDB 11.4.14 y PHP 8.3.37. Las pruebas de integración iniciales se ejecutaron el 6 de diciembre de 2026 y las de IA local el 7. Los recorridos de plantillas Citizen y adaptación corresponden al 9 de diciembre. Los archivos de evidencia conservan los resultados observados; el estado más reciente se registra en PROGRESS.md.

| Prueba | Evidencia | Alcance |
| --- | --- | --- |
| Backend | `python -m unittest discover -s tests -p test_ai.py -v` | Validación, límites, autorización externa y contratos de adaptadores con transportes simulados |
| IA local real | `evidencias/local-ai-results.json` | Cinco operaciones reales con Qwen2.5, traducción al inglés y selección de cita contrastada; generación anónima rechazada, lectura pública permitida |
| Integración | `PROGRESS.md` (pruebas dirigidas actuales); `evidencias/integration-results.txt` (ejecución anterior a la edición anónima) | API y lectura/búsqueda públicas; formulario de edición anónima en la demo local sin publicar cambios; cuentas normales sin edición de artículos; IA generativa y documentos privados protegidos; historial, moderación, cargas y descargas |
| Navegador | `evidencias/browser-results.json` | Edge real, ayuda contextual, búsqueda, reemplazo confirmado, herramientas y respuesta de Parsoid |
| Plantillas Citizen/Tabler y GuíaIA | `evidencias/design-results.json` | Biblioteca, foros, perfiles públicos, documentos, notificaciones Echo, administración con permiso, estado real y consulta con Ollama y fuente; sin guardar contenido |
| Adaptación de la interfaz | `evidencias/responsive-results.json` | Geometría sin superposición, buscador a 320px, orientación horizontal, texto al 200% y ventanas CSS equivalentes al área de lectura con zoom; no automatiza el zoom nativo del navegador |
| Carga inicial con diseño | `evidencias/loading-results.json` | Primera carga, navegación y recarga con caché desactivada y scripts retenidos; estilos antes de JavaScript, activación posterior de GuíaIA y presentación móvil sin JavaScript |
| Rendimiento y caché | `evidencias/performance-budget.json`, `evidencias/performance-results.json`, `evidencias/performance-comparison.json` | 15 pantallas y cuatro acciones con presupuesto estricto menor de 2 s, junto a mediciones locales, ETag/304/HEAD y separación de recursos públicos frente a API y rutas de usuarios; no es una prueba de carga |
| Vista externa de sólo lectura | `evidencias/share-preview-results.json`, `share-public-results.json`, `share-browser-results.json` | Aislamiento frente a sesiones locales, documentos privados y escrituras; HTTPS real y búsqueda/navegación en Edge por el túnel |
| Persistencia | `evidencias/persistence-results.json` | Reinicio de PHP, backend y MariaDB con comparación de páginas, usuarios, archivo y revisión |
| Imágenes Docker | `evidencias/docker-images.json` | Existencia de etiquetas y digest en el registro oficial; no acredita un arranque de contenedores |
| Respaldo y restauración | `evidencias/restore-results.json` | Restauración en otra base y carpetas nuevas; registros, archivos, API, login y descarga comprobados |
| Documentos y antivirus | `evidencias/documents-results.txt` | Siete pruebas reales de ClamAV, extracción, acceso, revocación y protección de formularios |
| Límites PDF | `evidencias/pdf-unit-results.txt` | Seis casos con texto real, cifrado, PDF sin texto, límite de páginas y antivirus no disponible |
| Interfaz privada | `evidencias/documents-browser-results.json` | Carga privada, extracción, otra sesión sin acceso y diseño a 390 px |

El informe de integración inicial conserva las 18 pruebas aprobadas en aquella fecha, incluido el historial de discusiones y la restauración nativa de revisiones. Los recuentos vigentes son los de la auditoría anterior. Las pruebas de documentos y antivirus emplean ClamAV y MediaWiki reales. Los contratos con transporte simulado no acreditan generación real: ésta se comprueba por separado en la interfaz y en scripts/verify-local-ai.py. Una cita verificada no demuestra exactitud universal de sus fuentes.

## Matriz

| Necesidad | Implementación | Verificación o límite |
| --- | --- | --- |
| Wiki colaborativa | MediaWiki nativo, sin modificar su motor | Edición, autor y revisiones por API real |
| Orientación dentro de la página | Tarjeta persistente de GuíaIA, panel y navegación | Recorridos de navegador, estado real, minimizar/expandir y cierre con Escape |
| Encontrar información | SearchEngine de MediaWiki y enlaces locales | Búsqueda Sandoval y acceso a resultados |
| Moderar antes de publicar | Hooks oficiales y filtro normalizado | Intentos rechazados conservan lastrevid |
| Censurar en el borrador | Reemplazo por asteriscos confirmado | Prueba de navegador sin guardar automáticamente |
| Moderar descripción de carga | UploadVerifyUpload | Carga rechazada sin página de archivo |
| Evitar formatos peligrosos | Validación nativa de extensión/MIME y límite de tamaño | PDF cargado y descargado, EXE rechazado |
| Autenticación y roles | Usuarios, grupos nativos y permisos de página en servidor | Visitante no lee; guía edita foros y su perfil, no artículos/documentos; admin edita artículos y documentos |
| Proteger acciones | CSRF y permisos en servidor | Solicitudes sin token rechazadas |
| IA con fuentes | Backend y recuperación autorizada | Modelo local real, fuentes enlazadas y selección de citas cotejadas; la API externa opcional no se ha probado con clave |
| Documentos confidenciales | Tabla de extensión y almacén fuera del servidor web | Usuario ajeno sin listado, descarga ni acceso mediante IA; revocación comprobada |
| Análisis antivirus | ClamAV con firmas oficiales y validación obligatoria | PDF limpio aceptado y prueba estándar EICAR rechazada |
| Leer PDF | Proceso pypdf aislado y limitado | Texto extraído real y errores explícitos en documentos no compatibles |
| Recuperar instalación | Ensayo en base y carpetas nuevas | Hashes, registros, API, autenticación y PDF descargado tras importar el respaldo |
| Persistencia | Directorios locales/volúmenes | Mismos datos y hash del PDF tras reiniciar |
| Interfaz adaptable | ResourceLoader y CSS responsive | Sin desbordamiento en 360, 390, 768, 1024, 1440 y 1920 px |
| Disponibilidad independiente | Compose y proxy preparados | Pendiente de servidor y prueba externa |

## Defectos corregidos durante la implementación

- Ajustes del manifiesto de extensión al esquema v2 y requisitos de MediaWiki 1.43.
- Uso de las API reales de comentarios, contenido y estadísticas de la versión instalada.
- Cabeceras de autenticación del backend configuradas con MWHttpRequest::setHeader.
- Respuesta 401 del servidor Python corregida para no reiniciar el socket por cuerpos pendientes en Windows.
- Pruebas adaptadas al formato plural `errors` de la API moderna.
- Manejo de bienvenida inicial de VisualEditor durante la automatización del editor.
- Respaldo local corregido para la negociación TLS del cliente MariaDB en loopback.

## Limitaciones y pendientes

- Gemini no se ha probado con una clave real y es opcional. Qwen2.5 1.5B Instruct con Ollama local pasó la verificación real. El envío a API externas está deshabilitado. Las consultas locales muestran citas seleccionadas por IA y cotejadas con sus fuentes; los resúmenes y borradores siguen necesitando revisión.
- Docker Engine no pudo ejecutarse por la virtualización deshabilitada que informó WSL 2.
- No hay URL pública, certificado emitido ni servidor independiente comprobado.
- Los artículos y archivos de la biblioteca nativa son públicos. La confidencialidad se implementa en Documentos privados, con el alcance y permisos descritos en el manual.
- La extracción y el antivirus se verificaron. Los resúmenes generados de adjuntos utilizan el modelo local configurado y no necesitan clave API; OCR, traducción certificada y modo oscuro completo no están incluidos.
- El filtro por palabras es limitado; no identifica todo abuso y necesita revisión de falsos positivos. La revisión del tono por IA requiere el proveedor real.
- Las pruebas crean datos de prueba identificados y no miden reducción de tiempo, satisfacción ni mejoras empresariales. No se han inventado métricas de rendimiento.
- El ensayo local de restauración pasó. El procedimiento debe repetirse en el servidor definitivo; no se ha sustituido la base activa.

