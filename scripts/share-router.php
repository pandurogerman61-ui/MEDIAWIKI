<?php
// Vista externa aislada y anónima. El servidor local normal utiliza router.php.
$origin = getenv( 'GUIAWIKI_PUBLIC_PREVIEW_ORIGIN' ) ?: '';
$host = parse_url( $origin, PHP_URL_HOST );
if ( !preg_match( '~^https://[a-z0-9-]+\.trycloudflare\.com$~D', $origin ) ||
    strtolower( $_SERVER['HTTP_HOST'] ?? '' ) !== $host ) {
    http_response_code( 403 ); echo 'Vista compartida no disponible.'; return true;
}
header( 'X-Robots-Tag: noindex, nofollow, noarchive' );
if ( ( $_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '' ) !== 'https' ) {
    header( 'Location: ' . $origin . ( $_SERVER['REQUEST_URI'] ?? '/' ), true, 302 ); return true;
}
$_SERVER['HTTPS'] = 'on';
$_SERVER['SERVER_PORT'] = '443';
// No trasladar sesiones ni credenciales de la vista pública a la instalación.
$_COOKIE = [];
unset( $_SERVER['HTTP_COOKIE'], $_SERVER['HTTP_AUTHORIZATION'], $_SERVER['REDIRECT_HTTP_AUTHORIZATION'], $_SERVER['PHP_AUTH_USER'], $_SERVER['PHP_AUTH_PW'] );
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = rawurldecode( parse_url( $_SERVER['REQUEST_URI'], PHP_URL_PATH ) ?: '/' );
if ( $method === 'POST' ) {
    $action = $_POST['action'] ?? '';
    $allowed = $path === '/api.php' && in_array( $action, [ 'query', 'parse', 'opensearch', 'guiawiki' ], true );
    if ( $action === 'guiawiki' ) { $allowed = $allowed && in_array( $_POST['op'] ?? '', [ 'status', 'search', 'moderate' ], true ); }
    if ( !$allowed ) {
        http_response_code( 403 ); header( 'Content-Type: application/json; charset=utf-8' );
        echo json_encode( [ 'error'=>[ 'code'=>'readonlyshare', 'info'=>'Esta vista compartida es de sólo lectura. Usa la instalación local para iniciar sesión o publicar.' ] ], JSON_UNESCAPED_UNICODE );
        return true;
    }
} elseif ( !in_array( $method, [ 'GET', 'HEAD' ], true ) ) {
    http_response_code( 405 ); header( 'Allow: GET, HEAD, POST' ); return true;
}
require __DIR__ . '/router.php';
