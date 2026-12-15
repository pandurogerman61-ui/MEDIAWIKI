<?php
namespace GuiaWiki;

use MediaWiki\MediaWikiServices;

class Hooks {
    public static function onSetupAfterCache(): void {
        if ( defined( 'MW_ENTRY_POINT' ) && MW_ENTRY_POINT === 'load' && isset( $GLOBALS['guiaWikiResourceCacheEtag'] ) ) {
            \MediaWiki\Context\RequestContext::getMain()->setRequest( new ResourceCacheRequest( $GLOBALS['guiaWikiResourceCacheEtag'] ) );
        }
    }

    public static function onResourceLoaderRegisterModules( $loader ): void {
        if ( isset( $GLOBALS['guiaWikiResourceCacheHeaders'] ) ) {
            header_register_callback( static function (): void {
                \MediaWiki\Request\HeaderCallback::callback();
                ( $GLOBALS['guiaWikiResourceCacheHeaders'] )();
            } );
        }
        $modules = \MediaWiki\Registration\ExtensionRegistry::getInstance()->getAttribute( 'ResourceModules' );
        $definition = $modules['skins.citizen.icons'] ?? null;
        if ( is_array( $definition ) && ( $definition['class'] ?? '' ) === \MediaWiki\ResourceLoader\OOUIIconPackModule::class ) {
            // Adaptación mediante hook; no se edita Citizen ni el núcleo de MediaWiki.
            $definition['class'] = CitizenIconsModule::class;
            $loader->register( 'skins.citizen.icons', $definition );
        }
    }

    public static function onBeforePageDisplay( $out, $skin ): void {
        $out->addModules( 'ext.guiawiki' );
        // Hoja bloqueante en <head>: disponible antes de pintar, incluso sin JavaScript.
        $out->addModuleStyles( 'ext.guiawiki.styles' );
        $out->addBodyClasses( 'gw-theme' );
        $out->addJsConfigVars( 'guiaWikiTerms', Moderation::TERMS );
        $out->addJsConfigVars( 'guiaWikiCanAI', $out->getUser()->isAllowed( 'guiaia' ) );
        $user = $out->getUser();
        $canCreateArticles = ContributionPolicy::articles( $user );
        $out->addJsConfigVars( 'guiaWikiCanCreateArticles', $canCreateArticles );
        $out->addJsConfigVars( 'guiaWikiCanUpload', $out->getUser()->isAllowed( 'upload' ) );
        $out->addJsConfigVars( 'guiaWikiReadOnlyPreview', (bool)getenv( 'GUIAWIKI_PUBLIC_PREVIEW_ORIGIN' ) );
        $out->addJsConfigVars( 'guiaWikiPublicRegistration', (bool)( $out->getConfig()->get( 'GroupPermissions' )['*']['createaccount'] ?? false ) );
        if ( $skin->getSkinName() === 'citizen' ) {
            $out->prependHTML( Navigation::sidebar( $out->getUser(), $out->getTitle() ) );
        }
        if ( $out->getTitle()->getNamespace() === NS_PROJECT && $out->getTitle()->getText() === 'Foros' ) {
            $out->addBodyClasses( 'gw-forums' );
            $out->prependHTML( \Html::rawElement( 'p', [ 'class'=>'gw-notice' ], \Html::element( 'a', [ 'href'=>\SpecialPage::getTitleFor( 'GuiaWiki', 'foros' )->getLocalURL() ], 'Abrir el directorio de conversaciones y actividad' ) ) );
        }
        if ( $out->isArticle() && $out->getTitle()->getNamespace() === NS_MAIN && $out->getTitle()->exists() && $out->getRequest()->getVal( 'action', 'view' ) === 'view' ) {
            $repository = new WikiRepository( $out->getUser() );
            $out->addHTML( ( new \MediaWiki\Html\TemplateParser( dirname( __DIR__ ) . '/templates' ) )->processTemplate( 'ArticleMeta', [
                'contributors'=>$repository->contributors( $out->getTitle() ),
                'related'=>$repository->related( $out->getTitle() ),
                'history'=>$out->getTitle()->getLocalURL( [ 'action'=>'history' ] )
            ] ) );
        }
    }

    public static function onGetUserPermissionsErrors( $title, $user, $action, &$result ): bool {
        if ( !in_array( $action, [ 'create', 'edit' ], true ) || $user->isAllowed( 'guiawiki-admin' ) ) { return true; }
        $namespace = $title->getNamespace();
        if ( $namespace === NS_MAIN && ContributionPolicy::articles( $user ) ) { return true; }
        if ( !$user->isRegistered() && getenv( 'GUIAWIKI_ALLOW_ANONYMOUS_EDITS' ) === 'true' && in_array( $namespace, [ NS_MAIN, NS_TALK ], true ) ) { return true; }
        if ( $namespace === NS_TALK ) { return true; }
        if ( $namespace === NS_USER ) {
            $profile = \Title::makeTitle( NS_USER, $user->getName() );
            if ( $title->getDBkey() === $profile->getDBkey() ) { return true; }
        }
        if ( $namespace === NS_PROJECT && $user->isAllowed( 'guiawiki-coordinate' ) ) { return true; }
        $result = [ 'guiawiki-admin-edit-only' ];
        return false;
    }

    public static function onEditFilterMergedContent( $context, $content, $status, $summary, $user, $minoredit ): bool {
        $title = $context->getTitle();
        $text = ( $title ? $title->getPrefixedText() : '' ) . "\n" . $content->serialize();
        if ( Moderation::check( $text . "\n" . $summary )['blocked'] ) {
            $status->fatal( 'guiawiki-language-blocked' );
            return false;
        }
        return true;
    }

    public static function onMovePageCheckPermissions( $oldTitle, $newTitle, $user, $reason, $status ): bool {
        if ( Moderation::check( $newTitle->getPrefixedText() . "\n" . (string)$reason )['blocked'] ) {
            $status->fatal( 'guiawiki-language-blocked' );
            return false;
        }
        return true;
    }

    public static function onSkinBuildSidebar( $skin, &$bar ): void {
        $bar['GuíaWiki Amazonía'] = [];
        foreach ( Navigation::items( $skin->getUser() ) as $item ) {
            $bar['GuíaWiki Amazonía'][] = [ 'text'=>$item['label'], 'href'=>$item['url'], 'id'=>'gw-' . md5( $item['title'] ), 'active'=>false ];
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

    public static function onGetPreferences( $user, &$preferences ): void {
        $preferences['guiawiki-personalization'] = [ 'type'=>'api' ];
        $preferences['guiawiki-interests'] = [ 'type'=>'api' ];
    }
}

