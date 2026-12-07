"""Prueba real de Gemini sobre contenido académico; nunca simula una respuesta."""
import json
from pathlib import Path
import sys
import local

env=local.configuration()
if not env.get('AI_API_KEY'):
    raise SystemExit('Pendiente: AI_API_KEY está vacío en .env. No se realizó ninguna llamada a Gemini.')
if env.get('AI_PROVIDER')!='gemini' or env.get('AI_MODEL')!='gemini-3.5-flash-lite':
    raise SystemExit('La prueba sólo utiliza el proveedor y modelo seleccionados para la cuota gratuita. No cambia de modelo automáticamente.')
if env.get('AI_ALLOW_EXTERNAL','false').lower()!='true':
    raise SystemExit('El envío externo está deshabilitado en .env.')
sys.path.insert(0,str(local.ROOT/'tests'))
import integration
credentials=json.loads((local.RUNTIME/'demo-credentials.json').read_text(encoding='utf-8'))
client=integration.Client()
client.login('Ana Bosque Demo',credentials['Ana Bosque Demo'])
results=[]
for parameters in [dict(op='assist',task='summarize',title='Lago Sandoval'),dict(op='pdf',pdfmode='summarize',title='Archivo:Guia-de-bienvenida-demo.pdf')]:
    reply=client.tool(**parameters)
    body=reply.get('guiawiki',{})
    if reply.get('error') or not body.get('generated') or body.get('provider')!='gemini' or not body.get('text','').strip() or not body.get('sources'):
        message=reply.get('error',{}).get('info','No se recibió una respuesta real con fuentes.')
        raise SystemExit('No verificado: '+message)
    results.append({'operation':parameters['op'],'provider':body['provider'],'generated':True,'sources':body['sources'],'response_length':len(body['text'])})
report={'passed':True,'model':env['AI_MODEL'],'real_provider':True,'cases':results,'note':'Dos solicitudes reales sobre datos académicos. La cuota gratuita del proyecto debe comprobarse en AI Studio; este script no habilita facturación.'}
(local.ROOT/'docs/evidencias/gemini-live-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=2))

