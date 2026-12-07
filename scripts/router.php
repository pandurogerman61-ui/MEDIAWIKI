<?php
// Router exclusivo del servidor de desarrollo. Apache se utiliza en Docker y producción.
$path = rawurldecode( parse_url( $_SERVER['REQUEST_URI'], PHP_URL_PATH ) ?: '/' );
header( 'X-Content-Type-Options: nosniff' );
header( 'Referrer-Policy: same-origin' );
if ( $path === '/' ) {
    header( 'Location: /index.php?title=Especial:GuiaWiki' );
    return true;
}
$root = realpath( $_SERVER['DOCUMENT_ROOT'] );
$file = realpath( $root . $path );
if ( str_starts_with( $path, '/images/' ) && getenv( 'WIKI_UPLOAD_DIR' ) ) {
    $uploadRoot = realpath( getenv( 'WIKI_UPLOAD_DIR' ) );
    $mapped = $uploadRoot ? realpath( $uploadRoot . substr( $path, 7 ) ) : false;
    if ( $mapped && str_starts_with( $mapped, $uploadRoot . DIRECTORY_SEPARATOR ) ) { $root = $uploadRoot; $file = $mapped; }
}
if ( !$file || !str_starts_with( $file, $root . DIRECTORY_SEPARATOR ) || preg_match( '~/(?:\.|maintenance/|vendor/|includes/|cache/|mw-config/)~i', $path ) ) {
    http_response_code( 404 ); echo 'Recurso no encontrado.'; return true;
}
if ( pathinfo( $file, PATHINFO_EXTENSION ) === 'php' ) {
    if ( !in_array( $path, [ '/index.php', '/api.php', '/load.php', '/rest.php', '/opensearch_desc.php', '/img_auth.php' ], true ) ) {
        http_response_code( 404 ); echo 'Recurso no encontrado.'; return true;
    }
    require $file;
    return true;
}
if ( !preg_match( '/\.(?:css|js|json|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|pdf)$/i', $path ) ) {
    http_response_code( 404 ); echo 'Recurso no encontrado.'; return true;
}
$mime = [ 'css'=>'text/css', 'js'=>'application/javascript', 'json'=>'application/json', 'svg'=>'image/svg+xml', 'png'=>'image/png', 'jpg'=>'image/jpeg', 'jpeg'=>'image/jpeg', 'gif'=>'image/gif', 'webp'=>'image/webp', 'ico'=>'image/x-icon', 'pdf'=>'application/pdf', 'woff'=>'font/woff', 'woff2'=>'font/woff2', 'ttf'=>'font/ttf' ];
header( 'Content-Type: ' . ( $mime[strtolower( pathinfo( $file, PATHINFO_EXTENSION ) )] ?? 'application/octet-stream' ) );
header( 'Content-Length: ' . filesize( $file ) );
readfile( $file );
return true;

