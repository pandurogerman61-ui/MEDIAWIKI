# Diseño de la experiencia amazónica

Actualización del 22–23 de diciembre de 2026: [rediseño y evidencias actuales](REDISENO_20261222.md). Sustituye la columna de ayuda descrita más abajo por un botón compacto y panel a petición. Paleta actual: `#102E24`, `#26734F`, `#C4D2B2`, `#D5AE6B`, `#F7F7F0` y texto `#172D24`. Se sirven derivados WebP de las fotografías JPG originales; autores, licencias y dimensiones se conservan. Los apartados anteriores describen el diseño previo y mantienen sus fechas.

La interfaz usa el skin Citizen 3.25.2 y plantillas Mustache propias para una comunidad de guías: fotografía del bosque, verde profundo, acentos arena y superficies claras. Biblioteca, conversaciones, perfiles y administración tienen composiciones distintas según su función. El panel administrativo adapta componentes de Tabler 1.8.2 sin su CSS global. La implementación conserva el núcleo, las cuentas, los artículos, los permisos, el editor y el historial de MediaWiki. Versiones, compatibilidad y licencias: [PLANTILLAS.md](PLANTILLAS.md).

El panel Apariencia y su acceso no se ofrecen en esta interfaz. La distribución y el tamaño de los controles se adaptan al espacio disponible; el zoom del navegador y las preferencias de accesibilidad del dispositivo siguen funcionando. Los menús nativos de herramientas y contenido comienzan sin fijarse y conservan sus controles. No se sobrescriben las preferencias guardadas de las cuentas.

La cabecera, la zona de lectura y GuíaIA tienen espacios separados. El contenido se desplaza dentro de su zona, con acceso mediante teclado, sin pasar por debajo del asistente. Las tablas anchas tienen un contenedor propio desplazable. Las tarjetas y los indicadores se reorganizan mediante consultas de contenedor, según el espacio que realmente queda para el contenido.

La navegación lateral se convierte en un diálogo cuando falta anchura. El buscador de la cabecera usa la paleta nativa de Citizen con resultados y navegación por teclado. Los menús nativos ajustan altura y posición al espacio disponible dentro de la zona de lectura, incluida la orientación horizontal.

## Interacciones

- La portada presenta una bienvenida compacta con fotografía local, accesos rápidos, indicadores reales, artículos, categorías y actividad reciente.
- La biblioteca permite filtrar títulos y categorías, con resultados vacíos identificados y enlaces al historial.
- El buscador consulta los contenidos de MediaWiki y enlaza sus resultados.
- Los foros muestran conversaciones en filas con última edición, autor público, historial y comentarios firmados indexados por DiscussionTools. No se inventan participantes, actividad ni mensajes.
- Comunidad muestra perfiles públicos con especialidad, idiomas, aportes y búsqueda por nombre. Administración usa cifras reales y estado de servicios; requiere permiso en servidor.
- La navegación y los controles tienen etiquetas, foco visible y estados de selección. Las transiciones respetan la preferencia de movimiento reducido.

## GuíaIA visible

La tarjeta de GuíaIA está presente en las páginas autenticadas de MediaWiki y en la vista compartida de solo lectura. En la instalación local, la autenticación es necesaria antes de ver el contenido. Saluda, explica la sección y adapta sus consejos al enfocar filtros o usar el editor. Permite escribir directamente en escritorio; su nombre abre el panel completo en cualquier dispositivo. Las pestañas conservan búsqueda, ayuda de uso y página actual. Las respuestas preparadas se identifican como ayuda por reglas; las generadas requieren permiso y muestran fuentes reales. Las preguntas de seguimiento conservan contexto solo en memoria de la página abierta, hasta recargar o navegar. Si hay anchura y altura suficientes, la tarjeta expandida ocupa una columna lateral; puede minimizarse. Al faltar espacio, se compacta en una fila separada debajo del contenido. La preferencia de escritorio se conserva por pestaña y se recupera al disponer de espacio.

El estado se obtiene mediante la API de MediaWiki, con token CSRF, desde una comprobación real del backend y del modelo. Se consulta al abrir la página y cada minuto mientras la pestaña está visible. La respuesta pública contiene sólo cuatro indicadores booleanos: disponibilidad del backend, disponibilidad de generación, uso local y permiso del usuario. No expone direcciones internas, claves ni documentos.

