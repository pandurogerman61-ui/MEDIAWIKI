<?php
if ( !defined( 'MEDIAWIKI' ) ) { exit; }
$wgSitename = 'GuíaWiki Amazonía';
$wgMetaNamespace = 'GuíaWiki';
$wgScriptPath = '';
$wgArticlePath = '/index.php?title=$1';
$wgServer = getenv( 'WIKI_SERVER' ) ?: 'http://localhost:8080';
$wgLanguageCode = 'es';
$wgLocaltimezone = 'America/Lima';
// Fuentes, licencias y documentos enlazados por URL conservan abierta la lectura de la wiki.
// MediaWiki añade noreferrer y noopener al utilizar _blank.
$wgExternalLinkTarget = '_blank';
$wgDBtype = 'mysql';
$wgDBserver = getenv( 'DB_HOST' ) ?: 'db';
$wgDBport = (int)( getenv( 'DB_PORT' ) ?: 3306 );
$wgDBname = getenv( 'DB_NAME' ) ?: 'guiawiki';
$wgDBuser = getenv( 'DB_USER' ) ?: 'guiawiki';
$wgDBpassword = getenv( 'DB_PASSWORD' );
$wgDBprefix = '';
$wgDBTableOptions = 'ENGINE=InnoDB, DEFAULT CHARSET=binary';
$wgSecretKey = getenv( 'WIKI_SECRET_KEY' );
$wgUpgradeKey = getenv( 'WIKI_UPGRADE_KEY' );
if ( !$wgSecretKey || !$wgDBpassword ) { throw new RuntimeException( 'Faltan secretos del entorno.' ); }
$wgMainCacheType = CACHE_DB;
$wgSessionCacheType = CACHE_DB;
// Mensajes y metadatos de interfaz en disco privado; nunca respuestas de usuarios.
$wgCacheDirectory = getenv( 'GUIAWIKI_CACHE_DIR' ) ?: '/opt/guiawiki/cache';
$wgLocalisationCacheConf['store'] = 'array';
$wgLocalisationCacheConf['storeDirectory'] = $wgCacheDirectory . '/l10n';
$wgPasswordSender = 'no-reply@example.invalid';
$wgEnableEmail = false;
$wgEmergencyContact = '';
$wgEnableUploads = true;
$wgFileExtensions = [ 'png', 'gif', 'jpg', 'jpeg', 'webp', 'pdf' ];
$wgStrictFileExtensions = true;
$wgVerifyMimeType = true;
$wgMaxUploadSize = 10 * 1024 * 1024;
$wgUploadDirectory = getenv( 'WIKI_UPLOAD_DIR' ) ?: "$IP/images";
$wgUploadPath = '/images';
$wgUseImageMagick = false;
$wgShellRestrictionMethod = false;
$wgShowExceptionDetails = false;
$wgShowDBErrorBacktrace = false;
$wgShowSQLErrors = false;
$wgCookieHttpOnly = true;
$wgCookieSameSite = 'Lax';
$wgCookieSecure = str_starts_with( $wgServer, 'https://' );
$wgForceHTTPS = $wgCookieSecure;
$wgRightsText = 'Creative Commons Atribución-CompartirIgual 4.0';
$wgRightsUrl = 'https://creativecommons.org/licenses/by-sa/4.0/deed.es';
$wgRightsIcon = '/extensions/GuiaWiki/resources/license.svg';
$wgLogo = '/extensions/GuiaWiki/resources/logo.svg';
$wgLogos = [ '1x' => $wgLogo, 'icon' => $wgLogo ];
wfLoadSkin( 'Vector' );
wfLoadSkin( 'Citizen' );
$wgDefaultSkin = 'citizen';
$wgCitizenThemeDefault = 'light';
$wgCitizenThemeColor = '#142F27';
$wgCitizenEnablePreferences = false;
$wgCitizenEnableManifest = false;
$wgCitizenEnableDrawerSiteStats = false;
$wgCitizenHeaderPosition = 'top';
$wgCitizenHeaderPositionMobile = 'top';
$wgVectorResponsive = true;
// La cabecera permanece visible en la distribución de GuíaWiki.
$wgVectorStickyHeader = [ 'logged_in'=>false, 'logged_out'=>false ];
// Los menús nativos siguen disponibles; por defecto no ocupan columnas laterales.
foreach ( [ 'vector-main-menu-pinned', 'vector-page-tools-pinned', 'vector-toc-pinned', 'vector-appearance-pinned' ] as $preference ) {
    $wgDefaultUserOptions[$preference] = 0;
}
wfLoadExtension( 'Cite' );
wfLoadExtension( 'ParserFunctions' );
wfLoadExtension( 'VisualEditor' );
wfLoadExtension( 'Linter' );
wfLoadExtension( 'DiscussionTools' );
wfLoadExtension( 'Echo' );
$wgEchoEnableEmailBatch = false;
$wgEchoUseJobQueue = false;
$wgDiscussionToolsEnable = true;
$wgDiscussionToolsBeta = false;
$wgFragmentMode = [ 'html5', 'legacy' ];
$wgVisualEditorEnableWikitext = true;
$wgVisualEditorShowBetaWelcome = false;
$wgGroupPermissions['*']['read'] = true;
$wgGroupPermissions['user']['read'] = true;
$allowAnonymousDemoEdits = getenv( 'GUIAWIKI_ALLOW_ANONYMOUS_EDITS' ) === 'true';
$wgGroupPermissions['*']['edit'] = $allowAnonymousDemoEdits;
$wgGroupPermissions['*']['createpage'] = $allowAnonymousDemoEdits;
$wgGroupPermissions['*']['createtalk'] = $allowAnonymousDemoEdits;
$wgGroupPermissions['*']['upload'] = false;
// Las cuentas empresariales las crea el administrador; apertura sólo por decisión explícita.
$wgGroupPermissions['*']['createaccount'] = getenv( 'GUIAWIKI_ALLOW_REGISTRATION' ) === 'true';
$wgGroupPermissions['sysop']['createaccount'] = true;
$wgGroupPermissions['user']['edit'] = true;
$wgGroupPermissions['user']['createpage'] = true;
$wgGroupPermissions['user']['createtalk'] = true;
$wgGroupPermissions['user']['upload'] = false;
$wgGroupPermissions['guia']['edit'] = true;
$wgGroupPermissions['coordinador']['protect'] = true;
$wgGroupPermissions['coordinador']['guiawiki-coordinate'] = true;
$wgGroupPermissions['moderador']['rollback'] = true;
$wgGroupPermissions['moderador']['protect'] = true;
$wgGroupPermissions['moderador']['block'] = true;
$wgGroupPermissions['moderador']['delete'] = true;
$wgGroupPermissions['sysop']['guiawiki-coordinate'] = true;
$wgNamespaceProtection[NS_PROJECT] = [ 'guiawiki-coordinate' ];
wfLoadExtension( 'GuiaWiki', getenv( 'GUIAWIKI_EXTENSION_JSON' ) ?: "$IP/extensions/GuiaWiki/extension.json" );
$wgGuiaWikiAIUrl = getenv( 'GUIAIA_URL' ) ?: 'http://guiaia:8000';
$wgGuiaWikiAIToken = getenv( 'GUIAIA_SHARED_TOKEN' ) ?: '';
$wgGuiaWikiPrivateDir = getenv( 'GUIAWIKI_PRIVATE_DIR' ) ?: '/opt/guiawiki/private';
$wgGuiaWikiReferenceData = is_file( dirname( __DIR__ ) . '/data/field-guide.json' )
    ? dirname( __DIR__ ) . '/data/field-guide.json' : '/opt/guiawiki/data/field-guide.json';
$wgGroupPermissions['sysop']['guiawiki-private-admin'] = true;
$wgLogTypes[] = 'guiawiki-private';
$wgLogRestrictions['guiawiki-private'] = 'guiawiki-private-admin';
$wgRateLimits['edit']['user'] = [ 30, 60 ];
$wgRateLimits['createaccount']['ip'] = [ 3, 3600 ];
$wgRateLimits['guiaia']['user'] = [ 10, 60 ];
$wgDefaultUserOptions['guiawiki-personalization'] = '0';
$wgDefaultUserOptions['guiawiki-interests'] = '';
// En local se procesa la cola nativa; Docker la atiende con el servicio jobs.
$wgJobRunRate = getenv( 'GUIAWIKI_JOB_RUN_RATE' ) === '0' ? 0 : 1;

if ( getenv( 'GUIAWIKI_PUBLIC_PREVIEW_ORIGIN' ) ) {
    $wgReadOnly = 'Vista temporal de sólo lectura. La edición está disponible en la instalación local.';
    $wgGroupPermissions['*']['read'] = true;
    $wgGroupPermissions['*']['createaccount'] = false;
    $wgParserCacheType = CACHE_NONE;
}

