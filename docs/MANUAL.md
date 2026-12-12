# Manual de usuario y administración

## Entrada y cuentas

Abre `main.py` y pulsa Run en el editor, o ejecuta `accesos/Iniciar.cmd`. Se iniciarán los servicios y se abrirá el portal. El menú de MediaWiki permite iniciar sesión y cerrarla. Por defecto, el administrador crea las cuentas con las herramientas nativas y asigna sus grupos en Permisos de usuario. El registro público queda cerrado; sólo se abre por decisión expresa del responsable con `GUIAWIKI_ALLOW_REGISTRATION=true` y reinicio del entorno. Las cuentas existentes se conservan.

El administrador y su contraseña aleatoria se conservan en `.env`; los perfiles ficticios y sus contraseñas aleatorias están en `.runtime/demo-credentials.json`. Una captura de esos archivos revelaría accesos. Los perfiles iniciales usan nombres terminados en Demo y se identifican como ficticios.

## Leer, buscar y preguntar

Desde Inicio, escribe palabras clave y selecciona Buscar. Los resultados proceden de MediaWiki y se enlazan al artículo real. El enlace de búsqueda completa abre los filtros y la paginación nativos.

La tarjeta **GuíaIA** está visible en las páginas y muestra el estado real del modelo. Saluda con tu nombre cuando tienes sesión y explica qué puedes hacer en la sección actual. En escritorio amplio puedes escribir directamente en la tarjeta y pulsar **Enviar**; al pulsar su nombre se abre el panel completo. Las pestañas Buscar, Usar la página y Este artículo conservan las herramientas de búsqueda y edición. El signo menos permite minimizarla y el signo más volver a expandirla. En pantallas estrechas o bajas se compacta automáticamente: pulsa GuíaIA para abrirla. El contenido y el asistente ocupan zonas separadas; Cerrar o Escape cierra el panel y devuelve el foco al elemento de origen.

Prueba «hola», «¿qué puedo hacer aquí?», «¿cómo publico un artículo?» o «¿cómo respondo en el foro?». Son respuestas preparadas por reglas y están identificadas como **Guía de uso**, disponibles sin generar IA. Al entrar en una sección, enfocar filtros o editar, los consejos cambian según la acción. **Pausar consejos** detiene estas sugerencias y **Activar consejos** las reanuda. Ninguna de estas acciones consulta al modelo ni publica cambios.

La distribución se ajusta al dispositivo y al zoom; no hace falta un panel Apariencia. En móvil, **Abrir navegación** despliega el menú; **Cerrar menú** o Escape lo cierra. La lupa abre el buscador nativo de Citizen. Si una tabla tiene muchas columnas, desplázala dentro de su propio recuadro.

La Biblioteca Wiki permite filtrar títulos y categorías. Foros de discusión permite buscar un tema y abrir su discusión real, participar o preparar uno nuevo. Comunidad de guías filtra perfiles públicos por nombre y enlaza sus aportes. Los filtros no son generación de IA. El panel de notificaciones de la cabecera muestra los avisos nativos de Echo para tu cuenta.

Para preguntar sobre el contenido, escribe, por ejemplo, «¿de qué trata la ficha del Lago Sandoval?» y pulsa **Enviar**. Sin sesión se muestran resultados reales del buscador. Con cuenta y permiso, el modelo local genera una respuesta identificada como **Respuesta generada por IA local**, con enlaces a las fuentes y un fragmento de apoyo. Puedes continuar con «¿y qué puedo completar en esa ficha?». El servidor vuelve a leer las fuentes con tus permisos actuales y sólo utiliza la pregunta anterior para aclarar referencias; no envía automáticamente los borradores ni documentos que tengas abiertos.

La conversación se comparte entre la tarjeta y el panel mientras esta página permanece abierta, con un máximo de ocho intervenciones. **Nueva conversación**, recargar o navegar a otra página la elimina; no se guarda como historial en el navegador ni en la base de datos. El modelo es pequeño, puede equivocarse y depende de la calidad de las fichas publicadas. Una ficha incompleta de demostración no aporta datos oficiales sobre el destino.

Con el modelo local Qwen instalado y disponible, los resultados ofrecen Consultar las fuentes con IA. Esta herramienta conserva la selección de citas literales; la conversación directa añade una respuesta redactada por el modelo. El servidor comprueba que el fragmento exista en una fuente que puedes leer y rechaza citas no verificables. Esto comprueba su procedencia, no la exactitud de la respuesta o del documento. En un artículo aparecen Resumir y Explicar. Si no hay contexto suficiente o falla el modelo, se muestra un error. Gemini es una alternativa opcional; no se necesita para usar Qwen local.

## Crear y editar

Inicia sesión. En GuíaIA selecciona Crear un artículo, elige un título y abre el editor. Puedes utilizar las herramientas nativas de edición visual o código wiki; las herramientas adicionales de borrador se integran por ahora en el editor de código wiki.

Durante la escritura se comprueba una lista de términos. Una advertencia permite corregirlos o preparar su reemplazo por asteriscos. Ese reemplazo solicita confirmación y afecta al borrador. El servidor vuelve a comprobarlo al guardar, incluso mediante la API.

Las herramientas Mejorar redacción, Traducir y Revisar el tono consultan al proveedor cuando está configurado. Muestran primero una propuesta. Aplicarla requiere confirmación y no publica el artículo. Si cambias el borrador mientras llega una respuesta, el sistema evita sustituir tu nueva versión.

