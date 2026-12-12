"""Respaldo: rechazar rutas peligrosas e integridad alterada antes de importar SQL."""
import io,json,sys,tarfile,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'scripts'))
from backup_validation import sha256,validate_backup


class BackupTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.root=Path(self.temp.name)
        (self.root/'database.sql').write_text('CREATE TABLE sample(id INT);\n',encoding='utf-8')
        (self.root/'manifest.json').write_text('{}',encoding='utf-8')
        self.archive('images/item.pdf')

    def tearDown(self):
        self.temp.cleanup()

    def archive(self,name,kind=tarfile.REGTYPE):
        with tarfile.open(self.root/'images.tar.gz','w:gz') as archive:
            member=tarfile.TarInfo(name);member.type=kind
            if kind==tarfile.REGTYPE:
                member.size=4;archive.addfile(member,io.BytesIO(b'test'))
            else:
                member.linkname='outside';archive.addfile(member)

    def test_own_backup_and_legacy_manifest(self):
        self.assertEqual(validate_backup(self.root),{})

    def test_archive_paths_and_links_rejected(self):
        for name in ('../escape','images/../../escape','/images/absolute','private/other','images\\escape','images/C:escape','images'):
            with self.subTest(name=name):
                self.archive(name)
                with self.assertRaises(ValueError):validate_backup(self.root)
        for kind in (tarfile.SYMTYPE,tarfile.LNKTYPE,tarfile.FIFOTYPE):
            self.archive('images/link',kind)
            with self.assertRaises(ValueError):validate_backup(self.root)

    def test_sql_cannot_select_another_database(self):
        for line in ('USE other;','DROP DATABASE other;','CREATE DATABASE other;'):
            (self.root/'database.sql').write_text(line,encoding='utf-8')
            with self.assertRaises(ValueError):validate_backup(self.root)

    def test_checksum_detects_tampering(self):
        manifest={'files_sha256':{name:sha256(self.root/name) for name in ('database.sql','images.tar.gz')}}
        (self.root/'manifest.json').write_text(json.dumps(manifest),encoding='utf-8')
        self.assertEqual(validate_backup(self.root),manifest)
        (self.root/'database.sql').write_text('ALTER TABLE sample ADD value INT;',encoding='utf-8')
        with self.assertRaises(ValueError):validate_backup(self.root)

    def test_incomplete_backup(self):
        (self.root/'database.sql').unlink()
        with self.assertRaises(ValueError):validate_backup(self.root)

    def test_malformed_or_incomplete_checksums(self):
        for values in ([],{'database.sql':42},{'database.sql':'a'*64}, {'unknown':'a'*64}):
            (self.root/'manifest.json').write_text(json.dumps({'files_sha256':values}),encoding='utf-8')
            with self.assertRaises(ValueError):validate_backup(self.root)


if __name__=='__main__':unittest.main(verbosity=2)
