<?php
namespace GuiaWiki;

use MediaWiki\MediaWikiServices;

class ContributionPolicy {
    public static function articles( $user ): bool {
        if ( $user->getBlock() || !$user->isAllowed( 'edit' ) ) { return false; }
        if ( $user->isAllowed( 'guiawiki-admin' ) ) { return true; }
        if ( !$user->isRegistered() ) { return getenv( 'GUIAWIKI_ALLOW_ANONYMOUS_EDITS' ) === 'true'; }
        $groups = MediaWikiServices::getInstance()->getUserGroupManager()->getUserGroups( $user );
        return (bool)array_intersect( $groups, [ 'guia', 'coordinador', 'moderador' ] );
    }
}
