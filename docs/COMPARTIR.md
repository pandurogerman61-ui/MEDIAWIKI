# Compartir una vista temporal por internet

Para que un compañero en otra red vea el proyecto, ejecuta **Compartir.cmd** o abre **compartir.py** y pulsa Run. También puedes ejecutar:

```powershell
python compartir.py
```

El lanzador muestra una dirección HTTPS aleatoria de `trycloudflare.com`. Copia esa dirección y envíasela tú a tu compañero. Cualquier persona que tenga el enlace puede consultar el contenido público. La vista permite leer y buscar; no permite iniciar sesión, registrar cuentas, editar, subir archivos ni generar respuestas de IA. GuíaIA conserva la búsqueda y la orientación preparadas para visitantes. Los documentos privados siguen bloqueados.

Mantén la laptop encendida, conectada a internet y con los procesos activos. Cerrar la ventana después de que aparezca el enlace no detiene los servicios. Para cerrar únicamente el acceso externo, ejecuta **Dejar-de-compartir.cmd** o:

```powershell
python compartir.py stop
```

`python compartir.py status` muestra si sigue activo. **Detener.cmd** / `python main.py stop` también detienen el túnel junto con el resto del sistema. Si vuelves a compartir después de detenerlo, se genera una dirección distinta. No es una publicación permanente ni funciona con el equipo apagado.

## Servicio y coste

Se utiliza [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/), gratuito y sin cuenta ni dominio. Cloudflare transporta el contenido público del sitio para entregar la vista HTTPS; no es un proveedor generativo de IA. Su documentación limita estos túneles a pruebas/desarrollo, sin garantía de disponibilidad, con hasta 200 peticiones simultáneas y sin SSE. No se creó una cuenta de pago ni se habilitó facturación. Condiciones revisadas el 9 de diciembre de 2026.

Se fija cloudflared **2026.12.0**, Apache-2.0, con la huella oficial del ejecutable Windows amd64 en `scripts/share-dependencies.json`. El archivo se descarga desde la publicación oficial de Cloudflare, se verifica por SHA256 y se guarda en `.runtime/cloudflared`. Los binarios y el estado no se versionan.

## Aislamiento de la vista

El túnel apunta únicamente a un segundo servidor PHP en `127.0.0.1:8082`; el servidor normal continúa en `localhost:8080`. La dirección pública se configura como origen exacto de esa vista y se comprueba en cada petición. Se conserva HTTPS mediante el protocolo del proxy. MariaDB, Ollama, el antivirus y el backend de IA permanecen en loopback y no reciben un túnel.

`scripts/share-router.php` elimina cookies y cabeceras de autenticación antes de ejecutar MediaWiki y limita las peticiones POST a consultas permitidas. Bloquea publicación, autenticación, carga y generación antes de ejecutar esas operaciones. La configuración de MediaWiki activa además su modo nativo de sólo lectura y deshabilita el registro en esta instancia. Se mantienen los permisos de lectura y las comprobaciones de documentos privados del servidor. La instancia local conserva sus funciones y cuentas.

La prueba `python -B tests/share_preview.py` comprueba en loopback que una cookie administradora local no permite autenticarse en la vista y que documentos privados, escritura y generación siguen bloqueados. No debe ejecutarse mientras haya un enlace compartido activo. `docs/evidencias/share-public-results.json` registra solicitudes HTTPS reales por el túnel; el enlace activo sólo se conserva en `.runtime/share/state.json`, fuera del repositorio.
