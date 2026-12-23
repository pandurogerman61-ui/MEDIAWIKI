<?php
// Ejecutar dentro del contenedor wiki. Los secretos se toman del entorno.
$root = getenv( 'MW_INSTALL_PATH' ) ?: '/var/www/html';
$project = dirname( __DIR__ );
mysqli_report( MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT );
$db = new mysqli( getenv( 'DB_HOST' ) ?: 'db', getenv( 'DB_USER' ), getenv( 'DB_PASSWORD' ), getenv( 'DB_NAME' ) );
$tables = $db->query( "SHOW TABLES LIKE 'page'" );
if ( $tables->num_rows === 0 ) {
    $conf = "$project/.runtime/install";
    if ( !is_dir( $conf ) ) { mkdir( $conf, 0700, true ); }
    file_put_contents( "$conf/dbpass", getenv( 'DB_PASSWORD' ) );
    file_put_contents( "$conf/adminpass", getenv( 'WIKI_ADMIN_PASSWORD' ) );
    chmod( "$conf/dbpass", 0600 ); chmod( "$conf/adminpass", 0600 );
    // Sólo para una base vacía y en el contenedor de instalación desechable.
    // Se aparta nuestra configuración, sin modificar código de MediaWiki.
    $configured = "$conf/ConfiguredSettings.php";
    if ( file_exists( $configured ) || !rename( "$root/LocalSettings.php", $configured ) ) {
        throw new RuntimeException( 'No se pudo preservar la configuración antes de instalar.' );
    }
    $args = [ PHP_BINARY, "$root/maintenance/run.php", 'install', '--confpath=' . $conf, '--dbserver=' . ( getenv( 'DB_HOST' ) ?: 'db' ), '--dbname=' . getenv( 'DB_NAME' ), '--dbuser=' . getenv( 'DB_USER' ), '--dbpassfile=' . $conf . '/dbpass', '--passfile=' . $conf . '/adminpass', '--server=' . getenv( 'WIKI_SERVER' ), '--scriptpath=', '--lang=es', 'GuíaWiki Amazonía', getenv( 'WIKI_ADMIN' ) ?: 'Administrador' ];
    try {
        $process = proc_open( $args, [ 0 => STDIN, 1 => STDOUT, 2 => STDERR ], $pipes, $root );
        $code = proc_close( $process );
        if ( $code !== 0 ) { throw new RuntimeException( 'Falló el instalador nativo; se recuperará la configuración.' ); }
    } finally {
        $restored = rename( $configured, "$root/LocalSettings.php" );
        unlink( "$conf/dbpass" ); unlink( "$conf/adminpass" );
        if ( is_file( "$conf/LocalSettings.php" ) ) { unlink( "$conf/LocalSettings.php" ); }
        if ( !$restored ) { throw new RuntimeException( 'No se pudo recuperar la configuración de ejecución.' ); }
    }
} else { echo "Instalación existente conservada.\n"; }
foreach ( [ [ 'maintenance/run.php', 'update', '--quick' ], [ "$project/scripts/seed.php" ], [ 'maintenance/run.php', 'importImages', "$project/data/documentos", '--user=' . ( getenv( 'WIKI_ADMIN' ) ?: 'Administrador' ), '--comment=Documento académico de demostración.' ], [ 'maintenance/run.php', 'importImages', "$project/data/field-images", '--user=' . ( getenv( 'WIKI_ADMIN' ) ?: 'Administrador' ), '--comment-ext=txt', '--extensions=jpg' ], [ 'maintenance/run.php', 'importImages', "$project/data/community-images", '--user=' . ( getenv( 'WIKI_ADMIN' ) ?: 'Administrador' ), '--comment-ext=txt', '--extensions=jpg' ], [ "$project/scripts/seed-community.php" ], [ 'maintenance/run.php', 'runJobs', '--maxjobs=1000' ], [ 'maintenance/run.php', 'initSiteStats', '--update' ] ] as $command ) {
    $process = proc_open( array_merge( [ PHP_BINARY ], $command ), [ 0 => STDIN, 1 => STDOUT, 2 => STDERR ], $pipes, $root );
    $code = proc_close( $process );
    if ( $code !== 0 ) { exit( $code ); }
}

