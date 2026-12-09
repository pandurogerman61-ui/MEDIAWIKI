<?php
namespace GuiaWiki;

use MediaWiki\Html\TemplateParser;
use MediaWiki\MediaWikiServices;

/** Presentación Mustache con datos autorizados de MediaWiki. */
class PortalRenderer {
    private $page;
    private WikiRepository $repository;
    private TemplateParser $templates;

    public function __construct( $page ) {
        $this->page = $page;
        $this->repository = new WikiRepository( $page->getUser() );
        $this->templates = new TemplateParser( dirname( __DIR__ ) . '/templates' );
    }

    private function url( string $section = '' ): string { return \SpecialPage::getTitleFor( 'GuiaWiki', $section )->getLocalURL(); }

    private function base( string $section ): array {
        return [ 'wikiUrl'=>$this->url( 'wiki' ), 'forumsUrl'=>$this->url( 'foros' ), 'communityUrl'=>$this->url( 'comunidad' ),
            'assistantUrl'=>$this->url( 'ayuda' ), 'documentsUrl'=>$this->url( 'documentos' ), 'homeUrl'=>$this->url(),
            'formAction'=>wfScript( 'index' ), 'formTitle'=>\SpecialPage::getTitleFor( 'GuiaWiki', $section )->getPrefixedText(),
            'registered'=>$this->page->getUser()->isRegistered(), 'loginUrl'=>\SpecialPage::getTitleFor( 'Userlogin' )->getLocalURL(),
            'stats'=>[ [ 'label'=>'Páginas', 'value'=>\MediaWiki\SiteStats\SiteStats::pages() ], [ 'label'=>'Guías y miembros', 'value'=>\MediaWiki\SiteStats\SiteStats::users() ],
                [ 'label'=>'Ediciones', 'value'=>\MediaWiki\SiteStats\SiteStats::edits() ], [ 'label'=>'Archivos públicos', 'value'=>\MediaWiki\SiteStats\SiteStats::images() ] ] ];
    }

    public function render( string $section ): string {
        $data = $this->base( $section );
        $query = mb_substr( trim( $this->page->getRequest()->getText( 'q' ) ), 0, 120 );
        $data['q'] = $query;
        if ( $section === 'inicio' ) {
            $data['featured'] = $this->repository->pages( NS_MAIN, 4, '', [ 'Destinos amazónicos' ] );
            $data['activity'] = $this->repository->pages( [ NS_MAIN, NS_TALK ], 5 );
            $data['topics'] = array_slice( $this->repository->topics(), 0, 3 );
            $data['categories'] = array_slice( $this->repository->categories(), 0, 8 );
            $template = 'Home';
        } elseif ( $section === 'wiki' || $section === 'naturaleza' ) {
            $category = mb_substr( $this->page->getRequest()->getText( 'category' ), 0, 100 );
            $data['category'] = $category; $data['hasCategory'] = $category !== ''; $data['nature'] = $section === 'naturaleza';
            $data['categories'] = $this->repository->categories();
            foreach ( $data['categories'] as &$item ) { $item['selected'] = $item['title'] === $category; }
            unset( $item );
            $data['articles'] = $this->repository->pages( NS_MAIN, 30, $query, $category ? [ $category ] : ( $data['nature'] ? [ 'Flora', 'Fauna' ] : [] ) );
            $data['count'] = count( $data['articles'] ); $template = 'Library';
        } elseif ( $section === 'foros' ) {
            $data['topics'] = $this->repository->topics( $query );
            $data['count'] = count( $data['topics'] ); $template = 'Forums';
        } elseif ( $section === 'comunidad' ) {
            $data['profiles'] = $this->repository->profiles( $query );
            $data['count'] = count( $data['profiles'] ); $template = 'Community';
        } elseif ( $section === 'documentos' ) {
            $data['files'] = $this->repository->pages( NS_FILE, 30, $query );
            $data['uploadUrl'] = \SpecialPage::getTitleFor( 'Upload' )->getLocalURL();
            $data['privateUrl'] = \SpecialPage::getTitleFor( 'DocumentosPrivados' )->getLocalURL(); $template = 'Documents';
        } elseif ( $section === 'admin' ) {
            if ( !$this->page->getUser()->isAllowed( 'guiawiki-admin' ) ) { throw new \PermissionsError( 'guiawiki-admin' ); }
            $data['activity'] = $this->repository->pages( [ NS_MAIN, NS_TALK, NS_PROJECT ], 8 );
            $data['usersUrl'] = \SpecialPage::getTitleFor( 'Listusers' )->getLocalURL();
            $data['logUrl'] = \SpecialPage::getTitleFor( 'Log' )->getLocalURL();
            $data['versionUrl'] = \SpecialPage::getTitleFor( 'Version' )->getLocalURL();
            $data['canManageRights'] = $this->page->getUser()->isAllowed( 'userrights' );
            $data['rightsUrl'] = \SpecialPage::getTitleFor( 'Userrights' )->getLocalURL();
            $request = MediaWikiServices::getInstance()->getHttpRequestFactory()->create( rtrim( $this->page->getConfig()->get( 'GuiaWikiAIUrl' ), '/' ) . '/health', [ 'timeout'=>3, 'connectTimeout'=>1, 'followRedirects'=>false ], __METHOD__ );
            $status = $request->execute(); $health = $status->isOK() ? json_decode( $request->getContent(), true ) : null;
            $data['backendReady'] = is_array( $health ) && !empty( $health['ok'] );
            $data['modelReady'] = is_array( $health ) && !empty( $health['ready'] );
            $data['scannerReady'] = is_array( $health ) && !empty( $health['antivirus']['available'] ); $template = 'Admin';
        } else { $template = 'Assistant'; }
        return $this->templates->processTemplate( $template, $data );
    }
}
