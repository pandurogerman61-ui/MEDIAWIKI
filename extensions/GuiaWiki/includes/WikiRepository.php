<?php
namespace GuiaWiki;

use MediaWiki\MediaWikiServices;
use MediaWiki\Revision\RevisionRecord;
use MediaWiki\Revision\SlotRecord;

/** Datos publicados de MediaWiki; nunca consulta correos ni documentos privados. */
class WikiRepository {
    private $user;
    private $services;
    private $db;

    public function __construct( $user ) {
        $this->user = $user;
        $this->services = MediaWikiServices::getInstance();
        $this->db = $this->services->getConnectionProvider()->getReplicaDatabase();
    }

    public static function date( string $stamp ): string {
        $date = \DateTimeImmutable::createFromFormat( 'YmdHis', $stamp, new \DateTimeZone( 'UTC' ) );
        return $date ? $date->setTimezone( new \DateTimeZone( 'America/Lima' ) )->format( 'd/m/Y H:i' ) : '';
    }

    public function pages( $namespace = NS_MAIN, int $limit = 12, string $query = '', array $categories = [] ): array {
        $builder = $this->db->newSelectQueryBuilder()
            ->select( [ 'page_id', 'page_namespace', 'page_title', 'page_latest', 'page_len', 'rev_timestamp', 'rev_deleted', 'actor_name', 'actor_user' ] )
            ->from( 'page' )->join( 'revision', null, 'rev_id = page_latest' )->join( 'actor', null, 'actor_id = rev_actor' )
            ->where( [ 'page_is_redirect'=>0, 'page_namespace'=>$namespace ] );
        if ( $query !== '' ) { $builder->andWhere( 'CONVERT(page_title USING utf8mb4) COLLATE utf8mb4_unicode_ci ' . $this->db->buildLike( $this->db->anyString(), str_replace( ' ', '_', $query ), $this->db->anyString() ) ); }
        if ( $categories ) {
            $ids = $this->db->newSelectQueryBuilder()->select( 'cl_from' )->from( 'categorylinks' )->where( [ 'cl_to'=>array_map( static fn( $v )=>str_replace( ' ', '_', $v ), $categories ) ] )->caller( __METHOD__ )->fetchFieldValues();
            if ( !$ids ) { return []; }
            $builder->andWhere( [ 'page_id'=>$ids ] );
        }
        $rows = $builder->orderBy( 'rev_timestamp', 'DESC' )->limit( $limit * 2 )->caller( __METHOD__ )->fetchResultSet();
        $items = [];
        foreach ( $rows as $row ) {
            $title = \Title::makeTitle( (int)$row->page_namespace, $row->page_title );
            if ( ( (int)$row->rev_deleted & RevisionRecord::DELETED_TEXT ) || !$this->services->getPermissionManager()->userCan( 'read', $this->user, $title ) ) { continue; }
            $author = ( (int)$row->rev_deleted & RevisionRecord::DELETED_USER ) ? 'Autor no público' : ( $row->actor_user ? $row->actor_name : 'Visitante' );
            $items[] = [ 'id'=>(int)$row->page_id, 'revision'=>(int)$row->page_latest, 'title'=>$title->getText(), 'fullTitle'=>$title->getPrefixedText(),
                'url'=>$title->getLocalURL(), 'history'=>$title->getLocalURL( [ 'action'=>'history' ] ), 'date'=>self::date( $row->rev_timestamp ),
                'author'=>$author, 'initial'=>mb_strtoupper( mb_substr( $author, 0, 1 ) ), 'namespace'=>(int)$row->page_namespace ];
            if ( count( $items ) >= $limit ) { break; }
        }
        return $items;
    }

    public function categories(): array {
        $items = $this->pages( NS_CATEGORY, 40 );
        foreach ( $items as &$item ) { $item['filterUrl'] = \SpecialPage::getTitleFor( 'GuiaWiki', 'wiki' )->getLocalURL( [ 'category'=>$item['title'] ] ); }
        return $items;
    }

