# GuíaWiki Amazonía

La demostración incluye una bitácora ilustrada, ocho experiencias ficticias revisadas entre compañeros y quince conversaciones con firmas e historial nativos. [Recorrido para exponer la comunidad](docs/DEMOSTRACION_PRACTICA.md).

La consulta para trabajadores incluye fichas bibliográficas ilustradas, nombres comunes y enlaces institucionales. Prueba «ave aguja», «otorongo», «aguaje» o «Lago Sandoval» en la búsqueda o en GuíaIA. Alcance, fuentes y mantenimiento: [guía de consulta](docs/GUIA_CONSULTA_TRABAJADORES.md).

Plataforma académica para **Amazonía Expediciones S.A.C., empresa ficticia**, construida sobre MediaWiki real. Conserva artículos, revisiones, discusiones, usuarios y documentos en MariaDB.

**Alcance de entrega:** ejecución local, suficiente según la aclaración del usuario sobre el criterio del docente. La versión local está preparada para demostrar Wikis, Foros y Comunidades con sus funciones verificadas. El despliegue cloud queda como ampliación futura y no es necesario para esta entrega.

GuíaIA saluda, orienta según la página y la acción, permite preguntar directamente y conserva herramientas del editor y moderación previa. Los consejos y la búsqueda son funciones por reglas; las respuestas generadas y sus preguntas de seguimiento usan Qwen2.5 1.5B Instruct con Ollama local, con sesión y fuentes autorizadas. No requiere clave API ni cobro por consulta. Gemini queda como alternativa opcional. La conversación permanece sólo en memoria de la página abierta.

Los consejos aparecen al buscar, filtrar, editar y preparar un tema, con un aviso de **Nuevo consejo** y opciones para continuar. En móvil, pulsa el mensaje de la barra de GuíaIA para abrirlo con su contexto. Puedes ocultar un consejo o pausarlos; repetir el foco en un campo no repite el mismo aviso. No se generan respuestas ni se publican cambios automáticamente.

La interfaz utiliza **Citizen 3.25.2** como skin real de MediaWiki y plantillas Mustache para biblioteca, foros, comunidad, documentos y consultas. El panel administrativo adapta componentes de **Tabler 1.8.2**. Navegación adaptable, notificaciones Echo nativas y GuíaIA con espacio propio. Licencias e instalación: [docs/PLANTILLAS.md](docs/PLANTILLAS.md).

## Abrir en este equipo

Abre **main.py** en tu editor y pulsa **Run / Ejecutar archivo de Python**. También puedes hacer doble clic en **accesos/Iniciar.cmd**. Inicia MariaDB, Ollama, el antivirus, el backend y MediaWiki, y abre:

<http://localhost:8080/index.php?title=Especial:GuiaWiki>

También puedes ejecutar desde esta carpeta:

```powershell
python main.py
```

`main.py` localiza la carpeta del proyecto aunque el editor ejecute desde otro directorio. El lanzador usa sólo la biblioteca estándar de Python y reutiliza la instalación existente. Cuando termina Run, los servicios siguen activos.

La cuenta administradora está indicada por `WIKI_ADMIN` y su contraseña por `WIKI_ADMIN_PASSWORD` en el archivo local `.env`. Los accesos de los ocho perfiles ficticios están en `.runtime/demo-credentials.json`. No compartas estos archivos ni las copias de seguridad. No hay una contraseña pública predeterminada.

El administrador crea las cuentas y asigna los grupos mediante MediaWiki. El registro público está cerrado por defecto (`GUIAWIKI_ALLOW_REGISTRATION=false`); puede habilitarse de forma expresa para una comunidad abierta.

Para que un compañero en otra red vea una **vista de sólo lectura**, ejecuta `python main.py share` o **accesos/Compartir.cmd**. Obtendrás un enlace HTTPS temporal y gratuito. Se cierra con `python main.py unshare` o **accesos/Dejar-de-compartir.cmd**. Requiere mantener el equipo encendido; cualquier persona con el enlace puede ver el contenido público. Detalles: [docs/COMPARTIR.md](docs/COMPARTIR.md).

Para detener los servicios propios sin borrar datos, usa **accesos/Detener.cmd** o:

```powershell
python main.py stop
```

Todas las operaciones se ejecutan desde el mismo archivo:

| Operación | Comando |
| --- | --- |
| Iniciar y abrir el portal | `python main.py` |
| Detener sin borrar datos | `python main.py stop` |
| Consultar servicios | `python main.py status` |
| Compartir una vista temporal | `python main.py share` |
| Cerrar el enlace temporal | `python main.py unshare` |
| Consultar el enlace | `python main.py share-status` |
| Instalar la IA local | `python main.py install-ai` |
| Instalar en un equipo nuevo | `python main.py setup` |

