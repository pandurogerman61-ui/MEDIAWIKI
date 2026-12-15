"""Verificación real de IA local desde MediaWiki; no utiliza transportes simulados."""
import json
import sys
import time
import re
import urllib.request
import local

env = local.configuration()
if env.get("AI_PROVIDER") != "ollama" or env.get("AI_ALLOW_EXTERNAL", "false") != "false":
    raise SystemExit("Esta prueba requiere Ollama local y AI_ALLOW_EXTERNAL=false.")
with urllib.request.urlopen("http://127.0.0.1:8091/health", timeout=5) as response:
    health = json.load(response)
if not health.get("ready"):
    raise SystemExit("El modelo local no está disponible. Ejecuta python main.py install-ai y python main.py.")
sys.path.insert(0, str(local.ROOT/"tests"))
import integration

credentials = json.loads((local.RUNTIME/"demo-credentials.json").read_text(encoding="utf-8"))
client = integration.Client()
client.login("Ana Bosque Demo", credentials["Ana Bosque Demo"])
anonymous = integration.Client().tool(op="assist", task="summarize", title="Lago Sandoval")
if not anonymous.get("error") or anonymous.get("guiawiki", {}).get("generated"):
    raise SystemExit("La solicitud anónima no fue bloqueada.")
cases = [
    dict(op="assist", task="summarize", title="Lago Sandoval"),
    dict(op="assist", task="answer", query="Lago Sandoval"),
    dict(op="assist", task="rewrite", text="Esta es una demostración académica. Queremos compartir conocimientos con respeto y revisar antes de publicar."),
    dict(op="assist", task="translate", text="Bienvenidos a nuestra comunidad de guías. Este contenido es una demostración académica.", language="inglés"),
    dict(op="pdf", pdfmode="summarize", title="Archivo:Guia-de-bienvenida-demo.pdf"),
]
results = []
budget_ms = 2000
for parameters in cases:
    started = time.monotonic()
    reply = client.tool(**parameters)
    result = reply.get("guiawiki", {})
    if reply.get("error") or result.get("truncated") or not result.get("generated") or result.get("provider") != "ollama" or not result.get("text", "").strip():
        raise SystemExit("No verificado: "+reply.get("error", {}).get("info", "No hubo una respuesta real."))
    if parameters.get("task") in ("answer", "summarize") or parameters["op"] == "pdf":
        if not result.get("sources"):
            raise SystemExit("La respuesta no contiene las fuentes autorizadas de MediaWiki.")
    if parameters.get("task") == "answer" and not result.get("extractive"):
        raise SystemExit("La consulta local no produjo un fragmento verificado.")
    if parameters.get("task") == "translate" and not (re.search(r"\bwelcome\b",result["text"],re.I) and re.search(r"\bacademic\b",result["text"],re.I)):
        raise SystemExit("La traducción no superó la comprobación mínima del idioma solicitado.")
    duration_ms = round((time.monotonic()-started)*1000)
    case = {"operation": parameters.get("task", parameters["op"]), "provider":"ollama", "generated":True,
            "duration_ms":duration_ms, "seconds":round(duration_ms/1000, 3), "within_budget":duration_ms < budget_ms,
            "text":result["text"], "sources":result.get("sources", []), "extractive":result.get("extractive",False)}
    results.append(case)
    print(case["operation"]+": respuesta real en "+str(case["seconds"])+" s", flush=True)
with urllib.request.urlopen(env["OLLAMA_URL"]+"/api/ps", timeout=5) as response:
    loaded = json.load(response).get("models", [])
report = {"passed":all(case["within_budget"] for case in results), "budget_ms":budget_ms,
          "model":env["AI_MODEL"], "real_provider":True, "external_enabled":False, "anonymous_blocked":True,
          "api_key_required":False, "loaded_models":[{key:model.get(key) for key in ("name", "size", "size_vram")} for model in loaded],
          "cases":results, "limits":"Respuestas de un modelo pequeño: revisar su exactitud antes de utilizarlas. La prueba local no acredita publicación en la nube."}
(local.ROOT/"docs/evidencias/local-ai-results.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print("Cinco operaciones reales verificadas. Evidencia: docs/evidencias/local-ai-results.json", flush=True)
if not report["passed"]:
    failed = [case["operation"] for case in results if not case["within_budget"]]
    raise SystemExit("Operaciones que excedieron "+str(budget_ms)+" ms: "+", ".join(failed))
