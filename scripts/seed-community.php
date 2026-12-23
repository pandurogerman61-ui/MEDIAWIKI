<?php
// Instalación idempotente: sólo crea casos nuevos o amplía textos iniciales idénticos a la semilla.
$wikiPath = getenv( 'MW_INSTALL_PATH' ) ?: dirname( __DIR__ ) . '/.runtime/mediawiki-1.43.13';
require_once "$wikiPath/maintenance/Maintenance.php";
class SeedCommunity extends Maintenance {
    public function execute() {
        $services = $this->getServiceContainer();
        $pack = json_decode( file_get_contents( dirname( __DIR__ ) . '/data/community-demo.json' ), true, 512, JSON_THROW_ON_ERROR );
        $professional = dirname( __DIR__ ) . '/data/professional-profiles.json';
        if ( is_file( $professional ) ) { $extra = json_decode( file_get_contents( $professional ), true, 512, JSON_THROW_ON_ERROR ); $pack['entries'] = array_merge( $pack['entries'], $extra['entries'] ); }
        $writes = 0; $preserved = 0;
        foreach ( $pack['entries'] as $entry ) {
            $title = $services->getTitleFactory()->newFromText( $entry['title'] );
            if ( !$title ) { $this->fatalError( 'Título de práctica no válido.' ); }
            $revision = $services->getRevisionLookup()->getRevisionByTitle( $title );
            $content = $revision ? $revision->getContent( \MediaWiki\Revision\SlotRecord::MAIN ) : null;
            if ( $revision && !( $content instanceof \TextContent ) ) { $preserved++; continue; }
            $current = $content ? $content->serialize() : '';
            if ( str_contains( $current, '<!-- gw-community:' . $entry['key'] . ':final -->' ) || ( $revision && ( !$entry['base_sha256'] || !hash_equals( $entry['base_sha256'], hash( 'sha256', rtrim( $current ) ) ) ) ) ) { $preserved++; continue; }
            foreach ( $entry['stages'] as $stage ) {
                $name = $stage['author'] === '@admin' ? ( getenv( 'WIKI_ADMIN' ) ?: 'Administrador' ) : $stage['author'];
                $author = $services->getUserFactory()->newFromName( $name );
                if ( !$author || !$author->isRegistered() || !$services->getPermissionManager()->userCan( 'edit', $author, $title ) || ( !$revision && !$services->getPermissionManager()->userCan( 'create', $author, $title ) ) ) { $this->fatalError( 'Falta cuenta o permiso nativo para publicar el caso: ' . $entry['title'] ); }
                $text = ( $stage['text'] ?? $current ) . ( $stage['append'] ?? '' );
                if ( \GuiaWiki\Moderation::check( $text )['blocked'] ) { $this->fatalError( 'Contenido rechazado por moderación.' ); }
                $content = $services->getContentTransformer()->preSaveTransform( new \WikitextContent( $text ), $title, $author, \MediaWiki\Parser\ParserOptions::newFromUser( $author ) );
                $page = $services->getWikiPageFactory()->newFromTitle( $title );
                $updater = $page->newPageUpdater( $author );
                $updater->setContent( \MediaWiki\Revision\SlotRecord::MAIN, $content );
                $updater->saveRevision( \MediaWiki\CommentStore\CommentStoreComment::newUnsavedComment( 'Caso de práctica ficticio; aportación de la comunidad.' ), $revision ? EDIT_UPDATE : EDIT_NEW );
                if ( !$updater->getStatus()->isOK() ) { $this->fatalError( 'No se pudo publicar el caso de práctica.' ); }
                $revision = $updater->getNewRevision(); $current = $content->serialize(); $writes++;
                \DeferredUpdates::doUpdates();
            }
        }
        $this->output( json_encode( [ 'writes'=>$writes, 'preserved'=>$preserved ], JSON_UNESCAPED_UNICODE ) . "\n" );
    }
}
$maintClass = SeedCommunity::class;
require_once RUN_MAINTENANCE_IF_MAIN;
