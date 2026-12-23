<?php
namespace GuiaWiki;

use MediaWiki\Context\DerivativeContext;
use MediaWiki\MediaWikiServices;
use MediaWiki\Request\DerivativeRequest;
use MediaWiki\Revision\RevisionRecord;
use MediaWiki\Revision\SlotRecord;

/** Recuperación nativa autorizada. La expansión y la similitud son reglas, no embeddings ni generación. */
class KnowledgeService {
    private $context;
    private $services;
    private FieldGuide $fieldGuide;

    public function __construct( $context ) {
        $this->context = $context;
        $this->services = MediaWikiServices::getInstance();
        $this->fieldGuide = new FieldGuide();
    }

    public static function fold( string $text ): string {
        return preg_replace( '/\p{Mn}/u', '', \Normalizer::normalize( mb_strtolower( $text ), \Normalizer::FORM_D ) );
    }

    public static function terms( string $text ): array {
        preg_match_all( '/[\p{L}\p{N}]+/u', self::fold( $text ), $matches );
        $stop = explode( ' ', 'que cual cuales como donde cuando por porque para me puedes podrias quiero necesito saber explica explicame dime resume acerca sobre del las los de el la un una unos unas es son en y o a al su sus este esta estos estas ese esa eso lo mas gracias hola contiene dice significa trata informacion articulo pagina conocer puedo hay tambien dar dame detalles favor debo debemos hacer tienen tiene tengo antes durante despues preparar prepara con sin desde hasta' );
        return array_values( array_unique( array_filter( $matches[0], static fn( $word )=>mb_strlen( $word ) >= 3 && !in_array( $word, $stop, true ) ) ) );
    }

    public static function plain( string $text ): string {
        $text = preg_replace( '/\{\{[^{}]*\}\}/u', ' ', $text );
        $text = preg_replace( '/\[\[(?:Categoría|Category):[^\]]+\]\]/iu', ' ', $text );
        $text = preg_replace( '/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/u', '$1', $text );
        $text = preg_replace( '/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/u', '$1', $text );
        return trim( preg_replace( '/\s+/u', ' ', html_entity_decode( strip_tags( preg_replace( "/'{2,}|={2,}/u", '', $text ) ), ENT_QUOTES, 'UTF-8' ) ) );
    }

    public function source( $title ): ?array {
        $user = $this->context->getUser();
        if ( !$title || !$title->exists() || $title->isSpecialPage() || !$this->services->getPermissionManager()->userCan( 'read', $user, $title ) ) { return null; }
        $revision = $this->services->getRevisionLookup()->getRevisionByTitle( $title );
        $content = $revision ? $revision->getContent( SlotRecord::MAIN, RevisionRecord::FOR_THIS_USER, $this->context->getAuthority() ) : null;
        if ( !( $content instanceof \TextContent ) ) { return null; }
        $db = $this->services->getConnectionProvider()->getReplicaDatabase();
        $categories = $db->newSelectQueryBuilder()->select( 'cl_to' )->from( 'categorylinks' )->where( [ 'cl_from'=>$title->getArticleID() ] )->limit( 20 )->caller( __METHOD__ )->fetchFieldValues();
        $categories = array_values( array_filter( $categories, fn( $name )=>$this->services->getPermissionManager()->userCan( 'read', $user, \Title::makeTitle( NS_CATEGORY, $name ) ) ) );
        $raw = $content->serialize();
        return [ 'reference'=>$this->fieldGuide->card( $title, $raw, $this->context ), 'pageid'=>$title->getArticleID(), 'revision'=>$revision->getId(), 'title'=>$title->getPrefixedText(),
            'url'=>$title->getLocalURL(), 'revisionUrl'=>\SpecialPage::getTitleFor( 'PermanentLink', $revision->getId() )->getLocalURL(),
            'updated'=>wfTimestamp( TS_ISO_8601, $revision->getTimestamp() ), 'categories'=>array_map( static fn( $name )=>str_replace( '_', ' ', $name ), $categories ),
            'text'=>mb_substr( $raw, 0, 6000 ), 'truncated'=>mb_strlen( $raw ) > 6000, 'snippet'=>mb_substr( self::plain( $raw ), 0, 280 ),
            'notice'=>str_contains( $raw, '<!-- gw-professional-profile -->' ) ? 'Perfil laboral ficticio del caso académico; su biografía, habilidades e idiomas no son acreditaciones reales.' : ( in_array( 'Casos_de_práctica', $categories, true ) ? 'Caso ficticio de demostración: no acredita experiencias, actividades ni observaciones reales.' : ( in_array( 'Fuentes_aportadas', $categories, true ) ? 'Fuente aportada sin fecha de publicación identificada; no confirma vigencia ni aprobación oficial.' : '' ) ) ];
    }

