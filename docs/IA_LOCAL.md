# GuíaIA gratuita con Qwen y Ollama

Gemini es opcional. La opción elegida es **Qwen2.5 1.5B Instruct**, ejecutado mediante **Ollama** dentro del equipo, sin cuenta, clave API ni cobro por consulta. Este modelo tiene licencia Apache 2.0 y Ollama licencia MIT. La descarga inicial requiere Internet; las consultas posteriores al modelo descargado se procesan localmente. El consumo eléctrico y la disponibilidad del equipo siguen dependiendo del propietario.

## Instalación y uso en Windows

Ejecuta **accesos/Instalar-IA.cmd** o `python main.py install-ai`. Descarga Ollama portátil 0.40.21 (aproximadamente 1,7 GB) y Qwen2.5 1.5B cuantizado (aproximadamente 986 MB). Se verifican el SHA256 oficial del motor y las partes del modelo; todo queda en `.runtime`, fuera de Git. Reserva al menos 10 GB libres para descarga, extracción y modelo. No registra servicios de Windows ni cambia el MySQL existente.

La descarga del modelo utiliza fragmentos reanudables de 4 MB. Si se interrumpe, vuelve a ejecutar el instalador: conserva los fragmentos y comprueba el SHA256 completo antes de activar el modelo. La selección de IPv4 se limita al proceso de descarga y no cambia la red de Windows.

El instalador conserva las contraseñas de `.env` y configura:

```dotenv
AI_PROVIDER=ollama
AI_MODEL=qwen2.5:1.5b
AI_ALLOW_EXTERNAL=false
OLLAMA_URL=http://127.0.0.1:11434
AI_TIMEOUT=85
OLLAMA_NUM_GPU=-1
```

`AI_API_KEY` no es necesario. Reinicia con **accesos/Detener.cmd** e **accesos/Iniciar.cmd** si la aplicación estaba abierta. El arranque inicia el proceso local oculto de Ollama y el apagado detiene los servicios propios. La API del modelo escucha únicamente en la interfaz local. `OLLAMA_NO_CLOUD=1` deshabilita los modelos alojados por Ollama; el backend también rechaza nombres terminados en `:cloud`. No existe cambio automático a una API de pago.

El backend sólo admite Ollama en loopback, `ollama` o `host.docker.internal`; no envía contenido a una URL remota bajo la etiqueta de IA local. Rechaza también los nombres terminados en `-cloud`. Las APIs externas opcionales requieren su habilitación expresa y permanecen desactivadas en esta instalación.

Se utiliza el modelo oficial con su plantilla de instrucciones, sin alias ni cambios en sus pesos. Qwen3 4B fue evaluado y descartado; su modelo y los fragmentos duplicados se retiraron en la limpieza autorizada. La opción seleccionada es más ligera y no utiliza modo de razonamiento. `OLLAMA_NUM_GPU=-1` permite a Ollama usar todas las capas disponibles en la GPU; en el equipo comprobado usa la NVIDIA RTX 5060 Laptop. El inicio prepara el modelo con su contexto habitual antes de abrir el portal y lo mantiene cargado para evitar la demora de carga en la primera consulta.

Inicia sesión en GuíaWiki y utiliza:

- **Resumir** y **Explicar** junto al artículo.
- **Consultar las fuentes con IA** después de buscar contenidos: la IA selecciona una cita y el servidor comprueba que exista literalmente en una fuente autorizada. Si no coincide, se muestra un error. Esta comprobación acredita la procedencia del fragmento, no la exactitud del documento original.
- **Mejorar redacción** y **Traducir** en el editor.
- **Resumir PDF con GuíaIA** en los documentos autorizados.

Las propuestas necesitan revisión. Incorporarlas al borrador requiere confirmación y publicarlas usa el flujo nativo de MediaWiki. Una respuesta recortada por el límite de generación se advierte y no ofrece el botón de incorporación al borrador. En documentos privados se confirma el procesamiento y se comprueban los permisos en cada petición. La búsqueda, orientación de uso y lista de palabras prohibidas son funciones deterministas independientes del modelo.

## Verificación

Con GuíaWiki iniciado, `python scripts/verify-local-ai.py` realiza cinco solicitudes reales a través de MediaWiki: resumen de artículo, selección de cita en fuentes, mejora de redacción, traducción y resumen de PDF. Comprueba también que la generación anónima se rechaza, la salida en inglés del ejemplo de traducción y la validación de la cita. La lectura pública de artículos sigue permitida. Sólo guarda `docs/evidencias/local-ai-results.json` después de recibir las cinco respuestas completas; registra textos académicos de prueba y tiempos, y falla si alguna tarda 2000 ms o más. No utiliza respuestas prefabricadas. `/health` comprueba que el modelo está instalado y accesible, aunque eso por sí solo no demuestra su calidad.

El equipo comprobado tiene 31 GB de RAM y una NVIDIA RTX 5060 Laptop de 8 GB. Un equipo distinto puede responder más despacio o necesitar un modelo menor. No se garantiza exactitud, resistencia completa a instrucciones maliciosas dentro del contenido ni rendimiento para muchos usuarios simultáneos.

## Docker y servidor futuro

Existe una configuración opcional con imagen oficial fijada por digest, publicada para AMD64 y ARM64:

```bash
docker compose -f docker-compose.yml -f deploy/compose.ollama.yml up -d ollama
docker compose -f docker-compose.yml -f deploy/compose.ollama.yml exec ollama ollama pull qwen2.5:1.5b
docker compose -f docker-compose.yml -f deploy/compose.ollama.yml up -d db guiaia
```

Después continúa la instalación habitual de MediaWiki usando esos mismos archivos Compose. Para producción se añade también `-f deploy/compose.production.yml`. El modelo queda en un volumen persistente y no publica el puerto 11434. Esta configuración no solicita GPU; trabaja con CPU salvo adaptación explícita. Su sintaxis puede verificarse sin ejecutar contenedores, pero el arranque y rendimiento en un servidor remoto siguen pendientes.

El script automático `deploy-free.ps1` incorpora este archivo y configura Qwen2.5 local, sin clave ni envío externo. El arranque Linux espera al servicio Ollama y descarga el modelo antes de iniciar GuíaIA. La sintaxis está comprobada; todavía falta ejecutar el despliegue y medir memoria y latencia en la VM gratuita. La prueba en la laptop no significa que la web esté publicada ni disponible con la laptop apagada.

Fuentes oficiales consultadas el 7 de diciembre de 2026: [Qwen2.5 Instruct y licencia](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct), [modelo cuantizado](https://ollama.com/library/qwen2.5:1.5b), [Ollama portátil para Windows](https://docs.ollama.com/windows), [ejecución local y desactivación de nube](https://docs.ollama.com/faq), [publicación y hashes del motor](https://github.com/ollama/ollama/releases/tag/v0.40.21).
