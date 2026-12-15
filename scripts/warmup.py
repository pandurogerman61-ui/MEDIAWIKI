"""Prepara recursos públicos antes de abrir el navegador; nunca consulta IA ni publica."""
import json
import re
import time
import urllib.parse
import urllib.request
from datetime import datetime,timezone
from html.parser import HTMLParser


class Resources(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.urls=set()

    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if tag=='link' and attrs.get('rel')=='stylesheet':self.urls.add(attrs.get('href',''))
        if tag=='script' and attrs.get('src'):self.urls.add(attrs['src'])


def prepare(root):
    base='http://localhost:8080'
    started=time.monotonic();seen=set()
    def read(path):
        # Origen fijo de loopback; se ignoran enlaces absolutos y rutas ajenas a ResourceLoader.
        request=urllib.request.Request('http://127.0.0.1:8080'+path,headers={'Host':'localhost:8080'})
        with urllib.request.urlopen(request,timeout=20) as response:
            return response.read(8*1024*1024).decode('utf-8','replace')
    articles=json.loads(read('/api.php?action=query&list=allpages&apnamespace=0&aplimit=1&format=json')).get('query',{}).get('allpages',[])
    pages=[('Especial:GuiaWiki','view')]
    if articles:
        pages.extend([(articles[0]['title'],'view'),(articles[0]['title'],'history')])
    for title,action in pages:
        html=read('/index.php?'+urllib.parse.urlencode({'title':title,'action':action}))
        parser=Resources();parser.feed(html)
        match=re.search(r'RLPAGEMODULES=(\[.*?\]);',html)
        if match:
            modules=json.loads(match[1])
            modules=[name for name in modules if isinstance(name,str) and re.fullmatch(r'[\w.-]+',name) and not name.startswith('user')]
            if modules:parser.urls.add('/load.php?'+urllib.parse.urlencode({'modules':'|'.join(modules),'lang':'es','skin':'citizen','only':'scripts'}))
        for url in sorted(parser.urls):
            parsed=urllib.parse.urlsplit(url)
            if parsed.scheme or parsed.netloc or parsed.path!='/load.php':continue
            if url not in seen:read(url);seen.add(url)
    result={'pages':len(pages),'resources':len(seen),'elapsed_ms':round((time.monotonic()-started)*1000),'origin':base,'generated_ai':False,
            'executed_at':datetime.now(timezone.utc).isoformat(),'php_pid':json.loads((root/'.runtime/processes.json').read_text())['mediawiki']['pid']}
    (root/'.runtime/cache/warmup.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    return result
