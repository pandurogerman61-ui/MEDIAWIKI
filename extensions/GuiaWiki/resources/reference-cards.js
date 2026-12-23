/* Referencias revisadas servidas por MediaWiki. Datos bibliográficos, sin generación ni consultas externas. */
( function () {
    'use strict';
    var hosts = [ 'visitaareasnaturales.sernanp.gob.pe', 'bdpi.cultura.gob.pe', 'museozoo.unitru.edu.pe', 'www.nps.gov', 'api.gbif.org', 'www.gbif.org', 'powo.science.kew.org', 'commons.wikimedia.org', 'creativecommons.org' ];
    function e( tag, cls, text ) { var node = document.createElement( tag ); if ( cls ) { node.className = cls; } if ( text ) { node.textContent = text; } return node; }
    function local( value ) { return typeof value === 'string' && /^\/(?!\/)/.test( value ) && !/[\\\s]/.test( value ); }
    function external( label, value ) {
        try {
            var parsed = new URL( value );
            if ( parsed.protocol !== 'https:' || hosts.indexOf( parsed.hostname ) < 0 || parsed.username || parsed.password || parsed.port ) { return null; }
            var a = e( 'a', 'gw-institution-link', label + ' ↗' ); a.href = parsed.href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a;
        } catch ( error ) { return null; }
    }
    function links( target, sources ) {
        ( sources || [] ).forEach( function ( source ) {
            var a = external( source.label, source.url ); if ( !a ) { return; }
            var row = e( 'li' ); row.append( a, e( 'small', 'gw-muted', source.kind ) ); target.append( row );
        } );
    }
    mw.guiaWikiReferences = {
        card:function ( target, item ) {
            var ref = item.reference; if ( !ref ) { return; }
            var card = e( 'section', 'gw-reference-card' ); card.setAttribute( 'aria-label', 'Ficha bibliográfica: ' + ref.name );
            card.append( e( 'small', 'gw-eyebrow', 'REFERENCIA REVISADA · SIN GENERACIÓN' ), e( 'h3', '', ref.name ) );
            if ( ref.scientific ) { card.append( e( 'p', 'gw-reference-scientific', ref.scientific ) ); }
            if ( ref.image && local( ref.image.url ) && local( ref.image.fileUrl ) ) {
                var figure = e( 'figure' ), a = e( 'a' ), img = e( 'img' );
                a.href = ref.image.fileUrl; a.setAttribute( 'aria-label', 'Ver fotografía y créditos de ' + ref.name );
                img.src = ref.image.url; img.alt = ref.name + ' — imagen de referencia'; img.loading = 'lazy'; img.decoding = 'async';
                a.append( img ); var caption = e( 'figcaption', '', ref.image.credit );
                var origin = external( 'Ficha original y licencia', ref.image.source ); if ( origin ) { caption.append( document.createTextNode( ' ' ), origin ); }
                figure.append( a, caption ); card.append( figure );
            }
            card.append( e( 'p', '', ref.summary ) );
            var facts = e( 'ul', 'gw-reference-facts' ); ( ref.facts || [] ).forEach( function ( fact ) { facts.append( e( 'li', '', fact ) ); } ); card.append( facts );
            if ( ref.caution ) { card.append( e( 'p', 'gw-notice', ref.caution ) ); }
            var sources = e( 'ul', 'gw-institution-sources' ); links( sources, ref.sources );
            card.append( e( 'h4', '', 'Contrastar en la fuente' ), sources, e( 'small', 'gw-muted', 'Revisión bibliográfica: ' + ref.reviewed_at + '. Consulta el artículo y su historial para ampliar.' ) );
            target.append( card );
        },
        directory:function ( target, sources ) {
            if ( !sources || !sources.length ) { return; }
            var details = e( 'details', 'gw-reference-directory' );
            details.append( e( 'summary', '', 'Buscar más información en fuentes institucionales' ), e( 'p', '', 'Directorio de consulta; estos portales no se han buscado automáticamente para responder tu pregunta. La colección local no cubre todas las especies ni comunidades.' ) );
            var list = e( 'ul', 'gw-institution-sources' ); links( list, sources ); details.append( list ); target.append( details );
        }
    };
}() );
