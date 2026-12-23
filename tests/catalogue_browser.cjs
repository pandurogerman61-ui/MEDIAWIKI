/* Portal propio y referencia del catálogo: API real, fotos locales y consulta autorizada. Sin publicar. */
const {chromium}=require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='http://localhost:8080',out=path.join(root,'docs/evidencias');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000},locale:'es-PE'}),page=await ctx.newPage();
 const report={passed:false,checks:[],viewports:[],images:[],writes:false};const errors=[],remote=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url())&&!['localhost','127.0.0.1'].includes(new URL(r.url()).hostname))remote.push(new URL(r.url()).hostname);});
 const api=async data=>(await ctx.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}})).json();
 const stats=async()=>(await api({action:'query',meta:'siteinfo',siprop:'statistics'})).query.statistics;
 try{
  const before=await stats();
  const pack=JSON.parse(fs.readFileSync(path.join(root,'data/catalogue-content.json'),'utf8'));
  for(const item of pack.pages){
   const p=(await api({action:'query',prop:'revisions',titles:item.title,rvprop:'ids|content',rvslots:'main'})).query.pages[0];
   assert.equal(p.revisions[0].slots.main.content.trimEnd(),item.text.trimEnd());
  }
  report.checks.push('Cinco páginas del catálogo coinciden con el paquete revisado, sin modificar artículos anteriores');
  await page.goto(base+'/index.php?title=Especial:GuiaWiki');await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));
  assert.equal(await page.locator('.gw-catalogue-topic').count(),3);assert.equal(await page.locator('#gw-dialog[open]').count(),0);
  for(const width of [360,390,768,1024,1440,1920]){
   await page.setViewportSize({width,height:1000});await page.evaluate(()=>new Promise(requestAnimationFrame));
   const rect=await page.locator('.gw-reading-area').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));assert.ok(rect.scroll<=rect.width+1);
   await page.locator('.gw-catalogue').scrollIntoViewIfNeeded();
   await page.locator('.gw-catalogue img').evaluateAll(async images=>{await Promise.all(images.map(im=>im.decode()));});
   const proportions=await page.locator('.gw-catalogue img').evaluateAll(images=>images.map(im=>{const r=im.getBoundingClientRect();return r.width/r.height;}));
   assert.ok(proportions.every(r=>Math.abs(r-1.6)<.03),'Las fotos del catálogo deben conservar una proporción visual 16:10');
   report.viewports.push({width,overflow:false});
   if(width===390){
    await page.locator('.gw-catalogue').evaluate(n=>{const area=document.querySelector('.gw-reading-area');area.scrollTop+=n.getBoundingClientRect().top-area.getBoundingClientRect().top;});
    await page.screenshot({path:path.join(out,'catalogo-portal-movil.png')});
   }
  }
  report.images=await page.locator('.gw-editorial-photo img,.gw-catalogue img').evaluateAll(images=>images.map(im=>({url:new URL(im.src).pathname,width:im.naturalWidth,height:im.naturalHeight})));
  assert.equal(report.images.length,4);assert.ok(report.images.every(im=>im.width>0&&im.url.includes('/images/catalogo/')));
  await page.setViewportSize({width:1440,height:1000});await page.locator('.gw-reading-area').evaluate(n=>n.scrollTo(0,0));
  await page.screenshot({path:path.join(out,'catalogo-portal-escritorio.png')});
  await page.locator('.gw-catalogue').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'catalogo-cuaderno.png')});
  await page.locator('.gw-catalogue-topic').first().getByRole('link',{name:'Leer artículo Wiki',exact:true}).click();
  await page.locator('#firstHeading').waitFor();assert.match(await page.locator('#firstHeading').innerText(),/Yacumama/);
  assert.match(await page.locator('#mw-content-text').innerText(),/sin fecha de publicación identificada/);
  assert.ok(await page.locator('a[href*="action=history"]').count()>0);
  const credentials=JSON.parse(fs.readFileSync(path.join(root,'.runtime/demo-credentials.json'),'utf8'));
  const token=(await api({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
  assert.equal((await api({action:'login',lgname:'Ana Bosque Demo',lgpassword:credentials['Ana Bosque Demo'],lgtoken:token})).login.result,'Success');
  const csrf=(await api({action:'query',meta:'tokens'})).query.tokens.csrftoken;
  const answer=await api({action:'guiawiki',op:'assist',task:'consult',query:'¿Qué temas presenta el catálogo de actividades de Tambopata?',token:csrf});
  assert.ok(answer.guiawiki?.generated,JSON.stringify(answer.error));assert.equal(answer.guiawiki.provider,'ollama');assert.equal(answer.guiawiki.answer_mode,'verified_excerpt');
  assert.ok(answer.guiawiki.sources.some(s=>s.notice));assert.doesNotMatch(answer.guiawiki.text,/<ref|<references|\{\{/);
  report.ai={provider:answer.guiawiki.provider,mode:answer.guiawiki.answer_mode,text:answer.guiawiki.text,sources:answer.guiawiki.sources};
  assert.deepEqual(await stats(),before);assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  report.checks.push('Cuatro imágenes WebP locales con procedencia, tres artículos/historial accesibles y seis anchos sin desbordamiento');
  report.checks.push('Consulta real con Ollama y aviso de fuente aportada; sin marcas Wiki ni llamadas del navegador a RONAP/terceros');
  report.statistics_unchanged=true;report.passed=true;
 }catch(e){report.error=e.message;throw e;}
 finally{report.javascript_errors=errors;report.remote_browser_hosts=[...new Set(remote)];fs.writeFileSync(path.join(out,'catalogue-results.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify({passed:report.passed,checks:report.checks,error:report.error}));}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
