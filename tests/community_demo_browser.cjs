/* Demostración publicada: autores, comentarios, fuentes, imágenes y comparación nativos. Sin escrituras. */
const {chromium}=require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='http://localhost:8080',out=path.join(root,'docs/evidencias');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const ctx=await browser.newContext({viewport:{width:1440,height:1000},locale:'es-PE'}),page=await ctx.newPage();page.setDefaultTimeout(25000);
 const report={passed:false,writes:false,checks:[],viewports:[],pages:[]},errors=[],remote=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url())&&!['localhost','127.0.0.1'].includes(new URL(r.url()).hostname))remote.push(new URL(r.url()).hostname);});
 const api=async data=>(await ctx.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}})).json();
 const stats=async()=>(await api({action:'query',meta:'siteinfo',siprop:'statistics'})).query.statistics;
 const open=async(title,extra={})=>{await page.goto(base+'/index.php?'+new URLSearchParams({title,...extra}));await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));};
 try{
  const before=await stats(),pack=JSON.parse(fs.readFileSync(path.join(root,'data/community-demo.json'),'utf8'));
  for(const entry of pack.entries){
   const p=(await api({action:'query',prop:'revisions',titles:entry.title,rvprop:'ids|user|content',rvslots:'main',rvlimit:'5'})).query.pages[0];
   const current=p.revisions[0].slots.main.content;assert.ok(current.includes('<!-- gw-community:'+entry.key+':final -->'),entry.title);
   const expected=entry.stages.map(s=>s.author).filter(n=>n!=='@admin');assert.ok(expected.every(n=>p.revisions.some(r=>r.user===n)),entry.title+': faltan autores nativos');
   if(entry.key.startsWith('forum-')){assert.ok(!current.includes('Pregunta de demostración'));assert.ok(!current.includes('~~~~'));}
   report.pages.push({title:entry.title,revision:p.revisions[0].revid,authors:[...new Set(p.revisions.map(r=>r.user))]});
  }
  await open('Especial:GuiaWiki');assert.equal(await page.locator('.gw-story-card').count(),6);await page.locator('.gw-stories').scrollIntoViewIfNeeded();
  await page.locator('.gw-story-photo img').evaluateAll(async images=>{for(const im of images){im.loading='eager';await im.decode();}});
  for(const width of [360,390,768,1024,1440,1920]){
   await page.setViewportSize({width,height:1000});
   const size=await page.locator('.gw-reading-area').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));assert.ok(size.scroll<=size.width+1,'Inicio desborda a '+width);
   report.viewports.push({module:'inicio',width,overflow:false});
   if(width===390||width===1440){await page.locator('.gw-stories').evaluate(n=>{const a=document.querySelector('.gw-reading-area');a.scrollTop+=n.getBoundingClientRect().top-a.getBoundingClientRect().top-20;});await page.screenshot({path:path.join(out,'comunidad-bitacora-'+width+'.png')});}
  }
  for(const module of ['wiki','naturaleza','destinos','capacitacion']){
   await open('Especial:GuiaWiki/'+module);assert.ok(await page.locator('.gw-list-photo img').count()>0,module+': sin imágenes');assert.ok(await page.locator('.gw-article-excerpt').count()>0,module+': sin resúmenes');
   for(const width of [390,1440]){await page.setViewportSize({width,height:1000});const size=await page.locator('.gw-reading-area').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));assert.ok(size.scroll<=size.width+1);report.viewports.push({module,width,overflow:false});}
  }
  await open('Especial:GuiaWiki/foros');const counts=await page.locator('.gw-comment-count strong').allTextContents();assert.equal(counts.length,15);assert.ok(counts.every(n=>Number(n)>=3),'DiscussionTools debe reconocer tres comentarios por conversación');
  report.signed_comments=counts.reduce((a,b)=>a+Number(b),0);await page.screenshot({path:path.join(out,'comunidad-foros.png')});
  await open('Discusión:Comunidad/Experiencias profesionales');const body=await page.locator('#mw-content-text').innerText();assert.match(body,/De una nota de campo/);assert.doesNotMatch(body,/Pregunta de demostración/);assert.match(body,/Ana Bosque Demo/);assert.match(body,/Luis Río Demo/);assert.match(body,/Diego Selva Demo/);
  await page.screenshot({path:path.join(out,'comunidad-conversacion.png')});
  await page.setViewportSize({width:390,height:1000});let mobile=await page.locator('.gw-reading-area').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));assert.ok(mobile.scroll<=mobile.width+1);report.viewports.push({module:'conversacion-nativa',width:390,overflow:false});await page.setViewportSize({width:1440,height:1000});
  const title='Una pausa para interpretar el lago Sandoval';await open(title);assert.match(await page.locator('#mw-content-text').innerText(),/Revisión de un compañero/);await page.locator('.mw-parser-output figure img').first().evaluate(im=>im.decode());await page.screenshot({path:path.join(out,'comunidad-experiencia.png')});
  await page.setViewportSize({width:390,height:1000});mobile=await page.locator('.gw-reading-area').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));assert.ok(mobile.scroll<=mobile.width+1);report.viewports.push({module:'experiencia-nativa',width:390,overflow:false});await page.screenshot({path:path.join(out,'comunidad-experiencia-movil.png')});await page.setViewportSize({width:1440,height:1000});
  const revisions=(await api({action:'query',prop:'revisions',titles:title,rvprop:'ids|user',rvlimit:'2'})).query.pages[0].revisions;
  await open(title,{oldid:revisions[1].revid,diff:revisions[0].revid});assert.ok(await page.locator('.diff-addedline').count()>0);assert.doesNotMatch(await page.locator('#mw-content-text').innerText(),/\(Sin diferencias\)/);await page.screenshot({path:path.join(out,'comunidad-diferencias.png')});
  await page.setViewportSize({width:390,height:1000});mobile=await page.locator('.gw-reading-area').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));assert.ok(mobile.scroll<=mobile.width+1);report.viewports.push({module:'comparacion-nativa',width:390,overflow:false});await page.setViewportSize({width:1440,height:1000});
  await open('Especial:GuiaWiki/comunidad');assert.equal(await page.locator('.gw-profile').count(),8);assert.ok((await page.locator('.gw-profile').allTextContents()).every(t=>t.includes('Perfil ficticio')));
  const credentials=JSON.parse(fs.readFileSync(path.join(root,'.runtime/demo-credentials.json'),'utf8')),login=(await api({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
  assert.equal((await api({action:'login',lgname:'Ana Bosque Demo',lgpassword:credentials['Ana Bosque Demo'],lgtoken:login})).login.result,'Success');const token=(await api({action:'query',meta:'tokens'})).query.tokens.csrftoken;
  const query=await api({action:'guiawiki',op:'search',query:title,token});assert.ok(query.guiawiki.items.find(s=>s.title===title)?.notice.includes('ficticio'));
  const ai=await api({action:'guiawiki',op:'assist',task:'consult',query:title,token});assert.ok(ai.guiawiki?.generated,JSON.stringify(ai.errors));assert.equal(ai.guiawiki.provider,'ollama');assert.ok(ai.guiawiki.sources.some(s=>s.notice?.includes('ficticio')));
  report.ai={provider:ai.guiawiki.provider,mode:ai.guiawiki.answer_mode,simulation_notice:true};
  assert.deepEqual(await stats(),before);assert.deepEqual(errors,[]);assert.deepEqual(remote,[]);
  report.checks=['40 páginas con autores y revisión nativos','6 experiencias ilustradas en portada y fotos/resúmenes en cuatro módulos','15 conversaciones con al menos 3 comentarios firmados e indexados','Una experiencia con dos autores y diferencias reales','8 perfiles ficticios ampliados; IA real con aviso de ficción'];report.statistics_unchanged=true;report.passed=true;
 }catch(e){report.error=e.message;throw e;}
 finally{report.javascript_errors=errors;report.remote_browser_hosts=[...new Set(remote)];fs.writeFileSync(path.join(out,'community-demo-results.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify({passed:report.passed,checks:report.checks,signed_comments:report.signed_comments,error:report.error}));}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
