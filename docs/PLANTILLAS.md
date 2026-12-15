# Plantillas y dependencias de interfaz

Selección revisada el 9 de diciembre de 2026. El presupuesto es cero. No se contrataron servicios ni se incorporaron React, Tailwind o un paquete global de Bootstrap.

| Recurso | Versión y licencia verificadas | Uso en GuíaWiki |
| --- | --- | --- |
| [Citizen](https://github.com/StarCitizenTools/mediawiki-skins-Citizen/releases/tag/v3.25.2) | 3.25.2; GPL-3.0-or-later; MediaWiki ≥1.43 | Skin principal instalado, con sus plantillas Mustache, búsqueda y menús nativos |
| [Tabler](https://github.com/tabler/tabler/releases/tag/%40tabler%2Fcore%401.8.2) | @tabler/core 1.8.2; MIT | Composición de indicadores y tarjetas administrativas adaptada y aislada bajo `.gw-admin`; no se carga el paquete global |
| [Echo](https://www.mediawiki.org/wiki/Extension:Echo) | Copia incluida en MediaWiki 1.43.13; MIT | Notificaciones nativas integradas por Citizen; correo desactivado |
| [Chameleon](https://www.mediawiki.org/wiki/Skin:Chameleon) | 6.0.2; GPL-3.0-or-later; MediaWiki ≥1.43, PHP ≥8.1 | Alternativa compatible evaluada; no instalada porque Citizen es compatible |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | MIT | Referencia de jerarquía y estados; no se instaló ni se copió su biblioteca React |

Tabler se revisó en el commit `b040224aced2f74246ad65f7e0217a9fa22c7a9e`, especialmente `core/scss/bootstrap/_card.scss` y `core/scss/ui/_cards.scss`. Se adaptaron la composición flex, cuerpo/cabecera, espaciado, bordes y presentación de impresión a clases propias. El aviso MIT completo está en [licenses/Tabler-LICENSE.txt](licenses/Tabler-LICENSE.txt). Sus scripts y estilos globales no se incluyen.

[GitBook](https://www.gitbook.com/), [Discourse](https://www.discourse.org/) y [Perplexity](https://www.perplexity.ai/) se consultaron como referencias visuales para lectura, conversaciones y consultas con fuentes. No se copiaron sus interfaces propietarias ni se conectaron sus servicios. Los foros siguen usando páginas de discusión y DiscussionTools de MediaWiki.

## Instalación reproducible

`scripts/ui-dependencies.json` fija Citizen 3.25.2 y el SHA256 de su archivo oficial:

```text
a794d1044fc642c40e80d9b40dff052c7945a3af374576c0b4371576c79932e2
```

El instalador local descarga y verifica el paquete antes de extraerlo en `.runtime/mediawiki-1.43.13/skins/Citizen`. Reutiliza la instalación verificada sin descargarla de nuevo y conserva cualquier instalación desconocida en vez de reemplazarla. Dockerfile fija el mismo paquete y la misma huella. El código interno de MediaWiki permanece intacto.

Citizen 3.25.2 es la última rama v3 para MediaWiki 1.43–1.46; la versión 4 requiere MediaWiki 1.47. No se debe actualizar automáticamente al último Citizen con este núcleo. Vector queda disponible como alternativa de recuperación (`useskin=vector-2022`), sin ser el diseño principal.

Al actualizar una instalación anterior: inicia MariaDB, crea una copia con `python scripts/backup.py create` y ejecuta `python main.py setup`. La actualización nativa crea las tablas de Echo y conserva los datos. La semilla es idempotente y no sobrescribe páginas existentes. No se debe reinicializar `.runtime/db`.

## Plantillas propias y datos

`extensions/GuiaWiki/templates` contiene Sidebar, Home, Library, Forums, Community, Documents, Assistant, Admin y ArticleMeta. MediaWiki compila y escapa sus variables mediante TemplateParser. `PortalRenderer` prepara datos y `WikiRepository` consulta páginas/revisiones con comprobación de lectura en servidor. La navegación oculta Administración sin permiso y la página comprueba el permiso de nuevo.

Biblioteca muestra hasta 30 resultados por vista, categorías y filtros de título sin distinción de mayúsculas/acentos. No es un índice paginado de todas las páginas; la búsqueda completa de MediaWiki conserva su paginación. Los perfiles sólo usan presentaciones públicas, especialidad/idiomas declarados y contribuciones; no consultan correos. Los temas muestran la última edición y los comentarios firmados que ya figuran en el índice de DiscussionTools: el texto de ejemplo sin firma no incrementa ese contador.

GuíaIA conserva las operaciones del editor y añade saludo, orientación por sección, consejos al usar filtros/editor y un formulario de preguntas en la tarjeta y el panel. `guide-context.js` contiene la ayuda preparada por reglas; `guide-assistant.js` presenta la conversación y distingue ayuda, búsqueda y generación real. El usuario puede pausar consejos. La detección de acciones no llama al modelo ni envía el contenido del editor.

La conversación conserva hasta ocho intervenciones en memoria de la página, sin historial persistente. Una pregunta de seguimiento puede aportar el título de las fuentes anteriores y la pregunta previa; el servidor vuelve a leer cada fuente y comprueba los permisos actuales. Solo se genera tras una pregunta explícita de una cuenta con permiso. El estado, los saludos y la ayuda de uso no generan IA. La lectura y la búsqueda son públicas; la demo local permite editar artículos y foros sin cuenta. La generación requiere una cuenta autorizada y la vista compartida sigue siendo de solo lectura.

La tarea `consult` genera una respuesta con citas y un fragmento de apoyo. Con Ollama se limita la selección de fragmentos a pasajes literales de las fuentes autorizadas; el servidor verifica su pertenencia y rechaza identificadores de fuentes inexistentes. Esta comprobación no garantiza la exactitud semántica de la respuesta. El modelo pequeño puede equivocarse y las fichas iniciales están pendientes de documentación. La herramienta extractiva `answer` conserva su comportamiento anterior: cuando elige una cita muy corta, muestra aparte un extracto literal identificado como extracción automática sin IA. Qwen local no requiere clave API ni pago.

El panel administrativo obtiene cifras de SiteStats, actividad de revisiones públicas y estado real del backend/modelo/antivirus. No muestra series históricas, porcentajes o gráficos sin mediciones. Echo usa las notificaciones propias de la cuenta; no se generaron mensajes de prueba a otras personas.

## Identidad y mantenimiento

La paleta usa bosque `#142F27`, natural `#32674F`, suave `#80B69A`, arena `#F4E9D2`, fondo `#F5F7F3`, blanco y texto `#193C2D`. Se aprovechan las fuentes Roboto Flex/Roboto Mono incluidas en Citizen, con avisos OFL conservados en su distribución. Los iconos SVG de navegación son locales y originales. Las fotografías mantienen su licencia externa; ver [DISENO.md](DISENO.md).

ResourceLoader carga los cuatro archivos CSS mediante el módulo exclusivo de estilos `ext.guiawiki.styles`, enlazado en la cabecera HTML antes de pintar la página. `citizen.css` sigue a los estilos compartidos dentro de ese módulo. JavaScript usa el módulo separado `ext.guiawiki`, que declara la dependencia del módulo de estilos. Esto evita mostrar primero el contenido sin diseño al navegar o recargar y permite conservar la presentación sin JavaScript. Los estilos de administración y componentes están acotados; las correcciones de Citizen se aplican bajo `.skin-citizen`. La navegación se convierte en diálogo móvil; GuíaIA tiene su propia fila o columna y los menús ajustan sus límites al espacio disponible. No se ofrece el panel Apariencia, por solicitud del usuario; el zoom y la ampliación del dispositivo siguen disponibles.

La comprobación actual se registra en `docs/evidencias/design-results.json`, `responsive-results.json` y `browser-results.json`. Ejecutar los tres recorridos al cambiar el skin; no inferir compatibilidad desde capturas anteriores de Vector. Docker Compose es el destino de despliegue, pero su motor Linux no está disponible en este equipo: la ejecución local no demuestra un arranque de contenedores ni publicación en internet.