Antes de guardar, selecciona Mostrar previsualización, comprueba fuentes y categorías y añade un resumen de edición respetuoso. Guardar registra una nueva revisión. Para comparar versiones, abre Historial y selecciona dos revisiones; restaurar genera otra revisión y conserva las anteriores.

## Participar en los foros

El enlace Foros reúne páginas de discusión por tema. Utiliza Añadir tema para formular una pregunta y Responder cuando DiscussionTools reconozca un comentario firmado. El editor nativo incorpora firma y fecha en las intervenciones nuevas. Si editas código wiki, `~~~~` produce tu firma y fecha al guardar mediante el editor/API nativos.

Los párrafos de las conversaciones iniciales son ejemplos ficticios; no se presentan como publicaciones reales de personas distintas. Puedes crear temas nuevos para demostrar respuestas, historial y autores reales del sistema. El foro no es un chat instantáneo.

## Documentos y perfiles

En Documentos abre Subir un documento y selecciona un PDF o imagen autorizada de hasta 10 MB. Añade título, descripción y categoría. El sistema rechaza formatos no permitidos y revisa lenguaje de la descripción. El PDF inicial de bienvenida es un documento académico original, sin información operativa oficial.

El directorio muestra las páginas del espacio Usuario. Cada integrante puede editar su presentación y enlazar su lista de contribuciones. Las imágenes de perfil pueden añadirse como archivos permitidos mediante la sintaxis nativa. Los perfiles son páginas wiki colaborativas, no un directorio con datos privados ni formularios de RR. HH.

## Documentos privados y PDF

Abre Documentos y después Documentos privados. Selecciona un archivo, marca los grupos con quienes deseas compartirlo y confirma que tienes autorización para cargarlo. No seleccionar grupos mantiene el documento para el propietario y administradores. La carga sólo se acepta después del análisis de ClamAV. Si el antivirus no responde o requiere firmas nuevas, el sistema bloquea la operación.

Cada tarjeta muestra únicamente archivos que puedes consultar. Descargar comprueba otra vez tus permisos. En Gestionar acceso, el propietario puede cambiar los grupos; retirar un grupo impide nuevas descargas y extracciones para sus integrantes. Los permisos no retiran copias que un destinatario ya descargó anteriormente.

Leer texto del PDF extrae texto localmente. Resumir PDF con GuíaIA necesita el modelo configurado y, para documentos privados, pide confirmar el procesamiento del texto. Con Qwen y Ollama local el texto permanece en el equipo o servidor; una API externa sí recibiría el texto. La salida identifica sus fuentes y los límites de páginas/texto. No se realiza OCR de imágenes y se rechazan PDF cifrados o no compatibles.

## Roles

| Rol | Permisos principales |
| --- | --- |
| Visitante | Leer contenido público y buscar; no publicar ni usar generación |
| Guía registrado | Editar artículos, participar en discusiones, subir formatos permitidos y usar GuíaIA configurada |
| Coordinador | Lo anterior, publicar páginas institucionales/avisos y consultar el panel |
| Moderador | Moderar mediante bloqueo, protección, borrado y reversión nativos; consultar panel |
| Administrador | Gestionar usuarios y permisos, configuración y herramientas nativas |

El espacio GuíaWiki contiene avisos y páginas institucionales y requiere `guiawiki-coordinate` para editar. El espacio de artículos y las discusiones siguen abiertos a los guías registrados. El panel requiere `guiawiki-admin` también en servidor. Ocultar un enlace no concede ni retira permisos.

La administración de grupos se realiza en las herramientas nativas de MediaWiki con una cuenta autorizada. Los indicadores del panel reflejan registros reales; no muestran mejoras porcentuales ni costos estimados como si fueran mediciones.

## Mantenimiento local

El entorno local activa OPcache para reutilizar PHP compilado y guarda los mensajes de interfaz en `.runtime/cache/mediawiki/l10n`, fuera de la raíz pública. Imágenes, fuentes e iconos versionados pueden reutilizarse desde la caché del navegador; los recursos sin versión se validan mediante ETag. La primera visita después de iniciar los servicios o con un navegador sin caché puede tardar más. Usa la recarga normal; Ctrl+F5 fuerza de nuevo la descarga y sólo es necesario cuando debes renovar archivos de una actualización.

`python scripts/local.py status` muestra los servicios locales y sus puertos, incluido Ollama cuando se usa IA local. Los registros técnicos locales están en `.runtime/logs`; no se guardan preguntas ni respuestas de GuíaIA en el backend.

Para volver a sincronizar la extensión y aplicar migraciones/semillas sin sobrescribir páginas, ejecuta `python scripts/local.py setup`. Conserva `.env`, `.runtime/db` y los archivos subidos. Una actualización de las claves de base de datos requiere un procedimiento explícito; editar `.env` por sí solo no cambia contraseñas ya existentes.

`python scripts/backup.py create` detiene temporalmente los servicios web, realiza un respaldo de MariaDB e imágenes y vuelve a iniciarlos si estaban activos. No borra datos. Las copias quedan en `backups`, fuera de Git y del servidor web.

Las tareas de MediaWiki se procesan al preparar la instalación. Para ejecutarlas manualmente en este entorno, usa:

```powershell
python -c "import sys; sys.path.insert(0,'scripts'); import local; local.run_php(['maintenance/run.php','runJobs','--maxjobs=100'],local.configuration())"
```

En Docker el servicio opcional `jobs` atiende la cola periódicamente. La recuperación y despliegue están descritos en [DESPLIEGUE.md](DESPLIEGUE.md).

