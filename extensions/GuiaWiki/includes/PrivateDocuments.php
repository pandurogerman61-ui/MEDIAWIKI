<?php
namespace GuiaWiki;

use MediaWiki\MediaWikiServices;

/** Almacén privado fuera del servidor web; no se crean páginas ni archivos públicos. */
class PrivateDocuments {
    public const GROUPS = [ 'guia', 'coordinador', 'moderador' ];

    public static function directory(): string {
        $path = MediaWikiServices::getInstance()->getMainConfig()->get( 'GuiaWikiPrivateDir' );
        if ( !$path || !is_dir( $path ) ) { throw new \RuntimeException( 'El almacén de documentos privados no está preparado.' ); }
        $resolved = realpath( $path );
        $web = realpath( $GLOBALS['IP'] );
        if ( !$resolved || !$web || str_starts_with( strtolower( $resolved . DIRECTORY_SEPARATOR ), strtolower( $web . DIRECTORY_SEPARATOR ) ) ) {
            throw new \RuntimeException( 'El almacén privado debe estar fuera del directorio web.' );
        }
        return $resolved;
    }

    public static function groups( array $groups ): array {
        foreach ( $groups as $group ) {
            if ( !in_array( $group, self::GROUPS, true ) ) { throw new \RuntimeException( 'Grupo de acceso no permitido.' ); }
        }
        return array_values( array_unique( $groups ) );
    }

    public static function canRead( $row, $user ): bool {
        if ( !$user->isRegistered() || !$user->isAllowed( 'read' ) || $user->getBlock() ) { return false; }
        if ( (int)$row->gd_owner === $user->getId() || $user->isAllowed( 'guiawiki-private-admin' ) ) { return true; }
        $memberships = MediaWikiServices::getInstance()->getUserGroupManager()->getUserGroups( $user );
        $allowed = json_decode( $row->gd_groups, true ) ?: [];
        return count( array_intersect( $memberships, $allowed ) ) > 0;
    }

    public static function get( int $id, $user ) {
        $db = MediaWikiServices::getInstance()->getConnectionProvider()->getPrimaryDatabase();
        $row = $db->newSelectQueryBuilder()->select( '*' )->from( 'guiawiki_document' )->where( [ 'gd_id'=>$id ] )->caller( __METHOD__ )->fetchRow();
        if ( !$row || !self::canRead( $row, $user ) ) { throw new \RuntimeException( 'El documento no está disponible o no tienes permiso para consultarlo.' ); }
        return $row;
    }

    public static function path( $row ): string {
        if ( !preg_match( '/^[a-f0-9]{48}\.(pdf|png|jpg|jpeg|gif|webp)$/D', $row->gd_storage ) ) { throw new \RuntimeException( 'Archivo no disponible.' ); }
        $file = self::directory() . DIRECTORY_SEPARATOR . $row->gd_storage;
        if ( !is_file( $file ) || !hash_equals( $row->gd_sha256, hash_file( 'sha256', $file ) ) ) { throw new \RuntimeException( 'El archivo no está disponible o su integridad no coincide.' ); }
        return $file;
    }

    public static function listing( $user, int $before = 0 ): array {
        if ( !$user->isRegistered() || !$user->isAllowed( 'read' ) || $user->getBlock() ) { return []; }
        $services = MediaWikiServices::getInstance();
        $db = $services->getConnectionProvider()->getPrimaryDatabase();
        $builder = $db->newSelectQueryBuilder()->select( '*' )->from( 'guiawiki_document' );
        if ( !$user->isAllowed( 'guiawiki-private-admin' ) ) {
            $conditions = [ $db->makeList( [ 'gd_owner'=>$user->getId() ], LIST_AND ) ];
            $memberships = $services->getUserGroupManager()->getUserGroups( $user );
            foreach ( array_intersect( self::GROUPS, $memberships ) as $group ) {
                $conditions[] = 'gd_groups ' . $db->buildLike( $db->anyString(), '"' . $group . '"', $db->anyString() );
            }
            $builder->where( $db->makeList( $conditions, LIST_OR ) );
        }
        if ( $before > 0 ) { $builder->where( $db->expr( 'gd_id', '<', $before ) ); }
        $rows = $builder->orderBy( 'gd_id', 'DESC' )->limit( 20 )->caller( __METHOD__ )->fetchResultSet();
        $result = [];
        foreach ( $rows as $row ) {
            if ( self::canRead( $row, $user ) ) { $result[] = $row; }
        }
        return $result;
    }

