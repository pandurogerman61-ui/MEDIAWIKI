<?php
namespace GuiaWiki;

class SpecialPrivateDocuments extends \SpecialPage {
    public function __construct() { parent::__construct( 'DocumentosPrivados' ); }

    public function execute( $subPage ) {
        $out = $this->getOutput();
        $out->enableClientCache( false );
        $out->setCdnMaxage( 0 );
        $request = $this->getRequest();
        $response = $request->response();
        $response->header( 'Cache-Control: private, no-store, max-age=0' );
        $response->header( 'X-Robots-Tag: noindex, nofollow' );
        $user = $this->getUser();
        if ( !$user->isRegistered() || !$user->isAllowed( 'read' ) || $user->getBlock() ) {
            $response->statusHeader( 403 );
            $out->setPageTitle( 'Documentos privados' );
            $out->addHTML( '<p>Inicia sesión con una cuenta autorizada para consultar este espacio.</p>' );
            return;
        }
        if ( preg_match( '~^descargar/([1-9][0-9]*)$~D', (string)$subPage, $matches ) ) {
            try {
                $row = PrivateDocuments::get( (int)$matches[1], $user );
                $file = PrivateDocuments::path( $row );
                $out->disable();
                $response->header( 'Content-Type: ' . $row->gd_mime );
                $response->header( 'Content-Disposition: attachment; filename="documento-' . (int)$row->gd_id . '"; filename*=UTF-8\'\'' . rawurlencode( $row->gd_name ) );
                $response->header( 'Content-Length: ' . filesize( $file ) );
                $response->header( 'X-Content-Type-Options: nosniff' );
                $response->header( 'Content-Security-Policy: sandbox' );
                readfile( $file );
                return;
            } catch ( \RuntimeException $e ) {
                $response->statusHeader( 404 );
                $out->addHTML( '<p>Documento no disponible.</p>' );
                return;
            }
        }
        $this->setHeaders();
        $out->setPageTitle( 'Documentos privados' );
        $out->addModules( 'ext.guiawiki' );
        $error = '';
        if ( $request->wasPosted() ) {
            try {
                if ( !$user->matchEditToken( $request->getVal( 'token' ) ) ) { throw new \RuntimeException( 'La sesión del formulario venció. Recarga la página.' ); }
                if ( $request->getVal( 'confirmation' ) !== 'publish' ) { throw new \RuntimeException( 'Confirma la carga y los grupos que podrán acceder.' ); }
                if ( $request->getVal( 'operation' ) === 'share' ) {
                    PrivateDocuments::share( $request->getInt( 'document' ), $user, $request->getArray( 'groups', [] ) );
                } else {
                    if ( $user->pingLimiter( 'upload' ) ) { throw new \RuntimeException( 'Alcanzaste el límite de cargas. Inténtalo más tarde.' ); }
                    PrivateDocuments::upload( $request->getUpload( 'document' ), $user, $request->getArray( 'groups', [] ) );
                }
                $out->redirect( $this->getPageTitle()->getLocalURL( [ 'success'=>1 ] ) );
                return;
            } catch ( \RuntimeException $e ) { $error = $e->getMessage(); }
        }
        $out->addHTML( '<div class="gw-app"><p>Estos documentos se conservan fuera del directorio público. Sólo el propietario, los grupos elegidos y los administradores autorizados pueden consultarlos.</p>' );
        if ( $error ) { $out->addHTML( \Html::element( 'p', [ 'class'=>'gw-notice gw-error' ], $error ) ); }
        if ( $request->getBool( 'success' ) ) { $out->addHTML( '<p class="gw-notice">La operación se completó.</p>' ); }
        if ( $user->isAllowed( 'upload' ) ) {
            $out->addHTML( '<form class="gw-stacked-form gw-card" method="post" enctype="multipart/form-data">' . \Html::hidden( 'token', $user->getEditToken() ) . '<h2>Subir un documento privado</h2><label for="gw-private-file">PDF o imagen de hasta 10 MB</label><input id="gw-private-file" name="document" type="file" accept=".pdf,.png,.jpg,.jpeg,.gif,.webp" required><fieldset><legend>Compartir con grupos</legend>' . $this->groupFields() . '</fieldset><p class="gw-muted">Si no eliges grupos, el acceso queda limitado al propietario y los administradores. Las cargas pasan por el antivirus.</p><label><input type="checkbox" name="confirmation" value="publish" required> Confirmo que puedo compartir este archivo y que revisé los grupos de acceso.</label><button class="gw-button" type="submit">Guardar documento privado</button></form>' );
        }
        $rows = PrivateDocuments::listing( $user, $request->getInt( 'before' ) );
        $out->addHTML( '<h2>Documentos disponibles para ti</h2><div class="gw-grid">' );
        foreach ( $rows as $row ) {
            $id = (int)$row->gd_id;
            $out->addHTML( '<article class="gw-card"><h3>' . htmlspecialchars( $row->gd_name ) . '</h3><p>' . number_format( $row->gd_size / 1024, 1 ) . ' KB · ' . htmlspecialchars( $row->gd_mime ) . '</p><a class="gw-button" href="' . htmlspecialchars( $this->getPageTitle( 'descargar/' . $id )->getLocalURL() ) . '">Descargar</a>' );
            if ( $row->gd_mime === 'application/pdf' && $user->isAllowed( 'guiaia' ) ) {
                $out->addHTML( '<div class="gw-actions"><button class="gw-button gw-secondary" type="button" disabled data-gw-pdf="extract" data-document-id="' . $id . '">Leer texto del PDF</button><button class="gw-button gw-secondary" type="button" disabled data-gw-pdf="summarize" data-document-id="' . $id . '">Resumir PDF con GuíaIA</button><button class="gw-button gw-secondary" type="button" disabled data-gw-pdf="ask" data-document-id="' . $id . '">Preguntar sobre el PDF</button></div><div class="gw-document-result" aria-live="polite"></div>' );
            }
            if ( $user->isAllowed( 'guiawiki-private-admin' ) ) {
                $out->addHTML( '<details><summary>Gestionar acceso</summary><form class="gw-stacked-form" method="post">' . \Html::hidden( 'token', $user->getEditToken() ) . \Html::hidden( 'operation', 'share' ) . \Html::hidden( 'document', (string)$id ) . '<fieldset><legend>Grupos autorizados</legend>' . $this->groupFields( json_decode( $row->gd_groups, true ) ?: [] ) . '</fieldset><label><input type="checkbox" name="confirmation" value="publish" required> Confirmo el cambio de acceso.</label><button class="gw-button" type="submit">Aplicar permisos</button></form></details>' );
            }
            $out->addHTML( '</article>' );
        }
        $out->addHTML( '</div>' );
        if ( !$rows ) { $out->addHTML( '<p>Todavía no tienes documentos privados disponibles.</p>' ); }
        if ( count( $rows ) === 20 ) { $out->addHTML( \Html::element( 'a', [ 'href'=>$this->getPageTitle()->getLocalURL( [ 'before'=>(int)end( $rows )->gd_id ] ) ], 'Ver documentos anteriores' ) ); }
        $out->addHTML( '</div>' );
    }

    private function groupFields( array $selected = [] ): string {
        $html = '';
        foreach ( [ 'guia'=>'Guías turísticos', 'coordinador'=>'Coordinadores', 'moderador'=>'Moderadores' ] as $value=>$label ) {
            $html .= '<label>' . \Html::input( 'groups[]', $value, 'checkbox', in_array( $value, $selected, true ) ? [ 'checked'=>true ] : [] ) . ' ' . htmlspecialchars( $label ) . '</label>';
        }
        return $html;
    }
}

