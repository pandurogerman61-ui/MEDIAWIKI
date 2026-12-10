<?php
namespace GuiaWiki;

use MediaWiki\MediaWikiServices;

class ApiGuiaWiki extends \ApiBase {
    public function execute() {
        $params = $this->extractRequestParams();
        $op = $params['op'];
        $user = $this->getUser();
        if ( !$user->isAllowed( 'read' ) ) {
            $this->dieWithError( [ 'apierror-permissiondenied', 'read' ], 'permissiondenied' );
        }
        if ( $op === 'status' ) {
            // Sólo disponibilidad: nunca devolver claves, direcciones internas ni contenido.
            $request = MediaWikiServices::getInstance()->getHttpRequestFactory()->create(
                rtrim( $this->getConfig()->get( 'GuiaWikiAIUrl' ), '/' ) . '/health',
                [ 'method'=>'GET', 'timeout'=>4, 'connectTimeout'=>1, 'followRedirects'=>false ], __METHOD__
            );
            $status = $request->execute();
            $health = $status->isOK() ? json_decode( $request->getContent(), true ) : null;
            $available = is_array( $health ) && !empty( $health['ok'] );
            $result = [
                'available'=>$available,
                'generationReady'=>$available && !empty( $health['ready'] ),
                'local'=>$available && ( $health['provider'] ?? '' ) === 'ollama',
                'canGenerate'=>$user->isRegistered() && $user->isAllowed( 'guiaia' ) && !$user->getBlock()
            ];
        } elseif ( $op === 'moderate' ) {
            $result = Moderation::check( $params['text'] );
        } elseif ( $op === 'search' ) {
            $query = trim( $params['query'] );
            $result = [ 'items' => $query === '' ? [] : $this->search( $query, false ) ];
        } elseif ( $op === 'pdf' ) {
            if ( !$user->isRegistered() || !$user->isAllowed( 'guiaia' ) || $user->getBlock() ) { $this->dieWithError( [ 'apierror-permissiondenied', 'guiaia' ], 'permissiondenied' ); }
            try {
                if ( $params['document'] > 0 ) {
                    $row = PrivateDocuments::get( $params['document'], $user );
                    if ( $row->gd_mime !== 'application/pdf' ) { throw new \RuntimeException( 'Este documento no es un PDF.' ); }
                    if ( $params['pdfmode'] === 'summarize' && !$params['externalok'] ) { throw new \RuntimeException( 'Confirma expresamente el procesamiento del texto privado con el modelo de IA antes de resumirlo.' ); }
                    $path = PrivateDocuments::path( $row );
                    $name = $row->gd_name;
                    $url = \SpecialPage::getTitleFor( 'DocumentosPrivados', 'descargar/' . (int)$row->gd_id )->getLocalURL();
                } else {
                    $title = \Title::newFromText( $params['title'] );
                    $services = MediaWikiServices::getInstance();
                    if ( !$title || $title->getNamespace() !== NS_FILE || !$services->getPermissionManager()->userCan( 'read', $user, $title ) ) { throw new \RuntimeException( 'El documento no está disponible.' ); }
                    $file = $services->getRepoGroup()->findFile( $title );
                    if ( !$file || !$file->isVisible() || $file->getMimeType() !== 'application/pdf' || !$file->getLocalRefPath() ) { throw new \RuntimeException( 'El archivo PDF no está disponible.' ); }
                    $path = $file->getLocalRefPath(); $name = $title->getText(); $url = $title->getLocalURL();
                }
                if ( filesize( $path ) > 10 * 1024 * 1024 ) { throw new \RuntimeException( 'El PDF supera los 10 MB.' ); }
                $result = BackendClient::call( '/pdf/' . $params['pdfmode'], file_get_contents( $path ), 'application/pdf', [ 'X-GuiaWiki-User'=>(string)$user->getId(), 'X-Document-Title'=>rawurlencode( $name ) ] );
                $result['sources'] = [ [ 'title'=>$name, 'url'=>$url ] ];
            } catch ( \RuntimeException $e ) { $this->dieWithError( [ 'guiawiki-file-error', $e->getMessage() ], 'document-unavailable' ); }
        } elseif ( $op === 'assist' ) {
            if ( !$user->isRegistered() || !$user->isAllowed( 'guiaia' ) || $user->getBlock() ) {
                $this->dieWithError( [ 'apierror-permissiondenied', 'guiaia' ], 'permissiondenied' );
            }
            if ( $user->pingLimiter( 'guiaia' ) ) {
                $this->dieWithError( 'apierror-ratelimited', 'ratelimited' );
            }
            $task = $params['task'];
            $sources = [];
            if ( in_array( $task, [ 'summarize', 'explain' ], true ) ) {
                $source = $this->source( \Title::newFromText( $params['title'] ) );
                if ( $source ) { $sources[] = $source; }
            } elseif ( $task === 'answer' ) {
                $sources = $this->search( $params['query'], true );
            } elseif ( $task === 'consult' ) {
                $followup = $params['previousquery'] !== '' && preg_match( '/^\s*(?:y\b|además\b|también\b|eso\b|esa\b|ese\b|sus\b|su\b|dame más|puedes ampliar|continúa)/iu', $params['query'] );
                $add = static function ( $source ) use ( &$sources ): void {
                    if ( $source && count( $sources ) < 4 && !in_array( $source['title'], array_column( $sources, 'title' ), true ) ) { $sources[] = $source; }
                };
                if ( preg_match( '/este artículo|esta página|esto|aquí|resum|explica/iu', $params['query'] ) ) {
                    $add( $this->source( \Title::newFromText( $params['title'] ) ) );
                }
                if ( $followup ) {
                    foreach ( array_slice( explode( "\n", $params['contexttitles'] ), 0, 3 ) as $name ) { $add( $this->source( \Title::newFromText( $name ) ) ); }
                }
                foreach ( $this->search( $params['query'], true ) as $source ) { $add( $source ); }
                // Cada referencia del navegador se vuelve a leer con los permisos actuales.
                if ( !$sources ) { $add( $this->source( \Title::newFromText( $params['title'] ) ) ); }
                if ( !$sources ) { $add( $this->source( \Title::newFromText( 'Ayuda:Publicar conocimientos' ) ) ); }
                foreach ( $sources as &$source ) {
                    $text = preg_replace( '/\{\{[^{}]*\}\}/u', ' ', $source['text'] );
                    $text = preg_replace( '/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/u', '$1', $text );
                    $text = preg_replace( '/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/u', '$1', $text );
                    $source['text'] = trim( preg_replace( "/'{2,}|={2,}/u", '', $text ) );
                }
                unset( $source );
            }
            $payload = [ 'task' => $task, 'text' => $params['text'], 'query' => $params['query'], 'previousquery'=>!empty( $followup ) ? $params['previousquery'] : '', 'language' => $params['language'], 'sources' => $sources, 'user_id' => (string)$user->getId() ];
            $services = MediaWikiServices::getInstance();
            $request = $services->getHttpRequestFactory()->create(
                rtrim( $this->getConfig()->get( 'GuiaWikiAIUrl' ), '/' ) . '/assist',
                [ 'method' => 'POST', 'timeout' => 95, 'connectTimeout' => 3, 'followRedirects' => false, 'postData' => json_encode( $payload, JSON_UNESCAPED_UNICODE ) ],
                __METHOD__
            );
            $request->setHeader( 'Content-Type', 'application/json' );
            $request->setHeader( 'Authorization', 'Bearer ' . $this->getConfig()->get( 'GuiaWikiAIToken' ) );
            $status = $request->execute();
            $body = json_decode( $request->getContent(), true );
            if ( !$status->isOK() || !is_array( $body ) || isset( $body['error'] ) ) {
                $message = is_array( $body ) ? ( $body['message'] ?? 'El servicio GuíaIA no está disponible.' ) : 'El servicio GuíaIA no está disponible.';
                $this->dieWithError( [ 'apierror-unknownerror', $message ], 'guiaia-unavailable' );
            }
            $result = $body;
            // Las fuentes proceden exclusivamente de MediaWiki; nunca de enlaces del modelo.
            $result['sources'] = array_map( static fn( $s ) => [ 'title' => $s['title'], 'url' => $s['url'] ], $sources );
        } else {
            $this->dieWithError( 'apierror-badparameter', 'badoperation' );
        }
        $this->getResult()->addValue( null, 'guiawiki', $result );
    }