    public static function upload( $upload, $user, array $groups ): int {
        if ( !$user->isRegistered() || !$user->isAllowed( 'upload' ) || !$user->isAllowed( 'read' ) || $user->getBlock() ) { throw new \RuntimeException( 'No tienes permiso para subir documentos.' ); }
        if ( !$upload->exists() || $upload->getError() !== UPLOAD_ERR_OK || !is_uploaded_file( $upload->getTempName() ) ) { throw new \RuntimeException( 'La carga no llegó correctamente.' ); }
        $name = $upload->getName();
        if ( !$name || mb_strlen( $name ) > 180 || preg_match( '/[\x00-\x1f\\\\\/]/u', $name ) || Moderation::check( $name )['blocked'] ) { throw new \RuntimeException( 'El nombre del archivo no es válido.' ); }
        $groups = self::groups( $groups );
        $extension = strtolower( pathinfo( $name, PATHINFO_EXTENSION ) );
        $mime = ( new \finfo( FILEINFO_MIME_TYPE ) )->file( $upload->getTempName() );
        $allowed = [ 'pdf'=>'application/pdf', 'png'=>'image/png', 'jpg'=>'image/jpeg', 'jpeg'=>'image/jpeg', 'gif'=>'image/gif', 'webp'=>'image/webp' ];
        if ( !isset( $allowed[$extension] ) || $mime !== $allowed[$extension] ) { throw new \RuntimeException( 'El formato y el contenido del archivo no coinciden con los permitidos.' ); }
        if ( $extension !== 'pdf' && !getimagesize( $upload->getTempName() ) ) { throw new \RuntimeException( 'La imagen no es válida.' ); }
        BackendClient::scan( $upload->getTempName() );
        $storage = bin2hex( random_bytes( 24 ) ) . '.' . $extension;
        $path = self::directory() . DIRECTORY_SEPARATOR . $storage;
        $size = filesize( $upload->getTempName() );
        $sha = hash_file( 'sha256', $upload->getTempName() );
        if ( !move_uploaded_file( $upload->getTempName(), $path ) ) { throw new \RuntimeException( 'No se pudo guardar el archivo privado.' ); }
        chmod( $path, 0600 );
        $db = MediaWikiServices::getInstance()->getConnectionProvider()->getPrimaryDatabase();
        try {
            $db->newInsertQueryBuilder()->insertInto( 'guiawiki_document' )->row( [ 'gd_owner'=>$user->getId(), 'gd_name'=>$name, 'gd_storage'=>$storage, 'gd_mime'=>$mime, 'gd_size'=>$size, 'gd_sha256'=>$sha, 'gd_groups'=>json_encode( $groups ), 'gd_created'=>$db->timestamp() ] )->caller( __METHOD__ )->execute();
            $id = (int)$db->insertId();
        } catch ( \Throwable $e ) { unlink( $path ); throw $e; }
        self::audit( $id, 'upload', $user );
        return $id;
    }

    public static function share( int $id, $user, array $groups ): void {
        $row = self::get( $id, $user );
        if ( (int)$row->gd_owner !== $user->getId() && !$user->isAllowed( 'guiawiki-private-admin' ) ) { throw new \RuntimeException( 'Sólo el propietario o administrador puede cambiar el acceso.' ); }
        $groups = self::groups( $groups );
        $db = MediaWikiServices::getInstance()->getConnectionProvider()->getPrimaryDatabase();
        $db->newUpdateQueryBuilder()->update( 'guiawiki_document' )->set( [ 'gd_groups'=>json_encode( $groups ) ] )->where( [ 'gd_id'=>$id ] )->caller( __METHOD__ )->execute();
        self::audit( $id, 'share', $user );
    }

    public static function audit( int $id, string $action, $user ): void {
        $log = new \ManualLogEntry( 'guiawiki-private', $action );
        $log->setPerformer( $user );
        $log->setTarget( \SpecialPage::getTitleFor( 'DocumentosPrivados', (string)$id ) );
        $log->setComment( 'Documento privado #' . $id );
        $log->insert();
    }
}