La primera instalación en otro Windows requiere Python 3.11.8 o posterior, acceso a los servidores oficiales y el runtime de Visual C++ compatible con PHP:

```powershell
python main.py setup
```

Los binarios se descargan y verifican por SHA256 en `.runtime`. El instalador no modifica la instalación MySQL del equipo ni registra servicios de Windows. Si ya existen datos, los conserva; la semilla no sobrescribe páginas ni cambia contraseñas.

## Qué funciona y qué falta

| Área | Estado |
| --- | --- |
| MediaWiki 1.43.13, PHP 8.3.37 y MariaDB 11.4.14 | Instalados y ejecutados localmente |
| Artículos, historial, discusiones y cuentas | Mecanismos nativos de MediaWiki |
| Portal, directorio, biblioteca, avisos y panel | Extensión GuiaWiki con datos reales |
| Búsqueda y ayuda de uso | Funcionan sin proveedor generativo |
| Filtro de términos | Advertencia en el editor y bloqueo en servidor, también para descripciones de archivos |
| Reemplazo por `****` | Modifica el borrador después de confirmación; publicar requiere guardar |
| Antivirus | ClamAV con firmas oficiales: bloqueo antes de aceptar cargas públicas o privadas |
| Documentos privados | Almacén fuera del directorio web, permisos por propietario y grupos y descargas autorizadas |
| PDF | Extracción local aislada y resumen con modelo local; ver evidencia de IA |
| Recuperación | Respaldo restaurado en otra base y carpetas nuevas; API, login y descarga comprobados |
| IA gratuita | Qwen2.5 1.5B Instruct con Ollama; instalación y verificación en docs/IA_LOCAL.md |
| Docker Compose | Archivos y etiquetas/digest verificados; arranque pendiente por virtualización de Windows |
| Vista temporal HTTPS | Cloudflare Quick Tunnel verificado, sólo lectura y dependiente de la laptop |
| Alojamiento permanente | Configuración Linux preparada; falta servidor autorizado |

La entrega acordada es local: consulta [criterios y evidencias actuales](docs/ENTREGA_LOCAL.md), [PROGRESS.md](PROGRESS.md) y [pruebas](docs/PRUEBAS.md). Compartir por enlace temporal es opcional y requiere la laptop encendida; no hay un servidor remoto permanente ni forma parte del alcance solicitado al cerrar la entrega.

## IA gratuita sin clave

La opción gratuita es **Ollama local con un modelo Qwen configurado en `AI_MODEL`**. Usa `python main.py install-ai` o **accesos/Instalar-IA.cmd** para instalar el motor y el modelo verificados; después inicia con **main.py**. El instalador conserva contraseñas y ofrece `qwen2.5:1.5b` como valor inicial; las verificaciones recientes de este equipo utilizaron `qwen2.5:0.5b` con aceleración local. `AI_ALLOW_EXTERNAL=false` mantiene deshabilitados los proveedores externos. No necesitas rellenar `AI_API_KEY`. Las consultas locales presentan fragmentos verificados seleccionados por el modelo; redacción y traducción son propuestas para revisar.

Consulta [docs/IA_LOCAL.md](docs/IA_LOCAL.md) para recursos, límites y Docker. `python scripts/verify-local-ai.py` prueba cinco operaciones reales a través de MediaWiki y registra la evidencia sólo si todas responden. Las consultas usan el equipo encendido; alojar el proyecto para funcionar sin la laptop requiere un servidor independiente y comprobar sus recursos.

## Gemini opcional