    private function native( string $query, string $what ): array {
        if ( trim( $query ) === '' ) { return []; }
        $context = new DerivativeContext( $this->context );
        $context->setRequest( new DerivativeRequest( $this->context->getRequest(), [ 'action'=>'query', 'list'=>'search', 'srsearch'=>$query,
            'srwhat'=>$what, 'srnamespace'=>'0|1|2|4|5|6|12|14', 'srlimit'=>12, 'srprop'=>'snippet|timestamp', 'formatversion'=>2 ], false ) );
        $api = new \ApiMain( $context, false, true );
        try { $api->execute(); }
        catch ( \ApiUsageException $e ) { return []; }
        $data = $api->getResult()->getResultData();
        return array_values( array_filter( $data['query']['search'] ?? [], static fn( $row )=>is_array( $row ) && isset( $row['title'] ) ) );
    }

    public function search( string $query, bool $expanded = true, string $scope = 'all' ): array {
        $query = mb_substr( trim( $query ), 0, 250 );
        $terms = array_slice( self::terms( $query ), 0, 8 );
        preg_match_all( '/[\p{L}\p{N}]+/u', mb_strtolower( $query ), $rawWords );
        $lookup = [];
        foreach ( $rawWords[0] as $word ) { if ( in_array( self::fold( $word ), $terms, true ) ) { $lookup[self::fold( $word )] = $word; } }
        $lookup = array_values( $lookup ); $rankTerms = $terms;
        $queries = [ $query ];
        if ( $expanded ) {
            if ( $lookup ) { $queries[] = implode( ' ', $lookup ); }
            $dictionary = [ 'equipamiento'=>[ 'llevar', 'mochila', 'ropa', 'repelente', 'agua', 'equipo' ],
                'aves'=>[ 'guacamayo', 'guacamayos', 'avistamiento', 'pajaro', 'pajaros' ], 'fauna'=>[ 'animales', 'animal' ],
                'flora'=>[ 'plantas', 'planta', 'arbol', 'arboles' ], 'visitantes'=>[ 'turistas', 'grupo', 'cliente' ],
                'historial'=>[ 'versiones', 'version', 'restaurar', 'cambios' ], 'documentos'=>[ 'archivo', 'archivos', 'pdf' ] ];
            foreach ( $dictionary as $canonical => $words ) { if ( array_intersect( $terms, $words ) ) { $queries[] = $canonical; $rankTerms[] = $canonical; } }
            foreach ( array_slice( $lookup, 0, 4 ) as $term ) { $queries[] = $term; }
        }
        $queries = array_slice( array_values( array_unique( array_filter( $queries ) ) ), 0, 7 );
        $matches = $expanded ? $this->fieldGuide->matches( $query ) : [];
        $candidates = array_fill_keys( $matches, true );
        foreach ( $queries as $term ) {
            foreach ( $this->native( $term, 'title' ) as $row ) { $candidates[$row['title']] = true; }
            foreach ( $this->native( $term, 'text' ) as $row ) { $candidates[$row['title']] = true; }
            if ( count( $candidates ) >= 24 ) { break; }
        }
        // Búsqueda por título de la API nativa, incluida para coincidencias sin índice de texto.
        foreach ( $this->native( $query, 'title' ) as $row ) { $candidates[$row['title']] = true; }
        $corrections = [];
        if ( !$candidates && $expanded ) {
            $titles = ( new WikiRepository( $this->context->getUser() ) )->pages( NS_MAIN, 80 );
            foreach ( array_slice( $terms, 0, 4 ) as $term ) {
                if ( mb_strlen( $term ) < 4 || mb_strlen( $term ) > 30 ) { continue; }
                $best = null; $distance = 3;
                foreach ( $titles as $page ) {
                    preg_match_all( '/[\p{L}]+/u', $page['title'], $words );
                    foreach ( $words[0] as $word ) {
                        if ( mb_strlen( $word ) < 4 ) { continue; }
                        $difference = levenshtein( $term, self::fold( $word ) );
                        if ( $difference > 0 && $difference < $distance ) { $best = $word; $distance = $difference; }
                    }
                }
                if ( $best ) { $corrections[] = $best; $rankTerms[] = self::fold( $best ); foreach ( $this->native( $best, 'title' ) as $row ) { $candidates[$row['title']] = true; } }
            }
        }
        $items = [];
        foreach ( array_slice( array_keys( $candidates ), 0, 30 ) as $name ) {
            $title = \Title::newFromText( $name );
            if ( !$title || ( $scope === 'forums' && $title->getNamespace() !== NS_TALK ) || ( $scope === 'articles' && $title->getNamespace() !== NS_MAIN ) || ( $scope === 'documents' && $title->getNamespace() !== NS_FILE ) ) { continue; }
            $source = $this->source( $title ); if ( !$source ) { continue; }
            $haystack = self::fold( $source['title'] . ' ' . self::plain( $source['text'] ) );
            $score = $title->getNamespace() === NS_MAIN ? 1 : 0;
            if ( in_array( $name, $matches, true ) ) { $score += 40; }
            foreach ( array_unique( $rankTerms ) as $term ) { $score += str_contains( self::fold( $source['title'] ), $term ) ? 4 : ( str_contains( $haystack, $term ) ? 1 : 0 ); }
            if ( self::fold( $source['title'] ) === self::fold( $query ) ) { $score += 20; }
            $source['incomplete_hint'] = (bool)preg_match( '/antes de completar esta ficha|ficha de (?:ejemplo|demostraci[oó]n)|por documentar/iu', $source['text'] );
            // Ordenación por reglas: una ficha explícitamente pendiente no desplaza
            // referencias más completas sólo por coincidir exactamente en el título.
            if ( $expanded && $source['incomplete_hint'] ) { $score -= 24; }
            $source['score'] = $score; $source['kind'] = $title->getNamespace() === NS_TALK ? 'Discusión' : ( $title->getNamespace() === NS_FILE ? 'Documento público' : 'Página Wiki' );
            $items[] = $source;
        }
        usort( $items, static fn( $a, $b )=> ( $b['score'] <=> $a['score'] ) ?: strcmp( $a['title'], $b['title'] ) );
        return [ 'directory'=>$this->fieldGuide->directory(), 'items'=>array_slice( $items, 0, 12 ), 'terms'=>$terms, 'queries'=>$queries, 'corrections'=>array_values( array_unique( $corrections ) ),
            'method'=>$expanded ? 'API de MediaWiki + expansión y similitud léxica por reglas' : 'Búsqueda tradicional de MediaWiki', 'semantic'=>false ];
    }

    public function suggestions( string $title, string $draft ): array {
        $terms = self::terms( $title . ' ' . mb_substr( $draft, 0, 3000 ) );
        $found = $this->search( implode( ' ', array_slice( $terms, 0, 7 ) ), true );
        $categories = ( new WikiRepository( $this->context->getUser() ) )->categories();
        $scores = [];
        foreach ( $categories as $category ) {
            $score = count( array_intersect( $terms, self::terms( $category['title'] ) ) ) * 3;
            foreach ( array_slice( $found['items'], 0, 5 ) as $item ) { if ( in_array( $category['title'], $item['categories'], true ) ) { $score++; } }
            if ( $score ) { $scores[] = [ 'title'=>$category['title'], 'url'=>$category['url'], 'score'=>$score ]; }
        }
        usort( $scores, static fn( $a, $b )=>$b['score'] <=> $a['score'] );
        $items = array_values( array_filter( $found['items'], static fn( $item )=>self::fold( $item['title'] ) !== self::fold( $title ) ) );
        return [ 'items'=>array_slice( $items, 0, 6 ), 'categories'=>array_slice( $scores, 0, 5 ),
            'method'=>'Coincidencias léxicas y categorías existentes; no determina duplicidad ni genera con IA.' ];
    }
}
