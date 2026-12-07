# GuíaWiki Amazonía

Proyecto académico para la empresa ficticia Amazonía Expediciones S.A.C.

- MediaWiki real es el núcleo. Personalizar mediante extensiones, ResourceLoader, hooks y APIs; no modificar su código interno.
- MariaDB conserva datos y archivos persistentes. Docker Compose es el entorno objetivo para Windows con WSL 2 y Linux.
- Interfaz y documentación en español. Datos ficticios claramente identificados.
- GuíaIA es asistencia contextual con búsqueda, orientación, herramientas del editor y moderación; no requiere un chat separado.
- La búsqueda, las instrucciones de uso y el filtro de palabras son funciones deterministas y deben identificarse como tales.
- Las respuestas generadas requieren un proveedor real configurado. Nunca simular IA ni declarar pruebas no ejecutadas.
- Los permisos de MediaWiki se comprueban en servidor. La IA recibe únicamente contenido que el usuario puede consultar.
- Las acciones de escritura necesitan vista previa, confirmación del usuario, permisos y token CSRF.
- Secretos en archivos locales ignorados o variables de entorno; nunca en el navegador, repositorio o registros.
- No enviar contenido a proveedores externos sin habilitación expresa. No consumir recursos facturables ni desplegar infraestructura de pago sin autorización.
- Bloquear lenguaje prohibido antes de guardar; no ocultarlo sólo con CSS ni dejarlo en el historial por un reemplazo visual.
- No eliminar datos ni reinicializar instalaciones existentes. Semillas idempotentes y copias de seguridad antes de restaurar.
- Registrar cambios, pruebas, pendientes y bloqueos reales en PROGRESS.md.
- El presupuesto autorizado por el usuario es cero. Utilizar software libre y recursos dentro de cuotas gratuitas verificadas; no activar facturación ni contratar planes de pago.

