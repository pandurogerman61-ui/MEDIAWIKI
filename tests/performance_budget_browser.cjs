/* Presupuesto de carga local: navegación real, recursos y controles listos. Sin generación ni publicaciones. */
const {chromium}=require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='http://localhost:8080';
const output=path.resolve(root,process.env.GUIAWIKI_PERFORMANCE_OUTPUT||'docs/evidencias/performance-budget.json');
const budget=2000;
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const report={passed:false,executed_at:new Date().toISOString(),budget_ms:budget,samples:[],actions:[],errors:[],
  scope:'Edge en localhost con los recursos preparados por el inicio normal, sin límites artificiales de CPU/red. Perfiles nuevos sin caché de navegador, recarga, navegación y acciones reales de búsqueda/filtro. La marca lista incluye controles propios, fuentes, carga y fotografía principal; no incluye el arranque de servicios ni garantiza tiempos en otro hardware. La generación real de IA se mide por separado.',
  server_preparation:JSON.parse(fs.readFileSync(path.join(root,'.runtime/cache/warmup.json'),'utf8'))};
 let generationCalls=0;
 async function context(viewport){
  const ctx=await browser.newContext({viewport,locale:'es-PE'});
  await ctx.addInitScript(()=>{
   window.gwBudget={interactive:0,lcp:0};
   new MutationObserver(()=>{if(document.body?.classList.contains('gw-layout-ready')&&!window.gwBudget.interactive)window.gwBudget.interactive=performance.now();}).observe(document,{subtree:true,attributes:true,attributeFilter:['class']});
   new PerformanceObserver(list=>{for(const entry of list.getEntries())window.gwBudget.lcp=entry.startTime;}).observe({type:'largest-contentful-paint',buffered:true});
  });
  return ctx;
 }
 async function sample(ctx,name,title,params={},reload=false){
  const page=ctx.pages()[0]||await ctx.newPage();page.setDefaultTimeout(30000);
  const errors=[];
  const failed=error=>errors.push(error.message);page.on('pageerror',failed);
  const request=req=>{if(req.url().includes('/api.php')&&new URLSearchParams(req.postData()||'').get('op')==='assist')generationCalls++;};page.on('request',request);
  if(reload)await page.reload({waitUntil:'load'});
  else await page.goto(base+'/index.php?'+new URLSearchParams({title,...params}),{waitUntil:'load'});
  await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'),null,{polling:50});
  const result=await page.evaluate(async()=>{
   await document.fonts.ready;
   const photo=document.querySelector('.gw-editorial-photo img');if(photo)await photo.decode();
   const hero=document.querySelector('.gw-welcome-photo');
   if(hero){const url=getComputedStyle(hero).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];if(url){const image=new Image();image.src=url;await image.decode();}}
   await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
   const nav=performance.getEntriesByType('navigation')[0],resources=performance.getEntriesByType('resource');
   return {ready_ms:Math.round(performance.now()),interactive_ms:Math.round(window.gwBudget.interactive),ttfb_ms:Math.round(nav.responseStart),
    load_ms:Math.round(nav.loadEventEnd),fcp_ms:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0),lcp_ms:Math.round(window.gwBudget.lcp),
    bytes_transferred:nav.transferSize+resources.reduce((sum,r)=>sum+r.transferSize,0),
    slowest_resources:resources.slice().sort((a,b)=>b.duration-a.duration).slice(0,5).map(r=>({path:new URL(r.name).pathname,modules:new URL(r.name).searchParams.get('modules'),ms:Math.round(r.duration),bytes:r.transferSize})),
    citizen_icon_requests:resources.filter(r=>new URL(r.name).pathname==='/load.php'&&new URL(r.name).searchParams.has('image')&&new URL(r.name).searchParams.get('modules')==='skins.citizen.icons').length,
    assistant_visible:!!document.querySelector('.gw-launcher'),reading_visible:document.querySelector('.gw-reading-area').getBoundingClientRect().height>=30};
  });
  page.off('pageerror',failed);page.off('request',request);
  result.name=name;result.within_budget=result.ready_ms<budget;report.samples.push(result);report.errors.push(...errors);
  assert.equal(result.assistant_visible,true,name+': falta asistente');assert.equal(result.reading_visible,true,name+': falta contenido');
  assert.equal(result.citizen_icon_requests,0,name+': iconos Citizen no integrados');
  console.log(name+': '+result.ready_ms+' ms (TTFB '+result.ttfb_ms+' ms)');
 }
 async function action(page,name,trigger,wait){
  const started=Date.now();await trigger();await wait();
  const durationMs=Date.now()-started;const result={name,duration_ms:durationMs,within_budget:durationMs<budget};
  report.actions.push(result);assert.ok(result.within_budget,name+': excedió '+budget+' ms');
  console.log(name+': '+durationMs+' ms');
 }
 async function stats(ctx){return(await(await ctx.request.get(base+'/api.php?action=query&meta=siteinfo&siprop=statistics&format=json')).json()).query.statistics;}
 try{
  const desktop=await context({width:1920,height:1080});
  // La primera navegación se mide antes de cualquier consulta del propio test al servidor.
  await sample(desktop,'escritorio-sin-cache','Especial:GuiaWiki');
  const page=desktop.pages()[0];
  await action(page,'busqueda',async()=>{await page.locator('#gw-query').fill('Sandoval');await page.locator('#gw-search-form button').click();},
   ()=>page.locator('#gw-search-results').getByRole('link',{name:'Lago Sandoval',exact:true}).waitFor());
  await page.goto(base+'/index.php?title=Especial:GuiaWiki/wiki');
  await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));
  await action(page,'filtro-biblioteca',async()=>{await page.locator('.gw-filter-form input[name=q]').fill('Sandoval');await page.locator('.gw-filter-form button').click();},
   async()=>{await page.waitForURL(/q=Sandoval/);await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));await page.locator('.gw-knowledge-row').getByRole('link',{name:'Lago Sandoval',exact:true}).waitFor();});
  await page.goto(base+'/index.php?title=Especial:GuiaWiki/foros');
  await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));
  await action(page,'filtro-foros',async()=>{await page.locator('.gw-filter-form input[name=q]').fill('flora');await page.locator('.gw-filter-form button').click();},
   async()=>{await page.waitForURL(/q=flora/);await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));await page.waitForFunction(()=>document.querySelectorAll('.gw-forum-row').length===1);});
  await page.goto(base+'/index.php?title=Especial:GuiaWiki/comunidad');
  await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));
  await action(page,'filtro-comunidad',async()=>{await page.locator('.gw-filter-form input[name=q]').fill('Ana Bosque');await page.locator('.gw-filter-form button').click();},
   async()=>{await page.waitForURL(/q=Ana/);await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));await page.waitForFunction(()=>document.querySelectorAll('.gw-profile').length===1);});
  const before=await stats(desktop);report.statistics_before=before;
  await sample(desktop,'recarga','Especial:GuiaWiki',{},true);
  for(const [name,title,params]of[
   ['biblioteca','Especial:GuiaWiki/wiki'],['naturaleza','Especial:GuiaWiki/naturaleza'],['foros','Especial:GuiaWiki/foros'],
   ['comunidad','Especial:GuiaWiki/comunidad'],['documentos','Especial:GuiaWiki/documentos'],['articulo','Lago Sandoval'],
   ['historial','Lago Sandoval',{action:'history'}],['ayuda','Especial:GuiaWiki/ayuda'],
   ['destinos','Especial:GuiaWiki/destinos'],['capacitacion','Especial:GuiaWiki/capacitacion'],['mi-espacio','Especial:GuiaWiki/espacio']
  ])await sample(desktop,name,title,params||{});
  const env=Object.fromEntries(fs.readFileSync(path.join(root,'.env'),'utf8').split(/\r?\n/).filter(s=>s&&!s.startsWith('#')).map(s=>{const i=s.indexOf('=');return[s.slice(0,i),s.slice(i+1)];}));
  const api=async data=>(await desktop.request.post(base+'/api.php',{form:{format:'json',...data}})).json();
  const token=(await api({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
  assert.equal((await api({action:'login',lgname:env.WIKI_ADMIN,lgpassword:env.WIKI_ADMIN_PASSWORD,lgtoken:token})).login.result,'Success');
  await sample(desktop,'administracion','Especial:GuiaWiki/admin');
  let releaseHealth;const healthGate=new Promise(resolve=>{releaseHealth=resolve;});
  await desktop.route('**/api.php',async route=>{if(new URLSearchParams(route.request().postData()||'').get('op')==='status')await healthGate;await route.continue();});
  await sample(desktop,'administracion-estado-retenido','Especial:GuiaWiki/admin');
  assert.match(await desktop.pages()[0].locator('[data-gw-service=backend]').innerText(),/Comprobando/);
  releaseHealth();await desktop.pages()[0].locator('[data-gw-service=backend]').getByText('Disponible',{exact:true}).waitFor();
  await desktop.unroute('**/api.php');
  report.deferred_health_verified=true;
  const mobile=await context({width:390,height:844});
  await sample(mobile,'movil-sin-cache','Especial:GuiaWiki');await sample(mobile,'movil-foros','Especial:GuiaWiki/foros');await mobile.close();
  const fresh=await context({width:1440,height:900});await sample(fresh,'segundo-perfil-sin-cache','Especial:GuiaWiki');await fresh.close();
  report.statistics_after=await stats(desktop);assert.deepEqual(report.statistics_after,before);await desktop.close();
  assert.equal(generationCalls,0);assert.deepEqual(report.errors,[]);
  report.max_ready_ms=Math.max(...report.samples.map(s=>s.ready_ms));
  report.max_action_ms=Math.max(...report.actions.map(s=>s.duration_ms));
  report.violations=[...report.samples.filter(s=>!s.within_budget),...report.actions.filter(s=>!s.within_budget)].map(s=>s.name);
  assert.deepEqual(report.violations,[],'Se superó el presupuesto de 2000 ms');
  report.passed=true;
 }catch(error){report.error=error.message;throw error;}
 finally{fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify({passed:report.passed,samples:report.samples.length,max_ready_ms:report.max_ready_ms,violations:report.violations,error:report.error},null,2));}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