Si prefieres cambiar a una API externa, el adaptador Gemini admite `gemini-3.5-flash-lite`. Los modelos y cuotas pueden cambiar: verifica el acceso de tu proyecto en [Google AI Studio](https://aistudio.google.com/api-keys) y sus [precios vigentes](https://ai.google.dev/gemini-api/docs/pricing).

1. Crea o selecciona una clave del proyecto correspondiente en Google AI Studio. Para mantener la prueba sin cargos, comprueba que tu proyecto y modelo usan la cuota gratuita y no habilites facturación de pago sin autorizarla.
2. Edita **solamente en tu equipo** el archivo `.env` y completa `AI_API_KEY`. No pegues la clave en artículos, capturas, JavaScript ni Git.
3. Cambia `AI_PROVIDER`, `AI_MODEL` y `AI_ALLOW_EXTERNAL=true` únicamente si eliges esta alternativa. La configuración actual mantiene el envío externo deshabilitado. Usa exclusivamente una clave de un proyecto gratuito. En documentos privados, cada resumen pide además confirmar el procesamiento de su texto.
4. Reinicia con `python main.py stop` y `python main.py` para cargar las variables.
5. Inicia sesión, abre un artículo y selecciona **Resumir**. Comprueba una respuesta real, sus fuentes y las limitaciones antes de declarar activada GuíaIA.

Configuración relevante, sin una clave real:

```dotenv
AI_PROVIDER=gemini
AI_MODEL=gemini-3.5-flash-lite
AI_API_KEY=
AI_ALLOW_EXTERNAL=true
```

La cuota gratuita tiene límites y condiciones; no es una promesa de disponibilidad permanente. El backend no cambia automáticamente a un servicio de pago ni a otro proveedor. No se ha realizado una llamada real a Gemini durante esta implementación.

Después de guardar la clave del proyecto gratuito y reiniciar los servicios, `python scripts/verify-gemini.py` comprueba un resumen de artículo y uno de PDF a través de MediaWiki. Si no hay clave, termina sin llamar al proveedor. Sólo produce evidencia de éxito cuando recibe respuestas reales con fuentes.

## Archivos privados, PDF y antivirus

La biblioteca habitual de MediaWiki contiene archivos públicos. Para información con acceso limitado entra a **Documentos privados**, elige el PDF o imagen y marca los grupos autorizados. Sin grupos, sólo acceden el propietario y los administradores. El almacenamiento privado no se publica como una página o archivo de MediaWiki ni aparece en su buscador público. El propietario puede retirar permisos; se comprueban de nuevo en cada descarga y extracción.

Cada carga pasa por ClamAV. Si el servicio falla o sus firmas están vencidas, la carga se bloquea. `python scripts/setup-security.py` instala el paquete oficial portátil y actualiza sus firmas; el arranque también intenta actualizarlas cuando corresponde. Esto es análisis antivirus real y no una garantía de detección de todas las amenazas.

Los PDF ofrecen **Leer texto del PDF**, una extracción local sin enviar el archivo a una IA. **Resumir PDF con GuíaIA** usa el texto extraído y el modelo configurado, actualmente Qwen local. La extracción tiene límites de páginas, memoria y tiempo y comunica cualquier truncamiento. Un PDF cifrado o sin texto extraíble no produce un resumen inventado. OCR no está incluido.

El ensayo `python scripts/restore-drill.py` crea un respaldo nuevo, lo restaura en una base de nombre distinto y carpetas nuevas y comprueba la aplicación restaurada en el puerto local 8083. No reemplaza la base activa. Su evidencia está en `docs/evidencias/restore-results.json`.

## Docker y nube

Docker Compose es la arquitectura objetivo. En este equipo WSL 2 informó que la virtualización no está habilitada; por eso la demostración usa PHP y MariaDB portátiles con los mismos componentes y configuración funcional.

Con Docker Desktop y su motor Linux funcionando, detén antes el entorno portátil para liberar el puerto 8080. Esta secuencia usa IA local en su propio contenedor y conserva los volúmenes:

```powershell
docker compose -f docker-compose.yml -f deploy/compose.ollama.yml build
docker compose -f docker-compose.yml -f deploy/compose.ollama.yml up -d --wait db antivirus ollama
docker compose -f docker-compose.yml -f deploy/compose.ollama.yml exec ollama ollama pull qwen2.5:1.5b
docker compose -f docker-compose.yml -f deploy/compose.ollama.yml up -d guiaia
docker compose -f docker-compose.yml -f deploy/compose.ollama.yml run --rm wiki php /opt/guiawiki/scripts/install-docker.php
docker compose -f docker-compose.yml -f deploy/compose.ollama.yml up -d
```

Los volúmenes Docker son una instalación separada de `.runtime`: el cambio de entorno no migra automáticamente los datos. No uses `docker compose down -v` si deseas conservarlos.

El servicio nativo `jobs` se inicia por defecto en Compose. En Windows portátil se utiliza el procesamiento nativo de trabajos por petición. La configuración base usa `OLLAMA_DOCKER_URL` para acceder a un motor en el anfitrión; el archivo `compose.ollama.yml` lo sustituye por `http://ollama:11434`. `OLLAMA_URL` de la instalación portátil no se reutiliza dentro del contenedor.

Consulta [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md) para HTTPS, dominio, servidor independiente, respaldos y actualización. Un alojamiento estático o Cloudflare Workers no ejecuta este conjunto PHP/MariaDB; la configuración usa un servidor Linux con Docker.

El presupuesto es **cero**. La ruta preparada utiliza una VM Oracle Always Free dentro de sus cuotas y un nombre gratuito de sslip.io. Consulta [alojamiento gratuito](docs/ALOJAMIENTO_GRATUITO.md). Hace falta una cuenta elegible, capacidad disponible e IP/SSH del servidor; no se han contratado servicios ni inventado una URL pública. `scripts/deploy-free.ps1` y `deploy/bootstrap-free.sh` preparan el despliegue en una VM existente, sin crear recursos cloud.

## Orden y mantenimiento

La raíz conserva `main.py`, la configuración Docker, las reglas, la licencia, el README y el registro de progreso. Los accesos para doble clic están agrupados en `accesos/`; el plan y los manuales se encuentran desde el [índice de documentación](docs/README.md).

| Carpeta | Contenido |
| --- | --- |
| `accesos/` | Iniciar, detener, compartir e instalar IA con doble clic |
| `extensions/GuiaWiki/` | Interfaz y funciones propias de MediaWiki |
| `ai-service/` y `antivirus/` | Servicios de IA, PDF y análisis de archivos |
| `config/` y `deploy/` | Configuración y despliegue |
| `data/` | Datos ficticios iniciales |
| `scripts/` | Instalación, mantenimiento y respaldos |
| `tests/` | Comprobaciones automatizadas |
| `docs/` | Manuales, plan, licencias de terceros y evidencias |
| `.runtime/` | Instalación local, dependencias y datos persistentes; ignorada por Git |
| `backups/` | Copias de seguridad privadas; ignoradas por Git |

El plan está en [docs/PLAN.md](docs/PLAN.md) y el estado real en [PROGRESS.md](PROGRESS.md).

`python -B scripts/cleanup.py` muestra cachés, instaladores ya utilizados y auxiliares que se pueden retirar. Con los servicios detenidos, `python -B scripts/cleanup.py --apply` aplica esa limpieza y compara las huellas de los datos antes y después. Conserva base, documentos, credenciales, componentes instalados y respaldos. Los paquetes de código se generan en una única ruta: `.runtime/packages/guiawiki-source.tar.gz`, sin secretos ni datos.

## Pruebas

Con el entorno local iniciado:

```powershell
python -m unittest discover -s tests -p test_ai.py -v
python tests/integration.py
python tests/persistence.py
python -m unittest discover -s tests -p test_documents.py -v
python tests/documents_integration.py
```

Las pruebas de integración crean páginas, revisiones, discusiones y PDF de prueba identificados. Las pruebas de contrato del proveedor usan transportes simulados y **no** acreditan una conexión real con Gemini.

Para las pruebas de navegador, se utiliza Edge ya instalado y Playwright Core fijado:

```powershell
npm.cmd install --prefix .runtime/qa --no-save --ignore-scripts --no-audit --no-fund playwright-core@1.56.1
node tests/browser.cjs
node tests/documents_browser.cjs
```

## Documentación

- [Cómo exponer el sistema en 8–10 minutos: guion y demostración](docs/EXPOSICION_SISTEMA.md).
- [Guion de exposición en Word para leer o imprimir](docs/GUION_EXPOSICION_SISTEMA.docx).
- [Diseño propio para MediaWiki y uso del catálogo aportado](docs/DISENO_WIKI_CATALOGO.md).

- [Entrega local acordada: uso, criterios de aceptación y evidencias actuales](docs/ENTREGA_LOCAL.md).

- [Rediseño del 22 de diciembre: GuíaIA compacta, destinos, capacitación y 27 requisitos](docs/REDISENO_20261222.md).

- [Mejoras de conocimiento, propuestas desde foros, personalización y límites verificados](docs/MEJORAS_CONOCIMIENTO.md).
- [Plan de mejoras y resultados de la especificación aplicada](PLAN_MEJORAS.md).

- [Auditoría técnica y funcional de los 20 requisitos](AUDITORIA.md).
- [Subir el código a GitHub y clonarlo en otro equipo](docs/GITHUB.md).
- [Proyecto completo actualizado](docs/PROYECTO.md) y [nuevo módulo de GuíaIA](docs/MODULO_GUIAIA.md).
- [Arquitectura y decisiones técnicas](docs/ARQUITECTURA.md).
- [Diseño amazónico, GuíaIA visible y créditos de las fotografías](docs/DISENO.md).
- [Manual de usuario y administración](docs/MANUAL.md).
- [Despliegue y recuperación](docs/DESPLIEGUE.md).
- [Pruebas, matriz y limitaciones](docs/PRUEBAS.md).
- [Exposición y propuesta comercial](docs/PRESENTACION.md).
- [Fuentes oficiales](docs/REFERENCIAS.md).

El código personalizado está en `extensions/GuiaWiki`, `ai-service`, `config`, `scripts` y `deploy`. MediaWiki, MariaDB y PHP descargados permanecen fuera del repositorio, en `.runtime`. La identidad gráfica SVG y el PDF de demostración son originales del proyecto. MediaWiki conserva su autoría y licencia; las aportaciones de ejemplo no describen una empresa ni trabajadores reales.

