"""Pruebas contra MediaWiki real. Crea revisiones de prueba identificadas; no borra datos."""
import http.cookiejar
import json
import os
from pathlib import Path
import sys
import time
import uuid
import urllib.error
import urllib.parse
import urllib.request
import unittest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
import local
BASE = os.getenv("GUIAWIKI_TEST_BASE_URL", "http://localhost:8080").rstrip("/")
_address = urllib.parse.urlparse(BASE)
if _address.scheme != "http" or _address.hostname not in ("localhost", "127.0.0.1") or _address.port not in (8080,8083) or _address.username or _address.password or _address.path or _address.query or _address.fragment:
    raise RuntimeError("Las pruebas con credenciales sólo admiten las instalaciones loopback 8080 y 8083.")


class Client:
    def __init__(self):
        self.http = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.token = None

    def api(self, **params):
        params.update(format="json", formatversion="2", errorformat="plaintext")
        request = urllib.request.Request(BASE + "/api.php", data=urllib.parse.urlencode(params).encode(), headers={"User-Agent": "GuiaWikiIntegration/1.0"})
        with self.http.open(request, timeout=110) as response:
            result = json.load(response)
            if result.get("errors"):
                result["error"] = {"code": result["errors"][0]["code"], "info": result["errors"][0].get("text", "")}
            return result

    def csrf(self):
        if not self.token:
            self.token = self.api(action="query", meta="tokens")["query"]["tokens"]["csrftoken"]
        return self.token

    def login(self, name, password):
        token = self.api(action="query", meta="tokens", type="login")["query"]["tokens"]["logintoken"]
        result = self.api(action="login", lgname=name, lgpassword=password, lgtoken=token)
        if result.get("login", {}).get("result") != "Success":
            raise AssertionError("No fue posible iniciar sesión con la cuenta de prueba.")
        self.token = None

    def edit(self, title, text, summary="Prueba de integración académica"):
        return self.api(action="edit", title=title, text=text, summary=summary, token=self.csrf())

    def tool(self, **data):
        return self.api(action="guiawiki", token=self.csrf(), **data)

    def upload(self, filename, content, text="Archivo académico de prueba"):
        boundary = "guiawiki" + uuid.uuid4().hex
        body = bytearray()
        fields = {"action":"upload","filename":filename,"text":text,"comment":"Prueba académica de carga","ignorewarnings":"1","token":self.csrf(),"format":"json","formatversion":"2","errorformat":"plaintext"}
        for key,value in fields.items():
            body.extend(("--"+boundary+'\r\nContent-Disposition: form-data; name="'+key+'"\r\n\r\n'+value+'\r\n').encode())
        body.extend(("--"+boundary+'\r\nContent-Disposition: form-data; name="file"; filename="'+filename+'"\r\nContent-Type: application/octet-stream\r\n\r\n').encode())
        body.extend(content)
        body.extend(("\r\n--"+boundary+"--\r\n").encode())
        request = urllib.request.Request(BASE+"/api.php",data=bytes(body),headers={"Content-Type":"multipart/form-data; boundary="+boundary})
        with self.http.open(request,timeout=60) as response:
            return json.load(response)


class IntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.env = local.configuration()
        cls.anon, cls.admin, cls.guide, cls.coordinator = Client(), Client(), Client(), Client()
        cls.admin.login(cls.env["WIKI_ADMIN"], cls.env["WIKI_ADMIN_PASSWORD"])
        credentials = json.loads((ROOT / ".runtime/demo-credentials.json").read_text(encoding="utf-8"))
        cls.guide.login("Ana Bosque Demo", credentials["Ana Bosque Demo"])
        cls.coordinator.login("Carlos Collpa Demo", credentials["Carlos Collpa Demo"])
        cls.title = "Prueba académica de integración " + str(int(time.time()))

    def test_01_portal_and_native_statistics(self):
        with urllib.request.urlopen(BASE + "/index.php?title=Especial:GuiaWiki") as response:
            html = response.read().decode()
            self.assertEqual(response.status, 200)
            self.assertIn("El conocimiento", html)
            self.assertIn("gw-professional", html)
            self.assertIn("ext.guiawiki", html)
        stats = self.anon.api(action="query", meta="siteinfo", siprop="statistics")["query"]["statistics"]
        self.assertGreaterEqual(stats["pages"], 75)

    def test_02_anonymous_cannot_write(self):
        result = self.anon.edit(self.title, "Intento de edición anónima.")
        self.assertIn("error", result)

    def test_03_guide_can_publish_and_history_is_real(self):
        result = self.guide.edit(self.title, "Demostración académica: primera revisión. [[Primeros pasos en GuíaWiki]]")
        self.assertEqual(result.get("edit", {}).get("result"), "Success", result)
        result = self.guide.edit(self.title, "Demostración académica: segunda revisión. [[Primeros pasos en GuíaWiki]]")
        self.assertEqual(result.get("edit", {}).get("result"), "Success", result)
        page = self.guide.api(action="query", prop="revisions", titles=self.title, rvprop="ids|user", rvlimit=2)["query"]["pages"][0]
        self.assertEqual(len(page["revisions"]), 2)
        self.assertEqual(page["revisions"][0]["user"], "Ana Bosque Demo")

    def test_04_blocked_edit_creates_no_revision(self):
        before = self.guide.api(action="query", prop="info", titles=self.title)["query"]["pages"][0]["lastrevid"]
        for text in ("eres un idiota", "mensaje con p.u.t.o", "mensaje con m13rd4", "mensaje con i\u200bdiota"):
            with self.subTest(text=text):
                result = self.guide.edit(self.title, text)
                self.assertIn("error", result)
                after = self.guide.api(action="query", prop="info", titles=self.title)["query"]["pages"][0]["lastrevid"]
                self.assertEqual(before, after)

    def test_05_filter_avoids_substring_false_positives(self):
        for text in ("La computadora está disponible", "La disputa se resolvió con respeto", "Registra la ruta y las referencias"):
            result = self.guide.tool(op="moderate", text=text)
            self.assertFalse(result["guiawiki"]["blocked"], result)

    def test_06_summary_is_also_moderated(self):
        result = self.guide.edit(self.title, "Contenido correcto", summary="eres un idiota")
        self.assertIn("error", result)

    def test_07_native_search_and_safe_links(self):
        result = self.anon.tool(op="search", query="Sandoval")
        self.assertIn("guiawiki", result, result)
        self.assertTrue(any("Sandoval" in item["title"] for item in result["guiawiki"]["items"]), result)
        self.assertTrue(all(item["url"].startswith("/") for item in result["guiawiki"]["items"]))

    def test_08_csrf_required(self):
        result = self.guide.api(action="guiawiki", op="moderate", text="Texto correcto")
        self.assertIn("error", result)

    def test_09_anonymous_cannot_use_generative_tools(self):
        result = self.anon.tool(op="assist", task="summarize", title="Lago Sandoval")
        self.assertIn("error", result)
        self.assertEqual(result["error"]["code"], "permissiondenied")

    def test_10_disabled_provider_not_fake_answer(self):
        if self.env.get("AI_API_KEY") or self.env.get("AI_PROVIDER") == "ollama":
            self.skipTest("Proveedor configurado: esta prueba nunca consume una API real.")
        result = self.guide.tool(op="assist", task="summarize", title="Lago Sandoval")
        self.assertIn("error", result)
        self.assertIn("no está configurada", result["error"]["info"])

    def test_11_dashboard_requires_server_permission(self):
        address = BASE + "/index.php?title=Especial:GuiaWiki/admin"
        with self.guide.http.open(address) as response:
            html = response.read().decode()
            self.assertNotIn('class="gw-admin"', html)
        with self.admin.http.open(address) as response:
            self.assertIn('class="gw-admin"', response.read().decode())

    def test_12_private_backend_rejects_direct_calls(self):
        request = urllib.request.Request("http://127.0.0.1:8091/assist", data=b'{}', headers={"Content-Type": "application/json"})
        with self.assertRaises(urllib.error.HTTPError) as error:
            urllib.request.urlopen(request)
        self.assertEqual(error.exception.code, 401)

    def test_13_internal_files_not_served(self):
        for path in ("/.env", "/LocalSettings.php", "/maintenance/run.php", "/extensions/GuiaWiki/includes/ApiGuiaWiki.php"):
            with self.subTest(path=path), self.assertRaises(urllib.error.HTTPError) as error:
                urllib.request.urlopen(BASE + path)
            self.assertEqual(error.exception.code, 404)

    def test_14_institutional_announcements_require_coordinator(self):
        title = "GuíaWiki:Aviso de prueba " + str(int(time.time()))
        self.assertIn("error",self.guide.edit(title,"Aviso académico de prueba."))
        self.assertEqual(self.coordinator.edit(title,"Aviso académico de prueba.").get("edit",{}).get("result"),"Success")

    def test_15_upload_description_is_moderated(self):
        filename = "Prueba-rechazada-"+str(int(time.time()))+".pdf"
        result = self.guide.upload(filename,(ROOT/"data/documentos/Guia-de-bienvenida-demo.pdf").read_bytes(),text="eres un idiota")
        self.assertTrue("errors" in result or "error" in result,result)
        page = self.guide.api(action="query",titles="Archivo:"+filename)["query"]["pages"][0]
        self.assertTrue(page.get("missing"),page)

    def test_16_document_upload_download_and_format_restriction(self):
        filename = "Documento-de-prueba-"+str(int(time.time()))+".pdf"
        content = (ROOT/"data/documentos/Guia-de-bienvenida-demo.pdf").read_bytes()
        result = self.guide.upload(filename,content)
        self.assertEqual(result.get("upload",{}).get("result"),"Success",result)
        image = self.guide.api(action="query",prop="imageinfo",iiprop="url",titles="Archivo:"+filename)["query"]["pages"][0]["imageinfo"][0]
        with urllib.request.urlopen(image["url"],timeout=10) as response:
            self.assertEqual(response.read(),content)
            self.assertEqual(response.headers.get("X-Content-Type-Options"),"nosniff")
        rejected = self.guide.upload("No-permitido.exe",b"MZ academic-test")
        self.assertTrue("errors" in rejected or "error" in rejected,rejected)

    def test_17_discussion_with_signatures_and_different_authors(self):
        title = "Discusión:Comunidad/Auditoría académica " + str(int(time.time()))
        first = self.guide.edit(title,"== Consulta académica de prueba ==\n¿Cómo podemos mejorar esta ficha? --~~~~")
        self.assertEqual(first.get("edit",{}).get("result"),"Success",first)
        response = self.coordinator.api(action="edit",title=title,appendtext="\n: Propongo revisar las fuentes. --~~~~",token=self.coordinator.csrf(),summary="Respuesta académica de prueba")
        self.assertEqual(response.get("edit",{}).get("result"),"Success",response)
        page = self.guide.api(action="query",prop="revisions",titles=title,rvprop="content|user",rvslots="main",rvlimit=2)["query"]["pages"][0]
        self.assertEqual({item["user"] for item in page["revisions"]},{"Ana Bosque Demo","Carlos Collpa Demo"})
        text = page["revisions"][0]["slots"]["main"]["content"]
        self.assertNotIn("~~~~",text)
        self.assertIn("Ana Bosque Demo",text)
        with self.guide.http.open(BASE+"/index.php?title=Especial:GuiaWiki/foros") as response:
            self.assertIn("Auditoría académica",response.read().decode())

    def test_18_restore_creates_new_revision(self):
        page = self.guide.api(action="query",prop="revisions",titles=self.title,rvprop="ids",rvlimit=2)["query"]["pages"][0]
        latest, previous = [item["revid"] for item in page["revisions"]]
        result = self.guide.api(action="edit",title=self.title,undo=latest,undoafter=previous,token=self.guide.csrf(),summary="Restauración académica de prueba")
        self.assertEqual(result.get("edit",{}).get("result"),"Success",result)
        self.assertGreater(result["edit"]["newrevid"],latest)

    def test_19_native_compare_and_contributions(self):
        revisions=self.guide.api(action="query",prop="revisions",titles=self.title,rvprop="ids",rvlimit=3)["query"]["pages"][0]["revisions"]
        diff=self.guide.api(action="compare",fromrev=revisions[-1]["revid"],torev=revisions[-2]["revid"],prop="diff")["compare"]["body"]
        self.assertIn("primera",diff)
        self.assertIn("segunda",diff)
        contributions=self.guide.api(action="query",list="usercontribs",ucuser="Ana Bosque Demo",ucprop="ids|title",uclimit=20)["query"]["usercontribs"]
        self.assertTrue(any(item["title"]==self.title for item in contributions))

    def test_20_registration_is_managed_by_administrator(self):
        anon=self.anon.api(action="query",meta="userinfo",uiprop="rights")["query"]["userinfo"]["rights"]
        admin=self.admin.api(action="query",meta="userinfo",uiprop="rights")["query"]["userinfo"]["rights"]
        self.assertNotIn("createaccount",anon)
        self.assertIn("createaccount",admin)

    def test_21_two_authors_collaborate_on_the_same_article(self):
        result=self.coordinator.api(action="edit",title=self.title,appendtext="\nAporte académico del coordinador con referencia al historial.",summary="Colaboración académica autorizada",token=self.coordinator.csrf())
        self.assertEqual(result.get("edit",{}).get("result"),"Success",result)
        revisions=self.guide.api(action="query",prop="revisions",titles=self.title,rvprop="user",rvlimit=5)["query"]["pages"][0]["revisions"]
        self.assertTrue({'Ana Bosque Demo','Carlos Collpa Demo'}.issubset({item['user'] for item in revisions}))

    def test_22_titles_and_page_moves_are_moderated_before_publication(self):
        bad='Prueba de título idiota '+str(int(time.time()))
        result=self.guide.edit(bad,'Contenido académico de prueba, sin lenguaje prohibido en el cuerpo.')
        self.assertIn('error',result)
        self.assertRegex(result['error']['info'],r'lenguaje (?:no permitido|prohibido)')
        self.assertTrue(self.guide.api(action='query',titles=bad)['query']['pages'][0].get('missing'))
        for title,reason in ((bad,'Traslado académico'),('Prueba de traslado académico '+str(int(time.time())),'eres un idiota')):
            result=self.guide.api(action='move',**{'from':self.title,'to':title,'reason':reason,'token':self.guide.csrf()})
            self.assertIn('error',result)
            self.assertRegex(result['error']['info'],r'lenguaje (?:no permitido|prohibido)')
            self.assertTrue(self.guide.api(action='query',titles=title)['query']['pages'][0].get('missing'))


if __name__ == "__main__":
    unittest.main(verbosity=2)

