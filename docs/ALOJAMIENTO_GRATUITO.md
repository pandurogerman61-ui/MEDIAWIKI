# Alojamiento sin costo

El presupuesto autorizado es **cero**. No se contrataron planes, no se añadieron tarjetas ni se crearon recursos de pago. La publicación requiere una cuenta del propietario y acceso al servidor; el permiso para desarrollar no sustituye esos accesos.

## Opción adecuada para este conjunto de servicios

Oracle documenta una cuota Always Free de **1.500 horas OCPU y 9.000 GB-hora al mes** para Ampere A1 en la región principal, equivalente a **2 OCPU y 12 GB de RAM**, y 200 GB de volumen de bloque dentro de los recursos gratuitos. Una VM pequeña dentro de esa cuota puede alojar Apache/PHP, MariaDB, el backend y ClamAV. La creación depende de capacidad disponible y elegibilidad de la cuenta; las instancias inactivas pueden recuperarse. [Recursos Always Free de Oracle](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm).

La propuesta para este proyecto es **una sola VM A1, 1 OCPU, 6 GB de RAM y 50 GB de disco**, sin crear balanceadores, bases administradas ni otros servicios. Es una selección de ingeniería dentro de la cuota publicada, no una VM creada ni una garantía de disponibilidad permanente. Mantener la cuenta en modalidad gratuita y revisar la etiqueta Always Free antes de crear cada recurso. No pasar a Pay as You Go para resolver falta de capacidad.

El antivirus necesita memoria suficiente: ClamAV recomienda al menos 3 GiB para su contenedor. Por eso una VM de 1 GB o un servicio de 0,5 GB no equivalen a esta propuesta. [Memoria documentada por ClamAV](https://docs.clamav.net/manual/Installing/Docker.html).

## Dominio y HTTPS sin comprar un dominio

Una vez que exista la IP pública real, se puede utilizar un nombre como `guiawiki.IP-DEL-SERVIDOR.sslip.io`. El servicio nip.io/sslip.io resuelve nombres que contienen una dirección IP y no exige registrar un dominio propio. Caddy puede solicitar un certificado público para ese nombre si DNS, conectividad y límites de la autoridad certificadora lo permiten. Depende de servicios externos; no debe presentarse como un dominio adquirido o una garantía contractual. [Servicio DNS oficial](https://sslip.io/).

La IP no existe todavía en este proyecto; no se ha inventado una URL de publicación. Una dirección que apunte a la laptop o un túnel temporal no cumple el requisito de independencia del equipo.

## Otras opciones examinadas

| Opción | Resultado para este proyecto |
| --- | --- |
| Render Free | Sus archivos locales son efímeros, no admite disco persistente gratuito y su PostgreSQL gratuito caduca. No conserva este conjunto MariaDB/archivos como se necesita. [Límites oficiales](https://render.com/docs/free). |
| Railway Free | Documenta un plan sin tarjeta con crédito mensual, pero 0,5 GB de RAM por servicio y límites de volumen. No permite alojar el antivirus con su memoria requerida en ese plan. [Planes y recursos](https://docs.railway.com/pricing/plans). |
| Google Cloud Free Tier | La VM gratuita es limitada por región y recursos; las ofertas temporales no garantizan continuidad. No se eligió una cuenta de facturación de pago. [Condiciones oficiales](https://docs.cloud.google.com/free/docs/free-cloud-features). |
| GitHub Pages / alojamiento estático | No ejecutan PHP, MariaDB ni el antivirus. No sustituyen MediaWiki por una maqueta. |

## IA local gratuita, sin clave

La elección actual es Qwen2.5 1.5B Instruct con Ollama, ejecutado en el equipo, sin clave API ni cobro por consulta. `AI_ALLOW_EXTERNAL=false` y `OLLAMA_NO_CLOUD=1` evitan usar modelos externos. [Instalación, verificación y límites](IA_LOCAL.md).

Gemini es opcional; no se ha probado con una clave real. La propuesta de VM para la web y antivirus no acredita todavía memoria y latencia suficientes para añadir el modelo. Antes de publicar se debe medir el conjunto; no se ampliará a un plan de pago automáticamente. La IA de la laptop funciona mientras el equipo esté encendido.

## Lo que debe aportar el propietario

Cuenta Oracle elegible, una VM Always Free disponible y su acceso SSH. La creación de cuenta y sus verificaciones de identidad corresponden al propietario; no se piden datos bancarios ni credenciales en el chat. Con una IP y una clave SSH guardada localmente se puede ejecutar el despliegue preparado, verificar HTTPS y realizar la prueba desde otro dispositivo.

