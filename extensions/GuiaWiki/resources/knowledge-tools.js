/* Herramientas de conocimiento: reglas identificadas, propuestas explícitas y publicación nativa. */
( function () {
    'use strict';
    mw.guiaWikiKnowledge = { create:function ( ui ) {
        var e = ui.element, api = new mw.Api();
        function links( container, items ) {
            var list = e( 'ul', 'gw-knowledge-links' );
            ( items || [] ).forEach( function ( item ) {
                var li = e( 'li' ), a = e( 'a', '', item.title ); a.href = item.url; li.append( a );
                if ( item.snippet ) { li.append( e( 'small', 'gw-muted', item.snippet ) ); }
                if ( item.revision ) { var version = e( 'a', 'gw-source-version', 'Revisión ' + item.revision ); version.href = item.revisionUrl; li.append( version ); }
                list.append( li );
            } ); container.append( list );
        }
        function suggestions( target, title, text, editor ) {
            var original = editor ? editor.value : '';
            target.replaceChildren( e( 'p', 'gw-muted', 'Consultando coincidencias y categorías existentes…' ) );
            return ui.request( { op:'suggest', title:title, text:text.slice( 0, 12000 ) } ).done( function ( data ) {
                if ( !target.isConnected ) { return; }
                var result = data.guiawiki;
                target.replaceChildren( e( 'h4', '', 'Antes de aportar: revisa lo que ya existe' ), e( 'p', 'gw-muted', result.method ) );
                links( target, result.items );
                if ( !result.items.length ) { target.append( e( 'p', '', 'No encontré coincidencias con estos términos. Eso no demuestra que el contenido sea nuevo.' ) ); }
                var choices = e( 'fieldset', 'gw-category-suggestions' ); choices.append( e( 'legend', '', 'Categorías sugeridas por reglas' ) );
                result.categories.forEach( function ( category ) {
                    var label = e( 'label' ), check = e( 'input' ); check.type = 'checkbox'; check.value = category.title;
                    label.append( check, document.createTextNode( ' ' + category.title ) ); choices.append( label );
                } );
                if ( result.categories.length ) { target.append( choices ); }
                if ( editor && result.categories.length ) {
                    target.append( ui.button( 'Añadir categorías seleccionadas al borrador', function () {
                        var selected = Array.from( choices.querySelectorAll( 'input:checked' ) ).map( function ( check ) { return '[[Categoría:' + check.value + ']]'; } );
                        if ( editor.value !== original ) { target.append( e( 'p', 'gw-error', 'El borrador cambió. Vuelve a analizarlo antes de incorporar categorías.' ) ); return; }
                        if ( selected.length && window.confirm( '¿Añadir estas categorías al borrador? No se publicará todavía.' ) ) {
                            editor.value += '\n' + selected.filter( function ( category ) { return !editor.value.includes( category ); } ).join( '\n' );
                            editor.dispatchEvent( new Event( 'input', { bubbles:true } ) ); original = editor.value;
                        }
                    }, true ) );
                }
            } ).fail( function ( code, details ) { target.replaceChildren( e( 'p', 'gw-error', ui.errorText( details ) ) ); } );
        }
        function creation( body, input, isTopic ) {
            var target = e( 'section', 'gw-similar-suggestions' ), timer, last = '';
            body.append( target );
            function inspect() {
                var title = input.value.trim();
                if ( title.length < 3 || title === last || !target.isConnected ) { return; }
                last = title;
                target.replaceChildren( e( 'p', 'gw-muted', 'Buscando temas y artículos similares…' ) );
                ui.request( { op:'search', query:title, searchmode:'assisted', scope:'all' } ).done( function ( data ) {
                    if ( input.value.trim() !== title || !target.isConnected ) { return; }
                    target.replaceChildren( e( 'h4', '', isTopic ? '¿Esta pregunta ya se conversó?' : 'Contenidos relacionados o posibles duplicados' ),
                        e( 'p', 'gw-muted', 'Comparación léxica por reglas. Revisa los resultados antes de abrir otra página; no es una decisión automática de duplicidad.' ) );
                    links( target, data.guiawiki.items.slice( 0, 5 ) );
                    if ( !data.guiawiki.items.length ) { target.append( e( 'p', '', 'No encontré coincidencias. Puedes continuar con el editor nativo.' ) ); }
                } ).fail( function () { target.replaceChildren( e( 'p', '', 'No pude comprobar similares. Puedes reintentar o usar la búsqueda de MediaWiki.' ) ); last = ''; } );
            }
            input.addEventListener( 'input', function () { clearTimeout( timer ); timer = setTimeout( inspect, 400 ); } );
        }
        function transfer( result, data ) {
            var input = e( 'input' ); input.placeholder = 'Título del artículo nuevo'; input.maxLength = 180;
            var label = e( 'label', '', 'Título para la propuesta' ); label.append( input ); result.append( label );
            result.append( ui.button( 'Revisar como artículo nuevo', function () {
                var title = input.value.trim(), proposal = result.querySelector( '.gw-proposal-text' );
                if ( !proposal || !title || /[\[\]{}<>|#:]/.test( title ) ) { input.setCustomValidity( 'Escribe un título válido sin prefijo de espacio de nombres.' ); input.reportValidity(); return; }
                try { title = new mw.Title( title ).getPrefixedText(); } catch ( error ) { input.setCustomValidity( 'MediaWiki no reconoce ese título.' ); input.reportValidity(); return; }
                input.setCustomValidity( '' );
                if ( !window.confirm( '¿Abrir esta propuesta en el editor de MediaWiki? Se guardará temporalmente en esta pestaña para trasladarla; se eliminará al cargarla o caducará en cinco minutos. Tendrás que revisarla, previsualizar y confirmar la publicación.' ) ) { return; }
                var source = data.sources[0], text = proposal.value + '\n\n== Origen y revisión humana ==\nPropuesta asistida por IA pendiente de revisión.\n';
                text += 'Discusión de origen: [[' + source.title + ']]. Revisión utilizada: [[Especial:EnlacePermanente/' + source.revision + '|' + source.revision + ']].\n';
                text += 'Participantes con contribuciones públicas en la discusión: ' + ( data.contributors || [] ).map( function ( person ) { return person.name; } ).join( ', ' ) + '.\n';
                var key = crypto.randomUUID();
                try { sessionStorage.setItem( 'gw-draft-' + key, JSON.stringify( { title:title, text:text.slice( 0, 20000 ), user:mw.config.get( 'wgUserName' ), expires:Date.now() + 300000 } ) ); }
                catch ( error ) { result.append( e( 'p', 'gw-error', 'No se pudo trasladar el borrador. Puedes copiar la propuesta y abrir el editor manualmente.' ) ); return; }
                window.location.assign( ui.url( title, { action:'edit', gwDraft:key } ) );
            }, true ) );
        }
        function article( body ) {
            [ [ 'Traducir este artículo', 'translate' ], [ 'Preguntas de aprendizaje', 'quiz' ] ].forEach( function ( item ) {
                body.append( ui.button( item[0], function () {
                    var language = item[1] === 'translate' ? window.prompt( '¿A qué idioma?', 'inglés' ) : '';
                    if ( item[1] === 'translate' && !language ) { return; } ui.assist( item[1], body, language );
                }, true ) );
            } );
            body.append( ui.button( 'Preguntar sobre este contenido', function () {
                var question = window.prompt( '¿Qué quieres saber de esta página?' );
                if ( question && question.trim() ) { ui.assist( 'consult', body, '', 'Sobre este artículo: ' + question.trim() ); }
            }, true ) );
            var related = e( 'div', 'gw-related-results' );
            body.append( ui.button( 'Recomendar lecturas relacionadas', function () {
                suggestions( related, ( mw.config.get( 'wgPageName' ) || '' ).replace( /_/g, ' ' ), '' );
            }, true ), related );
            if ( mw.config.get( 'wgNamespaceNumber' ) === 1 ) {
                body.append( ui.button( 'Convertir discusión en propuesta Wiki', function () {
                    var operation = ui.assist( 'synthesize', body );
                    if ( operation ) { operation.done( function ( response ) {
                        var result = body.querySelector( '.gw-ai-result' );
                        if ( result && result.querySelector( '.gw-proposal-text' ) && !response.guiawiki.truncated && mw.config.get( 'guiaWikiCanCreateArticles' ) ) { transfer( result, response.guiawiki ); }
                    } ); }
                }, true ) );
            }
        }
        function editor() {
            var field = document.querySelector( '#wpTextbox1' ); if ( !field || document.querySelector( '#gw-organization' ) ) { return; }
            var target = e( 'section', 'gw-organization' ); target.id = 'gw-organization';
            target.append( ui.button( 'Revisar categorías, enlaces y posibles duplicados', function () {
                suggestions( output, ( mw.config.get( 'wgPageName' ) || '' ).replace( /_/g, ' ' ), field.value, field );
            }, true ) ); var output = e( 'div' ); target.append( output ); field.before( target );
            var structure = new URLSearchParams( location.search ).get( 'gwstructure' );
            if ( !mw.config.get( 'wgArticleId' ) && !field.value.trim() && mw.config.get( 'wgNamespaceNumber' ) === 0 ) {
                var drafts = {
                    destino: "'''Ficha académica en elaboración.''' No constituye información oficial para una visita.\n\n{{Destino\n|nombre=\n|descripcion=Por documentar con fuentes verificables.\n|fuentes=\n}}\n\n== Ubicación general ==\n<!-- Añadir sólo información respaldada; no inventar coordenadas. -->\n\n== Características y biodiversidad ==\n\n== Experiencias de la comunidad ==\n<!-- Distinguir experiencias de normas o recomendaciones oficiales. -->\n\n== Fuentes y fecha de consulta ==\n\n[[Categoría:Destinos amazónicos]]",
                    fauna: "'''Ficha académica en elaboración.''' La identificación de la especie está pendiente de verificación.\n\n== Nombre común ==\n\n== Nombre científico y verificación ==\n<!-- No confirmar una identificación incierta; registrar fuente y limitaciones. -->\n\n== Características y hábitat ==\n\n== Observaciones de la comunidad ==\n\n== Fuentes y fecha de consulta ==\n\n[[Categoría:Fauna]]",
                    flora: "'''Ficha académica en elaboración.''' La identificación de la especie está pendiente de verificación.\n\n== Nombre común ==\n\n== Nombre científico y verificación ==\n<!-- Registrar una fuente verificable antes de confirmar la identificación. -->\n\n== Características y hábitat ==\n\n== Observaciones de la comunidad ==\n\n== Fuentes y fecha de consulta ==\n\n[[Categoría:Flora]]",
                    manual: "'''Material académico propuesto.''' No constituye un procedimiento empresarial aprobado.\n\n== Objetivo y alcance ==\n\n== Pasos propuestos ==\n\n== Limitaciones y revisión humana ==\n\n== Fuentes ==\n\n[[Categoría:Capacitación]]\n[[Categoría:Buenas prácticas]]"
                };
                if ( Object.prototype.hasOwnProperty.call( drafts, structure ) ) {
                    field.value = drafts[ structure ]; field.dispatchEvent( new Event( 'input', { bubbles:true } ) );
                    target.prepend( e( 'p', 'gw-notice', 'Estructura inicial sin publicar. Completa el contenido y las fuentes; previsualiza y confirma en MediaWiki. No se reemplaza ningún artículo existente.' ) );
                }
            }
            var nonce = new URLSearchParams( location.search ).get( 'gwDraft' );
            if ( !nonce || !/^[a-f0-9-]{36}$/.test( nonce ) ) { return; }
            try {
                var key = 'gw-draft-' + nonce, draft = JSON.parse( sessionStorage.getItem( key ) || 'null' ); sessionStorage.removeItem( key );
                if ( draft && draft.expires > Date.now() && draft.user === mw.config.get( 'wgUserName' ) && draft.title === ( mw.config.get( 'wgPageName' ) || '' ).replace( /_/g, ' ' ) ) {
                    if ( !field.value.trim() || window.confirm( 'El editor ya contiene texto. ¿Cargar la propuesta en su lugar? No se publicará todavía.' ) ) {
                        field.value = draft.text; field.dispatchEvent( new Event( 'input', { bubbles:true } ) );
                        target.prepend( e( 'p', 'gw-notice', 'Propuesta cargada sin publicar. Conserva la atribución y el enlace de origen; revisa, previsualiza y confirma en MediaWiki.' ) );
                    }
                }
            } catch ( error ) { target.append( e( 'p', 'gw-error', 'No se pudo recuperar la propuesta temporal. El contenido del editor se conservó.' ) ); }
        }
        function install() {
            editor(); mw.hook( 'wikipage.content' ).add( editor );
            var form = document.querySelector( '.gw-interests-form' );
            if ( form ) { form.addEventListener( 'submit', function ( event ) {
                event.preventDefault(); var selected = Array.from( form.querySelectorAll( '[name=interest]:checked' ) ).map( function ( check ) { return check.value; } );
                var enabled = form.querySelector( '[name=enabled]' ).checked, target = form.querySelector( '.gw-preferences-result' );
                if ( selected.length > 8 ) { target.textContent = 'Selecciona como máximo ocho categorías.'; return; }
                if ( !window.confirm( '¿Guardar estas preferencias en tu cuenta? Personalización: ' + ( enabled ? 'activada' : 'desactivada' ) + '. Categorías: ' + ( selected.join( ', ' ) || 'ninguna' ) ) ) { return; }
                api.postWithToken( 'csrf', { action:'options', change:'\u001fguiawiki-interests=' + selected.join( '|' ) + '\u001fguiawiki-personalization=' + ( enabled ? '1' : '0' ) } ).done( function () { location.reload(); } )
                    .fail( function ( code, details ) { target.textContent = ui.errorText( details ); } );
            } ); }
            var admin = document.querySelector( '.gw-admin' );
            if ( admin ) {
                var panel = e( 'section', 'gw-knowledge-insights' ); panel.append( e( 'h3', '', 'Revisión del conocimiento' ) ); admin.append( panel );
                var output = e( 'div' ); panel.append( ui.button( 'Consultar indicadores y necesidades de revisión', function () {
                    output.replaceChildren( e( 'p', '', 'Consultando registros reales…' ) );
                    ui.request( { op:'insights' } ).done( function ( response ) {
                        var data = response.guiawiki; output.replaceChildren( e( 'p', 'gw-muted', data.scope ) );
                        var counts = e( 'dl', 'gw-insight-counts' ); data.counts.forEach( function ( item ) { counts.append( e( 'dt', '', item.label ), e( 'dd', '', String( item.value ) ) ); } ); output.append( counts );
                        output.append( e( 'h4', '', 'Sin editar en 180 días' ) ); links( output, data.stale ); if ( !data.stale.length ) { output.append( e( 'p', '', 'No se detectaron casos en la muestra.' ) ); }
                        output.append( e( 'h4', '', 'Conversaciones con poca participación firmada' ) ); links( output, data.participation );
                        output.append( e( 'h4', '', 'Títulos similares para revisión humana' ) );
                        data.similar.forEach( function ( pair ) { links( output, [ pair.left, pair.right ] ); } );
                        if ( !data.similar.length ) { output.append( e( 'p', '', 'Sin pares con coincidencia léxica alta en la muestra.' ) ); }
                        var uncategorized = e( 'a', '', 'Revisar páginas sin categorías en MediaWiki' ); uncategorized.href = data.uncategorizedUrl; output.append( uncategorized );
                        if ( data.ai ) { output.append( e( 'p', '', 'Servicio generativo desde ' + new Date( data.ai.since * 1000 ).toLocaleString( 'es-PE', { timeZone:'America/Lima' } ) + ': ' + data.ai.requests + ' solicitudes, ' + data.ai.errors + ' errores. No se conservan textos ni identidades. Consumo facturable no disponible.' ) ); }
                        else { output.append( e( 'p', '', 'No se pudieron consultar las métricas de IA. Los indicadores de MediaWiki siguen disponibles.' ) ); }
                    } ).fail( function ( code, details ) { output.replaceChildren( e( 'p', 'gw-error', ui.errorText( details ) ) ); } );
                }, true ), output );
            }
        }
        return { creation:creation, article:article, install:install, links:links, suggestions:suggestions };
    } };
}() );
