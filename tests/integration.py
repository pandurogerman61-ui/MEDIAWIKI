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
BASE = os.getenv("GUIAWIKI_TEST_BASE_URL", "http://127.0.0.1:8080").rstrip("/")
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
        address = BASE + "/index.php?title=Especial:GuiaWiki"

        def assert_sidebar_links_removed(html):
            sidebar_start = html.find('<dialog class="gw-sidebar"')
            sidebar_end = html.find("</dialog>", sidebar_start)
            self.assertGreaterEqual(sidebar_start, 0)
            self.assertGreater(sidebar_end, sidebar_start)
            sidebar = html[sidebar_start:sidebar_end]
            self.assertNotIn("Mi perfil", sidebar)
            self.assertNotIn("Configuración", sidebar)

        with self.anon.http.open(address) as response:
            self.assertEqual(response.status, 200)
            html = response.read().decode()
        self.assertIn("El conocimiento", html)
        self.assertIn("gw-professional", html)
        self.assertIn("Buscar en GuíaWiki", html)
        assert_sidebar_links_removed(html)
        with self.anon.http.open(BASE + "/index.php?title=Especial:Entrar") as response:
            self.assertIn("wpName", response.read().decode())
        with self.guide.http.open(address) as response:
            html = response.read().decode()
            self.assertEqual(response.status, 200)
            self.assertIn("El conocimiento", html)
            self.assertIn("gw-professional", html)
            self.assertIn("ext.guiawiki", html)
            assert_sidebar_links_removed(html)
        stats = self.guide.api(action="query", meta="siteinfo", siprop="statistics")["query"]["statistics"]
        self.assertGreaterEqual(stats["pages"], 75)

    def test_02_anonymous_can_read_and_edit_demo_wiki(self):
        result = self.anon.api(action="query", prop="revisions", titles="Río Madre de Dios", rvprop="ids|content", rvslots="main")
        page = result.get("query", {}).get("pages", [{}])[0]
        self.assertIn("revisions", page)
        self.assertTrue(page["revisions"])

        result = self.anon.tool(op="search", query="Sandoval")
        self.assertIn("guiawiki", result, result)
        self.assertTrue(any("Sandoval" in item["title"] for item in result["guiawiki"]["items"]), result)

        revision = page["revisions"][0]
        result = self.anon.api(
            action="edit",
            title="Río Madre de Dios",
            text=revision["slots"]["main"]["content"],
            baserevid=revision["revid"],
            summary="Comprobación de edición anónima sin cambios",
            token=self.anon.csrf(),
        )
        self.assertTrue(result.get("edit", {}).get("nochange"), result)
        latest = self.anon.api(action="query", prop="info", titles="Río Madre de Dios")["query"]["pages"][0]
        self.assertEqual(latest["lastrevid"], revision["revid"])

        with self.anon.http.open(BASE + "/index.php?title=R%C3%ADo_Madre_de_Dios&action=edit") as response:
            self.assertIn('id="wpTextbox1"', response.read().decode())
        new_title = "Prueba anónima de creación " + uuid.uuid4().hex
        query = urllib.parse.urlencode({"title":new_title, "action":"edit"})
        with self.anon.http.open(BASE + "/index.php?" + query) as response:
            self.assertIn('id="wpTextbox1"', response.read().decode())

        for title in ("Especial:DocumentosPrivados", "Especial:DocumentosPrivados/descargar/1"):
            with self.subTest(title=title):
                try:
                    with self.anon.http.open(BASE + "/index.php?title=" + urllib.parse.quote(title)) as response:
                        self.assertEqual(response.status, 403)
                except urllib.error.HTTPError as error:
                    self.assertEqual(error.code, 403)

    def test_03_admin_can_publish_and_history_is_real(self):
        result = self.admin.edit(self.title, "Demostración académica: primera revisión. [[Primeros pasos en GuíaWiki]]")
        self.assertEqual(result.get("edit", {}).get("result"), "Success", result)
        result = self.admin.edit(self.title, "Demostración académica: segunda revisión. [[Primeros pasos en GuíaWiki]]")
        self.assertEqual(result.get("edit", {}).get("result"), "Success", result)
        page = self.guide.api(action="query", prop="revisions", titles=self.title, rvprop="ids|user", rvlimit=2)["query"]["pages"][0]
        self.assertEqual(len(page["revisions"]), 2)
        self.assertEqual(page["revisions"][0]["user"], self.env["WIKI_ADMIN"])

    def test_04_blocked_edit_creates_no_revision(self):
        before = self.admin.api(action="query", prop="info", titles=self.title)["query"]["pages"][0]["lastrevid"]
        for text in ("eres un idiota", "mensaje con p.u.t.o", "mensaje con m13rd4", "mensaje con i\u200bdiota"):
            with self.subTest(text=text):
                result = self.admin.edit(self.title, text)
                self.assertIn("error", result)
                after = self.admin.api(action="query", prop="info", titles=self.title)["query"]["pages"][0]["lastrevid"]
                self.assertEqual(before, after)

    def test_05_filter_avoids_substring_false_positives(self):
        for text in ("La computadora está disponible", "La disputa se resolvió con respeto", "Registra la ruta y las referencias"):
            result = self.guide.tool(op="moderate", text=text)
            self.assertFalse(result["guiawiki"]["blocked"], result)

    def test_06_summary_is_also_moderated(self):
        result = self.admin.edit(self.title, "Contenido correcto", summary="eres un idiota")
        self.assertIn("error", result)

    def test_07_native_search_and_safe_links(self):
        result = self.guide.tool(op="search", query="Sandoval")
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
        try:
            with self.guide.http.open(address) as response:
                html = response.read().decode()
        except urllib.error.HTTPError as error:
            html = error.read().decode()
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
        result = self.admin.upload(filename,(ROOT/"data/documentos/Guia-de-bienvenida-demo.pdf").read_bytes(),text="eres un idiota")
        self.assertTrue("errors" in result or "error" in result,result)
        page = self.admin.api(action="query",titles="Archivo:"+filename)["query"]["pages"][0]
        self.assertTrue(page.get("missing"),page)

    def test_16_document_upload_download_and_format_restriction(self):
        filename = "Documento-de-prueba-"+str(int(time.time()))+".pdf"
        content = (ROOT/"data/documentos/Guia-de-bienvenida-demo.pdf").read_bytes()
        denied = self.guide.upload("Carga-normal-"+str(int(time.time()))+".pdf",content)
        self.assertTrue("errors" in denied or "error" in denied,denied)
        result = self.admin.upload(filename,content)
        self.assertEqual(result.get("upload",{}).get("result"),"Success",result)
        image = self.admin.api(action="query",prop="imageinfo",iiprop="url",titles="Archivo:"+filename)["query"]["pages"][0]["imageinfo"][0]
        with urllib.request.urlopen(image["url"],timeout=10) as response:
            self.assertEqual(response.read(),content)
            self.assertEqual(response.headers.get("X-Content-Type-Options"),"nosniff")
        rejected = self.admin.upload("No-permitido.exe",b"MZ academic-test")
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
        page = self.admin.api(action="query",prop="revisions",titles=self.title,rvprop="ids",rvlimit=2)["query"]["pages"][0]
        latest, previous = [item["revid"] for item in page["revisions"]]
        result = self.admin.api(action="edit",title=self.title,undo=latest,undoafter=previous,token=self.admin.csrf(),summary="Restauración académica de prueba")
        self.assertEqual(result.get("edit",{}).get("result"),"Success",result)
        self.assertGreater(result["edit"]["newrevid"],latest)

    def test_19_native_compare_and_contributions(self):
        revisions=self.admin.api(action="query",prop="revisions",titles=self.title,rvprop="ids",rvlimit=3)["query"]["pages"][0]["revisions"]
        diff=self.guide.api(action="compare",fromrev=revisions[-1]["revid"],torev=revisions[-2]["revid"],prop="diff")["compare"]["body"]
        self.assertIn("primera",diff)
        self.assertIn("segunda",diff)
        contributions=self.guide.api(action="query",list="usercontribs",ucuser=self.env["WIKI_ADMIN"],ucprop="ids|title",uclimit=20)["query"]["usercontribs"]
        self.assertTrue(any(item["title"]==self.title for item in contributions))

    def test_20_registration_is_managed_by_administrator(self):
        normal=self.guide.api(action="query",meta="userinfo",uiprop="rights")["query"]["userinfo"]["rights"]
        coordinator=self.coordinator.api(action="query",meta="userinfo",uiprop="rights")["query"]["userinfo"]["rights"]
        admin=self.admin.api(action="query",meta="userinfo",uiprop="rights")["query"]["userinfo"]["rights"]
        self.assertNotIn("createaccount",normal)
        self.assertNotIn("guiawiki-admin",normal)
        self.assertNotIn("upload",normal)
        self.assertIn("edit",normal)
        self.assertNotIn("guiawiki-admin",coordinator)
        self.assertIn("createaccount",admin)
        self.assertIn("guiawiki-admin",admin)

    def test_21_normal_accounts_can_edit_forums_and_own_profile_only(self):
        def noop_edit(client, title):
            page = client.api(action="query", prop="revisions", titles=title, rvprop="ids|content", rvslots="main", rvlimit=1)["query"]["pages"][0]
            revision = page["revisions"][0]
            result = client.api(action="edit", title=page["title"], text=revision["slots"]["main"]["content"], baserevid=revision["revid"], token=client.csrf(), summary="Comprobación de permisos sin cambios")
            latest = client.api(action="query", prop="revisions", titles=page["title"], rvprop="ids", rvlimit=1)["query"]["pages"][0]["revisions"][0]["revid"]
            self.assertEqual(latest, revision["revid"])
            return result

        self.assertEqual(noop_edit(self.guide, "Talk:Comunidad/Experiencias_profesionales").get("edit", {}).get("result"), "Success")
        self.assertEqual(noop_edit(self.guide, "User:Ana_Bosque_Demo").get("edit", {}).get("result"), "Success")
        self.assertEqual(noop_edit(self.guide, "User:Carlos_Collpa_Demo").get("error", {}).get("code"), "guiawiki-admin-edit-only")
        self.assertEqual(noop_edit(self.guide, "Lago Sandoval").get("error", {}).get("code"), "guiawiki-admin-edit-only")
        self.assertEqual(noop_edit(self.guide, "File:Guia-de-bienvenida-demo.pdf").get("error", {}).get("code"), "guiawiki-admin-edit-only")
        self.assertEqual(noop_edit(self.admin, "Lago Sandoval").get("edit", {}).get("result"), "Success")

    def test_22_titles_and_page_moves_are_moderated_before_publication(self):
        bad='Prueba de título idiota '+str(int(time.time()))
        result=self.admin.edit(bad,'Contenido académico de prueba, sin lenguaje prohibido en el cuerpo.')
        self.assertIn('error',result)
        self.assertRegex(result['error']['info'],r'lenguaje (?:no permitido|prohibido)')
        self.assertTrue(self.admin.api(action='query',titles=bad)['query']['pages'][0].get('missing'))
        for title,reason in ((bad,'Traslado académico'),('Prueba de traslado académico '+str(int(time.time())),'eres un idiota')):
            result=self.admin.api(action='move',**{'from':self.title,'to':title,'reason':reason,'token':self.admin.csrf()})
            self.assertIn('error',result)
            self.assertRegex(result['error']['info'],r'lenguaje (?:no permitido|prohibido)')
            self.assertTrue(self.admin.api(action='query',titles=title)['query']['pages'][0].get('missing'))

    def test_23_role_specific_controls_are_hidden(self):
        wiki_url = BASE + "/index.php?title=Especial:GuiaWiki/wiki"
        documents_url = BASE + "/index.php?title=Especial:GuiaWiki/documentos"
        with self.guide.http.open(wiki_url) as response:
            normal_wiki = response.read().decode()
        with self.admin.http.open(wiki_url) as response:
            admin_wiki = response.read().decode()
        with self.guide.http.open(documents_url) as response:
            normal_documents = response.read().decode()
        with self.admin.http.open(documents_url) as response:
            admin_documents = response.read().decode()
        self.assertNotIn('data-gw-action="create"', normal_wiki)
        self.assertIn('data-gw-action="create"', admin_wiki)
        self.assertNotIn(">Subir un documento</a>", normal_documents)
        self.assertIn(">Subir un documento</a>", admin_documents)

    def test_24_normal_users_cannot_change_private_document_access(self):
        body = urllib.parse.urlencode({
            "operation":"share", "document":"1", "confirmation":"publish", "token":self.guide.csrf()
        }).encode()
        request = urllib.request.Request(BASE + "/index.php?title=Especial:DocumentosPrivados", data=body)
        with self.guide.http.open(request) as response:
            html = response.read().decode()
        self.assertIn("administración puede cambiar el acceso", html)

    def test_25_normal_users_can_open_forum_editor_but_not_article_editor(self):
        forum_title = "Talk:Comunidad/Permiso-foro-" + uuid.uuid4().hex
        article_title = "Prueba de permiso de artículo " + uuid.uuid4().hex

        def editor_html(client, title):
            query = urllib.parse.urlencode({"title":title, "action":"edit"})
            request = urllib.request.Request(BASE + "/index.php?" + query)
            try:
                with client.http.open(request) as response:
                    return response.read().decode()
            except urllib.error.HTTPError as error:
                return error.read().decode()

        self.assertIn('id="wpTextbox1"', editor_html(self.guide, forum_title))
        self.assertNotIn('id="wpTextbox1"', editor_html(self.guide, article_title))
        self.assertIn('id="wpTextbox1"', editor_html(self.admin, article_title))


if __name__ == "__main__":
    unittest.main(verbosity=2)

