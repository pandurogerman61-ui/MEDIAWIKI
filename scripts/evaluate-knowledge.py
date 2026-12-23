"""20 consultas contra MediaWiki y Ollama reales. Sólo lectura; respeta los límites por usuario."""
import html,json,pathlib,re,sys,time
from datetime import datetime,timezone

ROOT=pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'tests'))
import integration


def main():
    client=integration.Client()
    credentials=json.loads((ROOT/'.runtime/demo-credentials.json').read_text(encoding='utf-8'))
    client.login('Ana Bosque Demo',credentials['Ana Bosque Demo'])
    cases=json.loads((ROOT/'data/evaluation-queries.json').read_text(encoding='utf-8'))
    before=client.api(action='query',meta='siteinfo',siprop='statistics')['query']['statistics']
    report={'passed':False,'executed_at':datetime.now(timezone.utc).isoformat(),'cases':[],'scope':'MediaWiki y proveedor local reales; sólo lectura. Cobertura por título esperado y revisión existente; no mide tiempo humano, satisfacción ni exactitud semántica universal. Corpus de demostración.',
            'human_study':False,'embedding_index':False,'baseline_statistics':before}
    recent=[]
    try:
        for case in cases:
            record={**case};start=time.perf_counter()
            traditional=client.tool(op='search',query=case['query'],searchmode='traditional')
            record['traditional_ms']=round((time.perf_counter()-start)*1000)
            start=time.perf_counter();expanded=client.tool(op='search',query=case['query'],searchmode='assisted')
            record['assisted_retrieval_ms']=round((time.perf_counter()-start)*1000)
            record['traditional_titles']=[row['title'] for row in traditional.get('guiawiki',{}).get('items',[])]
            sources=expanded.get('guiawiki',{}).get('items',[])
            record['assisted_titles']=[row['title'] for row in sources]
            record['traditional_expected_hit']=any(title in record['traditional_titles'][:5] for title in case['expected'])
            record['assisted_expected_hit']=any(title in record['assisted_titles'][:5] for title in case['expected'])
            record['method']=expanded.get('guiawiki',{}).get('method')
            # Como máximo ocho peticiones generativas en cualquier ventana de 65 segundos.
            recent=[stamp for stamp in recent if time.monotonic()-stamp<65]
            while len(recent)>=8:
                time.sleep(min(3,max(.1,65-(time.monotonic()-recent[0]))))
                recent=[stamp for stamp in recent if time.monotonic()-stamp<65]
            recent.append(time.monotonic());start=time.perf_counter()
            answer=client.tool(op='assist',task='consult',query=case['query'])
            record['generation_request_ms']=round((time.perf_counter()-start)*1000)
            if answer.get('error'):
                record['error']=answer['error'];record['insufficient_recognized']='artículos autorizados' in answer['error'].get('info','')
            else:
                generated=answer['guiawiki'];record['answer']=generated['text'];record['quote']=generated.get('quote','');record['generated']=generated.get('generated') is True;record['provider']=generated.get('provider');record['sources']=generated.get('sources',[])
                record['quote_source_id']=generated.get('quote_source_id')
                record['answer_mode']=generated.get('answer_mode')
                record['guidance']=generated.get('guidance','')
                if record['answer_mode']=='verified_excerpt':
                    assert record['answer']=='«'+record['quote']+'» ['+str(record['quote_source_id'])+']'
                    record['free_model_assertions_displayed']=False
                record['source_revisions_verified']=True
                for source in record['sources']:
                    revision=client.api(action='query',prop='revisions',revids=str(source['revision']),rvprop='ids')['query']['pages'][0]
                    if revision.get('pageid')!=source['pageid']:record['source_revisions_verified']=False
                assert record['provider']=='ollama' and record['generated'] and record['source_revisions_verified']
            record['technical_case_passed']=bool(record.get('insufficient_recognized')) if case.get('insufficient') else bool(record.get('generated') and record.get('assisted_expected_hit'))
            record['semantic_review']='Revisar la respuesta y su fragmento; coincidencia de referencia no prueba exactitud semántica.'
            report['cases'].append(record)
            print('Consulta '+str(case['id'])+': recuperación '+str(record['assisted_retrieval_ms'])+' ms; petición generativa '+str(record['generation_request_ms'])+' ms; referencia='+str(record['assisted_expected_hit']),flush=True)
        report['statistics_after']=client.api(action='query',meta='siteinfo',siprop='statistics')['query']['statistics']
        assert report['statistics_after']==before
        report['technical_cases_passed']=sum(row['technical_case_passed'] for row in report['cases'])
        report['passed']=len(report['cases'])==20 and report['technical_cases_passed']==20
    finally:
        (ROOT/'docs/evidencias/knowledge-evaluation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'cases':len(report['cases']),'technical_cases_passed':report.get('technical_cases_passed'),'passed':report['passed']}))
    return 0 if report['passed'] else 1


if __name__=='__main__':raise SystemExit(main())
