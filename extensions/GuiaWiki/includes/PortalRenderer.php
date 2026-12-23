<?php
namespace GuiaWiki;

use MediaWiki\Html\TemplateParser;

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

    private function canCreateArticles(): bool {
        return ContributionPolicy::articles( $this->page->getUser() );
    }

    private function catalogueTopics(): array {
        $items = [];
        foreach ( [
            [ 'Lago Yacumama — referencia del catálogo', 'Paisajes y lagos', 'laguna-atardecer.webp', '2', 'Leer, contrastar y documentar las experiencias del territorio.' ],
            [ 'Collpas de loros y guacamayos — referencia del catálogo', 'Aves y collpas', 'collpa-loros.webp', '4', 'Distinguir una fotografía, una observación y una fuente verificada.' ],
            [ 'Observación nocturna de fauna — referencia del catálogo', 'Experiencias de campo', 'fauna-ribera.webp', '3', 'Convertir una actividad relatada en preguntas para la comunidad.' ]
        ] as $entry ) {
            $title = \Title::newFromText( $entry[0] );
            if ( !$title->exists() || !\MediaWiki\MediaWikiServices::getInstance()->getPermissionManager()->userCan( 'read', $this->page->getUser(), $title ) ) { continue; }
            $items[] = [ 'title'=>$entry[0], 'label'=>$entry[1], 'image'=>$entry[2], 'page'=>$entry[3], 'description'=>$entry[4], 'url'=>$title->getLocalURL(), 'history'=>$title->getLocalURL( [ 'action'=>'history' ] ) ];
        }
        return $items;
    }

    private function base( string $section ): array {
        return [ 'wikiUrl'=>$this->url( 'wiki' ), 'forumsUrl'=>$this->url( 'foros' ), 'communityUrl'=>$this->url( 'comunidad' ),
            'assistantUrl'=>$this->url( 'ayuda' ), 'documentsUrl'=>$this->url( 'documentos' ), 'homeUrl'=>$this->url(),
            'destinationsUrl'=>$this->url( 'destinos' ), 'trainingUrl'=>$this->url( 'capacitacion' ),
            'assets'=> $this->page->getConfig()->get( 'ExtensionAssetsPath' ) . '/GuiaWiki/resources',
            'formAction'=>wfScript( 'index' ), 'formTitle'=>\SpecialPage::getTitleFor( 'GuiaWiki', $section )->getPrefixedText(),
            'registered'=>$this->page->getUser()->isRegistered(), 'loginUrl'=>\SpecialPage::getTitleFor( 'Userlogin' )->getLocalURL(),
            'stats'=>[ [ 'label'=>'Páginas', 'value'=>\MediaWiki\SiteStats\SiteStats::pages() ], [ 'label'=>'Guías y miembros', 'value'=>\MediaWiki\SiteStats\SiteStats::users() ],
                [ 'label'=>'Ediciones', 'value'=>\MediaWiki\SiteStats\SiteStats::edits() ], [ 'label'=>'Archivos públicos', 'value'=>\MediaWiki\SiteStats\SiteStats::images() ] ] ];
    }

    public function render( string $section ): string {
        $data = $this->base( $section );
        $query = mb_substr( trim( $this->page->getRequest()->getText( 'q' ) ), 0, 120 );
        $data['q'] = $query;
        $data['canCreateArticles'] = $this->canCreateArticles();
        if ( $section === 'inicio' ) {
            $data['catalogueTopics'] = $this->catalogueTopics();
            $data['hasCatalogueTopics'] = (bool)$data['catalogueTopics'];
            $availableStories = $this->repository->illustrated( $this->repository->pages( NS_MAIN, 12, '', [ 'Casos de práctica' ] ) );
            $data['stories'] = []; $seenImages = [];
            foreach ( $availableStories as $story ) {
                if ( empty( $story['image'] ) || isset( $seenImages[$story['image']] ) ) { continue; }
                $seenImages[$story['image']] = true; $data['stories'][] = $story;
                if ( count( $data['stories'] ) >= 6 ) { break; }
            }
            $data['hasStories'] = (bool)$data['stories'];
            $data['catalogueUrl'] = \Title::newFromText( 'Catálogo de actividades de Tambopata — referencia aportada' )->getLocalURL();
            $data['featured'] = $this->repository->pages( NS_MAIN, 4, '', [ 'Destinos amazónicos' ] );
            $data['recentArticles'] = $this->repository->pages( NS_MAIN, 4 );
            $data['recentFiles'] = $this->repository->pages( NS_FILE, 3 );
            $data['activity'] = $this->repository->pages( [ NS_MAIN, NS_TALK ], 5 );
            $allTopics = $this->repository->topics();
            $data['topics'] = array_slice( $allTopics, 0, 3 );
            $data['categories'] = array_slice( $this->repository->categories(), 0, 8 );
            $data['participation'] = array_slice( array_values( array_filter( $allTopics, static fn( $topic )=>!empty( $topic['commentsKnown'] ) && $topic['comments'] < 2 ) ), 0, 3 );
            $data['hasParticipation'] = (bool)$data['participation'];
            $template = 'Home';
        } elseif ( in_array( $section, [ 'wiki', 'naturaleza', 'destinos' ], true ) ) {
            $category = mb_substr( $this->page->getRequest()->getText( 'category' ), 0, 100 );
            $data['category'] = $category; $data['hasCategory'] = $category !== ''; $data['nature'] = $section === 'naturaleza';
            $data['canCreateArticles'] = $this->canCreateArticles();
            $data['categories'] = $this->repository->categories();
            foreach ( $data['categories'] as &$item ) { $item['selected'] = $item['title'] === $category; }
            unset( $item );
            $defaults = $data['nature'] ? [ 'Flora', 'Fauna' ] : ( $section === 'destinos' ? [ 'Destinos amazónicos', 'Rutas turísticas' ] : [] );
            $data['articles'] = $this->repository->illustrated( $this->repository->pages( NS_MAIN, 30, $query, $category ? [ $category ] : $defaults ) );
            $data['explorer'] = $section !== 'wiki';
            $data['explorerTitle'] = $data['nature'] ? 'Flora y fauna amazónica' : 'Rutas y destinos';
            $data['explorerDescription'] = $data['nature'] ? 'Observaciones y fichas de la comunidad: consulta fuentes y conserva la incertidumbre al identificar una especie.' : 'Conocimientos de los guías sobre el territorio. Revisa fuentes y actualización; las fichas académicas no certifican acceso, tarifas ni condiciones actuales.';
            $data['explorerImage'] = $data['nature'] ? 'amazonia-dosel.webp' : 'amazonia-sendero.webp';
            $groups = $data['nature'] ? [ 'Fauna', 'Flora', 'Mamíferos', 'Aves', 'Reptiles', 'Anfibios', 'Insectos', 'Plantas', 'Árboles' ] : [ 'Destinos amazónicos', 'Rutas turísticas' ];
            $data['explorerGroups'] = [];
            foreach ( $groups as $group ) {
                if ( !in_array( $group, array_column( $data['categories'], 'title' ), true ) ) { continue; }
                $data['explorerGroups'][] = [ 'label'=>$group, 'selected'=>$category === $group, 'url'=>\SpecialPage::getTitleFor( 'GuiaWiki', $section )->getLocalURL( [ 'category'=>$group ] ) ];
            }
            foreach ( $data['categories'] as &$item ) { $item['filterUrl'] = \SpecialPage::getTitleFor( 'GuiaWiki', $section )->getLocalURL( [ 'category'=>$item['title'] ] ); }
            unset( $item );
            $data['count'] = count( $data['articles'] ); $template = 'Library';
        } elseif ( $section === 'capacitacion' ) {
            $data['articles'] = $this->repository->illustrated( $this->repository->pages( [ NS_MAIN, NS_HELP ], 30, $query, [ 'Capacitación', 'Manuales', 'Buenas prácticas' ] ) );
            $data['count'] = count( $data['articles'] );
            $data['editingHelpUrl'] = \Title::makeTitle( NS_HELP, 'Publicar conocimientos' )->getLocalURL();
            $data['historyUrl'] = \SpecialPage::getTitleFor( 'Recentchanges' )->getLocalURL();
            $template = 'Training';
        } elseif ( $section === 'foros' ) {
            $data['topics'] = $this->repository->topics( $query );
            $data['count'] = count( $data['topics'] ); $template = 'Forums';
        } elseif ( $section === 'comunidad' ) {
            $data['profiles'] = $this->repository->profiles( $query );
            $data['hasDemoProfiles'] = (bool)array_filter( $data['profiles'], static fn( $profile )=>!empty( $profile['demo'] ) );
            $data['count'] = count( $data['profiles'] ); $template = 'Community';
        } elseif ( $section === 'documentos' ) {
            $data['files'] = $this->repository->pages( NS_FILE, 30, $query );
            $data['uploadUrl'] = \SpecialPage::getTitleFor( 'Upload' )->getLocalURL();
            $data['canUpload'] = $this->page->getUser()->isAllowed( 'upload' );
            $data['privateUrl'] = \SpecialPage::getTitleFor( 'DocumentosPrivados' )->getLocalURL(); $template = 'Documents';
        } elseif ( $section === 'espacio' ) {
            $data = array_merge( $data, $this->repository->workspace() );
            $template = 'Workspace';
        } elseif ( $section === 'admin' ) {
            if ( !$this->page->getUser()->isAllowed( 'guiawiki-admin' ) ) { throw new \PermissionsError( 'guiawiki-admin' ); }
            $data['activity'] = $this->repository->pages( [ NS_MAIN, NS_TALK, NS_PROJECT ], 8 );
            $data['usersUrl'] = \SpecialPage::getTitleFor( 'Listusers' )->getLocalURL();
            $data['logUrl'] = \SpecialPage::getTitleFor( 'Log' )->getLocalURL();
            $data['versionUrl'] = \SpecialPage::getTitleFor( 'Version' )->getLocalURL();
            $data['canManageRights'] = $this->page->getUser()->isAllowed( 'userrights' );
            $data['rightsUrl'] = \SpecialPage::getTitleFor( 'Userrights' )->getLocalURL();
            // El panel se sirve sin esperar servicios externos a PHP. Su estado se consulta después por API.
            $template = 'Admin';
        } else {
            $data['canCreateArticles'] = $this->canCreateArticles();
            $template = 'Assistant';
        }
        return $this->templates->processTemplate( $template, $data );
    }
}
