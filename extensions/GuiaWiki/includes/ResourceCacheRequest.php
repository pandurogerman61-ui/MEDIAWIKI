<?php
namespace GuiaWiki;

/** Revalidación del proxy local: el resto de la petición conserva el comportamiento nativo. */
class ResourceCacheRequest extends \MediaWiki\Request\WebRequest {
    private string $resourceEtag;

    public function __construct( string $etag ) {
        parent::__construct();
        $this->resourceEtag = $etag;
    }

    public function getHeader( $name, $flags = 0 ) {
        if ( strcasecmp( $name, 'If-None-Match' ) === 0 ) {
            return $flags & self::GETHEADER_LIST ? [ $this->resourceEtag ] : $this->resourceEtag;
        }
        return parent::getHeader( $name, $flags );
    }
}
