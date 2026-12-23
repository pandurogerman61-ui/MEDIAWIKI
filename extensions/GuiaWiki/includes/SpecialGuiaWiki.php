<?php
namespace GuiaWiki;

class SpecialGuiaWiki extends \SpecialPage {
    public function __construct() { parent::__construct( 'GuiaWiki' ); }

    public function execute( $subPage ) {
        $this->setHeaders();
        if ( !$this->getUser()->isAllowed( 'read' ) ) { throw new \PermissionsError( 'read' ); }
        $section = $subPage ?: 'inicio';
        $titles = [ 'inicio'=>'El conocimiento nos conecta.', 'wiki'=>'Biblioteca Wiki', 'naturaleza'=>'Flora y fauna', 'foros'=>'Foros de discusión',
            'comunidad'=>'Comunidad de guías', 'documentos'=>'Biblioteca documental', 'ayuda'=>'GuíaIA', 'espacio'=>'Mi espacio de trabajo', 'admin'=>'Administración', 'destinos'=>'Rutas y destinos', 'capacitacion'=>'Capacitación' ];
        $out = $this->getOutput(); $out->addModules( 'ext.guiawiki' );
        $out->setPageTitle( $titles[$section] ?? 'GuíaWiki Amazonía' );
        if ( $section === 'admin' && !$this->getUser()->isAllowed( 'guiawiki-admin' ) ) { throw new \PermissionsError( 'guiawiki-admin' ); }
        if ( !isset( $titles[$section] ) ) { $out->addHTML( '<p>Sección no encontrada.</p>' ); return; }
        if ( $section === 'inicio' ) { $out->addBodyClasses( 'gw-home' ); }
        $out->addBodyClasses( 'gw-module-' . $section );
        $out->addHTML( '<div class="gw-app gw-professional"><p class="gw-demo">Demostración académica · Amazonía Expediciones S.A.C. es una empresa ficticia.</p>' .
            ( new PortalRenderer( $this ) )->render( $section ) .
            '<footer class="gw-module-footer">GuíaWiki Amazonía · El conocimiento nos conecta.<span>Contenido académico. Consulta las fuentes oficiales antes de planificar una visita.</span></footer></div>' );
    }
}
