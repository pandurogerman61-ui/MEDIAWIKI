/* Asistente contextual. Conversación sólo en memoria; consejos preparados sin inferencia. */
( function () {
    'use strict';
    mw.guiaWikiAssistant = { create:function ( ui ) {
        var turns = [], views = [], tipViews = [], nextId = 0, teaser, dock, badge, tipTimer, lastTip = '';
        var hints = true, dismissed = false, unread = false, seen = new Set(), recent = [];
        var currentTip = { text:'', actions:[], label:'' };
        try { hints = sessionStorage.getItem( 'gw-guide-hints' ) !== 'false'; } catch ( e ) { /* Preferencia opcional. */ }
        var rules = mw.guiaWikiGuide, e = ui.element;
        function actions( target, items ) {
            target.replaceChildren();
            ( items || [] ).forEach( function ( item ) {
                if ( item.mode ) { target.append( ui.button( item.label, function () { ui.openPanel( item.mode ); }, true ) ); }
                else if ( item.href ) { var a = ui.safeLink( item.label, item.href ); a.className = 'gw-guide-link'; target.append( a ); }
            } );
        }
        function renderHints() {
            tipViews = tipViews.filter( function ( view ) { return view.card.isConnected; } );
            tipViews.forEach( function ( view ) {
                view.card.hidden = dismissed;
                view.card.dataset.tip = currentTip.key || '';
                view.label.textContent = currentTip.label || 'Para continuar';
                if ( view.text.textContent !== currentTip.text ) { view.text.replaceChildren( e( 'span', '', currentTip.text ) ); }
                actions( view.links, currentTip.actions );
                view.pause.textContent = hints ? 'Pausar consejos' : 'Activar consejos';
                view.pause.setAttribute( 'aria-pressed', String( hints ) );
                view.history.hidden = recent.length === 0;
                view.list.replaceChildren();
                recent.forEach( function ( item ) { view.list.append( e( 'li', '', item ) ); } );
            } );
            if ( teaser ) {
                teaser.textContent = dismissed ? '¿Necesitas ayuda? Pregúntame o continúa con tu tarea.' : currentTip.text;
                teaser.setAttribute( 'aria-label', 'Abrir GuíaIA: ' + teaser.textContent );
            }
            if ( badge ) { badge.hidden = !unread || dismissed; }
            if ( dock ) { dock.classList.toggle( 'has-new-tip', unread && !dismissed ); }
            if ( teaser ) { teaser.hidden = !unread || dismissed; }
        }
        function setTip( text, items, automatic, key, label ) {
            if ( automatic && !hints ) { return; }
            if ( text === lastTip || ( key && seen.has( key ) ) ) { return; }
            if ( key ) { seen.add( key ); }
            if ( lastTip ) { recent.unshift( lastTip ); recent = recent.slice( 0, 3 ); }
            lastTip = text;
            currentTip = { text:text, actions:items || [], label:label || 'Para continuar', key:key };
            dismissed = false; unread = !!automatic; renderHints();
            clearTimeout( tipTimer );
            if ( automatic ) { tipTimer = setTimeout( function () { unread = false; renderHints(); }, 8000 ); }
            // Desplaza sólo la ayuda: el nuevo consejo sigue visible sin mover la lectura ni el foco.
            if ( automatic && dock && !dock.classList.contains( 'is-collapsed' ) ) { dock.scrollTop = 0; }
        }
        function mountHint( container ) {
            var card = e( 'section', 'gw-guide-tip' ), heading = e( 'div', 'gw-tip-heading' );
            var label = e( 'strong' ), text = e( 'p', 'gw-tip-message' ), links = e( 'div', 'gw-guide-links' );
            var hide = ui.button( '×', function () {
                dismissed = true; unread = false; renderHints();
                var next = container.querySelector( '.gw-composer textarea:not(:disabled)' ) || document.querySelector( '#gw-dialog[open] .gw-dialog-header button' ) || dock.querySelector( '.gw-launcher' );
                if ( next ) { next.focus(); }
            }, true );
            hide.className = 'gw-tip-dismiss'; hide.setAttribute( 'aria-label', 'Ocultar este consejo' );
            heading.append( label, hide );
            // Sólo la tarjeta visible anuncia el consejo; la copia en el dock queda inerte al abrir un diálogo.
            text.setAttribute( 'role', 'status' ); text.setAttribute( 'aria-atomic', 'true' );
            var pause = ui.button( '', function () {
                hints = !hints;
                try { sessionStorage.setItem( 'gw-guide-hints', String( hints ) ); } catch ( error ) { /* Preferencia opcional. */ }
                renderHints();
            }, true ); pause.className += ' gw-guide-pause';
            var history = e( 'details', 'gw-tip-history' ), list = e( 'ul' );
            history.append( e( 'summary', '', 'Consejos anteriores' ), list );
            card.append( heading, text, links, e( 'small', 'gw-reply-kind', 'Guía de uso · consejo preparado' ), history, pause );
            container.prepend( card );
            tipViews.push( { card:card, label:label, text:text, links:links, pause:pause, history:history, list:list } );
            renderHints();
        }
        function tool( mode ) {
            var tips = {
                search:[ 'Al buscar', 'Cuéntame qué necesitas encontrar. Buscar consulta los artículos publicados; después puedes abrir una fuente o pedir una respuesta con IA.', [] ],
                create:[ 'Vamos a preparar tu artículo', 'Elige un título claro. Abrir el editor todavía no publica nada: después debes redactar, previsualizar y confirmar.', [] ],
                topic:[ 'Vamos a abrir un tema', 'Resume tu pregunta en el título y revisa si ya existe una conversación parecida. El editor te permitirá revisar antes de publicar.', [] ],
                article:[ 'Te ayudo con este contenido', document.querySelector( '#wpTextbox1' ) ? 'Puedo ayudarte a revisar tu borrador. Elige una herramienta en el editor; cualquier reemplazo requiere tu confirmación y publicar sigue siendo tu decisión.' : 'Puedes pedirme un resumen o una explicación de este artículo. Revisa las fuentes y compara sus revisiones en el historial.', [] ]
            };
            if ( tips[ mode ] ) { var tip = tips[ mode ]; setTip( tip[ 1 ], tip[ 2 ], true, 'tool:' + mode, tip[ 0 ] ); }
            dismissed = false; unread = false; renderHints();
        }
        function searchResult( items ) {
            setTip( items.length ? 'Ya tienes artículos relacionados. Abre una fuente para leerla; si iniciaste sesión, también puedes consultar sus contenidos con IA.' : 'No encontré coincidencias. Prueba menos palabras, el nombre de un destino o un tema como flora y fauna.', items.length ? [ { label:'Abrir «' + items[ 0 ].title + '»', href:items[ 0 ].url } ] : [], true, null, items.length ? 'Encontramos por dónde empezar' : 'Probemos otra búsqueda' );
        }
        function refresh() {
            views = views.filter( function ( view ) { return view.container.isConnected; } );
            views.forEach( function ( view ) { view.render(); } );
        }
        function renderTurn( turn ) {
            var node = e( 'article', 'gw-conversation-turn' );
            node.append( e( 'p', 'gw-user-question', turn.query ) );
            var response = e( 'section', 'gw-guide-reply' ); response.setAttribute( 'aria-live', 'polite' );
            if ( turn.kind === 'loading' ) {
                response.setAttribute( 'aria-busy', 'true' ); response.append( e( 'p', 'gw-notice', 'Estoy consultando los artículos de la wiki…' ) );
                ( turn.preview || [] ).slice( 0, 1 ).forEach( function ( item ) { response.append( ui.safeLink( item.title, item.url ) ); mw.guiaWikiReferences.card( response, item ); } );
                response.append( ui.button( 'Cancelar espera', function () {
                    turn.cancelled = true; turn.kind = 'cancelled'; turn.text = 'Espera cancelada. La tarea podría finalizar en el servidor; no se aplicó ningún cambio.';
                    if ( turn.operation && turn.operation.abort ) { turn.operation.abort(); } refresh();
                }, true ) );
            } else if ( turn.kind === 'guide' ) {
                response.append( e( 'span', 'gw-reply-kind', 'Guía de uso · respuesta preparada' ), e( 'p', '', turn.text ) );
                var links = e( 'div', 'gw-guide-links' ); actions( links, turn.actions ); response.append( links );
            } else if ( turn.kind === 'search' ) {
                response.append( e( 'span', 'gw-reply-kind', 'Búsqueda en la wiki · sin generación' ), e( 'p', '', turn.items.length ? 'Encontré estos artículos que puedes consultar:' : 'No encontré un artículo con esas palabras. Prueba un nombre o un tema más concreto.' ) );
                var list = e( 'ul', 'gw-guided-results' );
                turn.items.slice( 0, 4 ).forEach( function ( item ) { var li = e( 'li' ); li.append( ui.safeLink( item.title, item.url ) ); mw.guiaWikiReferences.card( li, item ); if ( item.snippet && !item.reference ) { li.append( e( 'small', 'gw-muted', item.snippet ) ); } list.append( li ); } );
                response.append( list );
                mw.guiaWikiReferences.directory( response, turn.directory );
                response.append( e( 'small', 'gw-muted', mw.config.get( 'guiaWikiReadOnlyPreview' ) ? 'En esta vista compartida puedo orientarte y buscar. La generación se usa con sesión en la instalación local.' : 'Para que el modelo prepare una respuesta con estas fuentes, inicia sesión.' ) );
                if ( !mw.config.get( 'guiaWikiReadOnlyPreview' ) ) { response.append( ui.safeLink( 'Iniciar sesión', ui.url( 'Especial:Entrar' ) ) ); }
            } else if ( turn.kind === 'ai' ) {
                response.classList.add( 'gw-ai-result' );
                response.append( e( 'span', 'gw-reply-kind', turn.data.answer_mode === 'verified_excerpt' ? 'Fragmento literal seleccionado por IA local' : ( turn.data.provider === 'ollama' ? 'Respuesta generada por IA local' : 'Respuesta generada por IA' ) ), e( 'div', 'gw-ai-output', turn.data.text ) );
                if ( turn.data.guidance ) { response.append( e( 'p', 'gw-notice', turn.data.guidance ), e( 'small', 'gw-muted', 'Aviso de uso preparado por reglas; no es una conclusión generada.' ) ); }
                if ( turn.data.quote ) { var evidence = e( 'details', 'gw-answer-evidence' ); evidence.append( e( 'summary', '', 'Ver fragmento de apoyo' ), e( 'p', '', turn.data.quote ) ); response.append( evidence ); }
                var sources = e( 'div', 'gw-answer-sources' );
                ( turn.data.sources || [] ).forEach( function ( source, i ) {
                    sources.append( ui.safeLink( '[' + ( i + 1 ) + '] ' + source.title, source.url ) );
                    if ( i === 0 ) { mw.guiaWikiReferences.card( sources, source ); }
                    if ( source.notice ) { sources.append( e( 'small', 'gw-muted', source.notice ) ); }
                    if ( source.revision ) { var version = ui.safeLink( 'Revisión ' + source.revision, source.revisionUrl ); version.className = 'gw-source-version'; var date = new Date( source.updated ); sources.append( version, e( 'small', 'gw-muted', isNaN( date.getTime() ) ? '' : date.toLocaleString( 'es-PE', { timeZone:'America/Lima' } ) ) ); }
                } );
                response.append( sources, e( 'small', 'gw-muted', 'Puede contener errores. Revisa las fuentes antes de usar la respuesta.' ) );
                if ( turn.data.context_truncated ) { response.append( e( 'small', 'gw-muted', 'Contexto limitado a los primeros 6000 caracteres por fuente. Consulta los documentos completos.' ) ); }
            } else if ( turn.kind === 'cancelled' ) {
                response.append( e( 'p', 'gw-notice', turn.text ) );
            } else {
                response.append( e( 'p', 'gw-notice gw-error', turn.text ) );
                var recovery = e( 'div', 'gw-guide-links' ); actions( recovery, [ { label:'Buscar en la wiki', mode:'search' }, { label:'Ayuda de uso', mode:'help' } ] ); response.append( recovery );
            }
            if ( turn.kind === 'error' ) { ( turn.preview || [] ).slice( 0, 1 ).forEach( function ( item ) { response.append( ui.safeLink( item.title, item.url ) ); mw.guiaWikiReferences.card( response, item ); } ); }
            if ( turn.kind !== 'search' ) { mw.guiaWikiReferences.directory( response, turn.directory ); }
            node.append( response ); return node;
        }
        function ask( query ) {
            if ( ui.isPending() || turns.some( function ( t ) { return t.kind === 'loading'; } ) ) { return; }
            var prepared = rules.answer( query );
            var previous = turns.slice().reverse().find( function ( turn ) { return turn.kind === 'ai'; } );
            var turn = { query:query, kind:prepared ? 'guide' : 'loading' };
            if ( prepared ) { turn.text = prepared.text; turn.actions = prepared.actions; }
            turns.push( turn ); if ( turns.length > 8 ) { turns.shift(); } refresh();
            if ( prepared ) { return; }
            if ( !mw.config.get( 'guiaWikiCanAI' ) ) {
                ui.request( { op:'search', query:query } ).done( function ( data ) { turn.kind = 'search'; turn.items = data.guiawiki.items || []; turn.directory = data.guiawiki.directory || []; refresh(); } )
                    .fail( function () { turn.kind = 'error'; turn.text = 'No pude consultar el buscador. Puedes volver a intentarlo o abrir Buscar en el menú.'; refresh(); } );
                return;
            }
            var context = { previousquery:previous ? previous.query : '', contexttitles:previous ? ( previous.data.sources || [] ).slice( 0, 3 ).map( function ( source ) { return source.title; } ).join( '\n' ) : '' };
            // La referencia determinista puede verse mientras el modelo trabaja; no se presenta como IA.
            ui.request( { op:'search', query:query } ).done( function ( data ) { turn.preview = data.guiawiki.items || []; turn.directory = data.guiawiki.directory || []; refresh(); } );
            var operation = ui.assist( 'consult', e( 'div' ), '', query, context );
            if ( !operation ) { turn.kind = 'error'; turn.text = 'No pude iniciar la consulta. Revisa la sesión y vuelve a intentarlo.'; refresh(); return; }
            turn.operation = operation;
            operation.done( function ( data ) { if ( !turn.cancelled ) { turn.kind = 'ai'; turn.data = data.guiawiki; refresh(); } } )
                .fail( function ( code, details ) { if ( !turn.cancelled ) { turn.kind = 'error'; turn.text = ui.errorText( details ); refresh(); } } );
        }
        function mount( container, mode ) {
            if ( container.querySelector( '.gw-guide-chat' ) ) { return; }
            var greeted = false;
            try { greeted = sessionStorage.getItem( 'gw-guide-greeted' ) === 'true'; sessionStorage.setItem( 'gw-guide-greeted', 'true' ); } catch ( error ) { /* Almacenamiento opcional. */ }
            if ( !greeted ) { container.append( e( 'p', 'gw-guide-greeting', 'Hola, soy GuíaIA. ¿Qué necesitas encontrar o preparar?' ) ); }
            container.append( e( 'small', 'gw-muted', 'Las indicaciones de uso son preparadas. Las respuestas del modelo se identifican como IA y requieren sesión. Conversación sólo en esta página.' ) );
            var wrapper = e( 'div', 'gw-guide-chat' ), transcript = e( 'div', 'gw-transcript' );
            var form = e( 'form', 'gw-composer' ), input = e( 'textarea' ); input.required = true; input.maxLength = 250; input.rows = mode === 'dock' ? 2 : 3;
            input.id = mode === 'dock' ? 'gw-dock-query' : ( container.hasAttribute( 'data-gw-conversation' ) ? 'gw-conversation-query' : 'gw-dialog-query-' + ( ++nextId ) );
            input.placeholder = 'Escríbeme: ¿qué necesitas hacer o conocer?';
            var label = e( 'label', mode === 'dock' ? 'gw-sr-only' : '', 'Tu pregunta para GuíaIA' ); label.htmlFor = input.id;
            var submit = e( 'button', 'gw-button', 'Enviar' ); submit.type = 'submit';
            var reset = ui.button( 'Nueva conversación', function () { turns = []; refresh(); input.focus(); }, true ); reset.className += ' gw-chat-reset';
            form.append( label, input, submit ); wrapper.append( transcript, form, reset ); container.append( wrapper );
            var view = { container:container, render:function () {
                transcript.replaceChildren(); turns.forEach( function ( turn ) { transcript.append( renderTurn( turn ) ); } );
                var busy = ui.isPending() || turns.some( function ( turn ) { return turn.kind === 'loading'; } );
                submit.disabled = busy; reset.disabled = busy; input.disabled = busy;
                reset.hidden = turns.length === 0;
                var intro = container.querySelector( '.gw-conversation-intro' ); if ( intro ) { intro.hidden = turns.length > 0; }
                if ( mode === 'dock' && transcript.lastElementChild ) {
                    transcript.scrollTop += transcript.lastElementChild.getBoundingClientRect().top - transcript.getBoundingClientRect().top;
                }
            } };
            views.push( view ); view.render();
            form.addEventListener( 'submit', function ( event ) { event.preventDefault(); var query = input.value.trim(); if ( query ) { input.value = ''; ask( query ); } } );
            container.querySelectorAll( '[data-gw-question]' ).forEach( function ( item ) { item.addEventListener( 'click', function () { input.value = item.dataset.gwQuestion; input.focus(); } ); } );
        }
        function mountDock( container, preview ) {
            teaser = preview; dock = container.closest( '.gw-assistant' );
            badge = e( 'span', 'gw-tip-badge', 'Nuevo consejo' ); badge.hidden = true;
            dock.querySelector( '.gw-guide-identity' ).append( badge );
            teaser.addEventListener( 'click', function () { ui.openPanel( 'ask' ); } );
            var current = rules.context(); setTip( current.message, current.actions, false, 'page', 'Te acompaño en ' + current.name );
        }
        function observe() {
            document.addEventListener( 'focusin', function ( event ) {
                var node = event.target;
                if ( node.matches( '#wpTextbox1' ) ) { setTip( 'Escribe el borrador con tus propias palabras y añade fuentes. Puedo ayudarte a revisarlo; antes de publicar, mira la previsualización.', [ { label:'Revisar mi borrador', mode:'article' } ], true, 'focus:editor', 'Estoy contigo en el editor' ); }
                else if ( node.matches( '.gw-filter-form input' ) ) { setTip( 'Este campo filtra por el título o nombre. Escribe unas palabras y pulsa Buscar o Aplicar filtros.', [], true, 'focus:filter', 'Vamos a encontrarlo' ); }
                else if ( node.matches( '.gw-filter-form select' ) ) { setTip( 'Elige una categoría para acotar los artículos y confirma Aplicar filtros. Puedes volver a Todas las categorías.', [], true, 'focus:category', 'Acotemos los resultados' ); }
                else if ( node.matches( 'input[type=file]' ) ) { setTip( 'Antes de seleccionar un archivo, comprueba si debe ser público o privado y quién debe poder consultarlo.', [ { label:'Documentos privados', href:ui.url( 'Especial:DocumentosPrivados' ) } ], true, 'focus:file', 'Te ayudo a compartir con cuidado' ); }
                else if ( node.matches( '#gw-query, #searchInput, #gw-assistant-query, .citizen-command-palette input' ) ) { setTip( 'Prueba con un nombre, por ejemplo Lago Sandoval, o con un tema. Los enlaces del resultado abren las fuentes de la wiki.', [], true, 'focus:search', '¿Qué quieres descubrir?' ); }
            } );
            document.addEventListener( 'click', function ( event ) {
                var node = event.target.closest( '[data-gw-action], #wpPreview, #wpSave, .gw-topic-reply' ); if ( !node ) { return; }
                if ( node.id === 'wpPreview' ) { setTip( 'La previsualización te permite revisar el resultado sin publicarlo. Comprueba texto, enlaces y fuentes antes de guardar.', [], true, 'click:preview', 'Revisemos antes de publicar' ); }
                else if ( node.id === 'wpSave' ) { setTip( 'MediaWiki comprobará permisos, sesión y lenguaje antes de guardar. Yo no publico cambios por mi cuenta.', [], true, 'click:save', 'Antes de confirmar' ); }
                else if ( node.classList.contains( 'gw-topic-reply' ) ) { setTip( 'Lee el contexto del tema y redacta una respuesta respetuosa. El editor te permite revisarla antes de publicar.', [], true, 'click:reply', 'Vamos a participar' ); }
            } );
            document.addEventListener( 'change', function ( event ) {
                if ( event.target.matches( 'input[type=file]' ) && event.target.files.length ) { setTip( 'Ya seleccionaste un archivo. Revisa el nombre, la descripción y los permisos antes de confirmar la carga. El sistema todavía debe comprobarlo.', [], true, null, 'Antes de subirlo' ); }
            } );
        }
        return { mount:mount, mountDock:mountDock, mountHint:mountHint, tool:tool, searchResult:searchResult, setTip:setTip, observe:observe, refresh:refresh };
    } };
}() );