    private function source( $title ): ?array {
        if ( !$title || !$title->exists() || $title->isSpecialPage() ) { return null; }
        $services = MediaWikiServices::getInstance();
        if ( !$services->getPermissionManager()->userCan( 'read', $this->getUser(), $title ) ) { return null; }
        $revision = $services->getRevisionLookup()->getRevisionByTitle( $title );
        $content = $revision ? $revision->getContent( \MediaWiki\Revision\SlotRecord::MAIN, \MediaWiki\Revision\RevisionRecord::FOR_THIS_USER, $this->getAuthority() ) : null;
        if ( !( $content instanceof \TextContent ) ) { return null; }
        return [ 'title' => $title->getPrefixedText(), 'text' => mb_substr( $content->serialize(), 0, 6000 ), 'url' => $title->getLocalURL() ];
    }

    private function search( string $query, bool $withText ): array {
        $services = MediaWikiServices::getInstance();
        $engine = $services->newSearchEngine();
        $engine->setLimitOffset( $withText ? 4 : 12, 0 );
        $engine->setNamespaces( [ NS_MAIN, NS_TALK, NS_PROJECT, NS_PROJECT_TALK, NS_FILE, NS_CATEGORY, NS_USER ] );
        $set = $engine->searchText( $query );
        if ( !$set || $set->numRows() === 0 ) {
            preg_match_all( '/[\p{L}\p{N}]+/u', mb_strtolower( $query ), $matches );
            $stop = explode( ' ', 'que cual cuales como donde cuando por porque para me puedes podrias quiero necesito saber explica explicame dime resume acerca sobre del las los de el la un una unos unas es son en y o a al su sus este esta estos estas ese esa eso lo mas gracias hola contiene dice significa trata informacion articulo pagina ficha conocer puedo hay tambien dar dame detalles favor' );
            $words = array_values( array_filter( $matches[0], static function ( $word ) use ( $stop ) {
                $folded = preg_replace( '/\p{Mn}/u', '', \Normalizer::normalize( $word, \Normalizer::FORM_D ) );
                return mb_strlen( $word ) >= 3 && !in_array( $folded, $stop, true );
            } ) );
            if ( $words ) { $set = $engine->searchText( implode( ' ', array_slice( $words, 0, 8 ) ) ); }
        }
        if ( !$set ) { return []; }
        $items = [];
        foreach ( $set as $row ) {
            $title = $row->getTitle();
            if ( $title && $services->getPermissionManager()->userCan( 'read', $this->getUser(), $title ) ) {
                if ( $withText ) {
                    $source = $this->source( $title );
                    if ( $source ) { $items[] = $source; }
                } else {
                    $items[] = [ 'title' => $title->getPrefixedText(), 'url' => $title->getLocalURL(), 'snippet' => strip_tags( $row->getTextSnippet() ) ];
                }
            }
        }
        return $items;
    }

