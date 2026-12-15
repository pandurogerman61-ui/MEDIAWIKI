<?php
/** Caché HTTP local exclusiva de paquetes públicos de ResourceLoader. No almacena páginas ni API. */
function guiaWikiResourceCache( string $path ): void {
    $directory = getenv( 'GUIAWIKI_HTTP_CACHE_DIR' );
    if ( $path !== '/load.php' || !$directory || !is_dir( $directory ) || !in_array( $_SERVER['REQUEST_METHOD'], [ 'GET', 'HEAD' ], true ) ) { return; }
    parse_str( $_SERVER['QUERY_STRING'] ?? '', $query );
    $allowed = [ 'lang', 'modules', 'only', 'skin', 'version', 'debug', 'printable', 'image', 'variant', 'format' ];
    if ( array_diff( array_keys( $query ), $allowed ) || !isset( $query['modules'] ) || !is_string( $query['modules'] ) ||
        preg_match( '/(?:^|[|,])user(?:[.|,]|$)/', $query['modules'] ) ||
        !in_array( $query['debug'] ?? 'false', [ 'false', '0' ], true ) || isset( $_SERVER['HTTP_AUTHORIZATION'] ) ) { return; }
    $revision = @file_get_contents( $directory . '/revision.txt' );
    if ( !$revision || !preg_match( '/^[a-f0-9]{64}$/D', $revision ) ) { return; }
    $file = $directory . '/' . hash( 'sha256', $revision . "\n" . ( $_SERVER['HTTP_HOST'] ?? '' ) . "\n" . ( $_SERVER['QUERY_STRING'] ?? '' ) ) . '.json';
    $entry = is_file( $file ) && filesize( $file ) <= 4 * 1024 * 1024 ? json_decode( @file_get_contents( $file ), true ) : null;
    if ( !is_array( $entry ) || !isset( $entry['headers'], $entry['body'], $entry['stored'], $entry['ttl'] ) ||
        !is_array( $entry['headers'] ) || !is_string( $entry['body'] ) || !is_int( $entry['stored'] ) || !is_int( $entry['ttl'] ) ||
        base64_decode( $entry['body'], true ) === false ) { $entry = null; }
    $originalTag = $_SERVER['HTTP_IF_NONE_MATCH'] ?? '';
    $matches = static function ( string $tag ) use ( $originalTag ): bool {
        return $originalTag === '*' || in_array( $tag, array_map( 'trim', explode( ',', $originalTag ) ), true );
    };
    $send = static function ( array $data, string $state ) use ( $matches ): string {
        $notModified = isset( $data['headers']['etag'] ) && $matches( $data['headers']['etag'] );
        header( $notModified ? 'HTTP/1.1 304 Not Modified' : 'HTTP/1.1 200 OK', true, $notModified ? 304 : 200 );
        foreach ( $data['headers'] as $name => $value ) { header( $name . ': ' . $value ); }
        header( 'Age: ' . max( 0, time() - $data['stored'] ) );
        header( 'X-GuiaWiki-Resource-Cache: ' . $state );
        header_remove( 'Content-Length' );
        if ( $notModified || $_SERVER['REQUEST_METHOD'] === 'HEAD' ) { return ''; }
        $body = base64_decode( $data['body'], true );
        if ( $body === false ) { http_response_code( 500 ); return 'No se pudo leer el recurso.'; }
        if ( preg_match( '/(?:^|,)\s*gzip\b(?!\s*;\s*q=0(?:[.,]|$))/', $_SERVER['HTTP_ACCEPT_ENCODING'] ?? '' ) ) {
            $body = gzencode( $body, 3 ); header( 'Content-Encoding: gzip' );
        }
        header( 'Content-Length: ' . strlen( $body ) );
        return $body;
    };
    if ( $entry && time() < $entry['stored'] + $entry['ttl'] ) { echo $send( $entry, 'HIT' ); exit; }
    if ( $_SERVER['REQUEST_METHOD'] === 'HEAD' ) { return; }
    $replacement = null;
    $readHeaders = static function (): array {
        $headers = [];
        foreach ( headers_list() as $line ) {
            $parts = explode( ':', $line, 2 ); if ( count( $parts ) === 2 ) { $headers[strtolower( trim( $parts[0] ) )] = trim( $parts[1] ); }
        }
        return $headers;
    };
    $publicHeaders = static function ( array $headers ): bool {
        $control = $headers['cache-control'] ?? '';
        return !isset( $headers['set-cookie'] ) && preg_match( '/\bpublic\b/i', $control ) && !preg_match( '/\b(?:private|no-store|no-cache)\b/i', $control ) &&
            preg_match( '/(?:^|,)\s*max-age=(\d+)/i', $control, $age ) && (int)$age[1] > 0 &&
            ( !isset( $headers['vary'] ) || !array_diff( array_map( 'strtolower', array_map( 'trim', explode( ',', $headers['vary'] ) ) ), [ 'accept-encoding' ] ) );
    };
    $store = static function ( array $headers, string $body ) use ( $file ): array {
        preg_match( '/(?:^|,)\s*max-age=(\d+)/i', $headers['cache-control'], $age );
        $headers = array_intersect_key( $headers, array_flip( [ 'content-type', 'cache-control', 'etag', 'last-modified', 'vary', 'x-content-type-options' ] ) );
        $headers['vary'] = 'Accept-Encoding';
        $data = [ 'headers'=>$headers, 'body'=>$body, 'stored'=>time(), 'ttl'=>min( 86400, (int)$age[1] ) ];
        $directory = dirname( $file );
        $files = array_filter( glob( $directory . '/*.json' ) ?: [], static fn( $path )=>preg_match( '/^[a-f0-9]{64}\.json$/D', basename( $path ) ) );
        if ( count( $files ) >= 128 && !is_file( $file ) ) {
            usort( $files, static fn( $a, $b )=>filemtime( $a ) <=> filemtime( $b ) );
            // Sólo archivos de caché reconocidos dentro del directorio resuelto; nunca datos de la wiki.
            foreach ( array_slice( $files, 0, 8 ) as $old ) {
                $resolved = realpath( $old );
                if ( $resolved && dirname( $resolved ) === realpath( $directory ) ) { @unlink( $resolved ); }
            }
        }
        $temporary = $file . '.' . bin2hex( random_bytes( 4 ) ) . '.tmp';
        if ( @file_put_contents( $temporary, json_encode( $data ), LOCK_EX ) !== false && !@rename( $temporary, $file ) ) { @unlink( $temporary ); }
        return $data;
    };
    // Se conecta desde el hook de ResourceLoader después de que MediaWiki registre su protección de cabeceras.
    $GLOBALS['guiaWikiResourceCacheHeaders'] = static function () use ( $entry, $readHeaders, $publicHeaders, $store, $send, &$replacement ): void {
        $headers = $readHeaders();
        if ( !$publicHeaders( $headers ) ) {
            if ( http_response_code() === 304 && $entry ) {
                header( 'HTTP/1.1 503 Service Unavailable', true, 503 ); header( 'Cache-Control: no-store' ); header( 'Content-Type: text/plain; charset=utf-8' );
                $replacement = 'No se pudo validar el recurso público.'; header( 'Content-Length: ' . strlen( $replacement ) );
            }
            return;
        }
        if ( http_response_code() === 304 && $entry ) {
            $data = $store( array_replace( $entry['headers'], $headers ), $entry['body'] );
            $replacement = $send( $data, 'REVALIDATED' );
        } else { header( 'X-GuiaWiki-Resource-Cache: MISS' ); }
    };
    // Al expirar, MediaWiki vuelve a validar su ETag antes de reutilizar el cuerpo público.
    if ( $entry && isset( $entry['headers']['etag'] ) ) {
        $_SERVER['HTTP_IF_NONE_MATCH'] = $entry['headers']['etag'];
        $GLOBALS['guiaWikiResourceCacheEtag'] = $entry['headers']['etag'];
    }
    ob_start( static function ( string $body, int $phase ) use ( $readHeaders, $publicHeaders, $store, &$replacement ): string {
        if ( !( $phase & PHP_OUTPUT_HANDLER_FINAL ) ) { return $body; }
        if ( $replacement !== null ) { return $replacement; }
        $headers = $readHeaders();
        if ( http_response_code() === 200 && $publicHeaders( $headers ) && !isset( $headers['content-encoding'] ) && strlen( $body ) <= 2 * 1024 * 1024 &&
            isset( $headers['content-type'] ) && preg_match( '~^(?:text/css|(?:text|application)/javascript|image/)~i', $headers['content-type'] ) ) {
            $store( $headers, base64_encode( $body ) );
        }
        return $body;
    }, 0, PHP_OUTPUT_HANDLER_CLEANABLE );
}
