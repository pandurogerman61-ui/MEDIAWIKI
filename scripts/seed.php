<?php
// Semilla idempotente: nunca sobrescribe páginas o contraseñas existentes.
$wikiPath = getenv( 'MW_INSTALL_PATH' ) ?: dirname( __DIR__ ) . '/.runtime/mediawiki-1.43.13';
require_once "$wikiPath/maintenance/Maintenance.php";

class GuiaWikiSeed extends Maintenance {
    public function __construct() { parent::__construct(); $this->addDescription( 'Datos académicos de GuíaWiki Amazonía sin sobrescribir contenidos existentes.' ); }

    public function execute() {
        $services = $this->getServiceContainer();
        $admin = $services->getUserFactory()->newFromName( getenv( 'WIKI_ADMIN' ) ?: 'Administrador' );
        if ( !$admin || !$admin->isRegistered() ) { $this->fatalError( 'No existe la cuenta administradora configurada.' ); }
        $root = dirname( __DIR__ );
        $data = json_decode( file_get_contents( "$root/data/demo.json" ), true, 512, JSON_THROW_ON_ERROR );
        foreach ( [ 'documented-content.json', 'catalogue-content.json', 'field-content.json' ] as $pack ) {
            if ( !is_file( "$root/data/$pack" ) ) { continue; }
            $documented = json_decode( file_get_contents( "$root/data/$pack" ), true, 512, JSON_THROW_ON_ERROR );
            foreach ( $documented['pages'] as $entry ) { $entry['bibliographic'] = true; $data['pages'][] = $entry; }
        }
        $credentialsFile = "$root/.runtime/demo-credentials.json";
        $credentials = is_file( $credentialsFile ) ? json_decode( file_get_contents( $credentialsFile ), true ) : [];
        $authors = [ $admin ];
        foreach ( $data['users'] as $profile ) {
            $user = $services->getUserFactory()->newFromName( $profile['name'] );
            if ( !$user ) { $this->fatalError( 'Nombre de usuario no válido en la semilla.' ); }
            if ( !$user->isRegistered() ) {
                $status = $services->getAuthManager()->autoCreateUser( $user, \MediaWiki\Auth\AuthManager::AUTOCREATE_SOURCE_MAINT, false );
                if ( !$status->isGood() ) { $this->fatalError( 'No se pudo crear un usuario de demostración.' ); }
                $password = 'Gw!' . bin2hex( random_bytes( 20 ) );
                $status = $user->changeAuthenticationData( [ 'username'=>$user->getName(), 'password'=>$password, 'retype'=>$password ] );
                if ( !$status->isGood() ) { $this->fatalError( 'No se pudo configurar la contraseña de demostración.' ); }
                $services->getUserGroupManager()->addUserToMultipleGroups( $user, [ $profile['group'] ] );
                $credentials[$profile['name']] = $password;
            }
            $authors[] = $user;
        }
        if ( is_dir( "$root/.runtime" ) ) {
            file_put_contents( $credentialsFile, json_encode( $credentials, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE ) );
        }
        $created = 0; $skipped = 0;
        foreach ( $data['pages'] as $index => $entry ) {
            $title = $services->getTitleFactory()->newFromText( $entry['title'] );
            if ( !$title ) { $this->fatalError( 'Título no válido en la semilla.' ); }
            if ( $title->exists() ) { $skipped++; continue; }
            $page = $services->getWikiPageFactory()->newFromTitle( $title );
            $author = !empty( $entry['bibliographic'] ) ? $admin : $authors[$index % count( $authors )];
            $updater = $page->newPageUpdater( $author );
            $updater->setContent( \MediaWiki\Revision\SlotRecord::MAIN, new \WikitextContent( $entry['text'] ) );
            $updater->saveRevision( \MediaWiki\CommentStore\CommentStoreComment::newUnsavedComment( 'Contenido académico inicial; empresa y usuarios ficticios.' ), EDIT_NEW );
            if ( !$updater->getStatus()->isOK() ) { $this->fatalError( 'No se pudo publicar: ' . $entry['title'] ); }
            $created++;
        }
        \DeferredUpdates::doUpdates();
        $this->output( "Semilla: $created páginas creadas; $skipped ya existentes, conservadas.\n" );
    }
}

$maintClass = GuiaWikiSeed::class;
require_once RUN_MAINTENANCE_IF_MAIN;

