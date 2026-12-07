<?php
mysqli_report( MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT );
$rootPassword = getenv( 'DB_ROOT_PASSWORD' );
try {
    $db = new mysqli( '127.0.0.1', 'root', $rootPassword, '', 3307 );
} catch ( mysqli_sql_exception $e ) {
    $db = new mysqli( '127.0.0.1', 'root', '', '', 3307 );
}
if ( ( $argv[1] ?? '' ) === 'shutdown' ) { $db->query( 'SHUTDOWN' ); exit; }
$name = getenv( 'DB_NAME' );
$user = getenv( 'DB_USER' );
if ( !preg_match( '/^[a-zA-Z0-9_]+$/D', $name ) || !preg_match( '/^[a-zA-Z0-9_]+$/D', $user ) ) { throw new RuntimeException( 'Nombre de base de datos no válido.' ); }
$password = $db->real_escape_string( getenv( 'DB_PASSWORD' ) );
$rootPassword = $db->real_escape_string( $rootPassword );
$db->query( "CREATE DATABASE IF NOT EXISTS `$name` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci" );
$db->query( "CREATE USER IF NOT EXISTS '$user'@'localhost' IDENTIFIED BY '$password'" );
$db->query( "GRANT ALL PRIVILEGES ON `$name`.* TO '$user'@'localhost'" );
$db->query( "ALTER USER 'root'@'localhost' IDENTIFIED BY '$rootPassword'" );
echo "Base MariaDB local preparada; no se modificaron otras instancias.\n";

