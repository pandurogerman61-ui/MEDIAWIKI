"""Previsualiza o publica la ampliación ficticia usando cuentas, permisos y CSRF nativos."""
import argparse,hashlib,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'tests'));sys.path.insert(0,str(ROOT/'scripts'))
from integration import Client,BASE
import local
if BASE!='http://127.0.0.1:8080':raise SystemExit('La ampliación sólo admite la instalación principal 127.0.0.1:8080.')
parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--apply',action='store_true');parser.add_argument('--confirm',default='');parser.add_argument('--pack',choices=['community-demo.json','professional-profiles.json'],default='community-demo.json');args=parser.parse_args()
if args.apply and args.confirm!='PUBLICAR DEMOSTRACION FICTICIA':parser.error('Falta confirmación de publicación del contenido de práctica.')
pack=json.loads((ROOT/'data'/args.pack).read_text(encoding='utf-8'))
credentials=json.loads((ROOT/'.runtime/demo-credentials.json').read_text(encoding='utf-8'))
env=local.configuration();clients={}
def client(name):
 if name=='@admin':name=env['WIKI_ADMIN']
 if name not in clients:
  c=Client();c.login(name,env['WIKI_ADMIN_PASSWORD'] if name==env['WIKI_ADMIN'] else credentials[name]);clients[name]=c
 return clients[name]
reader=client(env['WIKI_ADMIN'])
report={'applied':args.apply,'entries':[],'skipped_modified':0,'writes':0,'fictional':True}
for entry in pack['entries']:
 page=reader.api(action='query',prop='revisions',titles=entry['title'],rvprop='ids|content',rvslots='main')['query']['pages'][0]
 current='' if page.get('missing') else page['revisions'][0]['slots']['main']['content'];revision=0 if page.get('missing') else page['revisions'][0]['revid']
 marker='<!-- gw-community:'+entry['key']+':final -->'
 row={'title':entry['title'],'stages':[]}
 if marker in current:
  row['status']='already-present';report['entries'].append(row);continue
 if current and (not entry['base_sha256'] or hashlib.sha256(current.rstrip().encode()).hexdigest()!=entry['base_sha256']):
  row['status']='modified-preserved';report['skipped_modified']+=1;report['entries'].append(row);continue
 for stage in entry['stages']:
  actor=client(stage['author']);text=stage.get('text',current)+stage.get('append','')
  preview=actor.api(action='parse',title=entry['title'],text=text,pst=1,contentmodel='wikitext',prop='text')
  assert 'parse' in preview, 'No se pudo previsualizar '+entry['title']
  saved={'author':stage['author'],'previewed':True}
  if args.apply:
   params={'action':'edit','title':entry['title'],'text':text,'token':actor.csrf(),'summary':'Práctica ficticia: aportación del equipo; relato y cuentas de demostración.'}
   params.update({'baserevid':revision,'nocreate':1} if revision else {'createonly':1})
   result=actor.api(**params)
   assert result.get('edit',{}).get('result')=='Success','Permiso, conflicto o validación al publicar '+entry['title']+': '+str(result.get('error',{}).get('code','rechazado'))
   revision=result['edit']['newrevid'];saved['revision']=revision;report['writes']+=1
   current=actor.api(action='query',prop='revisions',titles=entry['title'],rvprop='content',rvslots='main')['query']['pages'][0]['revisions'][0]['slots']['main']['content']
  else:current=text
  row['stages'].append(saved)
 row['status']='published' if args.apply else 'previewed';report['entries'].append(row)
 print(row['status']+': '+entry['title'],flush=True)
prefix='professional-profiles' if args.pack=='professional-profiles.json' else 'community-demo'
name=prefix+('-published.json' if args.apply else '-preview.json')
(ROOT/'docs/evidencias'/name).write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'applied':args.apply,'entries':len(report['entries']),'writes':report['writes'],'modified_preserved':report['skipped_modified']}))
