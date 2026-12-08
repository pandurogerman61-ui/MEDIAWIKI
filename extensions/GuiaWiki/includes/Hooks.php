<?php
namespace GuiaWiki;

use MediaWiki\MediaWikiServices;

class Hooks {
    public static function onBeforePageDisplay( $out, $skin ): void {
        $out->addModules( 'ext.guiawiki' );
        $out->addModuleStyles( 'ext.guiawiki' );
        $out->addBodyClasses( 'gw-theme' );
        $out->addJsConfigVars( 'guiaWikiTerms', Moderation::TERMS );
        $out->addJsConfigVars( 'guiaWikiCanAI', $out->getUser()->isAllowed( 'guiaia' ) );
        $links = '';
        foreach ( [ 'Explorar'=>'Especial:GuiaWiki', 'Destinos'=>'Categoría:Rutas turísticas', 'Ecosistema'=>'Categoría:Flora', 'Comunidad'=>'Especial:GuiaWiki/comunidad', 'Foros'=>'GuíaWiki:Foros', 'Biblioteca'=>'Especial:GuiaWiki/documentos' ] as $label=>$name ) {
            $title = \Title::newFromText( $name );
            $attrs = [ 'href'=>$title->getLocalURL(), 'class'=>'gw-nav-link' ];
            if ( $out->getTitle()->equals( $title ) ) { $attrs['aria-current'] = 'page'; }
            $links .= \Html::element( 'a', $attrs, $label );
        }
        $out->prependHTML( '<nav class="gw-explore-nav" aria-label="Navegación de GuíaWiki"><span class="gw-nav-caption">TU GUÍA DE CAMPO</span><div class="gw-nav-links">' . $links . '</div><button type="button" class="gw-nav-assistant" data-gw-action="help">GuíaIA <span aria-hidden="true">↗</span></button></nav>' );
        if ( $out->getTitle()->getNamespace() === NS_PROJECT && $out->getTitle()->getText() === 'Foros' ) {
            $out->addBodyClasses( 'gw-forums' );
        }
    }

    public static function onEditFilterMergedContent( $context, $content, $status, $summary, $user, $minoredit ): bool {
        $text = $content->serialize();
        if ( Moderation::check( $text . "\n" . $summary )['blocked'] ) {
            $status->fatal( 'guiawiki-language-blocked' );
            return false;
        }
        return true;
    }

    public static function onSkinBuildSidebar( $skin, &$bar ): void {
        $items = [
            'Inicio' => 'Especial:GuiaWiki', 'Rutas y destinos' => 'Categoría:Rutas turísticas',
            'Comunidad' => 'Especial:GuiaWiki/comunidad', 'Foros' => 'GuíaWiki:Foros',
            'Documentos' => 'Especial:GuiaWiki/documentos', 'Avisos' => 'Categoría:Avisos',
            'Documentos privados' => 'Especial:DocumentosPrivados',
            'GuíaIA · herramientas' => 'Especial:GuiaWiki/ayuda'
        ];
        $bar['GuíaWiki Amazonía'] = [];
        foreach ( $items as $text => $title ) {
            $bar['GuíaWiki Amazonía'][] = [ 'text' => $text, 'href' => \Title::newFromText( $title )->getLocalURL(), 'id' => 'gw-' . md5( $title ), 'active' => false ];
        }
        if ( $skin->getUser()->isAllowed( 'guiawiki-admin' ) ) {
            $bar['GuíaWiki Amazonía'][] = [ 'text' => 'Administración', 'href' => \SpecialPage::getTitleFor( 'GuiaWiki', 'admin' )->getLocalURL(), 'id' => 'gw-admin', 'active' => false ];
        }
    }

    public static function onUploadVerifyUpload( $upload, $user, $props, $comment, $pageText, &$error ): bool {
        $title = $upload->getTitle();
        $text = ( $title ? $title->getText() : '' ) . "\n" . (string)$comment . "\n" . (string)$pageText;
        if ( Moderation::check( $text )['blocked'] ) {
            $error = 'guiawiki-language-blocked';
            return false;
        }
        return true;
    }

    public static function onUploadVerifyFile( $upload, $mime, &$error ): bool {
        try { BackendClient::scan( $upload->getTempPath() ); }
        catch ( \RuntimeException $e ) { $error = [ 'guiawiki-file-error', $e->getMessage() ]; return false; }
        return true;
    }

    public static function onLoadExtensionSchemaUpdates( $updater ): void {
        $updater->addExtensionTable( 'guiawiki_document', dirname( __DIR__ ) . '/sql/private_documents.sql' );
    }
}

