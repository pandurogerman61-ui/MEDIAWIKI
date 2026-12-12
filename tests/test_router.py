"""HTTP real: el almacén alternativo no puede caer al de la instalación original."""
import os,socket,subprocess,tempfile,time,unittest,urllib.error,urllib.request
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent


class RouterTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp=tempfile.TemporaryDirectory()
        cls.directory=Path(cls.temp.name);cls.web=cls.directory/'web';cls.uploads=cls.directory/'isolated'
        (cls.web/'images').mkdir(parents=True);cls.uploads.mkdir()
        (cls.web/'images/original-only.pdf').write_bytes(b'%PDF-original-fixture')
        cls.content=b'%PDF-isolated-fixture';(cls.uploads/'allowed.pdf').write_bytes(cls.content)
        with socket.socket() as selection:
            selection.bind(('127.0.0.1',0));port=selection.getsockname()[1]
        cls.base='http://127.0.0.1:'+str(port)
        env=os.environ.copy();env['WIKI_UPLOAD_DIR']=str(cls.uploads)
        cls.process=subprocess.Popen([str(ROOT/'.runtime/php/php.exe'),'-S','127.0.0.1:'+str(port),'-t',str(cls.web),str(ROOT/'scripts/router.php')],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)
        for _ in range(40):
            try:
                with socket.create_connection(('127.0.0.1',port),timeout=.2):return
            except OSError:time.sleep(.1)
        cls.process.terminate();cls.process.wait(timeout=10);cls.temp.cleanup()
        raise RuntimeError('No arrancó el servidor PHP aislado de la prueba.')

    @classmethod
    def tearDownClass(cls):
        cls.process.terminate();cls.process.wait(timeout=10);cls.temp.cleanup()

    def test_isolated_file_is_served(self):
        with urllib.request.urlopen(self.base+'/images/allowed.pdf',timeout=5) as response:
            self.assertEqual(response.read(),self.content)

    def test_missing_file_does_not_fall_back_to_original(self):
        with self.assertRaises(urllib.error.HTTPError) as error:
            urllib.request.urlopen(self.base+'/images/original-only.pdf',timeout=5)
        self.assertEqual(error.exception.code,404)

    def test_traversal_and_missing_storage_are_rejected(self):
        for path in ('/images/%2e%2e/web/images/original-only.pdf','/images/missing.pdf'):
            with self.subTest(path=path),self.assertRaises(urllib.error.HTTPError) as error:
                urllib.request.urlopen(self.base+path,timeout=5)
            self.assertEqual(error.exception.code,404)


if __name__=='__main__':unittest.main(verbosity=2)
