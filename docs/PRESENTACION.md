# Exposición y propuesta comercial

Guion vigente, centrado en la demostración del sistema y el catálogo aportado: [EXPOSICION_SISTEMA.md](EXPOSICION_SISTEMA.md). Incluye qué decir, qué pulsar y respuestas para el docente. Diseño propio y plantillas evaluadas: [DISENO_WIKI_CATALOGO.md](DISENO_WIKI_CATALOGO.md).

## Preparación de la entrega local

El docente considera suficiente la ejecución local, según lo indicado por el usuario. La exposición se centra en **Wikis, Foros y Comunidades con MediaWiki real**. No requiere servidor cloud, dominio ni funcionamiento con la laptop apagada.

1. Abre `main.py` y pulsa Run; verifica el portal en `http://localhost:8080/index.php?title=Especial:GuiaWiki`.
2. Prepara las cuentas de guía, coordinador y administrador indicadas en el manual para mostrar colaboración y permisos nativos.
3. Comprueba antes de la clase que Ollama, el modelo local y el antivirus estén disponibles. Así las descargas o actualizaciones iniciales no interrumpen la demostración.

## Problema, objetivos y justificación

Amazonía Expediciones S.A.C. es una empresa ficticia creada para una demostración universitaria de Ingeniería Informática y de Sistemas. El escenario plantea que rutas, experiencias y documentos se dispersan entre conversaciones y archivos separados. No se realizaron encuestas ni entrevistas y no se atribuyen estadísticas a una empresa real.

El objetivo general es implementar una plataforma colaborativa basada en MediaWiki para conservar y consultar conocimientos de una comunidad de guías. Los objetivos específicos son organizar artículos y documentos, conservar autores e historial, facilitar discusiones, aplicar permisos y moderación, y ofrecer asistencia contextual con un proveedor de IA verificable.

La solución conserva el conocimiento en páginas versionadas, enlaza discusiones con artículos y reduce la necesidad de volver a localizar materiales entre conversaciones dispersas. Estas son mejoras funcionales propuestas; para afirmar una reducción cuantitativa del tiempo se debe medir un conjunto de búsquedas comparables antes y después.

## Guion de diez minutos

| Tiempo | Demostración |
| --- | --- |
| 0:00–1:00 | Presentar el problema simulado y aclarar que empresa, perfiles y procedimientos iniciales son ficticios. |
| 1:00–2:00 | Iniciar sesión como guía, abrir Inicio, buscar Sandoval y mostrar resultados reales. Explicar que una ficha de demostración no contiene tarifas ni condiciones oficiales. |
| 2:00–3:30 | Como guía autorizado, revisar fuentes, previsualizar y publicar un artículo de práctica. Usar otra cuenta para añadir un aporte. |
| 3:30–4:30 | Comparar revisiones y mostrar quién realizó cada aporte; explicar grupos de colaboración y administración restringida. |
| 4:30–5:30 | Abrir los foros y crear un tema firmado. Responder con otra cuenta. Diferenciar foro de mensajería instantánea. |
| 5:30–6:30 | Mostrar la biblioteca y descargar el PDF de bienvenida. Si se sube otro archivo, indicar su origen y autorización. |
| 6:30–7:30 | Escribir un término de prueba en un borrador, mostrar la advertencia y preparar el reemplazo por asteriscos. Explicar el control adicional en servidor. |
| 7:30–8:30 | Abrir GuíaIA, navegar al formulario de creación y usar herramientas junto al artículo. Con Qwen local instalado y probado, mostrar un resumen real con fuentes; comprobar antes la evidencia y disponibilidad del modelo. |
| 8:30–9:30 | Con una cuenta autorizada, mostrar el panel con datos del sistema y los permisos. Mostrar que un guía no accede al panel por URL directa. |
| 9:30–10:00 | Mostrar evidencias de reinicio, persistencia y recuperación local. Cerrar relacionando las funciones demostradas con Wikis, Foros y Comunidades. |

