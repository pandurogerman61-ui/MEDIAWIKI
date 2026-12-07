<?php
namespace GuiaWiki;

use MediaWiki\MediaWikiServices;

class SpecialGuiaWiki extends \SpecialPage {
    public function __construct() { parent::__construct( 'GuiaWiki' ); }

    private function link( string $title, string $label, string $class = '' ): string {
        return \Html::element( 'a', [ 'href' => \Title::newFromText( $title )->getLocalURL(), 'class' => $class ], $label );
    }

    private function icon( string $key ): string {
        $paths = [
            '01'=>'<path d="M4 18h5a4 4 0 0 0 0-8H8a3 3 0 0 1 0-6h8"/><circle cx="4" cy="18" r="2"/><circle cx="18" cy="4" r="2"/>',
            '02'=>'<path d="M19 4C8 2 2 9 6 16c7 5 15-2 13-12Z"/><path d="m4 21 11-12"/>',
            '03'=>'<path d="m3 15 5-7 4 5 4-5 5 7M7 16l5 4 5-4M12 13v7"/>',
            '04'=>'<path d="M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2Z"/><path d="M12 7v14"/>',
            '05'=>'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
            '06'=>'<path d="M4 4h16v12H9l-5 4Z"/><path d="M8 8h8M8 12h5"/>'
        ];
        return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' . ( $paths[$key] ?? $paths['02'] ) . '</svg>';
    }

    public function execute( $subPage ) {
        $this->setHeaders();
        if ( !$this->getUser()->isAllowed( 'read' ) ) { throw new \PermissionsError( 'read' ); }
        $out = $this->getOutput();
        $out->addModules( 'ext.guiawiki' );
        $section = $subPage ?: 'inicio';
        $out->setPageTitle( [ 'inicio'=>'Conocimiento que nos conecta', 'comunidad'=>'Nuestra comunidad', 'documentos'=>'Biblioteca documental', 'ayuda'=>'GuíaIA · ayuda y herramientas', 'admin'=>'Administración' ][$section] ?? 'GuíaWiki Amazonía' );
        $out->addHTML( '<div class="gw-app"><div class="gw-demo">Demostración académica · Amazonía Expediciones S.A.C. es una empresa ficticia</div>' );
        if ( $section === 'inicio' ) { $this->home(); }
        elseif ( $section === 'comunidad' ) { $this->community(); }
        elseif ( $section === 'documentos' ) { $this->documents(); }
        elseif ( $section === 'ayuda' ) { $this->help(); }
        elseif ( $section === 'admin' ) {
            if ( !$this->getUser()->isAllowed( 'guiawiki-admin' ) ) { throw new \PermissionsError( 'guiawiki-admin' ); }
            $this->admin();
        } else { $out->addHTML( '<p>Sección no encontrada.</p>' ); }
        $out->addHTML( '<footer class="gw-footer">GuíaWiki Amazonía · Conectando guías, compartiendo experiencias.<br>Contenido académico. Comprueba las fuentes oficiales antes de planificar una visita.</footer></div>' );
    }

