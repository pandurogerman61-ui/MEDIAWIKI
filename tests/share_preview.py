"""Verifica la vista compartida sólo en loopback, antes de abrir un túnel."""
import http.cookiejar
import json
from pathlib import Path
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/"scripts"))
import local
import sharing

ORIGIN = "https://prueba-guiawiki.trycloudflare.com"
HOST = urllib.parse.urlparse(ORIGIN).netloc


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args): return None


def preview(path, data=None, headers=None):
    request=urllib.request.Request("http://127.0.0.1:8082"+path,data=urllib.parse.urlencode(data).encode() if data is not None else None,
        headers={"Host":HOST,"X-Forwarded-Proto":"https",**(headers or {})})
    try: response=urllib.request.build_opener(NoRedirect()).open(request,timeout=40)
    except urllib.error.HTTPError as error: response=error
    with response: return response.status,response.read().decode("utf-8",errors="replace"),dict(response.headers)


jar=http.cookiejar.CookieJar()
client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
def api(**params):
    data=urllib.parse.urlencode({"format":"json","formatversion":2,**params}).encode()
    with client.open("http://localhost:8080/api.php",data=data,timeout=40) as response: return json.load(response)


report={"passed":False,"checks":[],"scope":"Loopback, vista de sólo lectura; sin túnel público, sin generación de IA, sin publicaciones ni cargas."}
started=False
try:
    if local.listen(8082) or sharing.active(): raise SystemExit("Detén la vista compartida antes de esta prueba local.")
    env=local.configuration()
    token=api(action="query",meta="tokens",type="login")["query"]["tokens"]["logintoken"]
    assert api(action="login",lgname=env["WIKI_ADMIN"],lgpassword=env["WIKI_ADMIN_PASSWORD"],lgtoken=token)["login"]["result"]=="Success"
    cookie="; ".join(item.name+"="+item.value for item in jar)
    before=api(action="query",meta="siteinfo",siprop="statistics")["query"]["statistics"]
    sharing.launch_preview(ORIGIN); started=True
    code,body,_=preview("/index.php?title=Especial:GuiaWiki")
    assert code==200 and 'gw-welcome' in body
    report["checks"].append("Portada pública y recursos de MediaWiki accesibles en la vista aislada")
    code,body,_=preview("/api.php?action=query&meta=userinfo&uiprop=rights&format=json",headers={"Cookie":cookie})
    identity=json.loads(body)["query"]["userinfo"]
    assert code==200 and identity["id"]==0 and "edit" not in identity["rights"]
    report["checks"].append("Ni siquiera una cookie administradora local inicia sesión en la vista compartida")
    for title in ("Especial:DocumentosPrivados","Especial:DocumentosPrivados/descargar/1"):
        code,_,_=preview("/index.php?"+urllib.parse.urlencode({"title":title}),headers={"Cookie":cookie})
        assert code==403,title
    report["checks"].append("Documentos privados y descarga rechazados aun presentando una sesión local")
    code,body,_=preview("/api.php",{"action":"query","meta":"tokens","format":"json","formatversion":2})
    assert code==200,body[:100]
    csrf=json.loads(body)["query"]["tokens"]["csrftoken"]
    code,body,_=preview("/api.php",{"action":"guiawiki","op":"search","query":"Sandoval","token":csrf,"format":"json","formatversion":2})
    assert code==200 and any(item["title"]=="Lago Sandoval" for item in json.loads(body)["guiawiki"]["items"])
    code,body,_=preview("/api.php",{"action":"guiawiki","op":"status","token":csrf,"format":"json","formatversion":2})
    assert code==200 and json.loads(body)["guiawiki"]["canGenerate"] is False
    report["checks"].append("Búsqueda y estado reales disponibles; generación no autorizada para visitantes")
    for action in ({"action":"edit","title":"Prueba que no se publica","text":"No guardar"},{"action":"login"},{"action":"createaccount"},{"action":"guiawiki","op":"assist"},{"action":"guiawiki","op":"pdf"}):
        code,body,_=preview("/api.php",action,headers={"Cookie":cookie})
        assert code==403 and json.loads(body)["error"]["code"]=="readonlyshare"
    assert preview("/index.php",{"title":"Prueba que no se publica","wpSave":"Guardar"})[0]==403
    report["checks"].append("Edición, registro, login, generación y PDF bloqueados antes de llegar a sus operaciones")
    assert preview("/LocalSettings.php")[0]==404
    assert preview("/index.php?title=Especial:GuiaWiki",headers={"Host":"otro.example"})[0]==403
    code,_,headers=preview("/index.php?title=Especial:GuiaWiki",headers={"X-Forwarded-Proto":"http"})
    assert code==302 and headers["Location"].startswith(ORIGIN)
    report["checks"].append("Configuración no expuesta, origen fijado y redirección HTTPS")
    code,body,_=preview("/api.php?action=query&meta=siteinfo&siprop=general&format=json")
    assert json.loads(body)["query"]["general"]["server"]==ORIGIN
    assert api(action="query",meta="siteinfo",siprop="general")["query"]["general"]["server"]=="http://localhost:8080"
    assert api(action="query",meta="siteinfo",siprop="statistics")["query"]["statistics"]==before
    report["checks"].append("URL compartida correcta, instalación local intacta y estadísticas sin cambios")
    report["passed"]=True
finally:
    if started: sharing.stop()
    (ROOT/"docs/evidencias/share-preview-results.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps(report,ensure_ascii=True,indent=2))
