( function () {
    'use strict';
    var api = new mw.Api(), panel, lastFocus, activeEditor, editorVersion = '', pending = false;
    var terms = mw.config.get( 'guiaWikiTerms' ) || [];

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
    function search( query, target ) {
        message( target, 'Buscando contenidos en MediaWiki…' );
        request( { op: 'search', query: query } ).done( function ( data ) {
            target.replaceChildren();
            var items = data.guiawiki.items || [];
            if ( !items.length ) { message( target, 'No hay resultados. Prueba con palabras más generales o usa el buscador completo.' ); }
            var list = element( 'ul', 'gw-page-list' );
            items.forEach( function ( item ) {
                var li = element( 'li' ); li.append( safeLink( item.title, item.url ) );
                if ( item.snippet ) { li.append( element( 'p', 'gw-muted', item.snippet ) ); }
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
    function closePanel() { panel.close(); if ( lastFocus ) { lastFocus.focus(); } }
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
        var heading = element( 'div' ); heading.append( element( 'span', 'gw-eyebrow', 'TU AYUDA EN LA PLATAFORMA' ) );
        var title = element( 'h2', '', 'GuíaIA' ); title.id = 'gw-dialog-title'; heading.append( title );
        header.append( heading, button( 'Cerrar', closePanel, true ) ); panel.append( header );
        var nav = element( 'nav', 'gw-tool-nav' ); nav.setAttribute( 'aria-label', 'Herramientas de ayuda' );
        [ [ 'Buscar', 'search' ], [ 'Usar la página', 'help' ], [ 'Este artículo', 'article' ] ].forEach( function ( item ) {
            nav.append( button( item[ 0 ], function () { showTools( item[ 1 ] ); }, true ) );
        } );
        panel.append( nav ); var body = element( 'div', 'gw-dialog-body' ); body.id = 'gw-tool-body'; panel.append( body );
        panel.addEventListener( 'click', function ( event ) { if ( event.target === panel ) {
            var rect = panel.getBoundingClientRect();
            if ( event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom ) { closePanel(); }
        } } );
        document.body.append( panel );
    }
    function showTools( mode ) {
        var body = panel.querySelector( '#gw-tool-body' ); body.replaceChildren();
        if ( mode === 'search' ) {
            body.append( element( 'h3', '', 'Encuentra conocimientos' ), element( 'p', '', 'Busca artículos, discusiones, documentos y perfiles publicados en la comunidad.' ) );
            var form = element( 'form', 'gw-search' ); var input = element( 'input' ); input.type = 'search'; input.required = true; input.maxLength = 250;
            input.id = 'gw-assistant-query'; input.placeholder = '¿Qué necesitas encontrar?';
            var label = element( 'label', 'gw-sr-only', 'Buscar en MediaWiki' ); label.htmlFor = input.id;
            var results = element( 'div' ); results.setAttribute( 'aria-live', 'polite' );
            var submit = element( 'button', 'gw-button', 'Buscar' ); submit.type = 'submit';
            form.append( label, input, submit ); form.addEventListener( 'submit', function ( event ) { event.preventDefault(); search( input.value, results ); } );
            body.append( form, results ); input.focus();
        } else if ( mode === 'create' ) {
            body.append( element( 'h3', '', 'Prepara un artículo' ), element( 'p', '', 'Elige un título claro. Se abrirá el editor de MediaWiki: podrás redactar, revisar la vista previa y confirmar la publicación.' ) );
            var createForm = element( 'form', 'gw-stacked-form' ); var titleInput = element( 'input' );
            titleInput.required = true; titleInput.maxLength = 180; titleInput.id = 'gw-new-title';
            var titleLabel = element( 'label', '', 'Título del artículo' ); titleLabel.htmlFor = titleInput.id;
            var createButton = element( 'button', 'gw-button', 'Abrir el editor' ); createButton.type = 'submit';
            createForm.append( titleLabel, titleInput, createButton );
            createForm.addEventListener( 'submit', function ( event ) {
                event.preventDefault(); var value = titleInput.value.trim();
                if ( !value || /[\[\]{}<>|#]/.test( value ) || value.indexOf( ':' ) !== -1 ) { titleInput.setCustomValidity( 'Usa un título sin caracteres especiales ni prefijo de espacio de nombres.' ); titleInput.reportValidity(); return; }
                titleInput.setCustomValidity( '' ); window.location.assign( url( value, { action: 'edit' } ) );
            } );
            titleInput.addEventListener( 'input', function () { titleInput.setCustomValidity( '' ); } );
            body.append( createForm );
            if ( mw.config.get( 'wgUserName' ) === null ) { body.append( safeLink( 'Inicia sesión para publicar', url( 'Especial:Entrar' ) ) ); }
            titleInput.focus();
        } else if ( mode === 'article' ) {
            var title = ( mw.config.get( 'wgPageName' ) || '' ).replace( /_/g, ' ' );
            body.append( element( 'h3', '', title ), element( 'p', '', 'Trabaja con este artículo y conserva el vínculo con su fuente. Las funciones generativas requieren un proveedor configurado.' ) );
            if ( mw.config.get( 'wgNamespaceNumber' ) >= 0 && mw.config.get( 'wgArticleId' ) ) {
                body.append( button( 'Resumir este artículo', function () { assist( 'summarize', body ); } ), button( 'Explicar de forma sencilla', function () { assist( 'explain', body ); }, true ) );
                var links = element( 'div', 'gw-actions' );
                links.append( safeLink( 'Consultar historial', url( title, { action: 'history' } ) ), safeLink( 'Editar con código wiki', url( title, { action: 'edit' } ) ) );
                body.append( links );
            } else { body.append( element( 'p', 'gw-notice', 'Abre un artículo de la wiki para usar estas herramientas.' ) ); }
        } else {
            body.append( element( 'h3', '', '¿Qué necesitas hacer?' ), element( 'p', '', 'Estas indicaciones de uso están preparadas para la plataforma. No son respuestas generadas por IA.' ) );
            var actions = element( 'div', 'gw-quick-actions' );
            actions.append( button( 'Encontrar información', function () { showTools( 'search' ); } ), button( 'Crear un artículo', function () { showTools( 'create' ); }, true ) );
            [ [ 'Subir un documento', 'Especial:SubirArchivo' ], [ 'Participar en los foros', 'GuíaWiki:Foros' ], [ 'Encontrar a un guía', 'Especial:GuiaWiki/comunidad' ], [ 'Consultar mis contribuciones', mw.config.get( 'wgUserName' ) ? 'Especial:Contribuciones/' + mw.config.get( 'wgUserName' ) : 'Especial:Entrar' ], [ 'Aprender a editar', 'Ayuda:Publicar conocimientos' ] ].forEach( function ( item ) {
                var a = safeLink( item[ 0 ], url( item[ 1 ] ) ); a.className = 'gw-button gw-secondary'; actions.append( a );
            } );
            body.append( actions, element( 'h3', '', 'Antes de publicar' ) );
            var steps = element( 'ol' );
            [ 'Inicia sesión y abre o crea el artículo.', 'Redacta y añade fuentes. GuíaWiki advertirá sobre términos prohibidos.', 'Selecciona «Mostrar previsualización» y revisa los cambios.', 'Confirma «Guardar cambios». La revisión quedará en el historial de MediaWiki.' ].forEach( function ( text ) { steps.append( element( 'li', '', text ) ); } );
            body.append( steps );
        }
    }
    function assist( task, target, language, query ) {
        if ( pending ) { return; }
        var oldResult = target.querySelector( '.gw-ai-result' ); if ( oldResult ) { oldResult.remove(); }
        var result = element( 'section', 'gw-ai-result' ); result.setAttribute( 'aria-live', 'polite' ); target.append( result );
        if ( !mw.config.get( 'guiaWikiCanAI' ) ) { message( result, 'Inicia sesión para utilizar las herramientas generativas.' ); result.append( safeLink( 'Iniciar sesión', url( 'Especial:Entrar' ) ) ); return; }
        activeEditor = document.querySelector( '#wpTextbox1' );
        var draftTask = [ 'rewrite', 'translate', 'moderate' ].indexOf( task ) !== -1;
        if ( draftTask && ( !activeEditor || !activeEditor.value.trim() ) ) { message( result, 'Escribe un borrador en el editor de código wiki antes de usar esta herramienta.' ); return; }
        editorVersion = activeEditor ? activeEditor.value : '';
        message( result, 'Consultando GuíaIA…' ); result.setAttribute( 'aria-busy', 'true' ); pending = true;
        request( { op: 'assist', task: task, title: mw.config.get( 'wgPageName' ) || '', text: draftTask ? editorVersion : '', language: language || 'inglés', query: query || '' } ).done( function ( data ) {
            result.replaceChildren( element( 'h3', '', data.guiawiki.extractive ? 'Fragmento de la fuente elegido por IA' : ( data.guiawiki.provider === 'ollama' ? 'Propuesta generada por IA local' : 'Propuesta generada por IA' ) ) );
            var output = element( 'div', 'gw-ai-output', data.guiawiki.text ); result.append( output );
            result.append( element( 'p', 'gw-muted', 'Revisa la propuesta. Puede contener errores y no es un procedimiento oficial de la empresa.' ) );
            if ( data.guiawiki.truncated ) { result.append( element( 'p', 'gw-notice gw-error', 'La respuesta alcanzó el límite y puede estar incompleta. Solicita una propuesta con un texto más corto antes de usarla en el borrador.' ) ); }
            ( data.guiawiki.sources || [] ).forEach( function ( source, index ) { result.append( safeLink( '[' + ( index + 1 ) + '] ' + source.title, source.url ) ); } );
            if ( draftTask && task !== 'moderate' && !data.guiawiki.truncated ) {
                result.append( button( 'Usar esta propuesta en el borrador', function () {
                    var current = document.querySelector( '#wpTextbox1' );
                    if ( !current || current.value !== editorVersion ) { message( result, 'El borrador cambió mientras se preparaba la respuesta. Conservamos tu texto; solicita una propuesta nueva.', true ); return; }
                    if ( window.confirm( '¿Reemplazar el borrador por esta propuesta? Todavía tendrás que previsualizar y guardar para publicarlo.' ) ) {
                        current.value = data.guiawiki.text; current.dispatchEvent( new Event( 'input', { bubbles: true } ) );
                        closePanel(); current.focus();
                    }
                } ) );
            }
        } ).fail( function ( code, details ) { message( result, errorText( details ), true ); } ).always( function () { pending = false; result.removeAttribute( 'aria-busy' ); } );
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
        [ [ 'Mejorar redacción', 'rewrite' ], [ 'Traducir', 'translate' ], [ 'Revisar el tono', 'moderate' ] ].forEach( function ( item ) {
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
        function inspect() {
            var text = normalize( editor.value + '\n' + ( summary ? summary.value : '' ) );
            var blocked = terms.some( function ( term ) { return pattern( term, 'u' ).test( text ); } );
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
    function ready() {
        var launcher = button( 'GuíaIA · necesito ayuda', function () { openPanel( 'help' ); } );
        launcher.classList.add( 'gw-launcher' ); launcher.setAttribute( 'aria-haspopup', 'dialog' ); document.body.append( launcher );
        document.querySelectorAll( '[data-gw-action]' ).forEach( function ( node ) { node.addEventListener( 'click', function () { openPanel( node.dataset.gwAction ); } ); } );
        function processPdf( node ) {
            var card = node.closest( 'article' );
            var target = ( card ? card.querySelector( '.gw-document-result' ) : null ) || document.querySelector( '#gw-public-pdf-result' );
            var mode = node.dataset.gwPdf, privateId = Number( node.dataset.documentId || 0 );
            if ( mode === 'summarize' && privateId && !window.confirm( '¿Autorizas que el modelo de IA configurado procese el texto de este documento privado para resumirlo? Con un proveedor externo se enviará el texto a ese proveedor; con IA local se procesa en este equipo o servidor.' ) ) { return; }
            node.disabled = true; message( target, 'Analizando y procesando el PDF…' );
            request( { op:'pdf', document:privateId, pdfmode:mode, title:mw.config.get( 'wgPageName' ) || '', externalok:mode === 'summarize' && privateId ? 1 : undefined } ).done( function ( data ) {
                var result = data.guiawiki;
                target.replaceChildren( element( 'h3', '', result.generated ? ( result.provider === 'ollama' ? 'Resumen generado por IA local' : 'Resumen generado por IA' ) : 'Texto extraído del PDF' ), element( 'div', 'gw-ai-output', result.text ) );
                target.append( element( 'p', 'gw-muted', result.processed_pages + ' de ' + result.pages + ' páginas procesadas.' + ( result.truncated ? ' El contenido se limitó; el resultado no cubre necesariamente todo el documento.' : '' ) ) );
                ( result.sources || [] ).forEach( function ( source ) { target.append( safeLink( source.title, source.url ) ); } );
            } ).fail( function ( code, details ) { message( target, errorText( details ), true ); } ).always( function () { node.disabled = false; } );
        }
        document.querySelectorAll( '[data-gw-pdf]' ).forEach( function ( node ) { node.addEventListener( 'click', function () { processPdf( node ); } ); node.disabled = false; } );
        if ( mw.config.get( 'wgNamespaceNumber' ) === 6 && /\.pdf$/i.test( mw.config.get( 'wgTitle' ) || '' ) && mw.config.get( 'guiaWikiCanAI' ) ) {
            var pdfTools = element( 'section', 'gw-editor-tools' );
            pdfTools.append( element( 'strong', '', 'Herramientas para este PDF' ) );
            var pdfActions = element( 'div', 'gw-actions' );
            [ [ 'Leer texto del PDF','extract' ], [ 'Resumir PDF con GuíaIA','summarize' ] ].forEach( function ( item ) {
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
            toolbar.append( element( 'span', '', 'Comprende este contenido' ), button( 'Resumir', function () { openPanel( 'article' ); assist( 'summarize', panel.querySelector( '#gw-tool-body' ) ); }, true ), button( 'Explicar', function () { openPanel( 'article' ); assist( 'explain', panel.querySelector( '#gw-tool-body' ) ); }, true ) );
            var content = document.querySelector( '#mw-content-text' ); if ( content ) { content.parentNode.insertBefore( toolbar, content ); }
        }
        installEditor(); mw.hook( 'wikipage.content' ).add( installEditor );
    }
    if ( document.readyState === 'loading' ) { document.addEventListener( 'DOMContentLoaded', ready ); } else { ready(); }
}() );