    private function home(): void {
        $out = $this->getOutput();
        $out->addHTML( '<section class="gw-hero"><div><span class="gw-eyebrow">COMUNIDAD DE GUÍAS · MADRE DE DIOS</span><h2>El conocimiento de la Amazonía,<br>construido entre todos.</h2><p>Encuentra rutas, comparte experiencias y aprende de tu comunidad. Un espacio para conservar lo que sabemos y descubrir lo que viene.</p><div class="gw-actions">' . $this->link( 'Especial:GuiaWiki/ayuda', 'Explorar las herramientas', 'gw-button' ) . $this->link( 'GuíaWiki:Foros', 'Participar en los foros', 'gw-button gw-secondary' ) . '</div></div><div class="gw-hero-art" aria-hidden="true"><div class="gw-orbit">GUÍAWIKI<span>AMAZONÍA</span></div></div></section>' );
        $out->addHTML( '<section class="gw-search-section"><h2>¿Qué necesitas encontrar?</h2><form class="gw-search" id="gw-search-form"><label class="gw-sr-only" for="gw-query">Buscar en los conocimientos de la comunidad</label><input id="gw-query" name="query" type="search" maxlength="250" placeholder="Prueba con Lago Sandoval, equipamiento o capacitación" required><button class="gw-button" type="submit">Buscar</button></form><div id="gw-search-results" aria-live="polite"></div></section>' );
        $out->addHTML( '<div class="gw-stats"><div><strong>' . (int)\MediaWiki\SiteStats\SiteStats::pages() . '</strong><span>Páginas en la wiki</span></div><div><strong>' . (int)\MediaWiki\SiteStats\SiteStats::users() . '</strong><span>Usuarios registrados</span></div><div><strong>' . (int)\MediaWiki\SiteStats\SiteStats::edits() . '</strong><span>Ediciones compartidas</span></div><div><strong>' . (int)\MediaWiki\SiteStats\SiteStats::images() . '</strong><span>Archivos publicados</span></div></div>' );
        $out->addHTML( '<section class="gw-section"><div class="gw-section-heading"><div><span class="gw-eyebrow">EXPLORA LA WIKI</span><h2>Conocimiento para cada recorrido</h2></div>' . $this->link( 'Especial:Categorías', 'Ver categorías' ) . '</div><div class="gw-grid">' );
        foreach ( [ ['Rutas turísticas','Rutas y destinos','Recorridos, destinos y experiencias compartidas.','01'], ['Flora','Flora amazónica','Aprendizaje e interpretación de nuestros bosques.','02'], ['Fauna','Fauna y observación','Conocimiento para una observación responsable.','03'], ['Capacitación','Aprender en comunidad','Materiales para los nuevos integrantes.','04'], ['Buenas prácticas','Buenas prácticas','Cuidado del entorno y atención al visitante.','05'], ['Experiencias de los guías','Experiencias de guías','Lo que aprendemos en cada recorrido.','06'] ] as [ $category, $title, $description, $number ] ) {
            $out->addHTML( '<article class="gw-card"><span class="gw-card-symbol" aria-hidden="true">' . $this->icon( $number ) . '</span><h3>' . $this->link( 'Categoría:' . $category, $title ) . '</h3><p>' . htmlspecialchars( $description ) . '</p></article>' );
        }
        $out->addHTML( '</div></section><section class="gw-split"><div><h2>Últimos conocimientos compartidos</h2>' );
        $this->pages( NS_MAIN, 6 );
        $out->addHTML( '</div><aside class="gw-help-card"><span class="gw-eyebrow">TU ASISTENTE EN LA PLATAFORMA</span><h2>GuíaIA te acompaña</h2><p>Busca contenidos, aprende a publicar y encuentra herramientas para mejorar tus borradores desde cada página.</p>' . $this->link( 'Especial:GuiaWiki/ayuda', 'Conocer GuíaIA', 'gw-button' ) . '<p class="gw-muted">Las funciones generativas requieren configurar un proveedor. La búsqueda y la ayuda de uso funcionan por separado.</p></aside></section><section class="gw-split"><div><h2>Conversaciones de la comunidad</h2>' );
        $this->pages( NS_TALK, 5 );
        $out->addHTML( '</div><div><h2>Avisos y novedades</h2>' );
        $this->categoryPages( 'Avisos', 5 );
        $out->addHTML( '</div></section>' );
    }

    private function pages( int $namespace, int $limit ): void {
        $db = MediaWikiServices::getInstance()->getConnectionProvider()->getReplicaDatabase();
        $rows = $db->newSelectQueryBuilder()->select( [ 'page_namespace', 'page_title', 'page_touched' ] )->from( 'page' )->where( [ 'page_namespace' => $namespace, 'page_is_redirect' => 0 ] )->orderBy( 'page_touched', 'DESC' )->limit( $limit )->caller( __METHOD__ )->fetchResultSet();
        $this->renderRows( $rows );
    }

    private function categoryPages( string $category, int $limit ): void {
        $db = MediaWikiServices::getInstance()->getConnectionProvider()->getReplicaDatabase();
        $rows = $db->newSelectQueryBuilder()->select( [ 'page_namespace', 'page_title', 'page_touched' ] )->from( 'page' )->join( 'categorylinks', null, 'cl_from = page_id' )->where( [ 'cl_to' => str_replace( ' ', '_', $category ) ] )->orderBy( 'page_touched', 'DESC' )->limit( $limit )->caller( __METHOD__ )->fetchResultSet();
        $this->renderRows( $rows );
    }

    private function renderRows( $rows ): void {
        $html = '<ul class="gw-page-list">'; $count = 0;
        foreach ( $rows as $row ) {
            $title = \Title::makeTitle( (int)$row->page_namespace, $row->page_title );
            if ( !MediaWikiServices::getInstance()->getPermissionManager()->userCan( 'read', $this->getUser(), $title ) ) { continue; }
            $count++;
            $html .= '<li>' . $this->link( $title->getPrefixedText(), $title->getText() ) . '<span>Actualizado ' . htmlspecialchars( substr( $row->page_touched, 6, 2 ) . '/' . substr( $row->page_touched, 4, 2 ) . '/' . substr( $row->page_touched, 0, 4 ) ) . '</span></li>';
        }
        $this->getOutput()->addHTML( $html . '</ul>' . ( $count ? '' : '<p class="gw-muted">Todavía no hay contenido publicado en esta sección.</p>' ) );
    }

    private function community(): void {
        $this->getOutput()->addHTML( '<p>Perfiles profesionales creados en el espacio de usuarios de MediaWiki. Los perfiles iniciales son ficticios.</p>' . $this->link( 'Especial:ListaUsuarios', 'Buscar usuarios', 'gw-button' ) );
        $this->pages( NS_USER, 50 );
    }

