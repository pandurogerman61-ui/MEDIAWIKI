/* Enlaces de la cita al documento realmente publicado; sólo lectura. */
const {chromium}=require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),base='http://localhost:8080',out=path.join(root,'docs/evidencias');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000}}),page=await ctx.newPage();
 const report={passed:false,writes:false,links:[],viewports:[]},errors=[];page.on('pageerror',e=>errors.push(e.message));
 const api=async data=>(await ctx.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}})).json();
 const stats=async()=>(await api({action:'query',meta:'siteinfo',siprop:'statistics'})).query.statistics;
 try{
  const before=await stats();let documentURL='';
  const missing=await api({action:'parse',text:'{{#if:{{filepath:GuiaWiki-referencia-ausente-de-prueba.pdf}}|[{{filepath:GuiaWiki-referencia-ausente-de-prueba.pdf}}#page=2 Abrir catálogo PDF]|PDF pendiente de adjuntar.}}',contentmodel:'wikitext',prop:'text'});
  assert.match(missing.parse.text,/PDF pendiente de adjuntar/);assert.doesNotMatch(missing.parse.text,/href=/);report.missing_attachment_fallback=true;
  for(const entry of JSON.parse(fs.readFileSync(path.join(root,'data/catalogue-content.json'),'utf8')).pages.filter(p=>p.text.includes('== Referencia documental =='))){
   await page.goto(base+'/index.php?'+new URLSearchParams({title:entry.title}));await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));
   const link=page.getByRole('link',{name:/Abrir catálogo PDF/});await link.scrollIntoViewIfNeeded();
   const href=await link.getAttribute('href'),url=new URL(href,base);assert.ok(['localhost','127.0.0.1'].includes(url.hostname));assert.match(url.hash,/^#page=[234]$/);assert.match(url.pathname,/\.pdf$/i);
   const response=await ctx.request.get(url.href);assert.equal(response.status(),200);assert.match(response.headers()['content-type'],/application\/pdf/);
   const body=await response.body();assert.equal(body.subarray(0,5).toString(),'%PDF-');
   report.links.push({title:entry.title,url:url.href,status:response.status(),bytes:body.length,sha256:crypto.createHash('sha256').update(body).digest('hex')});
   if(!documentURL){documentURL=url.href.split('#')[0];fs.writeFileSync(path.join(root,'.runtime/qa/catalogue-downloaded.pdf'),body);}
   assert.equal(url.href.split('#')[0],documentURL);
   assert.ok(await page.getByRole('link',{name:'Ficha del documento y procedencia'}).isVisible());
  }
  for(const width of [390,1440]){
   await page.setViewportSize({width,height:1000});await page.getByRole('link',{name:/Abrir catálogo PDF/}).scrollIntoViewIfNeeded();
   const size=await page.locator('.gw-reading-area').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));assert.ok(size.scroll<=size.width+1);
   report.viewports.push({width,overflow:false});await page.screenshot({path:path.join(out,'catalogo-referencia-'+width+'.png')});
  }
  await page.getByRole('link',{name:'Ficha del documento y procedencia'}).click();await page.locator('#firstHeading').waitFor();assert.match(await page.locator('#mw-content-text').innerText(),/derechos de sus autores originales/);
  assert.deepEqual(await stats(),before);assert.deepEqual(errors,[]);report.statistics_unchanged=true;report.passed=true;
 }catch(e){report.error=e.message;throw e;}
 finally{report.javascript_errors=errors;fs.writeFileSync(path.join(out,'catalogue-reference-results.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify({passed:report.passed,links:report.links.length,error:report.error}));}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
