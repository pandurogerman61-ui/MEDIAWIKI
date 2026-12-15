# PROYECTO DE SOFTWARE: GUÍAWIKI AMAZONÍA

## 1. Rol que debes asumir

Actúa como un equipo profesional de desarrollo de software integrado por especialistas en:

- Ingeniería de software.
- Desarrollo Full Stack.
- MediaWiki.
- PHP y MariaDB.
- Inteligencia artificial generativa.
- Diseño UX/UI.
- Cloud Computing.
- Docker y DevOps.
- Ciberseguridad.
- Administración de bases de datos.
- Pruebas y aseguramiento de calidad.

Tu misión es desarrollar un sistema web empresarial real, funcional, moderno, seguro, mantenible y preparado para su despliegue en la nube.

No quiero únicamente una propuesta, documentación teórica, interfaces estáticas o ejemplos de código. Debes trabajar directamente sobre los archivos del proyecto, implementar las funcionalidades, ejecutar el sistema y comprobar su funcionamiento.

## 2. Contexto académico

El proyecto corresponde a una presentación universitaria de Ingeniería Informática y de Sistemas.

El tema asignado es:

**Wikis, Foros y Comunidades — MediaWiki.**

Los requisitos principales del docente y del grupo son:

- Desarrollar una solución informática aplicada a una empresa real o ficticia.
- Utilizar MediaWiki como tecnología principal.
- Crear una comunidad profesional que pueda compartir conocimientos y comunicarse.
- Integrar inteligencia artificial.
- Permitir publicar, compartir y consultar información.
- Desarrollar inicialmente el sistema de manera local.
- Desplegar posteriormente el sistema en la nube.
- Permitir el acceso desde cualquier dispositivo conectado a internet.
- Garantizar que el sistema no dependa de que la laptop del desarrollador permanezca encendida.
- Presentar una demostración funcional.
- Explicar qué problema empresarial resuelve.
- Demostrar qué mejoras aporta.
- Presentar el sistema como una solución que podría ofrecerse comercialmente.

## 3. Información del proyecto

Nombre comercial: GuíaWiki Amazonía.

Empresa ficticia: Amazonía Expediciones S.A.C.

Ubicación: Madre de Dios, Perú.

Sector empresarial: turismo amazónico.

Usuarios principales:

- Guías turísticos.
- Coordinadores de turismo.
- Personal administrativo.
- Nuevos trabajadores.
- Moderadores.
- Administradores.

Eslogan:

Conectando guías, compartiendo experiencias.

Título académico:

Desarrollo e implementación de una plataforma web colaborativa basada en MediaWiki con integración de inteligencia artificial para la gestión del conocimiento y comunicación de una comunidad de guías turísticos de Madre de Dios.

Identificar claramente que la empresa y sus datos iniciales son ficticios y corresponden a una demostración académica.

## 4. Problemática empresarial

La empresa ficticia Amazonía Expediciones S.A.C. presenta una situación simulada en la que sus guías turísticos comparten información mediante conversaciones, aplicaciones de mensajería y documentos dispersos.

Esto dificulta:

- Localizar información histórica.
- Compartir experiencias profesionales.
- Mantener actualizados los procedimientos.
- Consultar rutas y destinos.
- Resolver preguntas frecuentes.
- Capacitar a nuevos guías turísticos.
- Organizar documentos.
- Conservar el conocimiento de los trabajadores.
- Identificar quién modificó determinada información.
- Coordinar discusiones sobre temas específicos.

La solución consiste en implementar una plataforma colaborativa centralizada basada en MediaWiki, complementada con foros, gestión de comunidades e inteligencia artificial.

No inventar encuestas, entrevistas, estadísticas empresariales ni resultados de investigación.

## 5. Arquitectura tecnológica obligatoria

Utilizar:

- MediaWiki real como motor principal.
- Una versión LTS de MediaWiki con soporte de seguridad vigente.
- PHP en una versión compatible.
- MariaDB como base de datos.
- Apache o Nginx.
- Docker y Docker Compose.
- HTML5, CSS3 y JavaScript.
- APIs oficiales de MediaWiki.
- Git y GitHub.
- Un servicio backend para la integración de inteligencia artificial.
- Herramientas automatizadas de pruebas cuando estén disponibles.

Verificar las versiones actuales y su compatibilidad mediante documentación oficial.

No desarrollar una imitación de MediaWiki desde cero.

No utilizar WordPress como reemplazo.

