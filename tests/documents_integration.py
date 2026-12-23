"""Pruebas reales de ClamAV, extracción y aislamiento de documentos por usuario."""
import hashlib
import json
from pathlib import Path
import re
import sys
import time
import unittest
import urllib.error
import urllib.parse
import urllib.request
import uuid

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/"tests"))
from integration import Client,BASE
sys.path.insert(0,str(ROOT/"scripts"))
import local


class DocumentTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        credentials=json.loads((ROOT/".runtime/demo-credentials.json").read_text(encoding="utf-8"))
        cls.owner,cls.peer,cls.coordinator,cls.anon=Client(),Client(),Client(),Client()
        for client,name in ((cls.peer,"Luis Río Demo"),(cls.coordinator,"Carlos Collpa Demo")):
            client.login(name,credentials[name])
        cls.env=local.configuration()
        cls.owner.login(cls.env['WIKI_ADMIN'],cls.env['WIKI_ADMIN_PASSWORD'])
        cls.pdf=(ROOT/"data/documentos/Guia-de-bienvenida-demo.pdf").read_bytes()
        cls.filename="Confidencial-demo-"+uuid.uuid4().hex[:12]+".pdf"
        cls.docid=None

    def private_post(self,client,fields,content=None):
        boundary="gw"+uuid.uuid4().hex
        body=bytearray()
        for key,value in fields:
            body.extend(("--"+boundary+'\r\nContent-Disposition: form-data; name="'+key+'"\r\n\r\n'+str(value)+'\r\n').encode())
        if content is not None:
            body.extend(("--"+boundary+'\r\nContent-Disposition: form-data; name="document"; filename="'+self.filename+'"\r\nContent-Type: application/pdf\r\n\r\n').encode()+content+b"\r\n")
        body.extend(("--"+boundary+"--\r\n").encode())
        request=urllib.request.Request(BASE+"/index.php?title=Especial:DocumentosPrivados",data=bytes(body),headers={"Content-Type":"multipart/form-data; boundary="+boundary})
        with client.http.open(request,timeout=110) as response:
            return response.read().decode()

    def test_01_clamav_actual_clean_and_eicar(self):
        with urllib.request.urlopen("http://127.0.0.1:8091/health") as response:
            status=json.load(response)
        self.assertTrue(status["antivirus"]["available"])
        headers={"Authorization":"Bearer "+self.env["GUIAIA_SHARED_TOKEN"],"Content-Type":"application/octet-stream"}
        with urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8091/scan",data=self.pdf,headers=headers),timeout=60) as response:
            self.assertTrue(json.load(response)["clean"])
        # Cadena de prueba antivirus estándar; se mantiene en memoria, no es malware ejecutable.
        eicar=b"X5O!P%@AP[4"+bytes([92])+b"PZX54(P^)7CC)7}"+bytes([36])+b"EICAR-STANDARD-ANTIVIRUS-TEST-FILE!"+bytes([36])+b"H+H*"
        with self.assertRaises(urllib.error.HTTPError) as error:
            urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8091/scan",data=eicar,headers=headers),timeout=60)
        self.assertEqual(json.load(error.exception)["error"],"malware_detected")

    def test_02_public_pdf_extraction_real(self):
        result=self.owner.tool(op="pdf",title="Archivo:Guia-de-bienvenida-demo.pdf",pdfmode="extract")
        self.assertIn("guiawiki",result,result)
        self.assertIn("GUIAWIKI AMAZONIA",result["guiawiki"]["text"])
        self.assertEqual(result["guiawiki"]["pages"],1)
        self.assertFalse(result["guiawiki"].get("generated",False))

    def test_03_private_upload_and_visibility(self):
        html=self.private_post(self.owner,[("token",self.owner.csrf()),("confirmation","publish"),("groups[]","coordinador")],self.pdf)
        self.assertIn(self.filename,html)
        self.assertIn("La operación se completó",html)
        # Encontrar el identificador del artículo que contiene únicamente nuestro archivo.
        match=re.search(r'<article[^>]*>\s*<h3>'+re.escape(self.filename)+r'</h3>.*?data-document-id="([0-9]+)"',html,re.S)
        self.assertIsNotNone(match,html[:1000])
        type(self).docid=int(match.group(1))
        for client,visible in ((self.peer,False),(self.coordinator,True)):
            with client.http.open(BASE+"/index.php?title=Especial:DocumentosPrivados") as response:
                self.assertEqual(self.filename in response.read().decode(),visible)
        with self.assertRaises(urllib.error.HTTPError) as error:
            self.anon.http.open(BASE+"/index.php?title=Especial:DocumentosPrivados")
        self.assertEqual(error.exception.code,403)

    def test_04_private_direct_download_and_ai_enforce_acl(self):
        self.assertIsNotNone(self.docid)
        url=BASE+"/index.php?"+urllib.parse.urlencode({"title":"Especial:DocumentosPrivados/descargar/"+str(self.docid)})
        with self.owner.http.open(url) as response:
            self.assertEqual(hashlib.sha256(response.read()).hexdigest(),hashlib.sha256(self.pdf).hexdigest())
            self.assertIn("no-store",response.headers.get("Cache-Control",""))
        for client in (self.peer,self.anon):
            with self.assertRaises(urllib.error.HTTPError) as error:
                client.http.open(url)
            self.assertIn(error.exception.code,(403,404))
            self.assertIn("error",client.tool(op="pdf",document=self.docid,pdfmode="extract"))
        result=self.owner.tool(op="pdf",document=self.docid,pdfmode="extract")
        self.assertIn("GUIAWIKI AMAZONIA",result["guiawiki"]["text"])
        result=self.owner.tool(op="pdf",document=self.docid,pdfmode="summarize")
        self.assertIn("Confirma expresamente",result["error"]["info"])

    def test_05_no_public_index_or_direct_storage_leak(self):
        for client in (self.anon,self.peer):
            result=client.api(action="query",titles="Archivo:"+self.filename)["query"]["pages"][0]
            self.assertTrue(result.get("missing"))
            result=client.tool(op="search",query=self.filename,searchmode="traditional")
            self.assertFalse(result["guiawiki"]["items"])
            expanded=client.tool(op="search",query=self.filename)
            self.assertNotIn(self.filename,json.dumps(expanded['guiawiki']['items'],ensure_ascii=False))
        for path in ("/.runtime/private/","/private/"+self.filename,"/images/"+self.filename):
            with self.assertRaises(urllib.error.HTTPError):
                urllib.request.urlopen(BASE+path)

    def test_06_change_acl_only_admin_and_revocation(self):
        fields=[("token",self.peer.csrf()),("confirmation","publish"),("operation","share"),("document",self.docid),("groups[]","guia")]
        html=self.private_post(self.peer,fields)
        self.assertIn("Sólo la administración puede cambiar el acceso",html)
        fields=[("token",self.owner.csrf()),("confirmation","publish"),("operation","share"),("document",self.docid)]
        html=self.private_post(self.owner,fields)
        self.assertIn("La operación se completó",html)
        self.assertIn("error",self.coordinator.tool(op="pdf",document=self.docid,pdfmode="extract"))

    def test_07_csrf_and_confirmation_required(self):
        html=self.private_post(self.owner,[("confirmation","publish")],self.pdf)
        self.assertIn("sesión del formulario venció",html)
        html=self.private_post(self.owner,[("token",self.owner.csrf())],self.pdf)
        self.assertIn("Confirma la carga",html)


if __name__=="__main__":
    unittest.main(verbosity=2)

