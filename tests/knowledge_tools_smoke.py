"""Operaciones nuevas reales, sólo lectura en la copia restaurada 8083."""
import json,pathlib,sys,time
ROOT=pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'tests'));import integration
integration.BASE='http://127.0.0.1:8083'
client=integration.Client();credentials=json.loads((ROOT/'.runtime/demo-credentials.json').read_text(encoding='utf-8'))
client.login('Luis Río Demo',credentials['Luis Río Demo'])
report={'passed':False,'base':integration.BASE,'checks':[],'operations':[]}
try:
    for task,values in [('quiz',{'title':'Responder consultas de visitantes'}),('translate',{'title':'Lago Sandoval','language':'inglés'}),('organize',{'text':'En la comunidad registramos una experiencia. Revisamos las fuentes antes de publicarla y conservamos el historial.'})]:
        start=time.perf_counter();result=client.tool(op='assist',task=task,**values)
        assert result.get('guiawiki',{}).get('generated'),str(result.get('error'))
        assert result['guiawiki']['provider']=='ollama'
        report['operations'].append({'task':task,'elapsed_ms':round((time.perf_counter()-start)*1000),'sources':result['guiawiki'].get('sources',[]),'text':result['guiawiki']['text']})
    pdf=client.tool(op='pdf',pdfmode='ask',title='Archivo:Guia-de-bienvenida-demo.pdf',query='¿Para qué sirve este documento de bienvenida?')
    assert pdf.get('guiawiki',{}).get('generated'),str(pdf.get('error'));assert pdf['guiawiki']['processed_pages']>0
    report['operations'].append({'task':'pdf-ask','provider':pdf['guiawiki']['provider'],'sources':pdf['guiawiki']['sources'],'text':pdf['guiawiki']['text']})
    report['checks'].append('Preguntas de aprendizaje, traducción de artículo, organización de borrador y pregunta sobre PDF: respuestas reales de Ollama')
    correction=client.tool(op='search',query='Sandobal');assert 'Sandoval' in correction['guiawiki']['corrections']
    category=client.tool(op='suggest',title='Observaciones de fauna',text='Registrar las observaciones de fauna y las referencias verificables.');assert category['guiawiki']['categories']
    report['checks'].append('Alternativa ortográfica y categorías existentes identificadas como reglas')
    anonymous=integration.Client();denied=anonymous.tool(op='pdf',pdfmode='ask',document=1,query='Leer documento');assert denied.get('error')
    report['checks'].append('La consulta PDF anónima sigue denegada')
    env=integration.local.configuration();admin=integration.Client();admin.login(env['WIKI_ADMIN'],env['WIKI_ADMIN_PASSWORD'])
    insights=admin.tool(op='insights');assert insights.get('guiawiki',{}).get('counts')
    metrics=insights['guiawiki']['ai'];assert metrics and metrics['requests']>=4 and 'query' not in metrics and 'user_id' not in metrics
    report['checks'].append('Indicadores y métricas agregadas del servicio obtenidos con administrador real')
    report['passed']=True
finally:
    (ROOT/'docs/evidencias/knowledge-tools-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'passed':report['passed'],'checks':report['checks']}))