No modificar innecesariamente el código fuente interno de MediaWiki.

Utilizar extensiones, skins, hooks, APIs y mecanismos oficiales de personalización.

Fijar las versiones de las dependencias para obtener una instalación reproducible.

Diseñar una arquitectura modular que pueda ejecutarse inicialmente en Windows mediante Docker Desktop y posteriormente en un servidor Linux en la nube.

## 6. Análisis del entorno de desarrollo

Antes de comenzar:

- Inspeccionar la carpeta de trabajo.
- Identificar el sistema operativo.
- Verificar si Docker está instalado.
- Verificar Docker Compose.
- Verificar Git.
- Verificar WSL 2 cuando corresponda.
- Identificar dependencias faltantes.
- Analizar la compatibilidad de MediaWiki y sus extensiones.
- Diseñar la arquitectura.
- Definir las fases de implementación.
- Identificar riesgos y bloqueos.

Crear los archivos:

- AGENTS.md
- docs/PLAN.md
- PROGRESS.md
- README.md

AGENTS.md debe conservar las reglas generales del proyecto.

docs/PLAN.md debe contener las etapas de implementación.

PROGRESS.md debe registrar las tareas completadas, pendientes, bloqueadas, resultados y evidencias.

Después del análisis, comenzar directamente la implementación.

## 7. Identidad visual y experiencia de usuario

Crear una interfaz profesional inspirada en la Amazonía peruana.

Utilizar una identidad visual basada en:

- Verde bosque.
- Verde esmeralda.
- Blanco.
- Tonos crema.
- Colores naturales.
- Fotografías amazónicas autorizadas.
- Tipografías legibles.
- Iconografía profesional y consistente.

La plataforma debe tener personalidad propia y no parecer una copia directa de Wikipedia.

Desarrollar:

- Logotipo original de GuíaWiki Amazonía.
- Encabezado institucional.
- Menú lateral organizado.
- Buscador principal.
- Navegación responsive.
- Tarjetas informativas.
- Componentes reutilizables.
- Formularios bien diseñados.
- Estados de carga.
- Estados vacíos.
- Mensajes de error.
- Confirmaciones de acciones.
- Pie de página.
- Modo claro.
- Modo oscuro si es compatible y no perjudica las funciones principales.

La interfaz debe estar en español.

Adaptar el diseño a:

- Celulares.
- Tablets.
- Laptops.
- Computadoras de escritorio.

Aplicar buenas prácticas de accesibilidad, contraste, navegación mediante teclado y estructura semántica.

No utilizar botones decorativos que no ejecuten ninguna acción.

## 8. Módulo de inicio

Desarrollar una página principal que incluya:

- Presentación de GuíaWiki Amazonía.
- Información de la empresa ficticia.
- Buscador de conocimientos.
- Artículos destacados.
- Rutas turísticas destacadas.
- Categorías principales.
- Discusiones recientes.
- Avisos de la comunidad.
- Actividad de los integrantes.
- Documentos recientes.
- Acceso a GuíaIA.
- Acceso a perfiles.
- Registro e inicio de sesión.
- Indicadores obtenidos del sistema real.

Toda información dinámica debe provenir de MediaWiki o de los servicios integrados.

## 9. Módulo Wiki

Este será el núcleo principal del proyecto.

Implementar las funcionalidades reales de MediaWiki:

- Creación de artículos.
- Consulta de artículos.
- Edición colaborativa.
- Edición visual mediante una extensión compatible.
- Edición mediante código wiki.
- Historial de modificaciones.
- Comparación de versiones.
- Restauración de versiones anteriores.
- Identificación de colaboradores.
- Organización mediante categorías.
- Enlaces internos.
- Referencias bibliográficas.
- Imágenes.
- Archivos adjuntos.
- Páginas de discusión.
- Seguimiento de artículos.
- Protección de páginas.
- Registro de contribuciones.
- Búsqueda de contenidos.

Organizar la Wiki en las siguientes categorías:

1. Rutas turísticas.
2. Destinos amazónicos.
3. Flora.
4. Fauna.
5. Cultura local.
6. Atención al turista.
7. Buenas prácticas.
8. Equipamiento.
9. Capacitación.
10. Procedimientos empresariales.
11. Experiencias de los guías.
12. Preguntas frecuentes.

Los usuarios autorizados deben poder aportar y actualizar conocimientos.

## 10. Módulo de rutas y destinos turísticos

Implementar una sección especializada para consultar rutas y destinos.