    public function topics( string $query = '', int $limit = 30 ): array {
        $items = $this->pages( NS_TALK, 100, $query );
        $topics = [];
        foreach ( $items as $item ) {
            if ( !str_starts_with( $item['title'], 'Comunidad/' ) ) { continue; }
            $item['title'] = substr( $item['title'], strlen( 'Comunidad/' ) );
            $title = \Title::newFromText( $item['fullTitle'] );
            $item['replyUrl'] = $title->getLocalURL( [ 'action'=>'edit', 'section'=>'new' ] );
            $item['commentsKnown'] = false;
            try {
                $store = $this->services->getService( 'DiscussionTools.ThreadItemStore' );
                if ( !$store->isDisabled() ) {
                    $set = $store->findThreadItemsInCurrentRevision( $item['revision'] );
                    $item['comments'] = count( $set->getCommentItems() );
                    $item['commentsKnown'] = true;
                }
            } catch ( \RuntimeException $e ) { /* Se muestra sin contador; no se inventan comentarios. */ }
            $topics[] = $item;
            if ( count( $topics ) >= $limit ) { break; }
        }
        return $topics;
    }

    public function text( $title ): string {
        if ( !$title || !$this->services->getPermissionManager()->userCan( 'read', $this->user, $title ) ) { return ''; }
        $revision = $this->services->getRevisionLookup()->getRevisionByTitle( $title );
        $content = $revision ? $revision->getContent( SlotRecord::MAIN, RevisionRecord::FOR_THIS_USER, $this->user ) : null;
        return $content instanceof \TextContent ? $content->serialize() : '';
    }

    public function profiles( string $query = '' ): array {
        $profiles = $this->pages( NS_USER, 60, $query );
        $result = [];
        foreach ( $profiles as $item ) {
            if ( str_contains( $item['title'], '/' ) ) { continue; }
            $title = \Title::newFromText( $item['fullTitle'] );
            $text = $this->text( $title );
            $user = $this->services->getUserFactory()->newFromName( $item['title'] );
            if ( !$user || !$user->isRegistered() ) { continue; }
            $item['specialty'] = 'Especialidad no publicada';
            $item['languages'] = 'Idiomas no publicados';
            if ( preg_match( "/Especialidad[^:\n]*:\s*'{0,3}\s*([^\n]+)/u", $text, $match ) ) { $item['specialty'] = mb_substr( trim( str_replace( "'''", '', $match[1] ) ), 0, 160 ); }
            if ( preg_match( "/Idiomas[^:\n]*:\s*'{0,3}\s*([^\n]+)/u", $text, $match ) ) { $item['languages'] = mb_substr( trim( str_replace( "'''", '', $match[1] ) ), 0, 100 ); }
            $item['demo'] = str_contains( $text, 'Perfil ficticio' );
            $item['contributions'] = $user->getEditCount();
            $item['contributionsUrl'] = \SpecialPage::getTitleFor( 'Contributions', $user->getName() )->getLocalURL();
            $item['initial'] = mb_strtoupper( mb_substr( $item['title'], 0, 1 ) );
            $result[] = $item;
        }
        return $result;
    }

    public function contributors( $title ): array {
        if ( !$this->services->getPermissionManager()->userCan( 'read', $this->user, $title ) ) { return []; }
        $rows = $this->db->newSelectQueryBuilder()->select( [ 'actor_name', 'actor_user' ] )->from( 'revision' )
            ->join( 'actor', null, 'actor_id = rev_actor' )->where( [ 'rev_page'=>$title->getArticleID(), 'rev_deleted'=>0 ] )
            ->distinct()->limit( 6 )->caller( __METHOD__ )->fetchResultSet();
        $items = [];
        foreach ( $rows as $row ) { $items[] = [ 'name'=>$row->actor_user ? $row->actor_name : 'Visitante' ]; }
        return $items;
    }

    public function related( $title ): array {
        if ( !$this->services->getPermissionManager()->userCan( 'read', $this->user, $title ) ) { return []; }
        $categories = $this->db->newSelectQueryBuilder()->select( 'cl_to' )->from( 'categorylinks' )->where( [ 'cl_from'=>$title->getArticleID() ] )->limit( 8 )->caller( __METHOD__ )->fetchFieldValues();
        if ( !$categories ) { return []; }
        return array_slice( array_values( array_filter( $this->pages( NS_MAIN, 5, '', $categories ), static fn( $item )=>$item['id'] !== $title->getArticleID() ) ), 0, 4 );
    }
}
