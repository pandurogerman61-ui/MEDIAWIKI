/* Asistente contextual. Conversación sólo en memoria; consejos preparados sin inferencia. */
( function () {
    'use strict';
    mw.guiaWikiAssistant = { create:function ( ui ) {
        var turns = [], views = [], nextId = 0, tipText, tipActions, teaser, lastTip = '';
        var hints = true;
        try { hints = sessionStorage.getItem( 'gw-guide-hints' ) !== 'false'; } catch ( e ) { /* Preferencia opcional. */ }
        var rules = mw.guiaWikiGuide, e = ui.element;
        function actions( target, items ) {
            target.replaceChildren();
            ( items || [] ).forEach( function ( item ) {
                if ( item.mode ) { target.append( ui.button( item.label, function () { ui.openPanel( item.mode ); }, true ) ); }
                else if ( item.href ) { var a = ui.safeLink( item.label, item.href ); a.className = 'gw-guide-link'; target.append( a ); }
            } );
        }
        function setTip( text, items, automatic ) {
            if ( automatic && !hints ) { return; }
            if ( text === lastTip ) { return; }
            lastTip = text;
            if ( tipText ) { tipText.textContent = text; actions( tipActions, items ); }
            if ( teaser ) { teaser.textContent = text; }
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
            } else if ( turn.kind === 'guide' ) {
                response.append( e( 'span', 'gw-reply-kind', 'Guía de uso · respuesta preparada' ), e( 'p', '', turn.text ) );
                var links = e( 'div', 'gw-guide-links' ); actions( links, turn.actions ); response.append( links );
            } else if ( turn.kind === 'search' ) {
                response.append( e( 'span', 'gw-reply-kind', 'Búsqueda en la wiki · sin generación' ), e( 'p', '', turn.items.length ? 'Encontré estos artículos que puedes consultar:' : 'No encontré un artículo con esas palabras. Prueba un nombre o un tema más concreto.' ) );
                var list = e( 'ul', 'gw-guided-results' );
                turn.items.slice( 0, 4 ).forEach( function ( item ) { var li = e( 'li' ); li.append( ui.safeLink( item.title, item.url ) ); if ( item.snippet ) { li.append( e( 'small', 'gw-muted', item.snippet ) ); } list.append( li ); } );
                response.append( list );
                response.append( e( 'small', 'gw-muted', mw.config.get( 'guiaWikiReadOnlyPreview' ) ? 'En esta vista compartida puedo orientarte y buscar. La generación se usa con sesión en la instalación local.' : 'Para que el modelo prepare una respuesta con estas fuentes, inicia sesión.' ) );
                if ( !mw.config.get( 'guiaWikiReadOnlyPreview' ) ) { response.append( ui.safeLink( 'Iniciar sesión', ui.url( 'Especial:Entrar' ) ) ); }
            } else if ( turn.kind === 'ai' ) {
                response.classList.add( 'gw-ai-result' );
                response.append( e( 'span', 'gw-reply-kind', turn.data.provider === 'ollama' ? 'Respuesta generada por IA local' : 'Respuesta generada por IA' ), e( 'div', 'gw-ai-output', turn.data.text ) );
                if ( turn.data.quote ) { var evidence = e( 'details', 'gw-answer-evidence' ); evidence.append( e( 'summary', '', 'Ver fragmento de apoyo' ), e( 'p', '', turn.data.quote ) ); response.append( evidence ); }
                var sources = e( 'div', 'gw-answer-sources' );
                ( turn.data.sources || [] ).forEach( function ( source, i ) { sources.append( ui.safeLink( '[' + ( i + 1 ) + '] ' + source.title, source.url ) ); } );
                response.append( sources, e( 'small', 'gw-muted', 'Puede contener errores. Revisa las fuentes antes de usar la respuesta.' ) );
            } else {
                response.append( e( 'p', 'gw-notice gw-error', turn.text ) );
                var recovery = e( 'div', 'gw-guide-links' ); actions( recovery, [ { label:'Buscar en la wiki', mode:'search' }, { label:'Ayuda de uso', mode:'help' } ] ); response.append( recovery );
            }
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
                ui.request( { op:'search', query:query } ).done( function ( data ) { turn.kind = 'search'; turn.items = data.guiawiki.items || []; refresh(); } )
                    .fail( function () { turn.kind = 'error'; turn.text = 'No pude consultar el buscador. Puedes volver a intentarlo o abrir Buscar en el menú.'; refresh(); } );
                return;
            }
            var context = { previousquery:previous ? previous.query : '', contexttitles:previous ? ( previous.data.sources || [] ).slice( 0, 3 ).map( function ( source ) { return source.title; } ).join( '\n' ) : '' };
            var operation = ui.assist( 'consult', e( 'div' ), '', query, context );
            if ( !operation ) { turn.kind = 'error'; turn.text = 'No pude iniciar la consulta. Revisa la sesión y vuelve a intentarlo.'; refresh(); return; }
            operation.done( function ( data ) { turn.kind = 'ai'; turn.data = data.guiawiki; refresh(); } )
                .fail( function ( code, details ) { turn.kind = 'error'; turn.text = ui.errorText( details ); refresh(); } );
        }
        function mount( container, mode ) {
            if ( container.querySelector( '.gw-guide-chat' ) ) { return; }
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
            var name = mw.config.get( 'wgUserName' );
            container.prepend( e( 'p', 'gw-guide-greeting', name ? 'Hola, ' + name + '. ¿Cómo te va?' : 'Hola, ¿cómo te va? Soy GuíaIA.' ) );
            var tip = e( 'section', 'gw-guide-tip' ); tip.append( e( 'span', 'gw-reply-kind', 'Orientación de esta página' ) );
            tipText = e( 'p' ); tipText.setAttribute( 'aria-live', 'polite' ); tipActions = e( 'div', 'gw-guide-links' ); tip.append( tipText, tipActions ); container.append( tip );
            teaser = preview; var current = rules.context(); setTip( current.message, current.actions );
            mount( container, 'dock' );
            var pause = ui.button( hints ? 'Pausar consejos' : 'Activar consejos', function () {
                hints = !hints; pause.textContent = hints ? 'Pausar consejos' : 'Activar consejos'; pause.setAttribute( 'aria-pressed', String( hints ) );
                try { sessionStorage.setItem( 'gw-guide-hints', String( hints ) ); } catch ( e ) { /* Preferencia opcional. */ }
            }, true ); pause.className += ' gw-guide-pause'; pause.setAttribute( 'aria-pressed', String( hints ) ); container.append( pause );
        }
        function observe() {
            document.addEventListener( 'focusin', function ( event ) {
                var node = event.target;
                if ( node.matches( '#wpTextbox1' ) ) { setTip( 'Escribe el borrador con tus propias palabras y añade fuentes. Puedo ayudarte a revisarlo; antes de publicar, mira la previsualización.', [], true ); }
                else if ( node.matches( '.gw-filter-form input' ) ) { setTip( 'Este campo filtra por el título o nombre. Escribe unas palabras y pulsa Buscar o Aplicar filtros.', [], true ); }
                else if ( node.matches( '.gw-filter-form select' ) ) { setTip( 'Elige una categoría para acotar los artículos y confirma Aplicar filtros. Puedes volver a Todas las categorías.', [], true ); }
                else if ( node.matches( 'input[type=file]' ) ) { setTip( 'Antes de seleccionar un archivo, comprueba si debe ser público o privado y quién debe poder consultarlo.', [], true ); }
                else if ( node.matches( '#gw-query, #searchInput, .citizen-command-palette input' ) ) { setTip( 'Prueba con un nombre, por ejemplo Lago Sandoval, o con un tema. Los enlaces del resultado abren las fuentes de la wiki.', [], true ); }
            } );
            document.addEventListener( 'click', function ( event ) {
                var node = event.target.closest( '[data-gw-action], #wpPreview, #wpSave, .gw-topic-reply' ); if ( !node ) { return; }
                if ( node.id === 'wpPreview' ) { setTip( 'La previsualización te permite revisar el resultado sin publicarlo. Comprueba texto, enlaces y fuentes antes de guardar.', [], true ); }
                else if ( node.id === 'wpSave' ) { setTip( 'MediaWiki comprobará permisos, sesión y lenguaje antes de guardar. Yo no publico cambios por mi cuenta.', [], true ); }
                else if ( node.dataset.gwAction === 'create' || node.dataset.gwAction === 'topic' ) { setTip( 'Elige un título claro. Abrir el editor todavía no publica nada: después debes previsualizar y confirmar.', [], true ); }
                else if ( node.classList.contains( 'gw-topic-reply' ) ) { setTip( 'Lee el contexto del tema y redacta una respuesta respetuosa. El editor te permite revisarla antes de publicar.', [], true ); }
            } );
        }
        return { mount:mount, mountDock:mountDock, setTip:setTip, observe:observe, refresh:refresh };
    } };
}() );
