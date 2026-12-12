# Despliegue y recuperación

## Situación actual

La instalación comprobada es local. No se dispone de servidor, dominio ni credenciales de nube proporcionados para este proyecto. No se creó infraestructura facturable. Los archivos Docker y HTTPS se prepararon y su configuración se validó; sus contenedores no pudieron arrancarse por el bloqueo de virtualización de WSL 2. Deben probarse en un motor Linux antes de declarar terminado el despliegue.

La arquitectura requiere PHP, MariaDB y almacenamiento persistente. GitHub aloja el código; GitHub Pages y otros alojamientos estáticos no ejecutan estos servicios. El hosting de Sites basado en Workers tampoco reemplaza esta arquitectura PHP/MariaDB.

## Opciones evaluadas

Información consultada el 6 de diciembre de 2026; los requisitos reales dependen de cuenta, región, disponibilidad y configuración. Esta comparación no contrata servicios ni garantiza una factura de cero.

| Opción | Encaje con el proyecto | Condiciones que deben revisarse |
| --- | --- | --- |
| Oracle Cloud | Una VM compatible puede ejecutar los contenedores y volúmenes | Cuotas Always Free, capacidad regional y política de cuentas/instancias inactivas. [Condiciones oficiales](https://www.oracle.com/cloud/free/faq/). |
| AWS | EC2 o un servidor equivalente permite PHP, Docker y disco persistente | El plan gratuito para nuevas cuentas está limitado por plazo o créditos; no implica un servidor gratuito permanente. [Planes oficiales](https://docs.aws.amazon.com/us_en/awsaccountbilling/latest/aboutv2/free-tier-plans.html). |
| Google Cloud | Compute Engine admite los servicios en una VM | Free Tier de e2-micro limitado por regiones, horas y recursos; revisar cuenta de facturación, almacenamiento y transferencia. [Límites oficiales](https://docs.cloud.google.com/free/docs/free-cloud-features). |
| Azure | VM Linux con Docker y disco persistente | La oferta inicial y los servicios de 12 meses tienen cantidades y plazos limitados. [Condiciones oficiales](https://learn.microsoft.com/en-us/azure/cost-management-billing/manage/create-free-services). |
| VPS contratado | Servidor Linux con tamaño y almacenamiento elegidos para el proyecto | Requiere presupuesto aprobado; comparar CPU, RAM, disco, transferencia, respaldos e impuestos antes de contratar. |

Como estimación de ingeniería para una prueba pequeña, conviene evaluar 2 GB de RAM o más y almacenamiento suficiente para imágenes y respaldos. No es un rendimiento medido ni una garantía de capacidad. Un modelo local con Ollama exige recursos adicionales y no debe dimensionarse con esa estimación.

## Preparar servidor y dominio

1. Elegir una cuenta y región autorizadas. Revisar costos y límites en la consola antes de crear la VM.
2. Preparar una VM Linux con Docker Engine y Compose siguiendo las instrucciones oficiales de Docker para esa distribución.
3. Configurar acceso SSH mediante claves. Abrir únicamente SSH desde los orígenes necesarios y HTTP/HTTPS para el sitio. No publicar MariaDB ni el backend de GuíaIA.
4. Asignar el dominio o subdominio al servidor mediante DNS.
5. Copiar o clonar el código fuente. Crear un `.env` privado con secretos nuevos de producción. No copiar credenciales de demostración como contraseñas públicas.
6. Añadir al `.env` `WIKI_DOMAIN` y `ACME_EMAIL`, y establecer `WIKI_SERVER=https://tu-dominio-real`.

Los archivos de Compose seleccionados se procesan desde la raíz del proyecto. La primera ruta del comando es `docker-compose.yml`, por lo que las rutas relativas se resuelven respecto de esa raíz.

```bash
docker compose -f docker-compose.yml -f deploy/compose.production.yml config --quiet
docker compose -f docker-compose.yml -f deploy/compose.production.yml build
docker compose -f docker-compose.yml -f deploy/compose.production.yml up -d db guiaia
docker compose -f docker-compose.yml -f deploy/compose.production.yml run --rm wiki php /opt/guiawiki/scripts/install-docker.php
docker compose -f docker-compose.yml -f deploy/compose.production.yml up -d
```

El instalador comprueba si hay tablas existentes y no vuelve a crearlas. Las semillas conservan las páginas ya publicadas. Caddy obtiene certificados si DNS, dominio y conectividad cumplen los requisitos de ACME. El puerto 8080 de MediaWiki permanece enlazado sólo al loopback del servidor; el acceso exterior se hace por el proxy HTTPS.

El entorno local y los volúmenes Docker son almacenes distintos. Migrar contenido requiere un respaldo consistente y su importación en el destino. Arrancar Docker no importa automáticamente `.runtime/db`.

## Respaldo

Para el entorno Windows:

```powershell
python scripts/backup.py create
```

El script usa una instancia MariaDB propia en loopback, detiene temporalmente el servicio web y restaura el arranque al terminar. Guarda `database.sql`, `images.tar.gz`, `private.tar.gz` cuando hay documentos privados y un manifiesto con sus SHA256 en una carpeta nueva dentro de `backups`. El cliente local usa TCP sólo en 127.0.0.1; la opción que omite TLS en ese enlace no es una configuración para bases expuestas a internet.

El volcado contiene contenido, cuentas y hashes de contraseñas. Debe guardarse con permisos restringidos y una copia externa cifrada. `.env` y las claves de configuración se conservan por separado de forma segura; no se incluyen en el respaldo ni en Git.

En Linux, programa un respaldo diario de MariaDB y del volumen `uploads` durante una ventana sin escrituras. El archivo de credenciales del cliente debe montarse como secreto privado, con permisos restringidos, y utilizarse mediante `--defaults-extra-file`; evita contraseñas en argumentos, historial o salida de terminal. Una copia únicamente de la base de datos no conserva los PDF ni las imágenes.

## Restauración local

La restauración reemplaza datos. El script exige seleccionar la copia y confirmar expresamente el reemplazo, y crea otra copia antes de importar. Mantén el servicio web detenido y MariaDB disponible.

Después de `accesos/Detener.cmd`, inicia únicamente la instancia de base de datos propia:

```powershell
python -c "import sys; sys.path.insert(0,'scripts'); import local; local.database(local.configuration())"
python scripts/backup.py restore --source backups\CARPETA-ELEGIDA --confirm-restore
python scripts/local.py start
```

Antes de importar SQL se comprueban las rutas, tipos de archivos y huellas del respaldo. Los volcados que seleccionen otras bases se rechazan; esto no convierte un SQL ajeno en seguro: utiliza exclusivamente respaldos propios y confiables. Los respaldos antiguos sin huellas conservan compatibilidad, pero no ofrecen esa comprobación adicional de integridad. No se borran directorios. La importación sobre un entorno que ya tiene archivos adicionales no los elimina; para una recuperación exacta utiliza una instalación vacía separada y verifica el inventario. `scripts/restore-drill.py` restaura en una base y carpetas nuevas y comprueba registros, hashes, API de MediaWiki, inicio de sesión y descarga del PDF. La base activa no se reemplaza. Evidencia en `evidencias/restore-results.json`.

## Actualización

Haz primero respaldo y revisión de las notas oficiales. Cambia versiones, hashes y digest deliberadamente; no uses etiquetas `latest`. Reconstruye imágenes, ejecuta el actualizador nativo `maintenance/run.php update --quick`, revisa los registros y prueba inicio de sesión, edición, documentos y GuíaIA. Conserva una copia de la base correspondiente a la versión anterior para recuperación; no basta con cambiar la imagen para revertir una migración.

## Despliegue gratuito preparado

`scripts/deploy-free.ps1` prepara una instalación nueva en una VM Ubuntu existente. Requiere IP, usuario, clave SSH local y correo para HTTPS. La huella SSH del servidor debe estar verificada previamente; el script rechaza un destino `~/guiawiki` que ya exista. No crea una cuenta ni una VM, ni cambia un plan de facturación.

El despliegue fuerza Ollama con `qwen2.5:1.5b`, CPU y envío externo deshabilitado. El arranque Linux incluye `compose.ollama.yml`, espera la salud del servicio y descarga el modelo antes de iniciar GuíaIA. La configuración y la sintaxis fueron comprobadas localmente; su ejecución y capacidad real en una VM siguen pendientes.

El paquete se genera en `.runtime/packages/guiawiki-source.tar.gz`. Excluye datos, respaldos, configuraciones privadas y claves. La configuración se transfiere aparte mediante SSH y el archivo local temporal se elimina al terminar. Esta ruta instala el código y la semilla; no migra automáticamente la base y los documentos locales. Una migración necesita el procedimiento de respaldo y restauración con sus verificaciones.

## Criterios para declarar la nube completada

- URL real HTTPS accesible desde otra red.
- Autenticación y permisos comprobados en esa instalación.
- Edición, historial, discusiones, carga y descarga verificadas.
- Volúmenes y datos conservados después de reiniciar el servidor.
- Backend generativo configurado y probado si forma parte de la demostración.
- Respaldo y restauración comprobados en un entorno de recuperación.
- Prueba con la laptop de desarrollo apagada desde otro dispositivo.

Estos criterios siguen pendientes de infraestructura y acceso externo. Un reinicio de los procesos locales no equivale a la prueba con la laptop apagada.

