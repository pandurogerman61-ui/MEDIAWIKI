CREATE TABLE /*_*/guiawiki_document (
  gd_id BIGINT UNSIGNED NOT NULL PRIMARY KEY AUTO_INCREMENT,
  gd_owner BIGINT UNSIGNED NOT NULL,
  gd_name VARBINARY(255) NOT NULL,
  gd_storage VARBINARY(100) NOT NULL,
  gd_mime VARBINARY(100) NOT NULL,
  gd_size BIGINT UNSIGNED NOT NULL,
  gd_sha256 VARBINARY(64) NOT NULL,
  gd_groups BLOB NOT NULL,
  gd_created BINARY(14) NOT NULL,
  INDEX gd_owner_created (gd_owner, gd_created)
) /*$wgDBTableOptions*/;