Cada artículo podrá contener:

- Nombre del destino.
- Descripción.
- Ubicación general.
- Fotografías.
- Características.
- Actividades turísticas.
- Recomendaciones.
- Equipamiento.
- Consideraciones ambientales.
- Referencias.
- Autor y última modificación.

Utilizar plantillas de MediaWiki para mantener una estructura uniforme.

Incluir destinos como ejemplos:

- Lago Sandoval.
- Reserva Nacional Tambopata.
- Collpas de guacamayos.
- Río Madre de Dios.
- Bosques amazónicos.
- Senderos interpretativos.

Los datos reales sobre destinos deben estar respaldados por fuentes verificables.

No inventar horarios oficiales, tarifas, restricciones, coordenadas ni condiciones actuales de acceso.

Los datos simulados deben identificarse claramente como demostraciones.

## 11. Módulo de foros y comunicación

Implementar un sistema de discusión integrado con MediaWiki.

Evaluar la extensión WikiForum.

Si no es compatible con la versión seleccionada, utilizar DiscussionTools y espacios de discusión organizados o desarrollar una extensión compatible cuando resulte técnicamente viable.

El módulo debe permitir:

- Crear temas.
- Publicar preguntas.
- Responder publicaciones.
- Compartir experiencias.
- Organizar discusiones por categorías.
- Buscar discusiones.
- Identificar autores.
- Mostrar fechas.
- Consultar publicaciones recientes.
- Seguir discusiones.
- Recibir notificaciones cuando estén disponibles.
- Moderar publicaciones.
- Reportar contenido inapropiado cuando sea viable.
- Cerrar o proteger discusiones según permisos.
- Relacionar artículos con sus discusiones.

Categorías sugeridas del foro:

- Consultas generales.
- Rutas y destinos.
- Experiencias profesionales.
- Flora y fauna.
- Equipamiento turístico.
- Atención a visitantes.
- Capacitación.
- Sugerencias para la empresa.
- Avisos de la comunidad.

No presentar páginas de discusión como mensajería instantánea.

Si se incorpora un chat adicional, tratarlo como una función opcional y no como reemplazo del foro.

## 12. Módulo de comunidad de guías

Desarrollar un directorio profesional de integrantes.

Cada guía podrá disponer de:

- Nombre de usuario.
- Fotografía de perfil opcional.
- Presentación profesional.
- Especialidad.
- Idiomas.
- Experiencia declarada.
- Artículos publicados.
- Contribuciones.
- Participación en discusiones.
- Contenido seguido.

Permitir:

- Registro de usuarios.
- Inicio de sesión.
- Cierre de sesión.
- Edición de perfil.
- Consulta del directorio.
- Búsqueda de integrantes.
- Visualización de contribuciones.
- Notificaciones compatibles.
- Reconocimiento de colaboradores mediante información real.

Utilizar los mecanismos de autenticación de MediaWiki.

No crear sistemas de autenticación duplicados innecesariamente.

No publicar datos personales sensibles, contraseñas, documentos de identidad ni correos privados.

## 13. Módulo de documentos y archivos

Implementar una biblioteca documental colaborativa.

Permitir, según permisos:

- Subir imágenes.
- Subir archivos PDF.
- Publicar manuales.
- Compartir documentos autorizados.
- Consultar archivos.
- Descargar archivos.
- Organizar por categorías.
- Identificar autores.
- Registrar modificaciones.
- Vincular documentos con artículos.
- Buscar documentos.

Evaluar la incorporación de formatos adicionales únicamente cuando sean necesarios y puedan gestionarse de forma segura.

Implementar:

- Validación de formatos.
- Límites de tamaño.
- Restricciones de carga.
- Control de permisos.
- Protección frente a archivos maliciosos.
- Almacenamiento persistente.

Los documentos deben conservarse después de reiniciar los servicios.

## 14. GuíaIA: asistencia contextual, búsqueda y moderación inteligente

Desarrollar GuíaIA como un asistente integrado en las tareas de GuíaWiki Amazonía. Su interacción principal estará en las páginas, el buscador y el editor. No será obligatorio abrir un chat independiente ni mantener un historial de conversación.

### Asistencia y navegación

- Incluir un acceso a ayuda desde cualquier página, utilizable con teclado y en celulares.
- Ofrecer acciones para encontrar contenidos, participar en foros y consultar perfiles y contribuciones; creación de artículos y carga de documentos solo para administración.
- Explicar los pasos de registro, edición, previsualización, publicación y consulta del historial.
- Abrir los formularios reales de MediaWiki y conservar su autenticación, permisos y validaciones.
- Identificar las instrucciones preparadas y los enlaces de navegación como ayuda de uso, sin presentarlos como generación de IA.

