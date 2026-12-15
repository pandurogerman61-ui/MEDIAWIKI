<?php
namespace GuiaWiki;

/** Misma colección y renderizador nativos; evita una petición PHP por icono. */
class CitizenIconsModule extends \MediaWiki\ResourceLoader\OOUIIconPackModule {
    public function __construct( array $options = [], $localBasePath = null ) {
        $options['useDataURI'] = true;
        parent::__construct( $options, $localBasePath );
    }
}
