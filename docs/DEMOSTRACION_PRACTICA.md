# Demostración práctica de la comunidad

La empresa, los perfiles y las experiencias son ficticios. Las páginas, autores de las ediciones, firmas, comentarios y versiones existen realmente en MediaWiki. No se han fabricado fechas de publicaciones pasadas ni cifras de participación.

## Qué se amplió

Se publicaron ocho experiencias: interpretación de Sandoval, duda sobre “ave aguja”, relevo documental del equipo, bienvenida al visitante, consulta cultural, documentación entre compañeros, convivencia y primera contribución. Cada experiencia tiene una versión del autor y una revisión de otro compañero. La portada selecciona hasta seis experiencias con fotografías diferentes para la bitácora; la biblioteca permite consultar todas.

Se completaron ocho artículos iniciales con resúmenes, fotos, tablas de ejemplo y lecturas relacionadas. Las quince conversaciones genéricas se transformaron en intercambios de práctica con tres participantes firmados por tema. Los ocho perfiles ficticios ahora explican su especialidad, su forma de colaborar y un caso propio. El directorio mantiene las contribuciones calculadas por MediaWiki y los comentarios indexados por DiscussionTools.

Las tres nuevas fotografías de Internet se almacenan como archivos nativos con licencia y autor, junto con las imágenes de referencia ya disponibles. Las fotografías no se presentan como evidencias del relato. No se emplearon retratos de personas reales para representar a trabajadores ficticios.

## Recorrido para exponer

1. Abre la portada y localiza **Bitácora del equipo**. Explica que las tarjetas enlazan artículos existentes; la foto y el resumen proceden de contenido autorizado de la wiki.
2. Abre **Una pausa para interpretar el lago Sandoval**. Recorre situación, acciones, aprendizaje y revisión de un compañero. Distingue la experiencia ficticia de la fuente institucional.
3. En **Historial**, compara la versión de Ana con la de Luis. Se verá el apartado de revisión añadido por otro usuario. Comparar una versión consigo misma muestra legítimamente “Sin diferencias”; para demostrar colaboración selecciona dos revisiones distintas.
4. Abre **Foros → Experiencias profesionales**. Hay tres intervenciones firmadas, enlaces al conocimiento y herramientas nativas de respuesta. Los participantes son cuentas ficticias que publicaron realmente en esta instalación.
5. Abre el perfil de un participante y consulta **Contribuciones**. Las cifras y los enlaces son nativos; no forman parte de una maqueta.
6. Consulta una experiencia con GuíaIA. La fuente lleva un aviso de ficción; no debe utilizarse para acreditar un avistamiento ni un procedimiento real. Las referencias científicas e institucionales conservan su identificación propia.

## Preservación y reproducción

Antes de publicar se creó un respaldo. `data/community-demo.json` contiene los textos y sus etapas. `scripts/publish-community-demo.py` primero previsualiza sin escribir; la publicación requiere `--apply --confirm "PUBLICAR DEMOSTRACION FICTICIA"`, usa las cuentas locales, CSRF, permisos de servidor y revisión base. No exporta credenciales.

Un texto inicial sólo se amplía si coincide con la huella de la semilla original. Si un usuario ya lo modificó, se conserva y se registra como omitido. Las páginas nuevas sólo se crean si no existen. Una marca final evita repetir la demostración o añadir firmas duplicadas. Los textos anteriores permanecen en el historial de cada página.

Los instaladores local y Docker importan las fotos y ejecutan `scripts/seed-community.php` después de la semilla base. Esta variante utiliza los servicios y permisos nativos, transforma las firmas con el autor correspondiente y conserva contenidos existentes. Se verificó en una base restaurada aislada y se repitió sin nuevas escrituras. Esto no constituye una reconstrucción nueva de Docker.

Los ocho perfiles tienen además un formato profesional: cargo, biografía, trayectoria, habilidades, idiomas y responsabilidades. Una nota visible al pie identifica los datos laborales como ficticios, sin repetir advertencias en cada sección. El directorio muestra habilidades y mantiene el contador de contribuciones nativas separado de la trayectoria inventada. El paquete `data/professional-profiles.json` se genera con `scripts/build-professional-profiles.py`; el publicador acepta `--pack professional-profiles.json` y la semilla incorpora esta ampliación después de los casos iniciales. Conserva las páginas de usuario, sus cuentas y su historial.

Las notas de experiencias no son instrucciones oficiales de operación, seguridad ni visitas a comunidades. La información factual enlaza las fuentes consultadas, mientras los relatos y conversaciones se presentan como ejercicios.