    public function getAllowedParams() {
        return [
            'op' => [ self::PARAM_TYPE => [ 'status', 'moderate', 'search', 'assist', 'pdf' ], self::PARAM_REQUIRED => true ],
            'document' => [ self::PARAM_TYPE=>'integer', self::PARAM_DFLT=>0, self::PARAM_MIN=>0 ],
            'pdfmode' => [ self::PARAM_TYPE=>[ 'extract', 'summarize' ], self::PARAM_DFLT=>'extract' ],
            'externalok' => [ self::PARAM_TYPE=>'boolean', self::PARAM_DFLT=>false ],
            'task' => [ self::PARAM_TYPE => [ 'answer', 'consult', 'summarize', 'explain', 'rewrite', 'translate', 'moderate' ], self::PARAM_DFLT => 'answer' ],
            'text' => [ self::PARAM_TYPE => 'string', self::PARAM_DFLT => '', self::PARAM_MAX_BYTES => 48000 ],
            'query' => [ self::PARAM_TYPE => 'string', self::PARAM_DFLT => '', self::PARAM_MAX_BYTES => 4000 ],
            'previousquery' => [ self::PARAM_TYPE => 'string', self::PARAM_DFLT => '', self::PARAM_MAX_BYTES => 4000 ],
            'contexttitles' => [ self::PARAM_TYPE => 'string', self::PARAM_DFLT => '', self::PARAM_MAX_BYTES => 4000 ],
            'title' => [ self::PARAM_TYPE => 'string', self::PARAM_DFLT => '', self::PARAM_MAX_BYTES => 1000 ],
            'language' => [ self::PARAM_TYPE => 'string', self::PARAM_DFLT => 'inglés', self::PARAM_MAX_BYTES => 320 ]
        ];
    }

    public function mustBePosted() { return true; }
    public function needsToken() { return 'csrf'; }
    public function isWriteMode() { return false; }
}