### Búsqueda y consultas sobre conocimientos

- Buscar artículos, rutas, discusiones, documentos y perfiles mediante los mecanismos reales de MediaWiki.
- Mostrar resultados enlazados y ofrecer búsqueda completa con filtros y paginación nativos.
- Permitir solicitar una explicación de los resultados o una respuesta con fuentes mediante un proveedor generativo real.
- Recuperar únicamente contenido permitido para el usuario y atribuir las fuentes con enlaces obtenidos del servidor.
- Informar cuando no haya fuentes suficientes y evitar fuentes o enlaces inventados.

### Herramientas de lectura y redacción

- Situar acciones de resumen y explicación junto a los artículos.
- Incluir en el editor acciones para mejorar la redacción, traducir y revisar el tono de un borrador.
- Presentar las respuestas como propuestas generadas, sujetas a revisión y sin carácter oficial.
- Mostrar primero el resultado y pedir confirmación antes de sustituir un borrador.
- Conservar los cambios del usuario si modifica el borrador mientras espera la respuesta.
- Publicar o enviar información solamente mediante una acción explícita del usuario, con permisos y token CSRF. No afirmar que una acción se ejecutó sin comprobar su resultado.

### Moderación

- Advertir durante la escritura sobre términos no permitidos según reglas revisables.
- Comprobar el contenido y el resumen de edición en el servidor antes de guardar, incluso si se usa la API directamente.
- Aplicar la validación a descripciones de archivos durante la carga.
- Ofrecer reemplazo por `****` en el borrador con confirmación y revisión previa; no ocultar con CSS texto que siga expuesto en el historial.
- Mantener el análisis del contexto por IA como ayuda al moderador. No sustituir la revisión humana en casos dudosos ni afirmar que el sistema detecta todo acoso.
- Diferenciar expresamente el filtro determinista de las funciones de IA.

### Proveedor, privacidad y límites

- Usar Qwen2.5 1.5B Instruct mediante Ollama local como opción gratuita seleccionada, sin clave API. Conservar Gemini y OpenAI como adaptadores opcionales, sin activarlos automáticamente.
- Conservar claves y comunicaciones con proveedores exclusivamente en el backend.
- Deshabilitar inicialmente el envío externo hasta configurarlo y autorizarlo.
- No consumir recursos facturables sin autorización. Verificar cuotas y condiciones actuales antes de activar un proveedor.
- Limitar tamaño del contexto, solicitudes, tiempo de espera y concurrencia.
- Tratar consultas, documentos y artículos como datos no confiables, sin permitir que cambien las instrucciones internas ni concedan permisos.
- Mostrar errores reales y estados de carga. No generar respuestas ficticias cuando falte una clave o falle el servicio.
- Evitar almacenar conversaciones sensibles innecesarias.
- Incorporar extracción y resumen de PDF únicamente después de implementar su recuperación autorizada y verificarla; no atribuir esa capacidad a una carga de archivos por sí sola.

### Verificación

Comprobar búsqueda, orientación, acciones del editor, moderación previa, ausencia de revisiones rechazadas, controles de acceso, confirmaciones y conservación de borradores. Verificar la generación contra el modelo local real mediante scripts/verify-local-ai.py antes de declararla operativa. Las pruebas de contrato simuladas se identifican por separado. Una futura API externa necesita clave y habilitación expresa.

## 15. Módulo de avisos y novedades

Crear una sección para que los usuarios autorizados puedan publicar:

- Comunicados internos.
- Capacitaciones.
- Novedades.
- Recomendaciones.
- Actualizaciones de procedimientos.
- Información relevante para los guías.

Incluir fecha, autor, categoría y contenido.

No confundir los avisos colaborativos con un sistema de alertas de emergencia.

## 16. Roles y permisos

Configurar como mínimo cinco tipos de usuarios.

### Visitante

- Iniciar sesión antes de acceder al contenido local.
- Consultar la vista temporal pública de solo lectura cuando reciba un enlace habilitado.
- Solicitar una cuenta al administrador.

### Guía turístico

- Leer y buscar contenido publicado.
- Participar en foros.
- Editar únicamente su propio perfil.
- Consultar GuíaIA.

### Coordinador

