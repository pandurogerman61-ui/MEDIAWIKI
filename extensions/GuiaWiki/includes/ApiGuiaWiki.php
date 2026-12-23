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
            $health = BackendClient::health();
            $available = is_array( $health ) && !empty( $health['ok'] );
            $result = [
                'available'=>$available,
                'generationReady'=>$available && !empty( $health['ready'] ),
                'local'=>$available && ( $health['provider'] ?? '' ) === 'ollama',
                'canGenerate'=>$user->isRegistered() && $user->isAllowed( 'guiaia' ) && !$user->getBlock()
            ];
            if ( $user->isAllowed( 'guiawiki-admin' ) ) {
                $result['services'] = [ 'backend'=>$available, 'model'=>$result['generationReady'],
                    'scanner'=>!empty( $health['scanner'] ), 'checkedAt'=>$health['checkedAt'] ];
            }
        } elseif ( $op === 'moderate' ) {
            $result = Moderation::check( $params['text'] );
        } elseif ( $op === 'search' ) {
            $query = trim( $params['query'] );
            $result = ( new KnowledgeService( $this->getContext() ) )->search( $query, $params['searchmode'] !== 'traditional', $params['scope'] );
            $result['items'] = array_map( static fn( $item )=>array_diff_key( $item, [ 'text'=>true ] ), $result['items'] );
        } elseif ( $op === 'suggest' ) {
            $knowledge = new KnowledgeService( $this->getContext() );
            $published = $params['text'] === '' ? $knowledge->source( \Title::newFromText( $params['title'] ) ) : null;
            $result = $knowledge->suggestions( $params['title'], $params['text'] !== '' ? $params['text'] : ( $published['text'] ?? '' ) );
            $result['items'] = array_map( static fn( $item )=>array_diff_key( $item, [ 'text'=>true ] ), $result['items'] );
        } elseif ( $op === 'insights' ) {
            if ( !$user->isAllowed( 'guiawiki-admin' ) ) { $this->dieWithError( [ 'apierror-permissiondenied', 'guiawiki-admin' ], 'permissiondenied' ); }
            $result = ( new WikiRepository( $user ) )->insights();
            try { $result['ai'] = BackendClient::call( '/metrics', [], 'application/json', [], 0.6 ); }
            catch ( \RuntimeException $e ) { $result['ai'] = null; }
        } elseif ( $op === 'pdf' ) {
            if ( !$user->isRegistered() || !$user->isAllowed( 'guiaia' ) || $user->getBlock() ) { $this->dieWithError( [ 'apierror-permissiondenied', 'guiaia' ], 'permissiondenied' ); }
            try {
                if ( $params['document'] > 0 ) {
                    $row = PrivateDocuments::get( $params['document'], $user );
                    if ( $row->gd_mime !== 'application/pdf' ) { throw new \RuntimeException( 'Este documento no es un PDF.' ); }
                    if ( $params['pdfmode'] !== 'extract' && !$params['externalok'] ) { throw new \RuntimeException( 'Confirma expresamente el procesamiento del texto privado con el modelo de IA.' ); }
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
                $result = BackendClient::call( '/pdf/' . $params['pdfmode'], file_get_contents( $path ), 'application/pdf', [ 'X-GuiaWiki-User'=>(string)$user->getId(), 'X-Document-Title'=>rawurlencode( $name ), 'X-Document-Question'=>rawurlencode( mb_substr( $params['query'], 0, 1000 ) ) ] );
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
            if ( in_array( $task, [ 'summarize', 'explain', 'quiz', 'synthesize' ], true ) || ( $task === 'translate' && trim( $params['text'] ) === '' ) ) {
                $selectedTitle = \Title::newFromText( $params['title'] );
                if ( $task === 'synthesize' && ( !$selectedTitle || $selectedTitle->getNamespace() !== NS_TALK ) ) { $this->dieWithError( 'apierror-badparameter', 'invalid-discussion' ); }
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
                foreach ( $sources as &$source ) {
                    $text = preg_replace( '/\{\{[^{}]*\}\}/u', ' ', $source['text'] );
                    $text = preg_replace( '/<!--.*?-->|<ref\b[^>]*>.*?<\/ref\s*>|<ref\b[^>]*\/\s*>|<references\b[^>]*\/\s*>/isu', ' ', $text );
                    $text = preg_replace( '/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/u', '$1', $text );
                    $text = preg_replace( '/\[https?:\/\/[^\s\]]+\s+([^\]]+)\]/u', '$1', $text );
                    $source['text'] = trim( html_entity_decode( strip_tags( preg_replace( "/'{2,}|={2,}/u", '', $text ) ), ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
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
            $result['sources'] = array_map( static fn( $s ) => array_diff_key( $s, [ 'text'=>true, 'score'=>true ] ), $sources );
            $result['context_truncated'] = (bool)array_filter( $sources, static fn( $source )=>!empty( $source['truncated'] ) );
            if ( $task === 'synthesize' ) { $result['contributors'] = ( new WikiRepository( $user ) )->contributors( $selectedTitle ); }
        } else {
            $this->dieWithError( 'apierror-badparameter', 'badoperation' );
        }
        $this->getResult()->addValue( null, 'guiawiki', $result );
    }

    private function source( $title ): ?array {
        return ( new KnowledgeService( $this->getContext() ) )->source( $title );
    }

    private function search( string $query, bool $withText ): array {
        $found = ( new KnowledgeService( $this->getContext() ) )->search( $query, true );
        // Una alternativa ortográfica no confirma qué quiso preguntar la persona.
        if ( $withText && !empty( $found['corrections'] ) ) { return []; }
        return $withText ? array_slice( $found['items'], 0, 4 ) : array_map( static fn( $item )=>array_diff_key( $item, [ 'text'=>true ] ), $found['items'] );
    }

    public function getAllowedParams() {
        return [
            'op' => [ self::PARAM_TYPE => [ 'status', 'moderate', 'search', 'suggest', 'insights', 'assist', 'pdf' ], self::PARAM_REQUIRED => true ],
            'searchmode' => [ self::PARAM_TYPE=>[ 'traditional', 'assisted' ], self::PARAM_DFLT=>'assisted' ],
            'scope' => [ self::PARAM_TYPE=>[ 'all', 'articles', 'forums', 'documents' ], self::PARAM_DFLT=>'all' ],
            'document' => [ self::PARAM_TYPE=>'integer', self::PARAM_DFLT=>0, self::PARAM_MIN=>0 ],
            'pdfmode' => [ self::PARAM_TYPE=>[ 'extract', 'summarize', 'ask' ], self::PARAM_DFLT=>'extract' ],
            'externalok' => [ self::PARAM_TYPE=>'boolean', self::PARAM_DFLT=>false ],
            'task' => [ self::PARAM_TYPE => [ 'answer', 'consult', 'summarize', 'explain', 'rewrite', 'translate', 'moderate', 'organize', 'quiz', 'synthesize' ], self::PARAM_DFLT => 'answer' ],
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

