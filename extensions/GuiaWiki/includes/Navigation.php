<?php
namespace GuiaWiki;

use MediaWiki\Html\TemplateParser;

class Navigation {
    public static function items( $user ): array {
        $items = [
            [ 'Inicio', 'Especial:GuiaWiki', 'home' ], [ 'Explorar Wiki', 'Especial:GuiaWiki/wiki', 'book' ],
            [ 'Rutas y destinos', 'Especial:GuiaWiki/destinos', 'route' ], [ 'Flora y fauna', 'Especial:GuiaWiki/naturaleza', 'leaf' ],
            [ 'Foros de discusión', 'Especial:GuiaWiki/foros', 'messages' ], [ 'Comunidad de guías', 'Especial:GuiaWiki/comunidad', 'users' ],
            [ 'Biblioteca documental', 'Especial:GuiaWiki/documentos', 'files' ],
            [ 'Capacitación', 'Especial:GuiaWiki/capacitacion', 'book' ],
            [ 'GuíaIA', 'Especial:GuiaWiki/ayuda', 'spark' ], [ 'Mi espacio de trabajo', 'Especial:GuiaWiki/espacio', 'user' ]
        ];
        if ( $user->isAllowed( 'guiawiki-admin' ) ) { $items[] = [ 'Administración', 'Especial:GuiaWiki/admin', 'settings' ]; }
        return array_map( static function ( $item ) { return [ 'label'=>$item[0], 'title'=>$item[1], 'url'=>\Title::newFromText( $item[1] )->getLocalURL(), 'icon'=>$item[2] ]; }, $items );
    }

    public static function sidebar( $user, $current ): string {
        $items = self::items( $user );
        foreach ( $items as &$item ) { $item['active'] = $current->equals( \Title::newFromText( $item['title'] ) ); }
        return ( new TemplateParser( dirname( __DIR__ ) . '/templates' ) )->processTemplate( 'Sidebar', [ 'items'=>$items, 'home'=>\SpecialPage::getTitleFor( 'GuiaWiki' )->getLocalURL() ] );
    }
}