- Publicar avisos y páginas institucionales autorizadas.
- Supervisar contenidos.
- Gestionar procedimientos autorizados.
- Revisar contribuciones.

### Moderador

- Moderar discusiones.
- Revisar publicaciones.
- Gestionar contenido inapropiado.
- Proteger discusiones según permisos.

### Administrador

- Editar artículos y documentos.
- Administrar usuarios.
- Administrar grupos.
- Configurar permisos.
- Proteger y eliminar páginas.
- Supervisar el sistema.
- Consultar indicadores.
- Administrar las configuraciones permitidas.

Utilizar los mecanismos oficiales de permisos de MediaWiki.

La lectura y búsqueda son públicas. La instalación local de demostración permite editar artículos y foros sin iniciar sesión mediante `GUIAWIKI_ALLOW_ANONYMOUS_EDITS=true`; Docker mantiene esa opción desactivada por defecto. El registro público, las cargas anónimas, la administración y los documentos privados siguen protegidos. Las cuentas registradas conservan los permisos definidos por sus grupos.

Los controles deben aplicarse desde el servidor.

No limitar la seguridad a ocultar botones en la interfaz.

Verificar que los usuarios sin autorización no puedan acceder mediante URLs directas o peticiones a las APIs.

## 17. Panel administrativo

Implementar un panel de administración con indicadores reales:

- Usuarios registrados.
- Artículos disponibles.
- Categorías.
- Ediciones realizadas.
- Discusiones.
- Archivos publicados.
- Actividad reciente.
- Colaboradores activos.
- Registros de moderación.
- Estado de los servicios.
- Uso de inteligencia artificial, si puede medirse de manera segura.

Permitir acceder a las herramientas administrativas de MediaWiki.

Utilizar gráficos cuando existan datos reales.

No inventar estadísticas, porcentajes de crecimiento o mejoras empresariales.

Proteger el panel mediante permisos.

## 18. Buscador general

Implementar una experiencia de búsqueda que permita localizar:

- Artículos.
- Destinos.
- Rutas.
- Flora y fauna.
- Discusiones.
- Documentos.
- Categorías.
- Contenido relacionado.

Utilizar mecanismos de búsqueda reales de MediaWiki.

Incluir filtros compatibles, paginación y mensajes cuando no existan resultados.

Diferenciar claramente la búsqueda tradicional de las respuestas generadas mediante inteligencia artificial.

## 19. Base de datos

Utilizar MariaDB con el esquema oficial de MediaWiki.

Requisitos:

- Persistencia de usuarios.
- Persistencia de artículos.
- Persistencia de revisiones.
- Persistencia de categorías.
- Persistencia de archivos y registros.
- Persistencia de discusiones.
- Configuración segura de credenciales.
- Migraciones oficiales para extensiones.
- Copias de seguridad.
- Procedimientos de recuperación.

No duplicar tablas nativas sin necesidad.

Si se requieren tablas personalizadas, utilizar mecanismos oficiales de extensiones o migraciones correctamente documentadas.

Generar un diagrama simplificado de las entidades principales.

No exponer el puerto de la base de datos públicamente en producción.

## 20. Desarrollo local

Preparar una instalación local reproducible mediante Docker Compose.

Crear los archivos necesarios:

- docker-compose.yml
- Dockerfile cuando corresponda.
- .env.example
- .gitignore
- Configuración de MediaWiki.
- Configuración de las extensiones.
- Configuración del servicio de inteligencia artificial.
- Scripts de instalación.
- Scripts de inicialización.
- Scripts de respaldo.
- Scripts de restauración.

Configurar almacenamiento persistente mediante volúmenes.

La instalación debe poder iniciarse siguiendo instrucciones claras desde Windows.

Documentar los comandos exactos.

Definir una dirección local, por ejemplo:

http://localhost:8080

Comprobar realmente que MediaWiki abre en el navegador.

Verificar la conexión con MariaDB.

Comprobar la persistencia después de reiniciar los contenedores.

No utilizar comandos destructivos sobre información existente sin autorización.

## 21. Despliegue en la nube

Este es un requisito obligatorio del proyecto.

El sistema debe quedar preparado para ejecutarse en un servidor Linux independiente de la laptop del desarrollador.

Evaluar opciones compatibles de alojamiento:

- Oracle Cloud Infrastructure.
- Amazon Web Services.
- Google Cloud.
- Azure.
- VPS.
- Otros servicios compatibles con PHP, Docker y almacenamiento persistente.

