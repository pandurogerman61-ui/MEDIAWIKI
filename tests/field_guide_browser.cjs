/* Búsqueda ilustrada y asistencia reales. No publica ni modifica datos. */
const {chromium}=require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='http://localhost:8080',out=path.join(root,'docs/evidencias');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000},locale:'es-PE'}),page=await ctx.newPage();page.setDefaultTimeout(20000);
 const report={passed:false,executed_at:new Date().toISOString(),writes:false,lookups:[],viewports:[],checks:[]},errors=[],remote=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url())&&!['localhost','127.0.0.1'].includes(new URL(r.url()).hostname))remote.push(new URL(r.url()).hostname);});
 const api=async data=>(await ctx.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}})).json();
 const stats=async()=>(await api({action:'query',meta:'siteinfo',siprop:'statistics'})).query.statistics;
 try{
  const before=await stats(),token=(await api({action:'query',meta:'tokens'})).query.tokens.csrftoken;
  const data=JSON.parse(fs.readFileSync(path.join(root,'data/field-guide.json'),'utf8'));
  for(const item of JSON.parse(fs.readFileSync(path.join(root,'data/field-content.json'),'utf8')).pages){
   const native=(await api({action:'query',prop:'revisions',titles:item.title,rvprop:'ids|content',rvslots:'main'})).query.pages[0];
   assert.equal(native.revisions[0].slots.main.content.trimEnd(),item.text.trimEnd());
  }
  for(const entry of data.entries){
   const start=Date.now(),r=await api({action:'guiawiki',op:'search',query:entry.aliases[0],token});
   assert.ok(r.guiawiki,JSON.stringify(r.errors));const first=r.guiawiki.items[0];assert.equal(first.title,entry.title);assert.equal(first.reference.name,entry.name);
   assert.ok(first.reference.sources.every(s=>s.url.startsWith('https://')));
   if(entry.image){assert.ok(first.reference.image?.url.startsWith('/images/'));assert.equal((await ctx.request.get(base+first.reference.image.url)).status(),200);}
   report.lookups.push({query:entry.aliases[0],title:first.title,image:!!first.reference.image,duration_ms:Date.now()-start});
  }
  await page.goto(base+'/index.php?title=Especial:GuiaWiki');await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));
  const searchStart=Date.now();await page.locator('#gw-query').fill('ave aguja');await page.locator('#gw-search-form button').click();
  const homeCard=page.locator('#gw-search-results .gw-reference-card').first();await homeCard.waitFor();await homeCard.locator('img').evaluate(im=>im.decode());
  report.home_lookup_ready_ms=Date.now()-searchStart;assert.ok(report.home_lookup_ready_ms<2000,'Búsqueda ilustrada supera 2 s');
  await page.locator('.gw-launcher').click();await page.locator('#gw-dialog[open]').waitFor();
  await page.locator('#gw-dialog .gw-composer textarea').fill('¿Qué es el pájaro aguja?');await page.locator('#gw-dialog .gw-composer button[type=submit]').click();
  const card=page.locator('#gw-dialog .gw-reference-card').first();await card.waitFor();assert.match(await card.innerText(),/Anhinga anhinga/);assert.match(await card.innerText(),/posible coincidencia/);
  assert.match(await card.innerText(),/Universidad Nacional de Trujillo/);await card.locator('img').evaluate(im=>im.decode());
  const native=await card.locator('figure > a').getAttribute('href');assert.match(native,/Archivo/);assert.equal(await card.locator('a.gw-institution-link').first().getAttribute('target'),'_blank');
  for(const width of [360,390,768,1024,1440,1920]){
   await page.setViewportSize({width,height:1000});
   for(const locator of [card,page.locator('#gw-dialog')]){const rect=await locator.evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));assert.ok(rect.scroll<=rect.width+1);}
   report.viewports.push({width,overflow:false});
   if(width===390){await card.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'ficha-aguja-movil.png')});}
  }
  await page.setViewportSize({width:1440,height:1000});await card.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'ficha-aguja-escritorio.png')});
  await page.locator('#gw-dialog .gw-composer textarea').fill('zxqvzzzz987654');await page.locator('#gw-dialog .gw-composer button[type=submit]').click();
  const last=page.locator('#gw-dialog .gw-conversation-turn').last();await last.locator('.gw-reference-directory summary').waitFor();await last.locator('.gw-reference-directory summary').click();assert.ok(await last.locator('a[href="https://bdpi.cultura.gob.pe/"]').isVisible());
  report.checks.push('Ocho fichas por API, siete con foto nativa; frase del usuario y ambigüedad visibles en GuíaIA');
  report.checks.push('Seis tamaños sin desbordamiento; consulta vacía de resultados ofrece directorio; imágenes decodificadas y enlaces voluntarios');
  await page.keyboard.press('Escape');await page.goto(base+native);await page.locator('#firstHeading').waitFor();assert.match(await page.locator('#mw-content-text').innerText(),/Daniel Schwen/);
  const credentials=JSON.parse(fs.readFileSync(path.join(root,'.runtime/demo-credentials.json'),'utf8'));
  const login=(await api({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
  assert.equal((await api({action:'login',lgname:'Ana Bosque Demo',lgpassword:credentials['Ana Bosque Demo'],lgtoken:login})).login.result,'Success');
  await page.goto(base+'/index.php?title=Especial:GuiaWiki');await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));await page.locator('.gw-launcher').click();
  const response=page.waitForResponse(r=>{const p=new URLSearchParams(r.request().postData()||'');return r.url().includes('/api.php')&&p.get('op')==='assist'&&p.get('task')==='consult';},{timeout:110000});
  const start=Date.now();await page.locator('#gw-dialog .gw-composer textarea').fill('¿Qué es el pato aguja?');await page.locator('#gw-dialog .gw-composer button[type=submit]').click();
  await page.locator('#gw-dialog .gw-reference-card img').waitFor();
  const answer=await(await response).json();await page.locator('#gw-dialog .gw-ai-output').waitFor();assert.ok(await page.locator('#gw-dialog .gw-answer-sources .gw-reference-card img').count()>0);
  assert.ok(answer.guiawiki?.generated,JSON.stringify(answer.errors));assert.equal(answer.guiawiki.provider,'ollama');assert.equal(answer.guiawiki.answer_mode,'verified_excerpt');assert.equal(answer.guiawiki.sources[0].title,'Anhinga anhinga — pato aguja');assert.ok(answer.guiawiki.sources[0].reference.image);
  report.ai={provider:answer.guiawiki.provider,mode:answer.guiawiki.answer_mode,duration_ms:Date.now()-start,text:answer.guiawiki.text,source:answer.guiawiki.sources[0].title};
  report.checks.push('Tres páginas nuevas coinciden con la revisión publicada; foto y fuentes también visibles tras respuesta real con sesión');
  assert.deepEqual(await stats(),before);assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);report.statistics_unchanged=true;report.passed=true;
 }catch(e){report.error=e.message;throw e;}
 finally{report.javascript_errors=errors;report.remote_browser_hosts=[...new Set(remote)];fs.writeFileSync(path.join(out,'field-guide-results.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify({passed:report.passed,checks:report.checks,ai:report.ai,error:report.error}));}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
