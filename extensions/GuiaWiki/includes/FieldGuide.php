<?php
namespace GuiaWiki;

/** Catálogo revisado local. Nunca consulta terceros ni elude la lectura de la revisión nativa. */
class FieldGuide {
    private array $data;
    public function __construct() {
        $path = \MediaWiki\MediaWikiServices::getInstance()->getMainConfig()->get( 'GuiaWikiReferenceData' );
        $this->data = is_string( $path ) && is_file( $path ) ? ( json_decode( file_get_contents( $path ), true ) ?: [] ) : [];
    }

    public static function external( string $url ): bool {
        $parts = parse_url( $url );
        return $parts && ( $parts['scheme'] ?? '' ) === 'https' && !isset( $parts['user'] ) && !isset( $parts['pass'] ) && !isset( $parts['port'] ) && in_array( strtolower( $parts['host'] ?? '' ), [
            'visitaareasnaturales.sernanp.gob.pe', 'bdpi.cultura.gob.pe', 'museozoo.unitru.edu.pe',
            'www.nps.gov', 'api.gbif.org', 'www.gbif.org', 'powo.science.kew.org',
            'commons.wikimedia.org', 'creativecommons.org'
        ], true );
    }

    private static function links( array $sources ): array {
        return array_values( array_filter( $sources, static fn( $s )=>is_array( $s ) && self::external( $s['url'] ?? '' ) ) );
    }

    public function directory(): array { return self::links( $this->data['directory'] ?? [] ); }

    public function matches( string $query ): array {
        $folded = ' ' . preg_replace( '/[^\p{L}\p{N}]+/u', ' ', KnowledgeService::fold( $query ) ) . ' ';
        $titles = [];
        foreach ( $this->data['entries'] ?? [] as $entry ) {
            foreach ( $entry['aliases'] as $alias ) {
                if ( str_contains( $folded, ' ' . KnowledgeService::fold( $alias ) . ' ' ) ) { $titles[] = $entry['title']; break; }
            }
        }
        return $titles;
    }

    /** $raw debe proceder de FOR_THIS_USER y de la comprobación previa de lectura. */
    public function card( $title, string $raw, $context ): ?array {
        foreach ( $this->data['entries'] ?? [] as $entry ) {
            if ( $entry['title'] !== $title->getPrefixedText() || !hash_equals( $entry['content_sha256'], hash( 'sha256', rtrim( $raw ) ) ) ) { continue; }
            $card = array_intersect_key( $entry, array_flip( [ 'name', 'scientific', 'summary', 'facts', 'caution', 'reviewed_at' ] ) );
            $card['sources'] = self::links( $entry['sources'] );
            $image = $entry['image'] ?? null;
            $services = \MediaWiki\MediaWikiServices::getInstance();
            $fileTitle = $image ? \Title::newFromText( $image['file'] ) : null;
            if ( $fileTitle && $services->getPermissionManager()->userCan( 'read', $context->getUser(), $fileTitle ) ) {
                $fileRevision = $services->getRevisionLookup()->getRevisionByTitle( $fileTitle );
                $visible = $fileRevision && $fileRevision->getContent( \MediaWiki\Revision\SlotRecord::MAIN, \MediaWiki\Revision\RevisionRecord::FOR_THIS_USER, $context->getAuthority() );
                $file = $services->getRepoGroup()->findFile( $fileTitle );
                if ( $visible && $file && $file->isLocal() && $file->getSha1() === \Wikimedia\base_convert( $image['sha1'], 16, 36, 31 ) ) {
                    $path = $file->getUrl();
                    if ( str_starts_with( $path, '/' ) && !str_starts_with( $path, '//' ) && self::external( $image['source'] ) ) {
                        $card['image'] = [ 'url'=>$path, 'fileUrl'=>$fileTitle->getLocalURL(), 'credit'=>$image['credit'], 'source'=>$image['source'] ];
                    }
                }
            }
            return $card;
        }
        return null;
    }
}
