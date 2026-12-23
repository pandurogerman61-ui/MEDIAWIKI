<?php
// Lectura nativa; los cambios de permisos sólo viven en este proceso CLI.
require_once ( getenv( 'MW_INSTALL_PATH' ) ?: dirname( __DIR__ ) . '/.runtime/mediawiki-1.43.13' ) . '/maintenance/Maintenance.php';
class FieldGuidePermissions extends Maintenance {
    public function execute() {
        $services = $this->getServiceContainer();
        $context = new \MediaWiki\Context\RequestContext();
        $context->setUser( $services->getUserFactory()->newAnonymous() );
        $denied = [];
        $services->getHookContainer()->register( 'getUserPermissionsErrors', static function ( $title, $user, $action, &$result ) use ( &$denied ) {
            if ( $action === 'read' && in_array( $title->getPrefixedText(), $denied, true ) ) { $result = [ 'badaccess-group0' ]; return false; }
            return true;
        } );
        $check = static function ( $condition, $message ) { if ( !$condition ) { throw new RuntimeException( $message ); } };
        $guide = new \GuiaWiki\FieldGuide();
        $title = \Title::newFromText( 'Anhinga anhinga — pato aguja' );
        $knowledge = new \GuiaWiki\KnowledgeService( $context );
        $source = $knowledge->source( $title );
        $check( !empty( $source['reference']['image'] ), 'Falta foto nativa verificada' );
        $check( in_array( $title->getPrefixedText(), $guide->matches( '¿Qué es el PÁJARO AGUJA?' ), true ), 'No coincide el nombre común' );
        $check( !$guide->matches( 'aguja de coser' ), 'Coincidencia ambigua sin contexto' );
        $check( !$guide->matches( 'jaguaresinexistentes' ), 'Coincidencia parcial indebida' );
        $check( $guide->card( $title, $source['text'] . '\nCambio de revisión', $context ) === null, 'Ficha obsoleta expuesta' );
        $file = $services->getRepoGroup()->findFile( \Title::newFromText( 'Archivo:Referencia-Anhinga-anhinga.jpg' ) );
        $check( $file && $file->isLocal(), 'La imagen no reside en MediaWiki' );
        $registry = new ReflectionProperty( \GuiaWiki\FieldGuide::class, 'data' );
        $original = $registry->getValue( $guide ); $changed = $original;
        foreach ( $changed['entries'] as &$entry ) { if ( $entry['title'] === $title->getPrefixedText() ) { $entry['image']['sha1'] = str_repeat( '0', 40 ); } } unset( $entry );
        $registry->setValue( $guide, $changed );
        $check( empty( $guide->card( $title, $source['text'], $context )['image'] ), 'Foto con huella distinta expuesta' );
        $registry->setValue( $guide, $original );
        foreach ( [ 'http://www.gbif.org/', 'https://www.gbif.org.ejemplo.invalid/', 'https://www.gbif.org@ejemplo.invalid/', 'javascript:alert(1)', 'https://www.gbif.org:444/' ] as $bad ) { $check( !\GuiaWiki\FieldGuide::external( $bad ), 'URL externa no permitida' ); }
        $denied = [ $file->getTitle()->getPrefixedText() ];
        $filtered = $knowledge->source( $title );
        $check( $filtered && empty( $filtered['reference']['image'] ), 'Archivo sin permiso de lectura expuesto' );
        $denied = [ $title->getPrefixedText() ];
        $check( $knowledge->source( $title ) === null, 'Artículo sin permiso de lectura expuesto' );
        $items = $knowledge->search( 'ave aguja' )['items'];
        $check( !in_array( $title->getPrefixedText(), array_column( $items, 'title' ), true ), 'El alias elude la lectura' );
        $this->output( json_encode( [ 'passed'=>true, 'writes'=>false, 'checks'=>[ 'foto nativa vigente', 'alias con acentos y límites', 'ambigüedad sin coincidencia forzada', 'invalida ficha si cambia revisión', 'omite foto si cambia su huella', 'lista HTTPS de fuentes', 'omite archivo no autorizado', 'omite artículo no autorizado incluso mediante alias' ] ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT ) . "\n" );
    }
}
$maintClass = FieldGuidePermissions::class;
require_once RUN_MAINTENANCE_IF_MAIN;
