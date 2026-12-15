<?php
namespace GuiaWiki;

use MediaWiki\MediaWikiServices;

class BackendClient {
    /** Sólo disponibilidad medida, durante cinco segundos; nunca contenido ni permisos de usuarios. */
    public static function health(): array {
        $services = MediaWikiServices::getInstance();
        $url = rtrim( $services->getMainConfig()->get( 'GuiaWikiAIUrl' ), '/' ) . '/health';
        $cache = $services->getMainWANObjectCache();
        return $cache->getWithSetCallback( $cache->makeKey( 'guiawiki-health', 'v1', hash( 'sha256', $url ) ), 5,
            static function () use ( $services, $url ): array {
                $request = $services->getHttpRequestFactory()->create( $url,
                    [ 'method'=>'GET', 'timeout'=>0.6, 'connectTimeout'=>0.2, 'followRedirects'=>false ], __METHOD__ );
                $status = $request->execute();
                $health = $status->isOK() ? json_decode( $request->getContent(), true ) : null;
                return [ 'ok'=>is_array( $health ) && !empty( $health['ok'] ), 'ready'=>is_array( $health ) && !empty( $health['ready'] ),
                    'provider'=>is_array( $health ) ? ( $health['provider'] ?? '' ) : '',
                    'scanner'=>is_array( $health ) && !empty( $health['antivirus']['available'] ), 'checkedAt'=>time() ];
            } );
    }

    public static function call( string $route, $payload, string $mime = 'application/json', array $headers = [], float $timeout = 100 ): array {
        $services = MediaWikiServices::getInstance();
        $config = $services->getMainConfig();
        $body = is_string( $payload ) ? $payload : json_encode( $payload, JSON_UNESCAPED_UNICODE );
        $request = $services->getHttpRequestFactory()->create( rtrim( $config->get( 'GuiaWikiAIUrl' ), '/' ) . $route,
            [ 'method'=>'POST', 'timeout'=>$timeout, 'connectTimeout'=>min( 3, $timeout ), 'followRedirects'=>false, 'postData'=>$body ], __METHOD__ );
        $request->setHeader( 'Content-Type', $mime );
        $request->setHeader( 'Authorization', 'Bearer ' . $config->get( 'GuiaWikiAIToken' ) );
        foreach ( $headers as $name => $value ) { $request->setHeader( $name, $value ); }
        $status = $request->execute();
        $result = json_decode( $request->getContent(), true );
        if ( !$status->isOK() || !is_array( $result ) || isset( $result['error'] ) ) {
            throw new \RuntimeException( is_array( $result ) ? ( $result['message'] ?? 'El servicio no está disponible.' ) : 'El servicio no está disponible. No se completó la operación.' );
        }
        return $result;
    }

    public static function scan( string $path ): void {
        if ( !is_file( $path ) || filesize( $path ) > 10 * 1024 * 1024 || filesize( $path ) < 1 ) {
            throw new \RuntimeException( 'El archivo está vacío o supera los 10 MB.' );
        }
        $result = self::call( '/scan', file_get_contents( $path ), 'application/octet-stream' );
        if ( empty( $result['clean'] ) ) { throw new \RuntimeException( 'El antivirus no autorizó este archivo.' ); }
    }
}

