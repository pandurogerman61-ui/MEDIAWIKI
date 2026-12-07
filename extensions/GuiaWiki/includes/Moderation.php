<?php
namespace GuiaWiki;

/** Filtro determinista. No es un clasificador de IA ni sustituye al moderador. */
class Moderation {
    public const TERMS = [ 'mierda', 'puta', 'puto', 'carajo', 'imbecil', 'idiota', 'cabron', 'joder', 'pendejo' ];

    public static function normalize( string $text ): string {
        $text = mb_strtolower( $text, 'UTF-8' );
        $text = strtr( $text, [ 'á'=>'a', 'é'=>'e', 'í'=>'i', 'ó'=>'o', 'ú'=>'u', 'ü'=>'u', '0'=>'o', '1'=>'i', '3'=>'e', '4'=>'a', '@'=>'a', '5'=>'s', '$'=>'s', '7'=>'t' ] );
        $text = preg_replace( '/[\x{200B}-\x{200D}\x{FEFF}\p{M}]/u', '', $text );
        return $text;
    }

    public static function check( string $text ): array {
        $text = self::normalize( $text );
        $matches = [];
        foreach ( self::TERMS as $term ) {
            $pattern = '/(?<![\p{L}\p{N}])' . implode( '[\p{Z}\p{P}\p{S}_]*', array_map( static fn( $c ) => preg_quote( $c, '/' ) . '+', str_split( $term ) ) ) . '(?![\p{L}\p{N}])/u';
            if ( preg_match( $pattern, $text ) ) {
                $matches[] = $term;
            }
        }
        return [ 'blocked' => count( $matches ) > 0, 'matches' => $matches, 'method' => 'rules' ];
    }
}