    private function documents(): void {
        $this->getOutput()->addHTML( '<p class="gw-notice">La biblioteca de esta página contiene documentos públicos. Para archivos con acceso restringido utiliza ' . $this->link( 'Especial:DocumentosPrivados', 'Documentos privados' ) . '.</p>' );
        $this->getOutput()->addHTML( '<p>Manuales y archivos publicados por la comunidad. Se admiten imágenes y PDF de hasta 10 MB.</p><div class="gw-actions">' . $this->link( 'Especial:SubirArchivo', 'Subir un documento', 'gw-button' ) . $this->link( 'Especial:ListaArchivos', 'Buscar archivos', 'gw-button gw-secondary' ) . '</div>' );
        $this->pages( NS_FILE, 30 );
    }

    private function help(): void {
        $this->getOutput()->addHTML( '<p>GuíaIA reúne ayuda de uso, búsqueda y herramientas de escritura en el lugar donde las necesitas.</p><div class="gw-grid"><article class="gw-card"><h2>Encuentra contenidos</h2><p>Usa el buscador del inicio o el botón GuíaIA de cualquier página.</p>' . $this->link( 'Especial:Buscar', 'Abrir buscador', 'gw-button' ) . '</article><article class="gw-card"><h2>Comparte conocimientos</h2><p>Elige un título, prepara tu borrador, revisa la vista previa y confirma su publicación.</p><button type="button" class="gw-button" data-gw-action="create">Crear un artículo</button></article><article class="gw-card"><h2>Escribe con respeto</h2><p>El editor advierte sobre términos prohibidos. El servidor impide guardar publicaciones que incumplen ese filtro. Puedes revisar y reemplazar esos términos antes de publicar.</p><button type="button" class="gw-button" data-gw-action="help">Ver ayuda contextual</button></article><article class="gw-card"><h2>Comprende y mejora</h2><p>Desde un artículo puedes solicitar un resumen o una explicación. En el editor puedes mejorar y traducir borradores.</p><p class="gw-muted">Requiere un proveedor generativo real. Nada se publica automáticamente.</p></article></div>' );
    }

    private function admin(): void {
        $this->getOutput()->addHTML( '<p>Indicadores obtenidos de MediaWiki. Los registros de actividad permiten revisar ediciones y moderación.</p><div class="gw-stats"><div><strong>' . (int)\MediaWiki\SiteStats\SiteStats::users() . '</strong><span>Usuarios</span></div><div><strong>' . (int)\MediaWiki\SiteStats\SiteStats::pages() . '</strong><span>Páginas</span></div><div><strong>' . (int)\MediaWiki\SiteStats\SiteStats::edits() . '</strong><span>Ediciones</span></div><div><strong>' . (int)\MediaWiki\SiteStats\SiteStats::images() . '</strong><span>Archivos</span></div></div><div class="gw-actions">' . $this->link( 'Especial:CambiosRecientes', 'Actividad reciente', 'gw-button' ) . $this->link( 'Especial:Registro', 'Registros de moderación', 'gw-button gw-secondary' ) . $this->link( 'Especial:ListaUsuarios', 'Usuarios y permisos', 'gw-button gw-secondary' ) . $this->link( 'Especial:Versión', 'Versiones y extensiones', 'gw-button gw-secondary' ) . '</div>' );
        $request = MediaWikiServices::getInstance()->getHttpRequestFactory()->create( rtrim( $this->getConfig()->get( 'GuiaWikiAIUrl' ), '/' ) . '/health', [ 'method'=>'GET', 'timeout'=>2, 'connectTimeout'=>1, 'followRedirects'=>false ], __METHOD__ );
        $status = $request->execute();
        $health = $status->isOK() ? json_decode( $request->getContent(), true ) : null;
        $backend = is_array( $health ) && !empty( $health['ok'] ) ? 'Disponible' : 'No disponible';
        $provider = is_array( $health ) && !empty( $health['ready'] ) ? ( ( $health['provider'] ?? '' ) === 'ollama' ? 'Modelo local instalado y disponible, sin clave API' : 'Proveedor configurado; comprobar su cuota y una respuesta real' ) : 'Modelo o proveedor no disponible; revisar la configuración';
        $scanner = is_array( $health ) && !empty( $health['antivirus']['available'] ) ? 'Disponible · ' . ( $health['antivirus']['version'] ?? 'ClamAV' ) : 'No disponible o firmas vencidas; las cargas se bloquean';
        $this->getOutput()->addHTML( '<h2>Protección de archivos</h2><p>' . htmlspecialchars( $scanner ) . '</p>' );
        $this->getOutput()->addHTML( '<h2>Estado de servicios</h2><dl><dt>MediaWiki y MariaDB</dt><dd>Conectados; indicadores obtenidos en esta solicitud.</dd><dt>Backend GuíaIA</dt><dd>' . htmlspecialchars( $backend ) . '</dd><dt>Generación de texto</dt><dd>' . htmlspecialchars( $provider ) . '</dd></dl>' );
    }
}