Que la tarjeta permanezca visible no provoca generación continua. La búsqueda, el filtro y las instrucciones de uso se identifican como funciones por reglas. Para generar un resumen o una propuesta hace falta iniciar sesión con permiso, disponer del proveedor y pulsar la acción. Los permisos se vuelven a verificar en el servidor. No hay cambios automáticos en artículos o borradores.

La comprobación de disponibilidad no garantiza la exactitud de una respuesta. Si el modelo no está disponible, la tarjeta lo indica y mantiene accesible la orientación preparada. El funcionamiento local requiere los servicios iniciados en el equipo.

La interacción contextual se reforzó el 12 de diciembre de 2026: los mensajes se presentan en una tarjeta con el paso actual, enlaces útiles, aviso de nuevo consejo y hasta tres indicaciones anteriores en memoria. Se actualizan al buscar, filtrar, seleccionar un archivo, entrar al editor, preparar un tema y consultar el historial o las diferencias. Cuando la búsqueda real no tiene resultados se ofrece quitar filtros o probar otras palabras, sin inventar coincidencias.

Cada evento de foco se aconseja una sola vez por página. Se pueden ocultar los mensajes o pausar su aparición; la preferencia de pausa se conserva en la sesión del navegador. Las preguntas y los consejos anteriores no se guardan en ese almacenamiento. Un nuevo consejo desplaza únicamente el panel de ayuda hasta su comienzo, sin mover la lectura ni quitar el foco del campo de trabajo. La animación breve respeta movimiento reducido.

En pantallas pequeñas, la barra compacta muestra el mensaje y abre el asistente con el mismo contexto. En ventanas muy bajas se conserva el acceso por su cabecera, dejando espacio de lectura. No se abren ventanas de ayuda espontáneamente ni se realizan llamadas generativas al navegar. La generación sigue requiriendo una pregunta explícita, sesión y permisos.

## Referencias y fotografías

Citizen y Tabler son las bases actuales; GitBook, Discourse y Perplexity se consultaron como referencias de lectura, conversaciones y consultas con fuentes. No se copiaron sus servicios ni sus interfaces propietarias. La segunda imagen proporcionada por el usuario orientó el uso de naturaleza y aventura. La referencia anterior Places de uiCookies no se instaló.

Las siguientes fotografías se descargaron y guardaron en `extensions/GuiaWiki/resources/images`. El navegador las recibe desde el mismo servidor de GuíaWiki, sin conexiones a Unsplash al recorrer la web:

| Archivo | Autor y fuente | Licencia |
| --- | --- | --- |
| `amazonia-rio.jpg` | [Eben Espinosa: río en el bosque, Perú](https://unsplash.com/photos/VBbp_CqsERU) | [Unsplash License](https://unsplash.com/license) |
| `amazonia-sendero.jpg` | [Madeline Hogan: sendero en la Amazonía peruana](https://unsplash.com/photos/UtoT9TPf-K8) | [Unsplash License](https://unsplash.com/license) |
| `amazonia-dosel.jpg` | [Madeline Hogan: dosel del bosque amazónico](https://unsplash.com/photos/AycIWyyCuVo) | [Unsplash License](https://unsplash.com/license) |

Son fotografías ilustrativas del entorno y no acreditan el estado de una ruta, una visita o una instalación de la empresa ficticia. Conservan la licencia de sus autores y no se presentan como fotografías propias del proyecto. Fuentes y condiciones revisadas el 7 de diciembre de 2026.

## Verificación

`node tests/design_browser.cjs` comprueba las plantillas en Edge con datos reales: filtros de biblioteca y foros, perfiles públicos, estado y permisos, documentos, Echo y administración autorizada. Incluye una consulta real con el modelo local y fuentes, y comprueba que no se guardaron cambios en artículos o documentos. No sustituye una prueba de carga o disponibilidad continua.

El resultado se registra en `docs/evidencias/design-results.json`. Las capturas de la nueva interfaz se guardan junto a ese informe. Las verificaciones de borradores, moderación y permisos existentes se conservan en las otras pruebas del proyecto.

`node tests/responsive_browser.cjs` comprueba las zonas, ausencia de desbordamientos, tamaños táctiles del buscador, menús, texto al 200%, orientación horizontal y ventanas CSS equivalentes al área disponible al ampliar el navegador. Estas últimas no automatizan ni certifican el ajuste nativo de zoom de cada navegador. Su informe es `docs/evidencias/responsive-results.json`.
