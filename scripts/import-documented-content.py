"""Importación local por API nativa: previsualización, confirmación y creación sin sobrescritura."""
import argparse,hashlib,http.cookiejar,json,sys,urllib.parse,urllib.request
from pathlib import Path
import local

ROOT=Path(__file__).resolve().parent.parent
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--base',choices=['http://127.0.0.1:8080','http://127.0.0.1:8083'],default='http://127.0.0.1:8080')
parser.add_argument('--apply',action='store_true');parser.add_argument('--confirm',default='')
parser.add_argument('--pack',choices=['documented-content.json','catalogue-content.json','field-content.json'],default='documented-content.json')
args=parser.parse_args()
if args.apply and args.confirm!='PUBLICAR SOLO PAGINAS NUEVAS':parser.error('Falta confirmación explícita de publicación de páginas nuevas.')
env=local.configuration();opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def api(**values):
    values.update(format='json',formatversion=2)
    request=urllib.request.Request(args.base+'/api.php',data=urllib.parse.urlencode(values).encode())
    with opener.open(request,timeout=60) as response:result=json.load(response)
    if result.get('error') or result.get('errors'):raise RuntimeError('La API rechazó la operación: '+str(result.get('error',result.get('errors'))))
    return result
token=api(action='query',meta='tokens',type='login')['query']['tokens']['logintoken']
assert api(action='login',lgname=env['WIKI_ADMIN'],lgpassword=env['WIKI_ADMIN_PASSWORD'],lgtoken=token)['login']['result']=='Success'
csrf=api(action='query',meta='tokens')['query']['tokens']['csrftoken']
pack=json.loads((ROOT/'data'/args.pack).read_text(encoding='utf-8'))
report={'base':args.base,'pack':args.pack,'applied':args.apply,'pages':[],'overwritten':0}
for item in pack['pages']:
    page=api(action='query',titles=item['title'])['query']['pages'][0]
    if not page.get('missing'):
        report['pages'].append({'title':item['title'],'status':'existing-preserved'});continue
    parsed=api(action='parse',title=item['title'],text=item['text'],contentmodel='wikitext',prop='text')['parse']['text']
    assert isinstance(parsed,str) and parsed.strip()
    row={'title':item['title'],'status':'previewed','sha256':hashlib.sha256(item['text'].encode()).hexdigest()}
    if args.apply:
        saved=api(action='edit',title=item['title'],text=item['text'],createonly=1,token=csrf,summary='Bibliografía académica documentada; fuentes consultadas, sin sustituir contenidos existentes.')['edit']
        assert saved['result']=='Success';row.update(status='created',revision=saved['newrevid'])
    report['pages'].append(row)
prefix={'catalogue-content.json':'catalogo-','field-content.json':'fichas-'}.get(args.pack,'contenido-')
output=ROOT/'docs/evidencias'/(prefix+('publicado.json' if args.apply else 'vista-previa.json'))
output.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'pages':len(report['pages']),'created':sum(p['status']=='created' for p in report['pages']),'applied':args.apply,'overwritten':0}))