Comparar sus requisitos, disponibilidad, límites, condiciones gratuitas y costos actuales antes de elegir.

No asumir que una cuenta gratuita garantiza funcionamiento permanente.

Priorizar alternativas gratuitas o económicas que permitan mantener los servicios activos y conservar los datos.

Preparar:

- Configuración Docker para producción.
- Proxy inverso.
- Dominio o subdominio.
- Certificado HTTPS.
- Variables de entorno.
- Configuración de firewall.
- Volúmenes persistentes.
- Reinicio automático de servicios.
- Comprobaciones de salud.
- Protección de la base de datos.
- Registro de errores.
- Copias de seguridad.
- Procedimiento de actualización.
- Procedimiento de recuperación.

El servidor debe ejecutar:

- MediaWiki.
- MariaDB.
- Servicio backend de GuíaIA.
- Proxy inverso cuando corresponda.

La arquitectura no debe depender de localhost, túneles temporales ni de la laptop del desarrollador para funcionar públicamente.

GitHub debe utilizarse como repositorio del código fuente, no como reemplazo de un servidor capaz de ejecutar MediaWiki.

Si existen credenciales y autorización para desplegar, realizar el despliegue.

Si no existe una cuenta de alojamiento disponible, generar una guía completa para desplegar el sistema y marcar esta etapa como pendiente.

No crear infraestructura facturable ni registrar servicios de pago sin autorización.

### Criterios de aceptación del despliegue

- El sistema dispone de una URL externa.
- La URL utiliza HTTPS.
- Es accesible desde otra red de internet.
- Es accesible desde celulares y computadoras.
- Los usuarios autorizados pueden iniciar sesión.
- Los artículos y documentos persisten.
- Los foros funcionan.
- La inteligencia artificial funciona si está configurada.
- Los servicios no dependen de que la laptop esté encendida.
- El servidor conserva los datos después de reiniciarse.

Realizar una prueba final con la laptop de desarrollo apagada y utilizando otro dispositivo.

No declarar completado el despliegue si solamente funciona localmente.

## 22. Seguridad general

Aplicar:

- Autenticación segura.
- Control de acceso.
- Protección CSRF.
- Prevención de XSS.
- Prevención de inyecciones SQL.
- Validación de entradas.
- Configuración segura de sesiones.
- Protección de credenciales.
- Variables de entorno.
- HTTPS.
- Restricciones de archivos.
- Protección contra spam.
- Límites de solicitudes.
- Registro de acciones administrativas.
- Actualizaciones de seguridad.
- Configuración segura de errores.

Utilizar los mecanismos de seguridad oficiales de MediaWiki.

No almacenar secretos reales en GitHub.

No incluir contraseñas administrativas conocidas en la versión pública.

No presentar datos ficticios como información privada de trabajadores reales.

## 23. Datos de demostración

Crear contenido inicial coherente con la temática amazónica.

Preparar aproximadamente:

- 25 artículos.
- 12 categorías.
- 15 temas de discusión.
- Respuestas de ejemplo.
- 8 perfiles ficticios.
- 5 avisos.
- Documentos de demostración.
- Ejemplos de historial de edición.
- Ejemplos de colaboración entre usuarios.
- Consultas de prueba para GuíaIA.

Los datos deben estar claramente identificados como contenido académico de demostración.

Utilizar imágenes propias, autorizadas o con licencias compatibles.

No inventar información turística oficial ni procedimientos médicos o de emergencia.

Crear scripts de inicialización reproducibles que no destruyan ni dupliquen información existente.

## 24. Pruebas funcionales

Implementar una estrategia de pruebas manuales y automatizadas.

Comprobar:

- Acceso al portal.
- Registro.
- Inicio y cierre de sesión.
- Roles y permisos.
- Creación de artículos.
- Edición de artículos.
- Historial.
- Restauración de versiones.
- Creación de categorías.
- Publicación de discusiones.
- Respuestas en foros.
- Moderación.
- Edición de perfiles.
- Subida y descarga de documentos.
- Búsqueda.
- Consultas de inteligencia artificial.
- Referencias de la IA a artículos existentes.
- Restricciones de acceso mediante la IA.
- Manejo de errores del proveedor de IA.
- Persistencia de información.
- Reinicio de servicios.
- Diseño móvil.
- Seguridad de operaciones administrativas.
- Acceso público mediante HTTPS.
- Respaldo y restauración.

Utilizar Playwright u otra herramienta compatible cuando resulte viable.

