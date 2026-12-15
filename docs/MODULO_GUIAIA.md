## 14. GuíaIA: asistencia contextual, búsqueda y moderación inteligente

Desarrollar GuíaIA como un asistente integrado en las tareas de GuíaWiki Amazonía. Su interacción principal estará en las páginas, el buscador y el editor. No será obligatorio abrir un chat independiente ni mantener un historial de conversación.

### Asistencia y navegación

- Incluir un acceso a ayuda desde cualquier página, utilizable con teclado y en celulares.
- Mantener visible una tarjeta de GuíaIA con acciones contextuales y disponibilidad obtenida del servidor. En escritorio ocupa una zona lateral al expandirse; en móvil se presenta compacta y puede ampliarse. Minimizarla no elimina su acceso.
- Consultar el estado sin generar respuestas ni enviar artículos automáticamente. Si falta el modelo, mostrarlo expresamente; la generación sigue requiriendo inicio de sesión y autorización del servidor.
- Ofrecer acciones para encontrar contenidos, participar en foros y consultar perfiles y contribuciones. La creación de artículos y la carga de documentos se muestran únicamente a administración.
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