La IA local tiene pruebas reales y puede demostrarse con el modelo disponible. La ayuda preparada y la búsqueda se identifican como funciones por reglas. La publicación cloud se presenta únicamente como una posible ampliación, no como una función entregada ni como un requisito pendiente de esta exposición.

## Explicaciones para el docente

**Wiki:** páginas que pueden editarse colaborativamente con historial y referencias. **Foro:** temas y respuestas conservados para una discusión. **Comunidad:** personas, perfiles, contribuciones, roles y normas de convivencia alrededor del conocimiento compartido.

MediaWiki aporta el motor, la base de autenticación, revisiones, categorías, búsqueda y gestión de archivos. El equipo no los programó desde cero. La extensión GuiaWiki aporta la identidad visual, el portal, los accesos y herramientas contextuales y los controles adicionales de moderación. El backend conecta tareas concretas con el proveedor generativo.

La ayuda de navegación y la lista de términos son software determinista. Resumir o explicar con Qwen local son funciones generativas y deben demostrarse contra el modelo real. No necesitan clave API. La IA no tiene permisos de escritura ni sustituye a un coordinador o moderador.

El entorno portátil permitió probar MediaWiki y MariaDB a pesar del bloqueo de WSL 2. Docker conserva la arquitectura objetivo reproducible para Linux; hasta probarlo allí no se afirma una instalación Docker operativa.

## Propuesta comercial

El producto podría ofrecerse a empresas con equipos que comparten conocimientos sobre destinos, procedimientos y formación. La oferta incluiría análisis de necesidades, instalación, personalización, migración autorizada, capacitación, alojamiento, respaldos, mantenimiento e integración de IA.

| Concepto | Cómo estimarlo antes de contratar |
| --- | --- |
| Implementación y personalización | Horas acordadas por alcance, entregables y pruebas de aceptación |
| Alojamiento | VM, almacenamiento, transferencia, dominio y respaldo según proveedor y región |
| IA | Modelo, tokens de entrada/salida, cuota gratuita disponible y volumen medido |
| Soporte | Horario de atención, tiempos de respuesta, actualizaciones y recuperación |
| Capacitación | Sesiones, número de integrantes y materiales incluidos |

No se asignan precios ficticios como si fueran una cotización del mercado. Antes de vender una instalación se debe definir y presupuestar confidencialidad, admisión de usuarios, retención de registros y recuperación verificada. La cuota gratuita de un proveedor no es una garantía contractual de continuidad.

Frente a usar sólo mensajería, la plataforma facilita encontrar una versión vigente, ver su autoría, comparar revisiones y vincular documentos con una discusión específica. La mensajería puede seguir utilizándose para coordinación inmediata.

## Preguntas difíciles

- **¿Es una copia de Wikipedia?** Usa el mismo motor libre, MediaWiki, con una extensión y una identidad propias orientadas al trabajo de guías.
- **¿Todo lo hace la IA?** No. Se distinguen búsqueda, reglas y navegación de generación real. Cada acción que publica requiere permisos y confirmación.
- **¿Puede inventar información turística?** El contexto se limita a fuentes recuperadas y se muestran enlaces reales, pero la salida debe revisarse. Las fichas iniciales se identifican como ejemplos pendientes de completar.
- **¿Los asteriscos protegen el historial?** Sólo si sustituyen el borrador antes de guardar. El filtro del servidor rechaza el contenido prohibido para que no genere una revisión.
- **¿Funciona con la laptop apagada?** La instalación local no. Debe desplegarse y verificarse en un servidor independiente antes de afirmarlo.
- **¿La IA es gratuita?** Qwen y Ollama se ejecutan en el equipo sin cobro por consulta ni clave API. El equipo debe estar encendido. Publicarlo con disponibilidad independiente exige un servidor y comprobar sus recursos; no se contrataron servicios de pago.
- **¿Los archivos pueden ser privados?** Sí, en Documentos privados se eligen grupos de acceso y se comprueba el permiso al listar, descargar y procesar. Los archivos de la biblioteca nativa siguen siendo públicos.

El enlace y QR de presentación deben generarse a partir de la URL pública real cuando exista; un QR de localhost no permite acceso desde otro dispositivo.