Registrar resultados reales.

Capturar evidencias visuales de las pantallas verificadas.

Corregir los errores críticos antes de considerar terminada una fase.

No inventar pruebas exitosas.

## 25. Rendimiento y calidad

Optimizar el sistema mediante:

- Paginación.
- Caché compatible.
- Optimización de imágenes.
- Reducción de consultas innecesarias.
- Gestión eficiente de archivos.
- Límites de consumo de inteligencia artificial.
- Carga ordenada de componentes.
- Configuraciones adecuadas de producción.

Comprobar la interfaz en resoluciones de:

- 360 píxeles.
- 390 píxeles.
- 768 píxeles.
- 1024 píxeles.
- 1440 píxeles.
- 1920 píxeles.

Corregir desbordamientos, problemas de navegación, textos cortados y errores de diseño.

No inventar resultados de rendimiento.

## 26. Documentación académica y técnica

Crear una carpeta docs con:

- Descripción del proyecto.
- Introducción.
- Contexto empresarial.
- Planteamiento del problema.
- Justificación.
- Objetivo general.
- Objetivos específicos.
- Requisitos funcionales.
- Requisitos no funcionales.
- Arquitectura.
- Diagrama de casos de uso.
- Diagrama de componentes.
- Diagrama de despliegue.
- Diagrama de base de datos.
- Arquitectura de inteligencia artificial.
- Manual de instalación local.
- Manual de despliegue en la nube.
- Manual de usuario.
- Manual de administración.
- Configuración de roles.
- Informe de pruebas.
- Evidencias.
- Matriz de trazabilidad.
- Limitaciones.
- Recomendaciones.
- Mejoras futuras.
- Referencias oficiales.

Generar diagramas Mermaid cuando resulte conveniente.

Redactar en español claro, natural y académico.

Documentar paso a paso los procesos realizados para que el estudiante pueda comprenderlos y explicarlos durante su exposición.

Explicar por qué se utiliza cada tecnología.

No limitar la documentación a listar comandos sin explicar su finalidad.

## 27. Propuesta comercial

Preparar una propuesta para presentar GuíaWiki Amazonía como una solución empresarial.

Explicar:

- Qué problema resuelve.
- Qué usuarios se benefician.
- Cómo mejora la comunicación.
- Cómo conserva el conocimiento empresarial.
- Cómo reduce la dispersión de información.
- Cómo facilita la capacitación.
- Qué aporta la inteligencia artificial.
- Qué ventajas tiene frente a utilizar únicamente grupos de mensajería.
- Cómo puede adaptarse a otras empresas.
- Qué costos tendría su implementación.
- Qué costos tendría su alojamiento.
- Qué costos podría generar la inteligencia artificial.
- Qué servicios de soporte podrían ofrecerse.

Considerar un modelo comercial basado en:

- Implementación.
- Personalización.
- Alojamiento.
- Capacitación.
- Mantenimiento.
- Integración de inteligencia artificial.
- Soporte técnico.

Respetar las licencias del software libre y reconocer que MediaWiki es una tecnología existente sobre la que se desarrolla la solución.

No afirmar que el equipo programó desde cero funcionalidades que pertenecen a MediaWiki.

## 28. Preparación para la sustentación

Crear un guion de demostración práctica de aproximadamente 10 minutos.

Escenario:

Un guía turístico crea un artículo sobre un destino amazónico.

Otro guía ingresa desde un dispositivo diferente, modifica el artículo y agrega una recomendación.

Un tercer integrante consulta el historial y publica una pregunta en el foro.

Otro usuario responde la pregunta.

Posteriormente, se publica un documento autorizado.

Finalmente, se consulta a GuíaIA sobre el contenido publicado y se muestran las fuentes recuperadas.

El administrador demuestra los permisos y las herramientas de moderación.

Se muestra que el sistema se encuentra alojado en internet mediante una URL.

Preparar también:

- Guion de exposición.
- Explicación de la arquitectura.
- Explicación de MediaWiki.
- Diferencia entre Wiki, foro y comunidad.
- Explicación del funcionamiento de la inteligencia artificial.
- Explicación del alojamiento en la nube.
- Comparación entre la situación inicial y la propuesta.
- Preguntas difíciles que podría realizar el docente.
- Respuestas técnicas.
- Procedimiento para compartir la URL y generar un código QR.

Las mejoras cuantitativas deben medirse mediante pruebas y no inventarse.

## 29. Organización de archivos

