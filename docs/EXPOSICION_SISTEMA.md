# Cómo exponer el sistema GuíaWiki Amazonía

Guion de 8–10 minutos centrado en la demostración del software. No necesitas leer todo literalmente: memoriza la idea principal de cada pantalla. La entrega acordada es local.

## Antes de comenzar

Ejecuta `main.py` con Run y abre `http://localhost:8080/index.php?title=Especial:GuiaWiki`. Prepara una sesión con un guía y otra con un administrador; para demostrar dos autores usa otro perfil en una ventana privada. Las credenciales están en archivos locales privados: no los proyectes. Comprueba una consulta de GuíaIA antes de entrar a clase para que el modelo esté preparado.

## 1. Presentación — 40 segundos

**Pantalla:** Inicio.

**Puedes decir:**

«Presentamos GuíaWiki Amazonía, una plataforma de gestión del conocimiento para una comunidad de guías turísticos de Madre de Dios. El escenario corresponde a Amazonía Expediciones S.A.C., una empresa ficticia utilizada con fines académicos. Nuestro tema es Wikis, Foros y Comunidades, y el motor del sistema es MediaWiki real.»

«El objetivo es que una experiencia o una duda pueda convertirse en conocimiento consultable, con fuentes, autores e historial.»

**Señala:** buscador, navegación, artículos, conversaciones y botón compacto GuíaIA. Las cifras vienen de MediaWiki; evita aprenderte cantidades que pueden cambiar al editar.

## 2. Búsqueda y fuentes — 1 minuto

**Haz:** busca `Sandoval` y abre **Lago Sandoval — referencia documentada**. Muestra su fuente y luego abre **Catálogo de actividades de Tambopata — referencia aportada**.

**Puedes decir:**

«Aquí buscamos en el conocimiento publicado. Los resultados abren páginas reales de MediaWiki. Esta ficha conserva referencias documentales para que otro integrante pueda contrastar lo escrito.»

«También incorporamos temas y fotografías del catálogo de actividades aportado. Identificamos su procedencia y sus páginas. Lo tratamos como una referencia comercial sin fecha identificada: sus horarios o recomendaciones no se convierten automáticamente en procedimientos de nuestra empresa ficticia.»

**Sobre el diseño:** «La interfaz utiliza Citizen y plantillas propias. Priorizamos lectura, búsqueda y participación. Las fotografías ayudan a contextualizar el conocimiento del territorio.»

## 3. La Wiki y la edición colaborativa — 1 minuto y 30 segundos

**Haz:** inicia sesión como guía, crea un artículo de práctica con un nombre único, por ejemplo `Práctica de exposición 23 diciembre`. Escribe dos frases propias, muestra la **previsualización** y confirma el guardado. Añade una frase desde la segunda cuenta. Abre **Historial** y compara las revisiones.

**Texto de práctica:**

> Esta página es una práctica académica de edición colaborativa. Registramos una observación como propuesta y conservamos su fuente antes de incorporarla a un contenido de referencia.

**Puedes decir:**

«Una Wiki permite construir y mantener páginas entre varios participantes. MediaWiki registra quién realizó cada cambio y conserva las versiones. Aquí podemos comparar lo añadido por cada persona. La previsualización permite revisar antes de publicar, y una restauración también queda registrada como una nueva revisión.»

«Los grupos guía, coordinador y moderador pueden colaborar en artículos respetando las protecciones. La administración y los archivos tienen permisos específicos comprobados en el servidor.»

**Si el tiempo es corto:** utiliza un artículo de práctica ya preparado y muestra sus revisiones. No simules un cambio que no realizaste.

## 4. Foros y comunidad — 1 minuto

**Haz:** abre **Foros de discusión**, prepara una pregunta y previsualiza. Ejemplo: `¿Cómo distinguimos una experiencia relatada de una fuente verificada?`. Responde desde otra cuenta y muestra autor, firma e historial. Después abre **Comunidad de guías** y las contribuciones de un perfil.

**Puedes decir:**

«El foro organiza conversaciones que pueden consultarse después. Usamos las páginas de discusión y las herramientas oficiales de DiscussionTools. Cada aporte conserva su autoría. La comunidad reúne perfiles públicos y enlaces a sus contribuciones, lo que permite conocer quién participa en la construcción del conocimiento.»

«Los perfiles de demostración son ficticios; no representan trabajadores reales entrevistados.»

## 5. GuíaIA y la innovación principal — 1 minuto y 30 segundos

**Haz:** abre GuíaIA desde el botón compacto. Pregunta `¿Qué dice la referencia documentada sobre Lago Sandoval?`. Muestra el fragmento, el enlace al artículo y la revisión. En una discusión preparada, muestra **Convertir discusión en propuesta Wiki**, revisa el texto y explica el traslado al editor.

**Puedes decir:**

