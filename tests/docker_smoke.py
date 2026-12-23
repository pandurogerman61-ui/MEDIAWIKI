"""MediaWiki real y persistencia en el proyecto Docker aislado; nunca usa volúmenes de producción."""
import hashlib,json,os,pathlib,subprocess,sys,time,urllib.request,uuid
ROOT=pathlib.Path(__file__).resolve().parent.parent
os.environ['GUIAWIKI_TEST_BASE_URL']='http://127.0.0.1:8084'
sys.path.insert(0,str(ROOT/'tests'));import integration
compose=['docker','compose','-p','guiawiki-verificacion'];env=os.environ.copy();env.update(WIKI_PORT='8084',WIKI_SERVER='http://localhost:8084')
report={'passed':False,'base':integration.BASE,'checks':[],'project':'guiawiki-verificacion','main_untouched':False}
def run(*args):return subprocess.check_output(compose+list(args),env=env,cwd=ROOT,stderr=subprocess.PIPE)
def main_stats():
    with urllib.request.urlopen('http://127.0.0.1:8080/api.php?action=query&meta=siteinfo&siprop=statistics&format=json',timeout=15) as response:s=json.load(response)['query']['statistics']
    return {key:s[key] for key in ('pages','edits','users','images')}
def pdf(client):
    page=client.api(action='query',prop='imageinfo',titles='Archivo:Guia-de-bienvenida-demo.pdf',iiprop='url')['query']['pages'][0]
    with client.http.open(page['imageinfo'][0]['url'],timeout=20) as response:
        assert response.headers.get('X-Content-Type-Options')=='nosniff';return hashlib.sha256(response.read()).hexdigest()
before=main_stats()
try:
    config=integration.local.configuration();admin=integration.Client();admin.login(config['WIKI_ADMIN'],config['WIKI_ADMIN_PASSWORD'])
    versions=admin.api(action='query',meta='siteinfo',siprop='general')['query']['general'];report['generator']=versions['generator']
    credentials=json.loads(run('exec','-T','wiki','php','-r','readfile("/opt/guiawiki/.runtime/demo-credentials.json");'))
    guide=integration.Client();guide.login('Ana Bosque Demo',credentials['Ana Bosque Demo'])
    title='Verificación Docker '+uuid.uuid4().hex[:10];text='Demostración académica: prueba aislada de colaboración y persistencia.'
    assert admin.api(action='parse',title=title,text=text,prop='text')['parse']['text']
    first=admin.api(action='edit',title=title,text=text,createonly=1,token=admin.csrf(),summary='Vista previa revisada: prueba Docker aislada')['edit'];assert first['result']=='Success'
    second=guide.api(action='edit',title=title,text=text+'\n\nAporte de otro autor de demostración.',baserevid=first['newrevid'],token=guide.csrf(),summary='Aporte colaborativo de prueba')['edit'];assert second['result']=='Success'
    revisions=guide.api(action='query',prop='revisions',titles=title,rvprop='ids|user',rvlimit=2)['query']['pages'][0]['revisions']
    assert len({r['user'] for r in revisions})==2
    assert guide.api(action='compare',fromrev=first['newrevid'],torev=second['newrevid'])['compare']
    report['checks'].append('Inicio de sesión, vista previa, publicación con CSRF, dos autores, historial y comparación nativos')
    denied=integration.Client().tool(op='assist',task='consult',query='Lago Sandoval');assert denied.get('error')
    assert guide.tool(op='insights').get('error')
    report['checks'].append('Generación anónima y administración del guía denegadas en servidor')
    generated=guide.tool(op='assist',task='consult',query='¿Dónde está documentado el lago Sandoval?')['guiawiki']
    assert generated['provider']=='ollama' and generated['answer_mode']=='verified_excerpt'
    assert generated['text']=='«'+generated['quote']+'» ['+str(generated['quote_source_id'])+']'
    report['checks'].append('Consulta real desde Docker al proveedor local, fragmento literal y fuentes verificables')
    report['ai_sources']=generated['sources'];report['document_hash_before']=pdf(admin)
    run('restart','db','wiki')
    deadline=time.monotonic()+90
    while True:
        try:
            page=admin.api(action='query',prop='revisions',titles=title,rvprop='ids')['query']['pages'][0]
            assert page['revisions'][0]['revid']==second['newrevid'];break
        except Exception:
            if time.monotonic()>deadline:raise
            time.sleep(1)
    report['document_hash_after']=pdf(admin);assert report['document_hash_after']==report['document_hash_before']
    report['checks'].append('Reinicio real de MariaDB y wiki: revisión, sesión y archivo público persistentes')
    report['checks'].append('Respuesta Apache con X-Content-Type-Options: nosniff')
    report['main_untouched']=main_stats()==before;assert report['main_untouched']
    report['passed']=True
finally:
    (ROOT/'docs/evidencias/docker-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'passed':report['passed'],'checks':report['checks'],'main_untouched':report['main_untouched']}))