Mantener una estructura profesional.

Separar:

- Configuraciones.
- Extensiones.
- Skins.
- Servicio de inteligencia artificial.
- Scripts.
- Pruebas.
- Datos de demostración.
- Documentación.
- Configuración de despliegue.
- Respaldos locales excluidos del repositorio.

Mantener el código limpio y documentado.

Evitar archivos innecesarios.

No duplicar funcionalidades sin justificación.

## 30. Fases de implementación

Fase 1: análisis del entorno y preparación.

Fase 2: instalación local de MediaWiki y MariaDB.

Fase 3: configuración inicial y persistencia.

Fase 4: usuarios, autenticación y permisos.

Fase 5: módulo Wiki.

Fase 6: foros y discusiones.

Fase 7: comunidad de guías.

Fase 8: biblioteca documental.

Fase 9: diseño visual y personalización.

Fase 10: panel administrativo.

Fase 11: integración de inteligencia artificial.

Fase 12: datos de demostración.

Fase 13: seguridad y rendimiento.

Fase 14: pruebas funcionales.

Fase 15: despliegue en la nube.

Fase 16: documentación y presentación comercial.

Completar primero las funcionalidades esenciales.

No invertir tiempo en funciones opcionales si las funciones principales todavía presentan errores.

## 31. Reglas estrictas

- No entregar solamente una maqueta.
- No entregar solamente código sin ejecutar.
- No desarrollar una imitación de MediaWiki.
- No utilizar datos estáticos para simular una base de datos.
- No inventar respuestas de inteligencia artificial.
- No inventar resultados de pruebas.
- No inventar estadísticas empresariales.
- No crear botones principales sin funcionalidad.
- No exponer claves API.
- No contratar servicios sin autorización.
- No eliminar información existente sin autorización.
- No declarar terminado un módulo sin verificarlo.
- No declarar el sistema publicado si solamente funciona en localhost.
- No depender de la laptop para el funcionamiento final.
- No abandonar MediaWiki como núcleo tecnológico.
- Documentar los bloqueos y decisiones técnicas.
- Mantener PROGRESS.md actualizado.
- Priorizar la funcionalidad y estabilidad sobre la cantidad de características.

## 32. Criterios finales de aceptación

El proyecto se considerará listo para la presentación cuando:

- MediaWiki esté instalado y operativo.
- Exista una base de datos persistente.
- Los usuarios puedan registrarse e iniciar sesión.
- Los roles estén verificados.
- Los artículos puedan crearse y editarse.
- El historial funcione correctamente.
- Las discusiones y respuestas funcionen.
- Exista una comunidad profesional de guías.
- Los documentos puedan publicarse y consultarse.
- La interfaz sea profesional y responsive.
- GuíaIA responda mediante un proveedor real y consulte contenidos autorizados.
- La inteligencia artificial muestre fuentes verificables.
- Los indicadores administrativos utilicen información real.
- Existan pruebas documentadas.
- No existan errores críticos conocidos.
- Exista una URL pública mediante HTTPS.
- La plataforma funcione desde otros dispositivos.
- La plataforma permanezca disponible con la laptop apagada.
- Los manuales estén actualizados.
- La exposición pueda reproducirse de manera práctica.

## 33. Instrucción de ejecución

Comienza a trabajar ahora mismo.

Inspecciona el entorno, crea los archivos de planificación y comienza con la instalación funcional de MediaWiki.

No respondas únicamente con una explicación o propuesta de desarrollo.

Trabaja directamente sobre los archivos del proyecto.

Instala las dependencias permitidas.

Ejecuta el sistema.

Realiza las pruebas disponibles.

Corrige los errores detectados.

Continúa con las siguientes fases cuando las anteriores estén verificadas.

Si alguna acción requiere credenciales, permisos, acceso externo o autorización de costos, identifica el bloqueo y continúa con las tareas independientes.

Al finalizar cada fase, proporciona un informe indicando:

- Qué se implementó.
- Qué archivos se crearon o modificaron.
- Qué pruebas se ejecutaron.
- Qué resultados se obtuvieron.
- Qué errores fueron corregidos.
- Qué queda pendiente.
- Cómo puedo comprobar personalmente el funcionamiento.
- Cómo puedo explicar esta etapa durante la exposición.

El objetivo es desarrollar un producto universitario funcional y profesional, utilizando MediaWiki real, con foros, comunidad, gestión documental, inteligencia artificial y alojamiento en la nube.
