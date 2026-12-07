<?php
namespace GuiaWiki;

use MediaWiki\MediaWikiServices;

class BackendClient {
    public static function call( string $route, $payload, string $mime = 'application/json', array $headers = [] ): array {
        $services = MediaWikiServices::getInstance();
        $config = $services->getMainConfig();
        $body = is_string( $payload ) ? $payload : json_encode( $payload, JSON_UNESCAPED_UNICODE );
        $request = $services->getHttpRequestFactory()->create( rtrim( $config->get( 'GuiaWikiAIUrl' ), '/' ) . $route,
            [ 'method'=>'POST', 'timeout'=>100, 'connectTimeout'=>3, 'followRedirects'=>false, 'postData'=>$body ], __METHOD__ );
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

