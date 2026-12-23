"""Pruebas del contrato del backend. Los transportes simulados no acreditan un proveedor real."""
import importlib.util
import io
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch
import threading
import urllib.request
import urllib.error

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "ai-service"))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
import local
spec = importlib.util.spec_from_file_location("guiaia", Path(__file__).resolve().parent.parent / "ai-service/app.py")
app = importlib.util.module_from_spec(spec)
spec.loader.exec_module(app)


class BackendTests(unittest.TestCase):
    def test_small_model_cannot_append_invented_facts_to_a_valid_quote(self):
        text='Ficha de ejemplo para organizar conocimientos de los guías. Antes de completar esta ficha, documenta sus fuentes.'
        result=app.generate(self.payload(task='consult',sources=[{'title':'Lago','text':text}]),{'AI_PROVIDER':'ollama','AI_MODEL':'test'},lambda *args:{'message':{'content':json.dumps({'source':1,'quote':'Ficha de ejemplo para organizar conocimientos de los guías.','answer':'El lago está en un parque inventado cerca de una ciudad no documentada.'})}})
        self.assertNotIn('parque inventado',result['text'])
        self.assertEqual(result['text'],'«Ficha de ejemplo para organizar conocimientos de los guías.» [1]')
        self.assertIn('incompleta',result['guidance'])
        self.assertTrue(result['generated']);self.assertTrue(result['extractive'])

    def test_provider_cannot_invent_links(self):
        with self.assertRaises(app.ServiceError) as error:
            app.generate(self.payload(task='summarize'), {'AI_PROVIDER':'gemini','AI_MODEL':'test','AI_API_KEY':'mock-only','AI_ALLOW_EXTERNAL':'true'}, lambda *args:{'candidates':[{'content':{'parts':[{'text':'Consulta https://invented.example/route [1]'}]}}]})
        self.assertEqual(error.exception.code,'unverifiable_response')

    def test_translation_can_preserve_authorized_link(self):
        result=app.generate(self.payload(task='translate',text='Reference: https://example.org/source',sources=[]), {'AI_PROVIDER':'gemini','AI_MODEL':'test','AI_API_KEY':'mock-only','AI_ALLOW_EXTERNAL':'true'}, lambda *args:{'candidates':[{'content':{'parts':[{'text':'Referencia: https://example.org/source'}]}}]})
        self.assertIn('https://example.org/source',result['text'])

    def test_new_knowledge_tasks_require_evidence(self):
        for task in ('quiz','synthesize'):
            with self.subTest(task=task),self.assertRaises(app.ServiceError) as error:self.payload(task=task,sources=[])
            self.assertEqual(error.exception.code,'no_sources')
        self.assertEqual(self.payload(task='organize',text='Un borrador de prueba',sources=[])['task'],'organize')

    def test_article_translation_uses_authorized_source(self):
        prompt=app.build_prompt(self.payload(task='translate',text='',language='inglés'))
        self.assertIn('FUENTE 1',prompt);self.assertIn('FUENTE [1]',prompt)

    def test_metrics_are_aggregated_without_text_or_identity(self):
        metrics=app.Metrics();metrics.record('quiz',True,.15);metrics.record('consult',False,.05)
        snapshot=metrics.snapshot()
        self.assertEqual(snapshot['requests'],2);self.assertEqual(snapshot['errors'],1)
        self.assertEqual(snapshot['duration_ms'],200);self.assertEqual(snapshot['tasks'],{'quiz':1,'consult':1})
        self.assertNotIn('user_id',snapshot);self.assertNotIn('query',snapshot)

    def test_combined_evidence_preserves_document_identity(self):
        payload=self.payload(task='consult',sources=[{'title':'Uno','text':'Primera fuente con información académica de prueba.'},{'title':'Dos','text':'Segunda fuente con revisión humana del conocimiento.'}])
        def transport(url,data,headers,timeout):
            evidence=data['format']['properties']['evidence']['enum']
            self.assertIn('2|Segunda fuente con revisión humana del conocimiento.',evidence)
            return {'message':{'content':json.dumps({'evidence':evidence[-1],'answer':'La segunda fuente pide revisión humana del conocimiento.'})}}
        result=app.generate(payload,{'AI_PROVIDER':'ollama','AI_MODEL':'test'},transport)
        self.assertEqual(result['quote_source_id'],2);self.assertIn('[2]',result['text'])

    def payload(self, **overrides):
        return app.validate({"task": "answer", "query": "¿Cómo publicar?", "user_id": "42", "sources": [{"title": "Ayuda", "text": "Revisa la vista previa."}], **overrides})

    def test_disabled_provider_is_explicit(self):
        with self.assertRaises(app.ServiceError) as error:
            app.generate(self.payload(), {})
        self.assertEqual(error.exception.code, "not_configured")

    def test_external_transmission_requires_opt_in(self):
        with self.assertRaises(app.ServiceError) as error:
            app.generate(self.payload(), {"AI_PROVIDER": "gemini", "AI_MODEL": "configured-model", "AI_API_KEY": "test-only"})
        self.assertEqual(error.exception.code, "external_disabled")

    def test_answer_requires_sources(self):
        with self.assertRaises(app.ServiceError) as error:
            self.payload(sources=[])
        self.assertEqual(error.exception.code, "no_sources")

    def test_draft_can_be_rewritten_without_articles(self):
        self.assertEqual(self.payload(task="rewrite", text="Un borrador", sources=[])["text"], "Un borrador")

    def test_input_types_and_limits(self):
        for data in ({"query": 42}, {"text": "a" * 12001}, {"sources": [{"title": "A"}]}, {"sources": [{}] * 5}, {"task": "delete_page"}):
            with self.subTest(data=list(data)), self.assertRaises(app.ServiceError):
                self.payload(**data)

    def test_sources_are_bounded_and_urls_not_forwarded(self):
        value = self.payload(sources=[{"title": "A", "text": "x" * 9000, "url": "https://example.invalid"}])
        self.assertEqual(len(value["sources"][0]["text"]), 6000)
        self.assertNotIn("url", value["sources"][0])

    def test_rate_limit_expires(self):
        now = [0]
        limiter = app.RateLimiter(limit=2, period=60, clock=lambda: now[0])
        self.assertTrue(limiter.allow("a"))
        self.assertTrue(limiter.allow("a"))
        self.assertFalse(limiter.allow("a"))
        self.assertTrue(limiter.allow("b"))
        now[0] = 61
        self.assertTrue(limiter.allow("a"))

    def test_gemini_adapter_keeps_key_out_of_url(self):
        observed = {}
        def transport(url, data, headers, timeout):
            observed.update(url=url, data=data, headers=headers)
            return {"candidates": [{"content": {"parts": [{"text": "Texto de prueba de contrato [1]."}]}}]}
        result = app.generate(self.payload(), {"AI_PROVIDER": "gemini", "AI_MODEL": "test-model", "AI_API_KEY": "test-secret", "AI_ALLOW_EXTERNAL": "true"}, transport)
        self.assertNotIn("test-secret", observed["url"])
        self.assertEqual(observed["headers"]["x-goog-api-key"], "test-secret")
        self.assertNotIn("user_id", observed["data"]["contents"][0]["parts"][0]["text"])
        self.assertTrue(result["generated"])

    def test_ollama_adapter_and_server_only_url(self):
        observed = {}
        def transport(url, data, headers, timeout):
            observed.update(url=url, data=data)
            return {"message": {"content": '{"source":1,"quote":"Revisa la vista previa."}'}}
        app.generate(self.payload(), {"AI_PROVIDER": "ollama", "AI_MODEL": "test:small", "OLLAMA_URL": "http://127.0.0.1:11434"}, transport)
        self.assertEqual(observed["url"], "http://127.0.0.1:11434/api/chat")
        self.assertFalse(observed["data"]["stream"])
        self.assertNotIn("think", observed["data"])
        self.assertEqual(observed["data"]["options"]["num_ctx"], 16384)
        self.assertEqual(observed["data"]["options"]["num_gpu"], -1)
        self.assertEqual(observed["data"]["keep_alive"], -1)

    def test_local_startup_warms_the_real_context_and_keeps_model_loaded(self):
        response = io.BytesIO(b'{"done":true}')
        env = {"AI_PROVIDER":"ollama", "AI_MODEL":"qwen2.5:1.5b", "OLLAMA_URL":"http://127.0.0.1:11434"}
        with patch("local.urllib.request.urlopen", return_value=response) as urlopen, patch("builtins.print"):
            local.warmup_ollama(env)
        request = urlopen.call_args.args[0]
        payload = json.loads(request.data)
        self.assertEqual(request.full_url, "http://127.0.0.1:11434/api/chat")
        self.assertEqual(payload["model"], "qwen2.5:1.5b")
        self.assertEqual(payload["keep_alive"], -1)
        self.assertEqual(payload["options"], {"num_gpu":-1,"num_ctx":16384,"num_predict":1,"temperature":0.2})

    def test_local_startup_does_not_warm_an_external_ollama_url(self):
        env = {"AI_PROVIDER":"ollama", "AI_MODEL":"test:small", "OLLAMA_URL":"https://example.invalid"}
        with patch("local.urllib.request.urlopen") as urlopen:
            local.warmup_ollama(env)
        urlopen.assert_not_called()

    def test_ollama_cloud_models_cannot_bypass_external_opt_in(self):
        for model in ('test:cloud','test:120b-cloud'):
            with self.subTest(model=model),self.assertRaises(app.ServiceError) as error:
                app.generate(self.payload(), {"AI_PROVIDER":"ollama", "AI_MODEL":model}, lambda *args: self.fail("No debe llamar al modelo de nube"))
            self.assertEqual(error.exception.code, "cloud_model_disabled")

    def test_ollama_cannot_send_content_to_an_external_endpoint(self):
        for destination in ('https://example.invalid','http://192.0.2.10:11434'):
            with self.subTest(destination=destination),self.assertRaises(app.ServiceError) as error:
                app.generate(self.payload(),{'AI_PROVIDER':'ollama','AI_MODEL':'test','OLLAMA_URL':destination},lambda *args:self.fail('No debe enviar contenido fuera del entorno local'))
            self.assertEqual(error.exception.code,'external_ollama_disabled')
        for destination in ('http://127.0.0.1:11434','http://[::1]:11434','http://ollama:11434','http://host.docker.internal:11434'):
            self.assertEqual(app.local_ollama_url({'OLLAMA_URL':destination}),destination)

    def test_incomplete_generation_is_identified(self):
        result = app.generate(self.payload(task="rewrite",text="Un borrador",sources=[]), {"AI_PROVIDER":"ollama", "AI_MODEL":"test"}, lambda *args:{"message":{"content":"Traducción parcial"},"done":True,"done_reason":"length"})
        self.assertTrue(result["truncated"])

    def test_local_answer_rejects_a_quote_absent_from_authorized_sources(self):
        for content in ('{"source":1,"quote":"Un dato inventado que no existe en la fuente."}', '{"source":1,"quote":"                    "}'):
            with self.subTest(content=content), self.assertRaises(app.ServiceError) as error:
                app.generate(self.payload(), {"AI_PROVIDER":"ollama", "AI_MODEL":"test"}, lambda *args:{"message":{"content":content}})
            self.assertEqual(error.exception.code,"unverifiable_response")

    def test_short_verified_quote_keeps_context_separate_from_generation(self):
        source = "Lago Sandoval. Información de ejemplo sobre un destino académico."
        result = app.generate(self.payload(sources=[{"title":"Destino", "text":source}]), {"AI_PROVIDER":"ollama", "AI_MODEL":"test"}, lambda *args:{"message":{"content":'{"source":1,"quote":"Lago Sandoval"}'}})
        self.assertEqual(result["text"], "«Lago Sandoval» [1]")
        self.assertEqual(result["source_context"], source)
        self.assertEqual(result["context_source_id"], 1)

    def test_conversation_requires_sources_and_bounded_followup(self):
        for fields in ({"sources":[]},{"previousquery":"x"*1001}):
            with self.subTest(fields=list(fields)), self.assertRaises(app.ServiceError):
                self.payload(task="consult",**fields)

    def test_conversation_returns_generated_answer_and_verified_evidence(self):
        observed={}
        def transport(url,data,headers,timeout):
            observed.update(data=data)
            return {"message":{"content":'{"answer":"Antes de publicar, revisa la vista previa del artículo.","source":1,"quote":"Revisa la vista previa."}'}}
        payload=self.payload(task="consult",previousquery="¿Cómo publico un artículo?")
        result=app.generate(payload,{"AI_PROVIDER":"ollama","AI_MODEL":"test"},transport)
        self.assertTrue(result["generated"])
        self.assertTrue(result["extractive"])
        self.assertEqual(result['answer_mode'],'verified_excerpt')
        self.assertIn("[1]",result["text"])
        self.assertEqual(result["quote"],"Revisa la vista previa.")
        self.assertIn("PREGUNTA ANTERIOR",observed["data"]["messages"][1]["content"])
        self.assertEqual(observed["data"]["options"]["num_predict"],250)

    def test_conversation_rejects_unverifiable_or_invalid_references(self):
        import json
        for extra in ({"quote":"Un texto ajeno a la fuente."},{"source":99},{"answer":"Una respuesta que inventa la referencia [99] y no se puede aceptar."},{"answer":"Sólo título"}):
            selected={"answer":"Revisa la vista previa antes de publicar el artículo.","source":1,"quote":"Revisa la vista previa.",**extra}
            with self.subTest(extra=extra),self.assertRaises(app.ServiceError) as error:
                app.generate(self.payload(task="consult"),{"AI_PROVIDER":"ollama","AI_MODEL":"test"},lambda *args:{"message":{"content":json.dumps(selected)}})
            self.assertEqual(error.exception.code,"unverifiable_response")

    def test_ollama_missing_daemon_is_not_reported_ready(self):
        status = app.provider_status({"AI_PROVIDER":"ollama", "AI_MODEL":"test", "OLLAMA_URL":"http://127.0.0.1:1"})
        self.assertTrue(status["configured"])
        self.assertFalse(status["ready"])

    def test_all_knowledge_tools_reject_nonexistent_citations(self):
        for task in ('summarize','explain','answer','quiz','synthesize'):
            with self.subTest(task=task), self.assertRaises(app.ServiceError) as error:
                app.generate(self.payload(task=task),{'AI_PROVIDER':'gemini','AI_MODEL':'test','AI_API_KEY':'mock-only','AI_ALLOW_EXTERNAL':'true'},lambda *args:{'candidates':[{'content':{'parts':[{'text':'Respuesta de contrato que inventa la fuente [99].'}]}}]})
            self.assertEqual(error.exception.code,'unverifiable_response')

    def test_ollama_rejects_credentials_in_endpoint(self):
        with self.assertRaises(app.ServiceError):
            app.generate(self.payload(), {"AI_PROVIDER": "ollama", "AI_MODEL": "test", "OLLAMA_URL": "http://secret@localhost:11434"})

    def test_model_path_injection_is_rejected(self):
        with self.assertRaises(app.ServiceError):
            app.generate(self.payload(), {"AI_PROVIDER": "gemini", "AI_MODEL": "model?key=bad", "AI_API_KEY": "x", "AI_ALLOW_EXTERNAL": "true"})

    def test_empty_provider_response_is_reported(self):
        with self.assertRaises(app.ServiceError) as error:
            app.generate(self.payload(), {"AI_PROVIDER": "ollama", "AI_MODEL": "test"}, lambda *args: {"message": {"content": ""}})
        self.assertEqual(error.exception.code, "empty_response")

    def test_private_http_endpoint_returns_401_for_unicode_header(self):
        with patch.dict(app.os.environ,{"GUIAIA_SHARED_TOKEN":"contract-test-token"}):
            server = app.ThreadingHTTPServer(("127.0.0.1",0),app.Handler)
            thread = threading.Thread(target=server.serve_forever,daemon=True)
            thread.start()
            try:
                request = urllib.request.Request("http://127.0.0.1:"+str(server.server_port)+"/assist",data=b"{}",headers={"Authorization":"Bearer no-válido","Content-Type":"application/json"})
                with self.assertRaises(urllib.error.HTTPError) as error:
                    urllib.request.urlopen(request,timeout=5)
                self.assertEqual(error.exception.code,401)
            finally:
                server.shutdown()
                server.server_close()
                thread.join(timeout=5)


if __name__ == "__main__":
    unittest.main()