«GuíaIA obtiene contenido autorizado de MediaWiki y consulta un modelo local real. En las consultas generales presenta un fragmento literal verificado seleccionado por el modelo y su fuente. Las indicaciones de uso y la búsqueda por reglas están identificadas; no las presentamos como respuestas generadas.»

«También ofrece propuestas de resumen, traducción, redacción y preguntas de aprendizaje. Esas propuestas necesitan revisión humana. El asistente no publica por su cuenta.»

«Nuestro ciclo de innovación es: una persona pregunta, la comunidad aporta, GuíaIA ayuda a organizar la conversación y un integrante revisa y publica un artículo. Así el aporte queda disponible para futuras búsquedas.»

**Punto clave:** la conversación no se convierte en un hecho aprobado sólo porque exista una propuesta de IA. Conserva atribución, desacuerdos y asuntos pendientes.

## 6. Documentos, permisos y moderación — 1 minuto

**Haz:** abre **Biblioteca documental**, muestra un archivo público y el acceso a documentos privados. Con la cuenta autorizada muestra los grupos permitidos. Desde otra cuenta, demuestra una denegación de acceso preparada previamente.

**Puedes decir:**

«Los documentos públicos se gestionan con MediaWiki. Para documentos restringidos comprobamos el acceso al listar, descargar y procesar. Un PDF con texto puede consultarse con las herramientas autorizadas. Las cargas pasan por el antivirus.»

«El filtro de lenguaje se comprueba antes de guardar en el servidor. Una advertencia visual ayuda al usuario, pero la protección no depende de ocultar palabras con estilos.»

**Opcional:** muestra una advertencia en un borrador sin publicarlo. No uses insultos en voz alta ni presentes el filtro como un sistema capaz de comprender todo contexto.

## 7. Administración y arquitectura — 1 minuto

**Haz:** entra como administrador y muestra el panel. Contrasta una cifra con **Estadísticas** o con el historial. Explica el entorno sin abrir `.env`.

**Puedes decir:**

«MediaWiki aporta autenticación, edición, revisiones, categorías, búsqueda y archivos. Nuestro desarrollo añade el portal, la identidad visual, la navegación y las herramientas de asistencia y control integradas mediante una extensión propia.»

«La arquitectura utiliza PHP y MariaDB. GuíaIA tiene un backend separado y un modelo Ollama local. También probamos una instalación Docker Compose con almacenamiento persistente, colaboración y consulta de IA. Reiniciamos sus servicios y comprobamos que se conservaron una revisión y un archivo.»

«El proyecto se presenta localmente, como indicó el docente. GitHub almacena el código; no lo confundimos con un servidor de ejecución.»

## 8. Cierre — 30 segundos

«El sistema demuestra los tres componentes del tema: la Wiki conserva el conocimiento versionado; los foros permiten discutirlo; y la comunidad aporta personas, roles y contribuciones. GuíaIA facilita encontrar y preparar contenidos, manteniendo las fuentes y la revisión humana. Lo que mostramos son funciones ejecutadas sobre MediaWiki real.»

## Respuestas breves para el ingeniero

| Pregunta | Respuesta |
| --- | --- |
| ¿Qué desarrollaron ustedes? | La extensión GuíaWiki, portal y plantillas, navegación, integración contextual de IA, moderación adicional y gestión autorizada de documentos privados. MediaWiki aporta el motor y sus funciones nativas. |
| ¿Cómo prueban que es MediaWiki? | Editores nativos, historial, comparación, categorías, API y página de versión. |
| ¿La IA inventa? | Puede equivocarse. Las consultas locales muestran fragmentos literales contrastados; otras salidas son propuestas para revisar. Una cita por sí sola no valida cualquier afirmación. |
| ¿Todo lo interactivo usa IA? | No. Búsqueda ampliada, consejos y filtro de palabras tienen reglas identificadas. La generación requiere el modelo real y una acción del usuario. |
| ¿Por qué utilizar el PDF? | Aporta temas y fotografías para contextualizar Madre de Dios, con procedencia explícita. No se asumió que su oferta siga vigente. |
| ¿Copiaron la web de referencia? | No. Se revisaron alternativas de MediaWiki y se conservaron Citizen y plantillas propias. No se copiaron código, marca, imágenes ni composición de RONAP. |
| ¿La información científica está verificada? | Se contrastaron nombres bibliográficos con GBIF/Kew y referencias territoriales con SERNANP. Eso no identifica automáticamente una especie en una foto ni confirma un avistamiento. |
| ¿Por qué no está en cloud? | El alcance acordado con el docente es local. Un despliegue independiente sería otra entrega. |

## Si ocurre un problema en clase

Si el modelo tarda o falla, utiliza la búsqueda nativa y muestra las fuentes; explica la diferencia sin fingir una respuesta. Si no puedes editar una página, comprueba cuenta, grupo y protección. Si se interrumpe un guardado, revisa el historial antes de repetirlo. Conserva capturas y las evidencias de pruebas como respaldo, identificándolas como ejecuciones previas.
