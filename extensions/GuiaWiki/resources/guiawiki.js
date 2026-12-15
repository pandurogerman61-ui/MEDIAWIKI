( function () {
    'use strict';
    var api = new mw.Api(), panel, lastFocus, activeEditor, editorVersion = '', pending = false;
    var dock, statusLabel, lastHealth, checkingHealth = false, lastHealthCheck = 0;
    var terms = mw.config.get( 'guiaWikiTerms' ) || [];
    var guide = mw.guiaWikiAssistant.create( { element:element, button:button, url:url, safeLink:safeLink, request:request, assist:assist, errorText:errorText, openPanel:openPanel, isPending:function () { return pending; } } );
    var knowledge = mw.guiaWikiKnowledge.create( { element:element, button:button, url:url, request:request, assist:assist, errorText:errorText } );

    function element( tag, className, text ) {
        var node = document.createElement( tag );
        if ( className ) { node.className = className; }
        if ( text !== undefined ) { node.textContent = text; }
        return node;
    }
    function button( text, handler, secondary ) {
        var node = element( 'button', 'gw-button' + ( secondary ? ' gw-secondary' : '' ), text );
        node.type = 'button'; node.addEventListener( 'click', handler ); return node;
    }
    function url( title, params ) { return mw.util.getUrl( title, params || {} ); }
    function safeLink( title, href ) {
        var a = element( 'a', '', title );
        if ( typeof href === 'string' && href.charAt( 0 ) === '/' && href.charAt( 1 ) !== '/' ) { a.href = href; }
        return a;
    }
    function request( data ) { return api.postWithToken( 'csrf', Object.assign( { action: 'guiawiki', formatversion: 2, errorformat: 'plaintext' }, data ), { timeout:110000 } ); }
    function message( target, text, error ) {
        target.replaceChildren( element( 'p', error ? 'gw-notice gw-error' : 'gw-notice', text ) );
    }
    function errorText( details ) {
        if ( details && details.error && details.error.info ) { return details.error.info; }
        if ( details && details.errors && details.errors[ 0 ] && details.errors[ 0 ].text ) { return details.errors[ 0 ].text; }
        return 'No pudimos completar la solicitud. Revisa tu conexión e inténtalo de nuevo.';
    }
    function search( query, target, mode, scope ) {
        message( target, 'Buscando contenidos en MediaWiki…' );
        request( { op: 'search', query: query, searchmode:mode || 'assisted', scope:scope || 'all' } ).done( function ( data ) {
            target.replaceChildren();
            var items = data.guiawiki.items || [];
            target.append( element( 'p', 'gw-muted', data.guiawiki.method + '. La respuesta generada se solicita por separado.' ) );
            if ( data.guiawiki.corrections && data.guiawiki.corrections.length ) { target.append( element( 'p', 'gw-notice', 'Posibles alternativas ortográficas por similitud: ' + data.guiawiki.corrections.join( ', ' ) + '. Revisa si corresponden a tu consulta.' ) ); }
            guide.searchResult( items );
            if ( !items.length ) { message( target, 'No hay resultados. Prueba con palabras más generales o usa el buscador completo.' ); }
            var list = element( 'ul', 'gw-page-list' );
            items.forEach( function ( item ) {
                var li = element( 'li' ); li.append( safeLink( item.title, item.url ) );
                if ( item.snippet ) { li.append( element( 'p', 'gw-muted', item.snippet ) ); }
                if ( item.revision ) { var version = safeLink( 'Revisión ' + item.revision, item.revisionUrl ); version.className = 'gw-source-version'; li.append( version ); }
                list.append( li );
            } );
            target.append( list );
            var more = safeLink( 'Ver búsqueda completa y filtros', url( 'Especial:Buscar', { search: query, fulltext: 1 } ) );
            target.append( more );
            if ( items.length && mw.config.get( 'guiaWikiCanAI' ) ) {
                var action = button( 'Consultar las fuentes con IA', function () { assist( 'answer', target, '', query ); }, true );
                action.style.marginTop = '16px'; target.append( action );
            }
        } ).fail( function ( code, details ) { message( target, errorText( details ), true ); } );
    }
    function closePanel() { if ( panel && panel.open ) { panel.close(); } if ( lastFocus ) { lastFocus.focus(); } }
    function openPanel( mode ) {
        if ( !panel ) { buildPanel(); }
        lastFocus = document.activeElement;
        if ( !panel.open ) { panel.showModal(); }
        showTools( mode || 'help' );
    }
    function buildPanel() {
        panel = element( 'dialog', 'gw-dialog' ); panel.id = 'gw-dialog';
        panel.setAttribute( 'aria-labelledby', 'gw-dialog-title' );
        var header = element( 'div', 'gw-dialog-header' );
        var heading = element( 'div' ); heading.append( element( 'span', 'gw-eyebrow', 'TU COMPAÑERO DE RUTA' ) );
        var title = element( 'h2', '', 'GuíaIA' ); title.id = 'gw-dialog-title'; heading.append( title );
        header.append( heading, button( 'Cerrar', closePanel, true ) ); panel.append( header );
        var nav = element( 'nav', 'gw-tool-nav' ); nav.setAttribute( 'aria-label', 'Herramientas de ayuda' );
        [ [ 'Consultar IA', 'ask' ], [ 'Buscar', 'search' ], [ 'Usar la página', 'help' ], [ 'Este artículo', 'article' ] ].forEach( function ( item ) {
            var tab = button( item[ 0 ], function () { showTools( item[ 1 ] ); }, true );
            tab.dataset.gwTool = item[ 1 ]; nav.append( tab );
        } );
        panel.append( nav ); var body = element( 'div', 'gw-dialog-body' ); body.id = 'gw-tool-body'; panel.append( body );
        panel.addEventListener( 'click', function ( event ) { if ( event.target === panel ) {
            var rect = panel.getBoundingClientRect();
            if ( event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom ) { closePanel(); }
        } } );
        document.body.append( panel );
    }
    function showTools( mode ) {
        panel.querySelectorAll( '[data-gw-tool]' ).forEach( function ( tab ) { tab.setAttribute( 'aria-pressed', String( tab.dataset.gwTool === mode ) ); } );
        var body = panel.querySelector( '#gw-tool-body' ); body.replaceChildren();
        if ( mode === 'ask' ) {
            body.append( element( 'h3', '', '¿En qué puedo ayudarte?' ) );
            installConversation( body );
        } else if ( mode === 'search' ) {
            body.append( element( 'h3', '', 'Encuentra conocimientos' ), element( 'p', '', 'Busca artículos, discusiones, documentos y perfiles publicados en la comunidad.' ) );
            var form = element( 'form', 'gw-search' ); var input = element( 'input' ); input.type = 'search'; input.required = true; input.maxLength = 250;
            input.id = 'gw-assistant-query'; input.placeholder = '¿Qué necesitas encontrar?';
            var label = element( 'label', 'gw-sr-only', 'Buscar en MediaWiki' ); label.htmlFor = input.id;
            var results = element( 'div' ); results.setAttribute( 'aria-live', 'polite' );
            var submit = element( 'button', 'gw-button', 'Buscar' ); submit.type = 'submit';
            var modeSelect = element( 'select' ); modeSelect.setAttribute( 'aria-label', 'Modalidad de búsqueda' );
            [ [ 'assisted', 'Consulta natural por reglas' ], [ 'traditional', 'MediaWiki tradicional' ] ].forEach( function ( item ) { var option = element( 'option', '', item[1] ); option.value = item[0]; modeSelect.append( option ); } );
            var scopeSelect = element( 'select' ); scopeSelect.setAttribute( 'aria-label', 'Filtrar tipos de resultado' );
            [ [ 'all', 'Todos los contenidos' ], [ 'articles', 'Artículos' ], [ 'forums', 'Discusiones' ] ].forEach( function ( item ) { var option = element( 'option', '', item[1] ); option.value = item[0]; scopeSelect.append( option ); } );
            form.append( label, input, modeSelect, scopeSelect, submit ); form.addEventListener( 'submit', function ( event ) { event.preventDefault(); search( input.value, results, modeSelect.value, scopeSelect.value ); } );
            body.append( form, results ); input.focus();
        } else if ( mode === 'create' || mode === 'topic' ) {
            var topicMode = mode === 'topic';
            body.append( element( 'h3', '', topicMode ? 'Abre una conversación' : 'Prepara un artículo' ), element( 'p', '', 'Elige un título claro. Se abrirá el editor de MediaWiki: podrás redactar, revisar la vista previa y confirmar la publicación.' ) );
            var createForm = element( 'form', 'gw-stacked-form' ); var titleInput = element( 'input' );
            titleInput.required = true; titleInput.maxLength = 180; titleInput.id = 'gw-new-title';
            var titleLabel = element( 'label', '', 'Título del artículo' ); titleLabel.htmlFor = titleInput.id;
            var createButton = element( 'button', 'gw-button', 'Abrir el editor' ); createButton.type = 'submit';
            createForm.append( titleLabel, titleInput, createButton );
            createForm.addEventListener( 'submit', function ( event ) {
                event.preventDefault(); var value = titleInput.value.trim();
                if ( !value || /[\[\]{}<>|#]/.test( value ) || value.indexOf( ':' ) !== -1 ) { titleInput.setCustomValidity( 'Usa un título sin caracteres especiales ni prefijo de espacio de nombres.' ); titleInput.reportValidity(); return; }
                titleInput.setCustomValidity( '' ); window.location.assign( url( topicMode ? 'Discusión:Comunidad/' + value : value, topicMode ? { action:'edit', section:'new', preloadtitle:value } : { action:'edit' } ) );
            } );
            titleInput.addEventListener( 'input', function () { titleInput.setCustomValidity( '' ); } );
            body.append( createForm );
            knowledge.creation( body, titleInput, topicMode );
            if ( mw.config.get( 'wgUserName' ) === null && !mw.config.get( 'guiaWikiCanCreateArticles' ) ) { body.append( safeLink( 'Inicia sesión para publicar', url( 'Especial:Entrar' ) ) ); }
            titleInput.focus();
        } else if ( mode === 'article' ) {
            var title = ( mw.config.get( 'wgPageName' ) || '' ).replace( /_/g, ' ' );
            body.append( element( 'h3', '', title ), element( 'p', '', 'Trabaja con este artículo y conserva el vínculo con su fuente. Las funciones generativas requieren un proveedor configurado.' ) );
            if ( mw.config.get( 'wgNamespaceNumber' ) >= 0 && mw.config.get( 'wgArticleId' ) ) {
                body.append( button( 'Resumir este artículo', function () { assist( 'summarize', body ); } ), button( 'Explicar de forma sencilla', function () { assist( 'explain', body ); }, true ) );
                var links = element( 'div', 'gw-actions' );
                links.append( safeLink( 'Consultar historial', url( title, { action: 'history' } ) ) );
                if ( mw.config.get( 'guiaWikiCanCreateArticles' ) ) { links.append( safeLink( 'Editar con código wiki', url( title, { action: 'edit' } ) ) ); }
                body.append( links );
                knowledge.article( body );
            } else { body.append( element( 'p', 'gw-notice', 'Abre un artículo de la wiki para usar estas herramientas.' ) ); }
        } else {
            body.append( element( 'h3', '', '¿Qué necesitas hacer?' ), element( 'p', '', 'Estas indicaciones de uso están preparadas para la plataforma. No son respuestas generadas por IA.' ) );
            var actions = element( 'div', 'gw-quick-actions' );
            actions.append( button( 'Encontrar información', function () { showTools( 'search' ); } ) );
            if ( mw.config.get( 'guiaWikiCanCreateArticles' ) ) { actions.append( button( 'Crear un artículo', function () { showTools( 'create' ); }, true ) ); }
            var linksToShow = [ [ 'Participar en los foros', 'Especial:GuiaWiki/foros' ], [ 'Encontrar a un guía', 'Especial:GuiaWiki/comunidad' ], [ 'Consultar mis contribuciones', mw.config.get( 'wgUserName' ) ? 'Especial:Contribuciones/' + mw.config.get( 'wgUserName' ) : 'Especial:Entrar' ], [ 'Aprender a editar', 'Ayuda:Publicar conocimientos' ] ];
            if ( mw.config.get( 'guiaWikiCanUpload' ) ) { linksToShow.unshift( [ 'Subir un documento', 'Especial:SubirArchivo' ] ); }
            linksToShow.forEach( function ( item ) {
                var a = safeLink( item[ 0 ], url( item[ 1 ] ) ); a.className = 'gw-button gw-secondary'; actions.append( a );
            } );
            body.append( actions );
            if ( mw.config.get( 'guiaWikiCanCreateArticles' ) ) {
                body.append( element( 'h3', '', 'Antes de publicar' ) );
                var steps = element( 'ol' );
                [ mw.config.get( 'wgUserName' ) === null ? 'Abre o crea el artículo; en esta demostración no necesitas iniciar sesión.' : 'Abre o crea el artículo.', 'Redacta y añade fuentes. GuíaWiki advertirá sobre términos prohibidos.', 'Selecciona «Mostrar previsualización» y revisa los cambios.', 'Confirma «Guardar cambios». La revisión quedará en el historial de MediaWiki.' ].forEach( function ( text ) { steps.append( element( 'li', '', text ) ); } );
                body.append( steps );
            }
        }
        guide.tool( mode ); guide.mountHint( body );
    }
    function assist( task, target, language, query, context ) {
        if ( pending ) { return; }
        var oldResult = target.querySelector( '.gw-ai-result' ); if ( oldResult ) { oldResult.remove(); }
        var result = element( 'section', 'gw-ai-result' ); result.setAttribute( 'aria-live', 'polite' ); target.append( result );
        if ( !mw.config.get( 'guiaWikiCanAI' ) ) { message( result, 'Inicia sesión para utilizar las herramientas generativas.' ); result.append( safeLink( 'Iniciar sesión', url( 'Especial:Entrar' ) ) ); return; }
        activeEditor = document.querySelector( '#wpTextbox1' );
        var draftTask = [ 'rewrite', 'organize', 'moderate' ].indexOf( task ) !== -1 || ( task === 'translate' && !!activeEditor );
        if ( draftTask && ( !activeEditor || !activeEditor.value.trim() ) ) { message( result, 'Escribe un borrador en el editor de código wiki antes de usar esta herramienta.' ); return; }
        editorVersion = activeEditor ? activeEditor.value : '';
        message( result, 'Consultando GuíaIA…' ); result.setAttribute( 'aria-busy', 'true' ); pending = true; renderAssistantStatus();
        var cancelled = false, operation;
        result.append( button( 'Cancelar espera', function () {
            cancelled = true;
            if ( operation && operation.abort ) { operation.abort(); }
            result.replaceChildren( element( 'p', '', 'Espera cancelada. No se aplicó ningún cambio; el procesamiento ya iniciado puede continuar en el servidor.' ) );
        }, true ) );
        operation = request( Object.assign( { op: 'assist', task: task, title: mw.config.get( 'wgPageName' ) || '', text: draftTask ? editorVersion : '', language: language || 'inglés', query: query || '' }, context || {} ) ).done( function ( data ) {
            if ( cancelled ) { return; }
            result.replaceChildren( element( 'h3', '', data.guiawiki.extractive ? 'Fragmento de la fuente elegido por IA' : ( data.guiawiki.provider === 'ollama' ? 'Propuesta generada por IA local' : 'Propuesta generada por IA' ) ) );
            var output = element( 'div', 'gw-ai-output', data.guiawiki.text ); result.append( output );
            var comparison = element( 'details', 'gw-proposal-comparison' ); comparison.append( element( 'summary', '', 'Comparar y editar la propuesta' ) );
            if ( draftTask ) { comparison.append( element( 'h4', '', 'Tu borrador original' ), element( 'pre', 'gw-original-draft', editorVersion ) ); }
            var proposal = element( 'textarea', 'gw-proposal-text' ); proposal.rows = 8; proposal.maxLength = 20000; proposal.value = data.guiawiki.text;
            proposal.setAttribute( 'aria-label', 'Propuesta generada editable' ); comparison.append( proposal ); result.append( comparison );
            result.append( button( 'Descartar propuesta', function () { result.replaceChildren( element( 'p', '', 'Propuesta descartada. El contenido original se conserva.' ) ); }, true ) );
            if ( data.guiawiki.source_context ) {
                var context = element( 'div', 'gw-source-context' );
                context.append( element( 'strong', '', 'Contexto de la fuente [' + data.guiawiki.context_source_id + ']' ), element( 'p', '', data.guiawiki.source_context ), element( 'small', 'gw-muted', 'Extracto automático del documento, sin generación de IA. Abre la fuente para leer el contenido completo.' ) );
                result.append( context );
            }
            result.append( element( 'p', 'gw-muted', 'Revisa la propuesta. Puede contener errores y no es un procedimiento oficial de la empresa.' ) );
            if ( data.guiawiki.truncated ) { result.append( element( 'p', 'gw-notice gw-error', 'La respuesta alcanzó el límite y puede estar incompleta. Solicita una propuesta con un texto más corto antes de usarla en el borrador.' ) ); }
            if ( data.guiawiki.context_truncated ) { result.append( element( 'p', 'gw-notice', 'El contexto usa como máximo los primeros 6000 caracteres de cada fuente. Esta propuesta no cubre necesariamente todo el documento; consulta su revisión completa.' ) ); }
            ( data.guiawiki.sources || [] ).forEach( function ( source, index ) { result.append( safeLink( '[' + ( index + 1 ) + '] ' + source.title, source.url ) ); } );
            if ( draftTask && task !== 'moderate' && !data.guiawiki.truncated ) {
                result.append( button( 'Usar esta propuesta en el borrador', function () {
                    var current = document.querySelector( '#wpTextbox1' );
                    if ( !current || current.value !== editorVersion ) { message( result, 'El borrador cambió mientras se preparaba la respuesta. Conservamos tu texto; solicita una propuesta nueva.', true ); return; }
                    if ( window.confirm( '¿Reemplazar el borrador por esta propuesta? Todavía tendrás que previsualizar y guardar para publicarlo.' ) ) {
                        current.value = proposal.value; current.dispatchEvent( new Event( 'input', { bubbles: true } ) );
                        closePanel(); current.focus();
                    }
                } ) );
            }
        } ).fail( function ( code, details ) { if ( !cancelled ) { message( result, errorText( details ), true ); } } ).always( function () { pending = false; result.removeAttribute( 'aria-busy' ); renderAssistantStatus(); } );
        return operation;
    }
    function normalize( value ) {
        return value.toLowerCase().normalize( 'NFD' ).replace( /[\u0300-\u036f\u200b-\u200d\ufeff]/g, '' ).replace( /[0134@5$7]/g, function ( c ) { return { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't' }[ c ]; } );
    }
    function pattern( term, flags ) {
        return new RegExp( '(^|[^\\p{L}\\p{N}])(' + term.split( '' ).map( function ( c ) { return c + '+'; } ).join( '[\\p{Z}\\p{P}\\p{S}_]*' ) + ')(?![\\p{L}\\p{N}])', flags );
    }
    function installEditor() {
        var editor = document.querySelector( '#wpTextbox1' );
        if ( !editor || document.querySelector( '#gw-editor-tools' ) ) { return; }
        var tools = element( 'section', 'gw-editor-tools' ); tools.id = 'gw-editor-tools';
        tools.append( element( 'strong', '', 'GuíaIA · herramientas de escritura' ) );
        var buttons = element( 'div', 'gw-actions' );
        [ [ 'Mejorar redacción', 'rewrite' ], [ 'Organizar y proponer título', 'organize' ], [ 'Traducir', 'translate' ], [ 'Revisar el tono', 'moderate' ] ].forEach( function ( item ) {
            buttons.append( button( item[ 0 ], function () {
                var language = item[ 1 ] === 'translate' ? window.prompt( '¿A qué idioma quieres traducir?', 'inglés' ) : '';
                if ( item[ 1 ] === 'translate' && !language ) { return; }
                openPanel( 'article' ); assist( item[ 1 ], panel.querySelector( '#gw-tool-body' ), language );
            }, true ) );
        } );
        tools.append( buttons );
        var warning = element( 'div' ); warning.id = 'gw-language-warning'; warning.setAttribute( 'aria-live', 'polite' ); tools.append( warning );
        editor.parentNode.insertBefore( tools, editor );
        var summary = document.querySelector( '#wpSummary' );
        var lastHintBlocked = null;
        function inspect() {
            var text = normalize( editor.value + '\n' + ( summary ? summary.value : '' ) );
            var blocked = terms.some( function ( term ) { return pattern( term, 'u' ).test( text ); } );
            if ( blocked !== lastHintBlocked && ( blocked || lastHintBlocked === true ) ) {
                guide.setTip( blocked ? 'Encontré lenguaje no permitido. Corrígelo o revisa el reemplazo propuesto antes de publicar; no se ha guardado ningún cambio.' : 'Ya no detecto términos de la lista. Revisa también el contexto, las fuentes y la previsualización antes de publicar.', [], true );
            }
            lastHintBlocked = blocked;
            warning.replaceChildren();
            if ( blocked ) {
                warning.append( element( 'p', 'gw-notice gw-error', 'Hay lenguaje no permitido. Corrige el texto antes de publicar. Esta advertencia usa reglas; la comprobación final se realiza en el servidor.' ) );
                warning.append( button( 'Preparar reemplazo por ****', function () {
                    if ( !window.confirm( '¿Reemplazar en el borrador los términos detectados por ****? Revisa el resultado antes de publicar.' ) ) { return; }
                    // Cada coincidencia se localiza sobre la representación normalizada. Para mantener
                    // las posiciones de Unicode, reconstruimos sus índices en el texto original.
                    [ editor, summary ].filter( Boolean ).forEach( function ( field ) {
                        var raw = field.value, norm = '', map = [];
                        var offset = 0;
                        Array.from( raw ).forEach( function ( char ) {
                            var chunk = normalize( char );
                            for ( var i = 0; i < chunk.length; i++ ) { map.push( { start: offset, end: offset + char.length } ); }
                            norm += chunk; offset += char.length;
                        } );
                        var ranges = [];
                        terms.forEach( function ( term ) {
                            var regex = pattern( term, 'gu' ), match;
                            while ( ( match = regex.exec( norm ) ) !== null ) {
                                var begin = match.index + match[ 1 ].length, end = begin + match[ 2 ].length;
                                if ( map[ begin ] && map[ end - 1 ] ) { ranges.push( [ map[ begin ].start, map[ end - 1 ].end ] ); }
                            }
                        } );
                        ranges.sort( function ( a, b ) { return b[ 0 ] - a[ 0 ]; } ).forEach( function ( range ) { raw = raw.slice( 0, range[ 0 ] ) + '****' + raw.slice( range[ 1 ] ); } );
                        field.value = raw;
                    } );
                    editor.dispatchEvent( new Event( 'input', { bubbles: true } ) );
                }, true ) );
            } else { warning.append( element( 'p', 'gw-muted', 'No se detectaron términos de la lista. Revisa también el contexto y el respeto del mensaje.' ) ); }
        }
        editor.addEventListener( 'input', inspect ); if ( summary ) { summary.addEventListener( 'input', inspect ); } inspect();
    }
    function renderAssistantStatus() {
        if ( !dock ) { return; }
        var state = 'checking', text = 'Comprobando el modelo…';
        if ( pending ) { state = 'busy'; text = 'Preparando tu propuesta…'; }
        else if ( lastHealth ) {
            if ( lastHealth.generationReady ) {
                state = 'ready';
                text = lastHealth.local ? 'Modelo local disponible' : 'Proveedor configurado';
                if ( !lastHealth.canGenerate ) { text += mw.config.get( 'wgUserName' ) ? ' · sin permiso para generar' : ' · inicia sesión'; }
            } else { state = 'unavailable'; text = 'IA no disponible · ayuda de uso activa'; }
        } else if ( !checkingHealth ) { state = 'offline'; text = 'Sin conexión · orientación disponible'; }
        dock.dataset.state = state; statusLabel.textContent = text;
        var services = lastHealth && lastHealth.services;
        document.querySelectorAll( '[data-gw-service]' ).forEach( function ( node ) {
            var ready = services && services[ node.dataset.gwService ];
            node.classList.toggle( 'gw-state-ok', !!ready );
            node.textContent = checkingHealth ? 'Comprobando…' : ( !services ? 'No se pudo comprobar' : ( ready ? 'Disponible' : 'No disponible en la última comprobación' ) );
        } );
        var stamp = document.querySelector( '[data-gw-health-time]' );
        if ( stamp && services ) { stamp.textContent = 'Última comprobación: ' + new Date( services.checkedAt * 1000 ).toLocaleTimeString( 'es-PE', { timeZone:'America/Lima' } ); }
        guide.refresh();
    }
    function refreshAssistantStatus() {
        if ( checkingHealth || document.hidden ) { return; }
        checkingHealth = true; lastHealthCheck = Date.now(); renderAssistantStatus();
        request( { op: 'status' } ).done( function ( data ) { lastHealth = data.guiawiki; } )
            .fail( function () { lastHealth = null; } )
            .always( function () { checkingHealth = false; renderAssistantStatus(); } );
    }
    function installAssistant() {
        dock = element( 'aside', 'gw-assistant' ); dock.setAttribute( 'aria-label', 'GuíaIA, asistencia contextual' );
        var header = element( 'div', 'gw-dock-header' );
        var launcher = button( '', function () { openPanel( 'ask' ); } );
        launcher.className = 'gw-launcher'; launcher.setAttribute( 'aria-haspopup', 'dialog' );
        var avatar = element( 'img', 'gw-guide-avatar' ); avatar.alt = ''; avatar.width = 44; avatar.height = 44;
        avatar.src = ( mw.config.get( 'wgExtensionAssetsPath' ) || '/extensions' ) + '/GuiaWiki/resources/guide.svg';
        var identity = element( 'span', 'gw-guide-identity' ); identity.append( element( 'strong', '', 'GuíaIA' ) );
        statusLabel = element( 'span', 'gw-dock-status', 'Comprobando el modelo…' ); statusLabel.id = 'gw-ai-status'; statusLabel.setAttribute( 'role', 'status' );
        identity.append( statusLabel ); launcher.append( avatar, identity );
        var content = element( 'div', 'gw-dock-content' ); content.id = 'gw-dock-content';
        var preference = null;
        try { preference = sessionStorage.getItem( 'gw-assistant-compact' ); } catch ( error ) { /* Almacenamiento opcional. */ }
        var compact = true;
        function hasRoom() {
            var unit = parseFloat( getComputedStyle( document.documentElement ).fontSize ) || 16;
            return window.innerWidth >= ( document.body.classList.contains( 'skin-citizen' ) ? 96 : 80 ) * unit && window.innerHeight >= 38 * unit;
        }
        var toggle = button( '+', function () {
            if ( !hasRoom() ) { openPanel( 'ask' ); return; }
            preference = String( !compact ); setCompact();
            try { sessionStorage.setItem( 'gw-assistant-compact', preference ); } catch ( error ) { /* Mantener la ayuda accesible. */ }
        }, true );
        toggle.className = 'gw-dock-toggle'; toggle.setAttribute( 'aria-controls', content.id );
        function setCompact() {
            var room = hasRoom(); compact = !room || preference === 'true';
            dock.classList.toggle( 'is-collapsed', compact ); toggle.textContent = room ? ( compact ? '+' : '−' ) : '↗';
            document.body.classList.toggle( 'gw-companion-expanded', !compact );
            toggle.setAttribute( 'aria-label', room ? ( compact ? 'Expandir GuíaIA' : 'Minimizar GuíaIA' ) : 'Abrir herramientas de GuíaIA' );
            if ( room ) { toggle.setAttribute( 'aria-expanded', String( !compact ) ); toggle.setAttribute( 'aria-controls', content.id ); toggle.removeAttribute( 'aria-haspopup' ); }
            else { toggle.removeAttribute( 'aria-expanded' ); toggle.removeAttribute( 'aria-controls' ); toggle.setAttribute( 'aria-haspopup', 'dialog' ); }
            content.hidden = compact;
        }
        header.append( launcher, toggle );
        var editing = !!document.querySelector( '#wpTextbox1' );
        var actions = element( 'div', 'gw-dock-actions' );
        actions.append( button( 'Buscar', function () { openPanel( 'search' ); }, true ), button( editing ? 'Mi borrador' : 'Esta página', function () { openPanel( 'article' ); }, true ), button( 'Cómo usar', function () { openPanel( 'help' ); }, true ) );
        var teaser = element( 'button', 'gw-dock-teaser' ); teaser.type = 'button'; teaser.setAttribute( 'aria-haspopup', 'dialog' );
        dock.append( header, teaser, content ); document.body.append( dock );
        guide.mountDock( content, teaser );
        content.append( actions, element( 'p', 'gw-dock-note', 'Los consejos de uso son preparados. El modelo local responde cuando preguntas e inicias sesión, con fuentes para revisar. Conversación sólo en esta página.' ) );
        var nativeHeader = document.querySelector( '.vector-header-container, .citizen-header' ), readingArea = document.querySelector( '.mw-page-container, .citizen-page-container' );
        if ( nativeHeader && readingArea ) { document.body.classList.add( 'gw-layout-ready' ); }
        setCompact();
        window.addEventListener( 'resize', setCompact );
        if ( nativeHeader ) { new ResizeObserver( setCompact ).observe( nativeHeader ); }
        new MutationObserver( setCompact ).observe( document.documentElement, { attributes: true, attributeFilter: [ 'style' ] } );
        if ( readingArea ) { readingArea.classList.add( 'gw-reading-area' ); readingArea.tabIndex = 0; readingArea.setAttribute( 'aria-label', 'Contenido de la página' ); }
        refreshAssistantStatus();
        var refresh = document.querySelector( '[data-gw-refresh-health]' );
        if ( refresh ) { refresh.addEventListener( 'click', refreshAssistantStatus ); }
        window.setInterval( refreshAssistantStatus, 60000 );
        document.addEventListener( 'visibilitychange', function () { if ( !document.hidden && Date.now() - lastHealthCheck > 60000 ) { refreshAssistantStatus(); } } );
    }
    function installConversation( container ) { guide.mount( container, 'page' ); }
    function installSidebar() {
        var sidebar = document.querySelector( '#gw-sidebar' ), header = document.querySelector( '.citizen-header' );
        if ( !sidebar || !header ) { return; }
        document.body.append( sidebar );
        var toggle = button( '', function () { if ( sidebar.open ) { sidebar.close(); } else { sidebar.showModal(); } } );
        toggle.className = 'gw-sidebar-toggle'; toggle.setAttribute( 'aria-label', 'Abrir navegación' );
        toggle.setAttribute( 'aria-controls', sidebar.id ); toggle.setAttribute( 'aria-haspopup', 'dialog' );
        toggle.append( element( 'span', 'gw-menu-icon' ) ); header.prepend( toggle );
        sidebar.querySelector( '.gw-sidebar-close' ).addEventListener( 'click', function () { sidebar.close(); toggle.focus(); } );
        sidebar.addEventListener( 'click', function ( event ) {
            if ( event.target === sidebar && event.clientX > sidebar.getBoundingClientRect().right ) { sidebar.close(); toggle.focus(); }
        } );
        var previous;
        function fitSidebar() {
            var unit = parseFloat( getComputedStyle( document.documentElement ).fontSize ) || 16;
            var wide = innerWidth >= 64 * unit;
            if ( wide === previous ) { return; }
            if ( sidebar.open ) { sidebar.close(); }
            document.body.classList.toggle( 'gw-sidebar-wide', wide );
            if ( wide ) { var focused = document.activeElement; sidebar.show(); if ( focused && focused !== document.body ) { focused.focus( { preventScroll:true } ); } else { sidebar.querySelector( 'a' ).blur(); } }
            previous = wide;
        }
        fitSidebar(); window.addEventListener( 'resize', fitSidebar );
        new MutationObserver( fitSidebar ).observe( document.documentElement, { attributes:true, attributeFilter:[ 'style' ] } );
    }
    function installArticleChrome() {
        var toc = document.querySelector( '#citizen-toc' ), tools = document.querySelector( '.citizen-page-actions' );
        if ( !toc || !tools ) { return; }
        var marker = document.createComment( 'Posición nativa del índice' ); toc.before( marker );
        function fitArticleChrome() {
            var inline = !matchMedia( '(min-width: 1120px)' ).matches;
            toc.classList.toggle( 'gw-inline-toc', inline );
            if ( inline ) { tools.before( toc ); } else { marker.after( toc ); }
        }
        fitArticleChrome(); window.addEventListener( 'resize', fitArticleChrome );
    }
    function installDiscovery() {
        var hero = document.querySelector( '.gw-hero[data-gw-scene]' );
        document.querySelectorAll( '[data-gw-scene-choice]' ).forEach( function ( control ) {
            control.addEventListener( 'click', function () {
                if ( !hero ) { return; }
                hero.dataset.gwScene = control.dataset.gwSceneChoice;
                document.querySelectorAll( '[data-gw-scene-choice]' ).forEach( function ( item ) { item.setAttribute( 'aria-pressed', String( item === control ) ); } );
            } );
        } );
        document.querySelectorAll( '[data-gw-filter]' ).forEach( function ( control ) {
            control.addEventListener( 'click', function () {
                var count = 0;
                document.querySelectorAll( '[data-gw-group]' ).forEach( function ( card ) {
                    card.hidden = control.dataset.gwFilter !== 'all' && card.dataset.gwGroup !== control.dataset.gwFilter;
                    if ( !card.hidden ) { count++; }
                } );
                document.querySelectorAll( '[data-gw-filter]' ).forEach( function ( item ) { item.setAttribute( 'aria-pressed', String( item === control ) ); } );
                document.querySelector( '#gw-filter-summary' ).textContent = count + ( count === 1 ? ' tema para explorar' : ' temas para explorar' );
            } );
        } );
        if ( document.body.classList.contains( 'gw-forums' ) && mw.config.get( 'wgAction' ) === 'view' ) {
            var list = document.querySelector( '#mw-content-text .mw-parser-output > ul' );
            if ( !list ) { return; }
            list.classList.add( 'gw-forum-grid' );
            var topics = Array.from( list.children );
            topics.forEach( function ( topic, index ) {
                topic.append( element( 'span', 'gw-topic-meta', 'Conversación ' + String( index + 1 ).padStart( 2, '0' ) + ' · Abrir tema ↗' ) );
            } );
            var bar = element( 'div', 'gw-forum-filter' ), input = element( 'input' ), label = element( 'label', '', 'Encuentra tu conversación' );
            input.id = 'gw-forum-query'; input.type = 'search'; input.placeholder = 'Rutas, flora, equipamiento…'; label.htmlFor = input.id;
            var count = element( 'span', 'gw-muted' ); count.setAttribute( 'aria-live', 'polite' );
            function filterTopics() {
                var query = normalize( input.value.trim() ), visible = 0;
                topics.forEach( function ( topic ) { topic.hidden = normalize( topic.querySelector( 'a' ).textContent ).indexOf( query ) === -1; if ( !topic.hidden ) { visible++; } } );
                count.textContent = visible + ( visible === 1 ? ' conversación' : ' conversaciones' );
            }
            input.addEventListener( 'input', filterTopics ); bar.append( label, input, count ); list.before( bar ); filterTopics();
        }
    }
    function fitNativeMenus() {
        var reading = document.querySelector( '.gw-reading-area' );
        if ( !reading ) { return; }
        document.querySelectorAll( '.vector-dropdown-checkbox:checked' ).forEach( function ( toggle ) {
            var dropdown = toggle.closest( '.vector-dropdown' ), menu = dropdown && dropdown.querySelector( '.vector-dropdown-content' );
            if ( !menu || !menu.getClientRects().length ) { return; }
            var withinReading = !!toggle.closest( '.gw-reading-area' ), area = reading.getBoundingClientRect();
            var limits = withinReading ? area : { top: 0, left: 0, right: window.innerWidth, bottom: area.bottom };
            [ 'top', 'bottom', 'max-height', 'max-width', 'translate' ].forEach( function ( name ) { menu.style.removeProperty( name ); } );
            var anchor = toggle.getBoundingClientRect(), gap = 8;
            var above = Math.max( 0, anchor.top - limits.top - gap ), below = Math.max( 0, limits.bottom - anchor.bottom - gap );
            var upward = menu.scrollHeight > below && above > below;
            menu.style.top = upward ? 'auto' : '100%'; menu.style.bottom = upward ? '100%' : 'auto';
            menu.style.maxHeight = Math.floor( upward ? above : below ) + 'px';
            menu.style.maxWidth = Math.max( 0, limits.right - limits.left - gap * 2 ) + 'px';
            var bounds = menu.getBoundingClientRect(), shift = 0;
            if ( bounds.left < limits.left + gap ) { shift = limits.left + gap - bounds.left; }
            else if ( bounds.right > limits.right - gap ) { shift = limits.right - gap - bounds.right; }
            menu.style.translate = shift + 'px 0';
        } );
        document.querySelectorAll( '.citizen-dropdown-details[open]' ).forEach( function ( toggle ) {
            var dropdown = toggle.closest( '.citizen-dropdown' ), menu = dropdown && dropdown.querySelector( '.citizen-menu__card' );
            if ( !menu || !menu.getClientRects().length ) { return; }
            var area = reading.getBoundingClientRect(), inside = !!toggle.closest( '.gw-reading-area' );
            var limits = inside ? area : { top:0, left:0, right:innerWidth, bottom:area.bottom };
            menu.style.removeProperty( 'translate' );
            menu.style.maxHeight = Math.max( 0, limits.bottom - limits.top - 16 ) + 'px';
            menu.style.maxWidth = Math.max( 0, limits.right - limits.left - 16 ) + 'px';
            var bounds = menu.getBoundingClientRect();
            var x = bounds.left < limits.left + 8 ? limits.left + 8 - bounds.left : ( bounds.right > limits.right - 8 ? limits.right - 8 - bounds.right : 0 );
            var y = bounds.top < limits.top + 8 ? limits.top + 8 - bounds.top : ( bounds.bottom > limits.bottom - 8 ? limits.bottom - 8 - bounds.bottom : 0 );
            menu.style.translate = x + 'px ' + y + 'px';
        } );
    }
    function ready() {
        var navigation = document.querySelector( '.gw-explore-nav' ), main = document.querySelector( '.mw-body' );
        if ( navigation && main ) { main.prepend( navigation ); }
        if ( navigation ) {
            var sections = navigation.querySelector( '.gw-nav-links' ); sections.id = 'gw-sections';
            var sectionToggle = button( 'Explorar secciones ⌄', function () {
                var opened = navigation.classList.toggle( 'is-open' ); sectionToggle.setAttribute( 'aria-expanded', String( opened ) );
            }, true );
            sectionToggle.className = 'gw-sections-toggle'; sectionToggle.setAttribute( 'aria-expanded', 'false' ); sectionToggle.setAttribute( 'aria-controls', sections.id );
            navigation.prepend( sectionToggle );
        }
        var searchHeader = document.querySelector( '.vector-header' ), headerSearch = document.querySelector( '#p-search' );
        if ( searchHeader && headerSearch ) {
            var closeSearch = button( '×', function () {
                searchHeader.classList.remove( 'vector-header-search-toggled' );
                var trigger = headerSearch.querySelector( '.search-toggle' ); if ( trigger ) { trigger.focus(); }
            }, true );
            closeSearch.className = 'gw-search-close'; closeSearch.setAttribute( 'aria-label', 'Cerrar búsqueda' ); headerSearch.after( closeSearch );
            headerSearch.addEventListener( 'keydown', function ( event ) { if ( event.key === 'Escape' ) { closeSearch.click(); } } );
        }
        installAssistant(); installSidebar(); installArticleChrome(); installDiscovery(); guide.observe(); knowledge.install();
        document.querySelectorAll( '[data-gw-conversation]' ).forEach( installConversation );
        document.addEventListener( 'change', function ( event ) {
            if ( event.target.matches( '.vector-dropdown-checkbox' ) ) { window.requestAnimationFrame( fitNativeMenus ); }
        } );
        document.addEventListener( 'toggle', function ( event ) { if ( event.target.matches( '.citizen-dropdown-details' ) ) { window.requestAnimationFrame( fitNativeMenus ); } }, true );
        window.addEventListener( 'resize', function () { window.requestAnimationFrame( fitNativeMenus ); } );
        var reading = document.querySelector( '.gw-reading-area' );
        if ( reading ) { reading.addEventListener( 'scroll', function () { window.requestAnimationFrame( fitNativeMenus ); }, { passive: true } ); }
        function fitTables() {
            document.querySelectorAll( '#mw-content-text table.wikitable, #mw-content-text table.mw-datatable' ).forEach( function ( table ) {
                if ( table.parentNode.classList.contains( 'gw-table-scroll' ) ) { return; }
                var wrapper = element( 'div', 'gw-table-scroll' ); wrapper.tabIndex = 0;
                wrapper.setAttribute( 'role', 'region' ); wrapper.setAttribute( 'aria-label', 'Tabla de contenido; desplaza para consultar todas las columnas' );
                table.before( wrapper ); wrapper.append( table );
            } );
        }
        fitTables(); mw.hook( 'wikipage.content' ).add( fitTables );
        document.querySelectorAll( '[data-gw-action]' ).forEach( function ( node ) { node.addEventListener( 'click', function () { openPanel( node.dataset.gwAction ); } ); } );
        function processPdf( node ) {
            var card = node.closest( 'article' );
            var target = ( card ? card.querySelector( '.gw-document-result' ) : null ) || document.querySelector( '#gw-public-pdf-result' );
            var mode = node.dataset.gwPdf, privateId = Number( node.dataset.documentId || 0 );
            var question = mode === 'ask' ? window.prompt( '¿Qué quieres saber de este PDF?' ) : '';
            if ( mode === 'ask' && ( !question || !question.trim() ) ) { return; }
            var generated = mode === 'summarize' || mode === 'ask';
            if ( generated && privateId && !window.confirm( '¿Autorizas que el modelo configurado procese el texto de este documento privado? Con un proveedor externo se enviaría el texto a ese proveedor; con IA local se procesa en este equipo o servidor.' ) ) { return; }
            node.disabled = true; message( target, 'Analizando y procesando el PDF…' );
            request( { op:'pdf', document:privateId, pdfmode:mode === 'classify' ? 'extract' : mode, query:question || '', title:mw.config.get( 'wgPageName' ) || '', externalok:generated && privateId ? 1 : undefined } ).done( function ( data ) {
                var result = data.guiawiki;
                if ( mode === 'classify' ) { knowledge.suggestions( target, '', result.text ); return; }
                target.replaceChildren( element( 'h3', '', result.generated ? ( result.provider === 'ollama' ? 'Respuesta generada por IA local' : 'Respuesta generada por IA' ) : 'Texto extraído del PDF' ), element( 'div', 'gw-ai-output', result.text ) );
                target.append( element( 'p', 'gw-muted', result.processed_pages + ' de ' + result.pages + ' páginas procesadas.' + ( result.truncated ? ' El contenido se limitó; el resultado no cubre necesariamente todo el documento.' : '' ) ) );
                ( result.sources || [] ).forEach( function ( source ) { target.append( safeLink( source.title, source.url ) ); } );
            } ).fail( function ( code, details ) { message( target, errorText( details ), true ); } ).always( function () { node.disabled = false; } );
        }
        document.querySelectorAll( '[data-gw-pdf]' ).forEach( function ( node ) { node.addEventListener( 'click', function () { processPdf( node ); } ); node.disabled = false; } );
        if ( mw.config.get( 'wgNamespaceNumber' ) === 6 && /\.pdf$/i.test( mw.config.get( 'wgTitle' ) || '' ) && mw.config.get( 'guiaWikiCanAI' ) ) {
            var pdfTools = element( 'section', 'gw-editor-tools' );
            pdfTools.append( element( 'strong', '', 'Herramientas para este PDF' ) );
            var pdfActions = element( 'div', 'gw-actions' );
            [ [ 'Leer texto del PDF','extract' ], [ 'Resumir PDF con GuíaIA','summarize' ], [ 'Preguntar sobre el PDF','ask' ], [ 'Sugerir categorías (reglas)','classify' ] ].forEach( function ( item ) {
                var node = button( item[ 0 ], function () { processPdf( node ); }, true ); node.dataset.gwPdf = item[ 1 ]; pdfActions.append( node );
            } );
            var pdfResult = element( 'div' ); pdfResult.id = 'gw-public-pdf-result'; pdfResult.setAttribute( 'aria-live','polite' );
            pdfTools.append( pdfActions, pdfResult );
            var fileContent = document.querySelector( '#mw-content-text' ); if ( fileContent ) { fileContent.parentNode.insertBefore( pdfTools, fileContent ); }
        }
        var form = document.querySelector( '#gw-search-form' );
        if ( form ) { form.addEventListener( 'submit', function ( event ) { event.preventDefault(); search( form.querySelector( 'input' ).value, document.querySelector( '#gw-search-results' ) ); } ); }
        if ( mw.config.get( 'wgNamespaceNumber' ) >= 0 && mw.config.get( 'wgArticleId' ) && mw.config.get( 'wgAction' ) === 'view' ) {
            var toolbar = element( 'div', 'gw-article-tools' );
            toolbar.append( element( 'span', '', 'Comprende este contenido' ), button( 'Resumir', function () { openPanel( 'article' ); assist( 'summarize', panel.querySelector( '#gw-tool-body' ) ); }, true ), button( 'Explicar', function () { openPanel( 'article' ); assist( 'explain', panel.querySelector( '#gw-tool-body' ) ); }, true ), button( 'Preguntar, traducir y aprender', function () { openPanel( 'article' ); }, true ) );
            var content = document.querySelector( '#mw-content-text' ); if ( content ) { content.parentNode.insertBefore( toolbar, content ); }
        }
        installEditor(); mw.hook( 'wikipage.content' ).add( installEditor );
    }
    if ( document.readyState === 'loading' ) { document.addEventListener( 'DOMContentLoaded', ready ); } else { ready(); }
}() );

