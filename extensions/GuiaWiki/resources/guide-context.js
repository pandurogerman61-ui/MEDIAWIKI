/* Orientación preparada por reglas. No llama al modelo ni observa contenido privado. */
( function () {
    'use strict';
    function fold( value ) { return value.toLowerCase().normalize( 'NFD' ).replace( /[\u0300-\u036f]/g, '' ).replace( /[¿?¡!,.]/g, ' ' ).replace( /\s+/g, ' ' ).trim(); }
    function link( label, title ) { return { label:label, href:mw.util.getUrl( title ) }; }
    function action( label, mode ) { return { label:label, mode:mode }; }
    function canCreateArticles() { return !!mw.config.get( 'guiaWikiCanCreateArticles' ); }
    function context() {
        var body = document.body, special = mw.config.get( 'wgCanonicalSpecialPageName' ) || '';
        var title = ( mw.config.get( 'wgPageName' ) || '' ).replace( /_/g, ' ' );
        var result = { name:'la página', message:'Puedo ayudarte a encontrar información, entender esta página o preparar un aporte.', actions:[ action( 'Buscar información', 'search' ), action( 'Cómo usar GuíaWiki', 'help' ) ] };
        if ( document.querySelector( '#wpTextbox1' ) ) {
            result = { name:'el editor', message:'Aquí preparas tu aporte. Escribe, revisa las fuentes y usa «Mostrar previsualización» antes de confirmar «Guardar cambios».', actions:[ action( 'Revisar mi borrador', 'article' ), link( 'Guía de edición', 'Ayuda:Publicar conocimientos' ) ] };
        } else if ( mw.config.get( 'wgAction' ) === 'history' ) {
            result = { name:'el historial', message:'Aquí ves quién cambió el artículo y cuándo. Selecciona dos revisiones para compararlas. Consultar una versión no modifica lo publicado.', actions:[ { label:'Leer el artículo actual', href:mw.util.getUrl( title ) } ] };
        } else if ( document.querySelector( '#mw-diff-ntitle1, .diff' ) ) {
            result = { name:'la comparación de versiones', message:'Los colores muestran qué se añadió o quitó entre estas revisiones. Revisa el contexto antes de deshacer un cambio; restaurar requiere confirmar en MediaWiki.', actions:[ { label:'Ver historial completo', href:mw.util.getUrl( title, { action:'history' } ) } ] };
        } else if ( body.classList.contains( 'gw-module-foros' ) || /^Comunidad\//.test( mw.config.get( 'wgTitle' ) || '' ) || body.classList.contains( 'gw-forums' ) ) {
            result = { name:'los foros', message:'Aquí puedes leer experiencias, participar en un tema o abrir una conversación. ¿Buscas un tema o quieres compartir una pregunta?', actions:[ action( 'Abrir un tema', 'topic' ), link( 'Ver conversaciones', 'Especial:GuiaWiki/foros' ) ] };
        } else if ( body.classList.contains( 'gw-module-capacitacion' ) ) {
            result = { name:'capacitación', message:'Abre un material publicado y revisa sus fuentes. En el artículo puedes solicitar preguntas de aprendizaje o una explicación; son orientativas, sin evaluación ni certificación.', actions:[ link( 'Explorar materiales', 'Especial:GuiaWiki/capacitacion' ), link( 'Aprender a editar', 'Ayuda:Publicar conocimientos' ) ] };
        } else if ( body.classList.contains( 'gw-module-wiki' ) || body.classList.contains( 'gw-module-naturaleza' ) || body.classList.contains( 'gw-module-destinos' ) || mw.config.get( 'wgNamespaceNumber' ) === 14 ) {
            result = { name:'la biblioteca', message:'Aquí encuentras los artículos por título y categoría. Abre uno para leerlo, consultar sus fuentes o pedirme una explicación.', actions:[ link( 'Explorar artículos', 'Especial:GuiaWiki/wiki' ) ] };
            if ( canCreateArticles() ) { result.actions.push( action( 'Crear un artículo', 'create' ) ); }
        } else if ( body.classList.contains( 'gw-module-comunidad' ) || mw.config.get( 'wgNamespaceNumber' ) === 2 ) {
            result = { name:'la comunidad', message:'Puedes buscar guías por nombre, ver las especialidades que publicaron y consultar sus aportes. Los perfiles de demostración están identificados como ficticios.', actions:[ link( 'Ver comunidad', 'Especial:GuiaWiki/comunidad' ), link( 'Mis aportes', mw.config.get( 'wgUserName' ) ? 'Especial:Contribuciones/' + mw.config.get( 'wgUserName' ) : 'Especial:Entrar' ) ] };
        } else if ( special === 'DocumentosPrivados' ) {
            result = { name:'los documentos privados', message:'Sólo puedes consultar documentos autorizados. Al subir uno, revisa con qué grupos lo compartes; el resumen requiere tu confirmación.', actions:[ link( 'Documentos públicos', 'Especial:GuiaWiki/documentos' ) ] };
        } else if ( body.classList.contains( 'gw-module-documentos' ) || special === 'Upload' || mw.config.get( 'wgNamespaceNumber' ) === 6 ) {
            result = { name:'los documentos', message:'Aquí consultas archivos públicos. Para material restringido usa Documentos privados; no publiques información privada en la biblioteca pública.', actions:[ link( 'Documentos públicos', 'Especial:GuiaWiki/documentos' ), link( 'Documentos privados', 'Especial:DocumentosPrivados' ) ] };
        } else if ( special === 'Userlogin' || special === 'CreateAccount' ) {
            result = { name:'tu cuenta', message:'Inicia sesión para publicar y consultar al modelo. No escribas contraseñas ni claves en las preguntas del asistente.', actions:[ link( 'Volver al inicio', 'Especial:GuiaWiki' ) ] };
        } else if ( body.classList.contains( 'gw-module-admin' ) ) {
            result = { name:'la administración', message:'Aquí revisas cifras, actividad y servicios reales. Las herramientas de usuarios y moderación vuelven a comprobar tus permisos.', actions:[ link( 'Usuarios', 'Especial:Usuarios' ), link( 'Registros', 'Especial:Registro' ) ] };
        } else if ( mw.config.get( 'wgNamespaceNumber' ) >= 0 && mw.config.get( 'wgArticleId' ) ) {
            result = { name:'«' + title + '»', message:'Estás leyendo «' + title + '». Puedo ayudarte a comprenderlo; también puedes revisar sus fuentes y el historial de cambios.', actions:[ action( 'Explicar este artículo', 'article' ), { label:'Ver historial', href:mw.util.getUrl( title, { action:'history' } ) } ] };
        } else if ( special === 'Search' ) {
            result.message = 'Revisa los títulos y fragmentos de los resultados. Si no encuentras lo que buscas, prueba con el nombre de un destino o un tema más concreto.';
        } else if ( body.classList.contains( 'gw-module-inicio' ) || body.classList.contains( 'gw-module-ayuda' ) ) {
            result = { name:'GuíaWiki', message:'¿Qué buscas en específico? Puedo orientarte por la wiki, encontrar artículos y ayudarte a preparar un aporte.', actions:[ link( 'Explorar la wiki', 'Especial:GuiaWiki/wiki' ) ] };
            if ( canCreateArticles() ) { result.actions.push( action( 'Compartir un conocimiento', 'create' ) ); }
        }
        if ( document.querySelector( '.gw-filter-form' ) && document.querySelector( '.gw-library-results .gw-empty, .gw-profile-grid .gw-empty' ) ) {
            result.message = 'Esta búsqueda no tiene coincidencias. Prueba menos palabras o quita los filtros para volver a explorar. No necesitas crear una página para cambiar la búsqueda.';
            result.actions = [ { label:'Quitar filtros', href:mw.util.getUrl( mw.config.get( 'wgPageName' ) ) } ];
        }
        if ( mw.config.get( 'guiaWikiReadOnlyPreview' ) ) {
            result.actions = result.actions.filter( function ( item ) { return !item.mode || [ 'search', 'help', 'article' ].indexOf( item.mode ) !== -1; } );
        }
        return result;
    }
    function answer( query ) {
        var text = fold( query ), current = context();
        if ( /^(hola(?: (?:guiaia|senor|senora))?(?: como (?:estas|esta|te va|le va)| que tal)?|buen dia|buenos dias|buenas|buenas tardes|buenas noches|saludos|que tal|como estas|gracias|muchas gracias)$/.test( text ) ) {
            return { text:/gracias/.test( text ) ? 'Con gusto. ¿Quieres encontrar algo más o seguir con esta página?' : '¡Hola! Soy GuíaIA. ¿Qué buscas en específico? Puedo orientarte por la página o ayudarte a encontrar un conocimiento.', actions:current.actions };
        }
        if ( mw.config.get( 'guiaWikiReadOnlyPreview' ) && /como.*(?:public|creo|crear|guard|subo|subir|cargo|cargar|registro|sesion)/.test( text ) ) {
            return { text:'Este enlace es una vista de sólo lectura. Aquí puedo ayudarte a navegar y buscar. Para publicar, subir archivos o consultar al modelo, usa la instalación local con una cuenta autorizada.', actions:[ link( 'Explorar artículos', 'Especial:GuiaWiki/wiki' ) ] };
        }
        if ( /que puedo (?:hacer|encontrar)|para que sirve (?:esta|la) (?:pagina|seccion|wiki)|como (?:uso|funciona) (?:guiawiki|esta pagina)|^(?:ayuda|necesito ayuda|quien eres|que puedes hacer|puedes ayudarme|me puedes ayudar)$/.test( text ) ) {
            return { text:'Estás en ' + current.name + '. ' + current.message, actions:current.actions };
        }
        if ( /como.*(?:creo|crear|publico|publicar|escribo|editar|edito).*(?:articulo|pagina|aporte)|como.*(?:guardo|guardar)/.test( text ) ) {
            if ( !canCreateArticles() ) {
                return { text:'Tu cuenta puede leer, buscar, participar en foros y actualizar su propio perfil. Para crear artículos necesitas un grupo de colaboración autorizado, como guía, coordinador o moderador. Puedes proponer el cambio en los foros.', actions:[ link( 'Abrir los foros', 'Especial:GuiaWiki/foros' ), action( 'Preparar un tema', 'topic' ) ] };
            }
            var publishHelp = mw.config.get( 'wgUserName' ) === null ? 'En esta demostración puedes editar y publicar sin iniciar sesión.' : 'Abre o crea un artículo para editarlo.';
            return { text:publishHelp + ' Añade fuentes, revisa «Mostrar previsualización» y confirma «Guardar cambios». Yo puedo ayudarte con el borrador, pero no lo publico por ti.', actions:[ action( 'Crear un artículo', 'create' ), link( 'Aprender a editar', 'Ayuda:Publicar conocimientos' ) ] };
        }
        if ( /como.*(?:respondo|responder|participo|participar|abro un tema)|como.*(?:funciona|uso).*(?:foro|conversacion)/.test( text ) ) {
            return { text:'Abre Foros de discusión y elige una conversación. Usa «Participar» para preparar una intervención o «Responder» cuando aparezca en un comentario firmado. Para una pregunta nueva, selecciona «Abrir un tema». Revisa y confirma la publicación en el editor.', actions:[ link( 'Abrir los foros', 'Especial:GuiaWiki/foros' ), action( 'Preparar un tema', 'topic' ) ] };
        }
        if ( /como.*(?:subo|subir|cargo|cargar|adjunto).*(?:archivo|documento|pdf)/.test( text ) ) {
            if ( !mw.config.get( 'guiaWikiCanUpload' ) ) {
                return { text:'Las cuentas normales pueden consultar los documentos publicados. Las cargas y modificaciones de documentos corresponden a administración.', actions:[ link( 'Consultar documentos', 'Especial:GuiaWiki/documentos' ) ] };
            }
            return { text:'En Documentos puedes abrir «Subir un documento» para material público autorizado. Si contiene información restringida, usa Documentos privados y revisa los grupos de acceso. Necesitas sesión; el antivirus comprueba el archivo antes de aceptarlo.', actions:[ link( 'Ir a documentos', 'Especial:GuiaWiki/documentos' ), link( 'Documentos privados', 'Especial:DocumentosPrivados' ) ] };
        }
        if ( /(?:donde|como).*(?:veo|ver|consulto|consultar).*(?:historial|versiones|cambios)/.test( text ) ) {
            return { text:'En el artículo abre «Historial». Allí puedes consultar autores, fechas y comparar revisiones. Revisar una versión no cambia el artículo; cualquier restauración requiere permisos y confirmación en MediaWiki.', actions:current.actions };
        }
        if ( /como.*(?:me registro|crear (?:una )?cuenta|creo (?:una )?cuenta)/.test( text ) ) {
            return mw.config.get( 'guiaWikiPublicRegistration' ) ? { text:'Puedes crear una cuenta en el formulario de MediaWiki y después entrar con «Acceder». No escribas contraseñas en el asistente.', actions:[ link( 'Crear cuenta', 'Special:CreateAccount' ) ] } : { text:'Las cuentas las habilita un administrador de GuíaWiki. Solicita una cuenta y entra con «Acceder». No envíes tu contraseña al asistente.', actions:[ link( 'Acceder con mi cuenta', 'Especial:Entrar' ) ] };
        }
        if ( /como.*(?:inicio sesion|iniciar sesion|accedo)/.test( text ) ) {
            return { text:mw.config.get( 'guiaWikiReadOnlyPreview' ) ? 'Este enlace es una vista de sólo lectura. Aquí puedo orientarte y buscar; el inicio de sesión y la generación se usan en la instalación local.' : 'Abre «Acceder» en el menú de usuario e introduce tu cuenta de MediaWiki. Para generar respuestas necesitas una cuenta con permiso; no me envíes tu contraseña.', actions:mw.config.get( 'guiaWikiReadOnlyPreview' ) ? [] : [ link( 'Iniciar sesión', 'Especial:Entrar' ) ] };
        }
        return null;
    }
    mw.guiaWikiGuide = { context:context, answer:answer };
}() );
