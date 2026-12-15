"""Caché local por HTTP real: privacidad, ETag, expiración e invalidación. Datos temporales."""
import gzip,json,os,socket,subprocess,tempfile,time,unittest,urllib.error,urllib.request
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent


class ResourceCacheTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp=tempfile.TemporaryDirectory();cls.directory=Path(cls.temp.name).resolve()
        cls.web=cls.directory/'web';cls.web.mkdir();cls.cache=cls.directory/'cache';cls.cache.mkdir()
        (cls.cache/'revision.txt').write_text('a'*64)
        (cls.web/'version.txt').write_text('a')
        (cls.web/'load.php').write_text('''<?php
if (isset($GLOBALS['guiaWikiResourceCacheHeaders'])) { header_register_callback($GLOBALS['guiaWikiResourceCacheHeaders']); }
$module=$_GET['modules']??'';
header('Content-Type: application/javascript');
header('Cache-Control: '.($module==='fixture.private'||($module==='fixture.privacy'&&file_exists(__DIR__.'/private.txt'))?'private, no-store':'public, max-age=60'));
if($module==='fixture.cookie')header('Set-Cookie: fixture=1; HttpOnly');
if($module==='fixture.vary')header('Vary: Cookie');
$version=file_get_contents(__DIR__.'/version.txt');$etag='"fixture-'.$version.'"';header('ETag: '.$etag);
if(($_SERVER['HTTP_IF_NONE_MATCH']??'')===$etag){header('HTTP/1.1 304 Not Modified',true,304);flush();exit;}
echo 'var fixture="'.$version.'";';flush();
''',encoding='utf-8')
        (cls.web/'api.php').write_text('<?php header("Content-Type: application/json");header("Cache-Control: public, max-age=60");echo "{}";')
        with socket.socket() as selection:selection.bind(('127.0.0.1',0));port=selection.getsockname()[1]
        cls.base='http://127.0.0.1:'+str(port)
        env=os.environ.copy();env['GUIAWIKI_HTTP_CACHE_DIR']=str(cls.cache)
        cls.process=subprocess.Popen([str(ROOT/'.runtime/php/php.exe'),'-S','127.0.0.1:'+str(port),'-t',str(cls.web),str(ROOT/'scripts/router.php')],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)
        for _ in range(40):
            try:
                with socket.create_connection(('127.0.0.1',port),timeout=.2):return
            except OSError:time.sleep(.1)
        raise RuntimeError('No arrancó el servidor PHP de prueba.')

    @classmethod
    def tearDownClass(cls):
        cls.process.terminate();cls.process.wait(timeout=10);cls.temp.cleanup()

    def get(self,path,headers=None):
        with urllib.request.urlopen(urllib.request.Request(self.base+path,headers=headers or {}),timeout=8) as response:return response.status,dict(response.headers),response.read()

    def test_public_hit_gzip_and_conditional(self):
        url='/load.php?modules=fixture.public&version=first'
        self.assertEqual(self.get(url)[2],b'var fixture="a";')
        status,headers,body=self.get(url,{'Accept-Encoding':'gzip'})
        self.assertEqual(headers.get('X-GuiaWiki-Resource-Cache'),'HIT');self.assertEqual(gzip.decompress(body),b'var fixture="a";')
        with self.assertRaises(urllib.error.HTTPError) as response:self.get(url,{'If-None-Match':headers['etag']})
        self.assertEqual(response.exception.code,304);self.assertEqual(response.exception.read(),b'')

    def test_expiry_revalidates_real_etag(self):
        url='/load.php?modules=fixture.expiry';self.get(url)
        entries=[]
        for file in self.cache.glob('*.json'):
            data=json.loads(file.read_text());data['stored']=0;file.write_text(json.dumps(data));entries.append(file)
        status,headers,body=self.get(url)
        self.assertEqual(status,200);self.assertEqual(body,b'var fixture="a";');self.assertEqual(headers.get('X-GuiaWiki-Resource-Cache'),'REVALIDATED')

    def test_private_cookie_and_vary_are_not_stored(self):
        for module in ['fixture.private','fixture.cookie','fixture.vary']:
            url='/load.php?modules='+module
            self.get(url);headers=self.get(url)[1]
            self.assertNotEqual(headers.get('X-GuiaWiki-Resource-Cache'),'HIT')

    def test_user_unknown_parameters_and_api_bypass_cache(self):
        for url in ['/load.php?modules=user.options','/load.php?modules=fixture&user=Demo','/load.php?modules=fixture&token=placeholder','/api.php?action=query']:
            self.get(url);self.assertNotEqual(self.get(url)[1].get('X-GuiaWiki-Resource-Cache'),'HIT')

    def test_public_becomes_private_rejects_reuse(self):
        url='/load.php?modules=fixture.privacy';self.get(url)
        for file in self.cache.glob('*.json'):
            data=json.loads(file.read_text());data['stored']=0;file.write_text(json.dumps(data))
        (self.web/'private.txt').write_text('restricted')
        try:
            with self.assertRaises(urllib.error.HTTPError) as response:self.get(url)
            self.assertEqual(response.exception.code,503);self.assertNotIn(b'var fixture',response.exception.read())
        finally:(self.web/'private.txt').unlink()

    def test_revision_and_modified_source_invalidate(self):
        url='/load.php?modules=fixture.changed';self.get(url)
        (self.cache/'revision.txt').write_text('b'*64)
        self.assertNotEqual(self.get(url)[1].get('X-GuiaWiki-Resource-Cache'),'HIT')
        (self.web/'version.txt').write_text('b')
        for file in self.cache.glob('*.json'):
            data=json.loads(file.read_text());data['stored']=0;file.write_text(json.dumps(data))
        self.assertEqual(self.get(url)[2],b'var fixture="b";')
        (self.web/'version.txt').write_text('a');(self.cache/'revision.txt').write_text('a'*64)


if __name__=='__main__':unittest.main(verbosity=2)
