# Plan de implementación

Estado actualizado el 12 de diciembre de 2026. El detalle de cambios y pruebas se conserva en [PROGRESS.md](../PROGRESS.md).

| Etapa | Estado |
| --- | --- |
| Revisar Windows, Docker, WSL y requisitos oficiales | Comprobado; el motor Linux sigue pendiente de virtualización disponible |
| Preparar MediaWiki LTS, MariaDB y entorno reproducible | Instalación nativa comprobada y configuración Docker preparada |
| Configurar cuentas, permisos, historial, edición y discusiones | Comprobado con MediaWiki real |
| Crear portal, directorio, documentos, avisos y ayuda contextual | Implementado mediante extensión, sin cambiar el motor |
| Aplicar búsqueda y moderación previa | Reglas deterministas comprobadas en cliente y servidor |
| Incorporar IA gratuita | Qwen2.5 Instruct local, sin clave ni envío externo, con pruebas reales |
| Hacer GuíaIA interactiva y contextual | Saludo, consejos por sección, preguntas y seguimiento con fuentes; pruebas reales en escritorio y móvil |
| Proteger documentos, analizar cargas y procesar PDF | ClamAV, permisos y extracción comprobados |
| Verificar persistencia, respaldo y recuperación | Ensayo local completado; repetir en el servidor definitivo |
| Ordenar archivos e instalación | Operaciones reunidas en main.py; accesos Windows en accesos/ y documentación en docs/; datos y respaldos conservados |
| Compartir temporalmente con otra red | Túnel HTTPS de sólo lectura comprobado; requiere la laptop encendida |
| Publicar con Docker y HTTPS | Automatización preparada; falta una VM gratuita y su acceso SSH |

El presupuesto autorizado es cero. La publicación y disponibilidad con la laptop apagada no se declaran completadas hasta probar un servidor independiente.
