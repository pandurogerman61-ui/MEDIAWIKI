# Arquitectura y decisiones

## Componentes

MediaWiki es el sistema de información y autenticación. La extensión GuiaWiki agrega un portal y herramientas; no reemplaza el motor ni escribe directamente sus tablas. MariaDB conserva el esquema oficial, mientras las imágenes y PDF quedan en almacenamiento persistente. El backend Python recibe tareas acotadas desde MediaWiki y es el único componente que conoce la clave del proveedor.

```mermaid
flowchart LR
    U[Guía autenticada o administrador] --> W[MediaWiki y extensión GuiaWiki]
    W --> D[(MariaDB)]
    W --> F[(Archivos persistentes)]
    W -->|Permisos, CSRF y contexto autorizado| A[Backend privado de GuíaIA]
    A -->|Sólo si se configura y habilita| G[API de Gemini]
    A --> O[Ollama opcional]
```

En Windows el entorno portátil utiliza 127.0.0.1:8080 para MediaWiki, 3307 para su instancia separada de MariaDB y 8091 para el backend. La instalación MySQL ya presente en el equipo no se utiliza ni se modifica. El servidor PHP integrado sirve para desarrollo; Apache ejecuta MediaWiki en Docker.

## Flujo de GuíaIA

```mermaid
sequenceDiagram
    participant U as Usuario
    participant M as MediaWiki
    participant B as Backend GuíaIA
    participant G as Gemini
    U->>M: Resumir, explicar o mejorar un borrador
    M->>M: Comprobar usuario, permiso y CSRF
    M->>M: Recuperar revisiones visibles para esa autoridad
    M->>B: Tarea, contexto limitado e identidad interna
    B->>B: Validar formato, cuota y configuración
    alt Proveedor habilitado y configurado
        B->>G: Solicitud acotada sin herramientas de escritura
        G-->>B: Texto de propuesta
        B-->>M: Texto generado o error saneado
        M-->>U: Propuesta y fuentes construidas por MediaWiki
    else Falta configuración
        B-->>M: Error explícito
        M-->>U: Instrucción para configurar el servicio
    end
```

La recuperación inicial usa el buscador MySQL de MediaWiki y hasta cuatro páginas, sin embeddings ni otra base de datos. Cada fuente se comprueba con PermissionManager y se obtiene con la autoridad del usuario, respetando visibilidad de revisiones. El backend no recibe cookies de sesión, contraseñas de MediaWiki ni URLs elegidas por el modelo.

La búsqueda y la ayuda de uso son deterministas. Las acciones de navegación están programadas y los cambios de contenido se confirman en el editor. El modelo no dispone de herramientas para publicar, enviar mensajes, asignar roles o borrar contenidos.

## Publicación y moderación

```mermaid
flowchart TD
    E[Usuario escribe] --> L[Advertencia local por reglas]
    L --> P[Revisar borrador y previsualización]
    P --> C[Confirmar guardar con CSRF]
    C --> R[Permisos y filtro en servidor]
    R -->|Rechazado| X[Error sin nueva revisión]
    R -->|Permitido| S[Revisión nativa e historial]
```

El hook EditFilterMergedContent comprueba contenido y resumen de edición. UploadVerifyUpload comprueba título, descripción y comentario de una carga. El cliente puede preparar asteriscos, pero una advertencia en JavaScript no constituye el control de seguridad. Los términos se mantienen en `Moderation::TERMS`; son una lista limitada que puede producir falsos positivos y no identifica todo abuso contextual.

## Modelo de datos simplificado

```mermaid
erDiagram
    USER ||--o{ ACTOR : identifica
    ACTOR ||--o{ REVISION : aporta
    PAGE ||--o{ REVISION : conserva
    REVISION ||--o{ SLOTS : contiene
    SLOTS }o--|| CONTENT : referencia
    PAGE ||--o{ CATEGORYLINKS : organiza
    USER ||--o{ WATCHLIST : sigue
    PAGE ||--o{ IMAGE : describe
```

Es un esquema pedagógico, no el DDL completo. Se utilizan las API de servicios de MediaWiki para usuarios, páginas, revisiones y permisos. El backend de IA no crea una base de usuarios duplicada ni persiste conversaciones. Las páginas de discusión son páginas de MediaWiki con historial; DiscussionTools aporta creación y respuesta a temas nuevos con firmas reconocibles. Los textos iniciales de ejemplo están identificados como simulaciones.

## Versiones y extensiones

MediaWiki 1.43.13 pertenece a la rama LTS 1.43; PHP 8.3.37 y MariaDB 11.4.14 satisfacen sus requisitos documentados. Las extensiones VisualEditor, Linter, DiscussionTools, Cite y ParserFunctions se usan desde el tarball de esa misma versión. WikiForum se evaluó: su versión principal publicada requiere MediaWiki 1.47+, por lo que se eligieron las discusiones nativas y DiscussionTools. Esto no afirma incompatibilidad de todas sus ramas históricas.

Los binarios portátiles están fijados por URL y SHA256 en `scripts/artifacts.json`. Las imágenes base de Docker están fijadas por etiqueta y digest; las verificaciones del registro están en `evidencias/docker-images.json`. El arranque Docker no pudo comprobarse porque WSL 2 requiere habilitar virtualización en el equipo.

## Límites de seguridad

Los artículos y la biblioteca nativa son de lectura pública. La demo local habilita la edición anónima de artículos y foros con `GUIAWIKI_ALLOW_ANONYMOUS_EDITS`; Docker la mantiene desactivada por defecto. Para documentos confidenciales se agregó un almacén independiente fuera del directorio web, integrado con los usuarios y grupos de MediaWiki. La tabla de extensión `guiawiki_document` conserva metadatos, propietario, hash y grupos de acceso y se crea por la migración oficial de la extensión. No se crean páginas ni registros públicos de imagen para esos archivos. La lista, descarga, extracción y resumen comprueban el acceso en servidor. La auditoría se restringe a administradores y la respuesta de descarga no se almacena en cachés compartidas. Una página wiki protegida continúa restringiendo edición, no lectura.

La elección actual del usuario es una IA gratuita sin clave: Qwen2.5 1.5B Instruct con Ollama local. Se mantiene deshabilitado el envío a API externas y las funciones de nube de Ollama. El resumen de un PDF privado solicita confirmación explícita en cada petición antes de procesar su texto. ClamAV analiza tanto las cargas públicas como las privadas y bloquea la operación si no puede comprobar el archivo. La extracción de PDF se ejecuta en un proceso separado con 512 MB de memoria, tiempo limitado y hasta 50 páginas; no recibe claves. El backend comunica si se limita el texto o la generación. El modo oscuro de toda la plataforma, OCR, traducción certificada y mensajería instantánea no se declaran implementados. La instalación y evidencia de generación se documentan en IA_LOCAL.md.

En Windows se ejecutó ClamAV 1.5.5 con firmas oficiales. Para Docker se preparó una imagen Debian con el paquete LTS 1.4.6 mantenido por Debian y versión fijada; es compatible con ARM y AMD64. La imagen oficial ClamAV 1.5.5 consultada sólo publicaba AMD64, lo que no sirve directamente para una VM gratuita Ampere ARM. El contenedor Debian todavía requiere su prueba de construcción y arranque en el servidor.

