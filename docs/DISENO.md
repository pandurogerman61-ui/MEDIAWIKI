# Diseño de la experiencia amazónica

La interfaz se adapta a la comunidad de guías: fotografía del bosque, verde profundo, acentos lima, superficies claras y navegación entre destinos, ecosistema, comunidad, foros y biblioteca. La implementación está en la extensión GuiaWiki; conserva el núcleo, las cuentas, los artículos, los permisos, el editor y el historial de MediaWiki.

El panel Apariencia y su acceso no se ofrecen en esta interfaz. La distribución y el tamaño de los controles se adaptan al espacio disponible; el zoom del navegador y las preferencias de accesibilidad del dispositivo siguen funcionando. Los menús nativos de herramientas y contenido comienzan sin fijarse y conservan sus controles. No se sobrescriben las preferencias guardadas de las cuentas.

La cabecera, la zona de lectura y GuíaIA tienen espacios separados. El contenido se desplaza dentro de su zona, con acceso mediante teclado, sin pasar por debajo del asistente. Las tablas anchas tienen un contenedor propio desplazable. Las tarjetas y los indicadores se reorganizan mediante consultas de contenedor, según el espacio que realmente queda para el contenido.

El buscador de la cabecera tiene un botón de cierre y conserva completos el campo y el botón de búsqueda en móvil. Los menús nativos ajustan su altura y dirección de apertura al espacio disponible dentro de la zona de lectura, incluida la orientación horizontal.

## Interacciones

- La portada permite alternar entre río, sendero y dosel. Los tres controles cambian fotografías reales guardadas en el proyecto; no hay reproducción automática ni sonido.
- Los filtros muestran temas de rutas, naturaleza o comunidad. Cada tarjeta abre su categoría real de MediaWiki.
- El buscador consulta los contenidos de MediaWiki y enlaza sus resultados.
- Los foros muestran las conversaciones existentes como tarjetas y permiten filtrarlas por nombre. No se inventan participantes, actividad ni mensajes.
- La navegación y los controles tienen etiquetas, foco visible y estados de selección. Las transiciones respetan la preferencia de movimiento reducido.

## GuíaIA visible

La tarjeta de GuíaIA está presente en las páginas que muestran la interfaz de MediaWiki, también para visitantes. Desde ella se puede buscar, consultar la ayuda de uso o trabajar con la página actual. Si hay espacio suficiente en anchura y altura, la tarjeta expandida ocupa una columna lateral; puede minimizarse. Al faltar espacio, se compacta en una fila separada debajo del contenido, aunque antes se hubiera expandido. Su botón abre las herramientas en un diálogo que cabe en la ventana. La preferencia de escritorio se conserva por pestaña y se recupera al disponer de espacio.

El estado se obtiene mediante la API de MediaWiki, con token CSRF, desde una comprobación real del backend y del modelo. Se consulta al abrir la página y cada minuto mientras la pestaña está visible. La respuesta pública contiene sólo cuatro indicadores booleanos: disponibilidad del backend, disponibilidad de generación, uso local y permiso del usuario. No expone direcciones internas, claves ni documentos.

Que la tarjeta permanezca visible no provoca generación continua. La búsqueda, el filtro y las instrucciones de uso se identifican como funciones por reglas. Para generar un resumen o una propuesta hace falta iniciar sesión con permiso, disponer del proveedor y pulsar la acción. Los permisos se vuelven a verificar en el servidor. No hay cambios automáticos en artículos o borradores.

La comprobación de disponibilidad no garantiza la exactitud de una respuesta. Si el modelo no está disponible, la tarjeta lo indica y mantiene accesible la orientación preparada. El funcionamiento local requiere los servicios iniciados en el equipo.

## Referencias y fotografías

Se revisó [Places de uiCookies](https://uicookies.com/downloads/places-free-bootstrap-4-template-travel-agency/) como referencia gratuita de fotografía amplia, navegación y exploración por tarjetas. No se incorporaron su código, sus formularios de demostración ni sus dependencias. El diseño de la segunda imagen proporcionada por el usuario se tomó como referencia visual de naturaleza y aventura.

Las siguientes fotografías se descargaron y guardaron en `extensions/GuiaWiki/resources/images`. El navegador las recibe desde el mismo servidor de GuíaWiki, sin conexiones a Unsplash al recorrer la web:

| Archivo | Autor y fuente | Licencia |
| --- | --- | --- |
| `amazonia-rio.jpg` | [Eben Espinosa: río en el bosque, Perú](https://unsplash.com/photos/VBbp_CqsERU) | [Unsplash License](https://unsplash.com/license) |
| `amazonia-sendero.jpg` | [Madeline Hogan: sendero en la Amazonía peruana](https://unsplash.com/photos/UtoT9TPf-K8) | [Unsplash License](https://unsplash.com/license) |
| `amazonia-dosel.jpg` | [Madeline Hogan: dosel del bosque amazónico](https://unsplash.com/photos/AycIWyyCuVo) | [Unsplash License](https://unsplash.com/license) |

Son fotografías ilustrativas del entorno y no acreditan el estado de una ruta, una visita o una instalación de la empresa ficticia. Conservan la licencia de sus autores y no se presentan como fotografías propias del proyecto. Fuentes y condiciones revisadas el 7 de diciembre de 2026.

## Verificación

`node tests/design_browser.cjs` comprueba la interfaz en Edge con datos reales de MediaWiki: seis anchuras, paisajes, filtros, búsquedas, foros, presencia de GuíaIA, estado real y permisos. Incluye un resumen real con el modelo local y comprueba que no se guardaron cambios en artículos o documentos. El caso visual de modelo no disponible utiliza una respuesta de estado simulada y lo identifica por separado.

El resultado se registra en `docs/evidencias/design-results.json`. Las capturas de la nueva interfaz se guardan junto a ese informe. Las verificaciones de borradores, moderación y permisos existentes se conservan en las otras pruebas del proyecto.

`node tests/responsive_browser.cjs` comprueba las zonas, ausencia de desbordamientos, tamaños táctiles del buscador, menús, texto al 200%, orientación horizontal y ventanas CSS equivalentes al área disponible al ampliar el navegador. Estas últimas no automatizan ni certifican el ajuste nativo de zoom de cada navegador. Su informe es `docs/evidencias/responsive-results.json`.
