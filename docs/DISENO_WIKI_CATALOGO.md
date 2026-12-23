# Diseño propio para una Wiki de Madre de Dios

El usuario señaló RONAP como inspiración y aclaró que pertenece a un compañero y no debe copiarse. Se mantuvo una identidad y composición propias: lectura editorial, búsqueda, categorías, artículos versionados y actividad comunitaria. No se utilizaron su logotipo, fotografías, código, textos, pantalla de ingreso ni su estructura comercial.

## Plantillas y referencias evaluadas

| Referencia | Decisión |
| --- | --- |
| [Citizen](https://www.mediawiki.org/wiki/Skin:Citizen) y su [documentación](https://mwcitizen.skin/) | Conservar la skin instalada y comprobada, con soporte de extensiones nativas y diseño adaptable. |
| [Pagebanner de Wikivoyage](https://en.wikivoyage.org/wiki/Template:Pagebanner/doc) | Referencia de organización entre imagen, título y lectura Wiki. No se importó su plantilla ni dependencias de Wikidata. |
| [Chameleon](https://www.mediawiki.org/wiki/Skin:Chameleon/en) | Alternativa revisada; no se instala una segunda skin/Bootstrap para sustituir la base ya verificada. |
| Plantillas propias Mustache | Home, Library, Forums y Community siguen usando el TemplateParser de MediaWiki. No se instaló la extensión Mustache de terceros. |

## Aplicación

La portada presenta el ciclo «Consulta fuentes → Conversa en el foro → Documenta en la Wiki», un buscador y una fotografía documental con procedencia. El «Cuaderno del territorio» enlaza temas del catálogo con artículos e historial reales. Cada enlace se muestra sólo si su página existe y el usuario puede leerla. Se conservan búsqueda global, notificaciones, editores, historial y GuíaIA compacta.

Se extrajeron cuatro imágenes del PDF aportado y se codificaron en WebP sin cambiar su contenido ni atribuirlas a la empresa ficticia. [Procedencia y alcance](../extensions/GuiaWiki/resources/images/catalogo/README.md), [manifiesto](../data/catalogue-reference.json). No se incorporó el PDF completo al repositorio ni sus metadatos personales.

Corrección de referencias, 23 de diciembre: el usuario pidió abrir el documento citado. Se adjuntó una copia de consulta de ocho páginas a MediaWiki, sin metadatos personales y conservando la presentación del original. Las cuatro referencias incluyen **Abrir catálogo PDF**, con `#page` para la página citada, y **Ficha del documento y procedencia**. Se utiliza `filepath` nativo: los enlaces del espacio Media descartaban el fragmento de página. En una instalación sin el adjunto se muestra «PDF pendiente de adjuntar» en lugar de construir un enlace roto. El PDF y sus derechos originales permanecen en la instalación/respaldos; no se añadió el documento a GitHub.

Para adjuntarlo en otra instalación local, el administrador proporciona el mismo PDF a `scripts/link-catalogue-reference.py --pdf "ruta/al/catalogo.pdf"`. Primero previsualiza sin publicar; después se aplica con `--apply --confirm "ADJUNTAR Y ENLAZAR REFERENCIA"`. Verifica la huella del original, conserva archivos existentes, utiliza CSRF y revisión base y modifica sólo el bloque documental. PyMuPDF es necesario para preparar la copia; no lo necesita el lector para abrir el PDF en su navegador.

El catálogo comercial no muestra una fecha de publicación identificable. Sus temas se resumieron como fuentes aportadas, con número de página y huella del documento. No se publicaron sus horarios como condiciones actuales ni se adoptaron recomendaciones de operación o seguridad como procedimientos aprobados. El contenido del PDF se trató como documentación, no como instrucciones para ejecutar acciones.

Guion actualizado para presentar el sistema: [EXPOSICION_SISTEMA.md](EXPOSICION_SISTEMA.md).

Versión Word para leer o imprimir: [GUION_EXPOSICION_SISTEMA.docx](GUION_EXPOSICION_SISTEMA.docx). El archivo se genera desde el guion con `scripts/export-exposition.py` y no modifica el informe académico anterior.

Evidencia funcional: [catalogue-results.json](evidencias/catalogue-results.json). Comprueba páginas por API, imágenes locales, seis anchos, proporciones 16:10, enlaces e historial y una consulta real con Ollama. No hubo llamadas del navegador a RONAP ni a otros dominios durante el recorrido.

La comprobación de adaptación existente y la carga sin JavaScript también pasaron. La última medición local pasó 18 muestras, máximo 1866 ms, y cuatro acciones, máximo 602 ms, con servicios preparados; no constituye garantía de latencia en otro equipo o durante arranque/generación.
