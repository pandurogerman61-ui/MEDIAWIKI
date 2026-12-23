"""Verificación real del contenido documentado; sólo lectura en la instalación principal."""
import hashlib,json,pathlib,sys
ROOT=pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'tests'))
import integration
client=integration.Client()
pack=json.loads((ROOT/'data/documented-content.json').read_text(encoding='utf-8'))
report={'passed':False,'pages':[],'writes':False}
for item in pack['pages']:
    page=client.api(action='query',prop='revisions',titles=item['title'],rvprop='ids|content|timestamp',rvslots='main')['query']['pages'][0]
    revision=page['revisions'][0];text=revision['slots']['main']['content']
    # MediaWiki normaliza el salto final en su transformación previa al guardado.
    assert text.rstrip()==item['text'].rstrip(),item['title']
    report['pages'].append({'title':page['title'],'pageid':page['pageid'],'revision':revision['revid'],'timestamp':revision['timestamp'],'sha256':hashlib.sha256(text.encode()).hexdigest()})
    parsed=client.api(action='parse',page=item['title'],prop='text')['parse']['text']
    assert '{{Ficha de especie' not in parsed
    if 'ficha taxonómica' in item['title'] or 'ficha botánica' in item['title']:
        assert 'wikitable' in parsed and 'references' in parsed
search=client.tool(op='search',query='Lago Sandoval')['guiawiki']['items']
assert search[0]['title']=='Lago Sandoval — referencia documentada',str([p['title'] for p in search])
report['search_prefers_documented_reference']=True
report['statistics']=client.api(action='query',meta='siteinfo',siprop='statistics')['query']['statistics']
report['passed']=True
(ROOT/'docs/evidencias/contenido-verificado.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'passed':True,'pages':len(report['pages']),'search_prefers_documented_reference':True,'writes':False}))
