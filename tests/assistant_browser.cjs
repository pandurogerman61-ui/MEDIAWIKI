/* Asistencia compacta y contextual real. Nunca pulsa Guardar ni publica datos. */
const {chromium}=require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'), evidence=path.join(root,'docs/evidencias'), base='http://localhost:8080';
const address=(title,params={})=>base+'/index.php?'+new URLSearchParams({title,...params});
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const report={passed:false,executed_at:new Date().toISOString(),checks:[],real_generation:false,ai_timings:[],viewports:[],writes:false};
 const context=await browser.newContext({viewport:{width:1920,height:1080},locale:'es-PE'}),page=await context.newPage();
 await context.addInitScript(()=>sessionStorage.setItem('gw-assistant-compact','false'));
 const errors=[],calls=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/api.php')&&r.postData())calls.push(new URLSearchParams(r.postData()));});
 page.setDefaultTimeout(25000);
 const api=async data=>(await context.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}})).json();
 const stats=async()=>(await api({action:'query',meta:'siteinfo',siprop:'statistics'})).query.statistics;
 async function open(title,params={}){const response=await page.goto(address(title,params));assert.equal(response.status(),200);await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));await page.evaluate(()=>document.fonts.ready);}
 async function help(){await page.locator('.gw-launcher').click();await page.locator('#gw-dialog[open]').waitFor();}
 async function close(){await page.locator('#gw-dialog').getByRole('button',{name:'Cerrar',exact:true}).click();}
 async function question(text){await page.locator('#gw-dialog .gw-composer textarea').fill(text);await page.locator('#gw-dialog .gw-composer button[type=submit]').click();}
 try{
  const before=await stats();await open('Especial:GuiaWiki');
  assert.equal(await page.locator('.gw-assistant.is-collapsed').count(),1);assert.equal(await page.locator('#gw-dialog[open]').count(),0);
  assert.equal(await page.locator('.gw-assistant .gw-composer').count(),0);assert.equal(await page.locator('body.gw-companion-expanded').count(),0);
  await page.screenshot({path:path.join(evidence,'redisenio-inicio.png')});
  await help();assert.equal(await page.locator('#gw-dialog .gw-guide-greeting').count(),1);
  await question('hola');await page.locator('#gw-dialog .gw-guide-reply').getByText('Guía de uso · respuesta preparada',{exact:true}).waitFor();
  await question('¿Cómo publico un artículo?');await page.locator('#gw-dialog .gw-conversation-turn').last().getByText('Mostrar previsualización',{exact:false}).waitFor();
  assert.equal(calls.filter(c=>c.get('op')==='assist').length,0);
  await page.keyboard.press('Escape');assert.equal(await page.locator('.gw-launcher').evaluate(n=>document.activeElement===n),true);
  await open('Especial:GuiaWiki');assert.equal(await page.locator('#gw-dialog[open]').count(),0);await help();assert.equal(await page.locator('#gw-dialog .gw-guide-greeting').count(),0);await close();
  report.checks.push('Botón compacto incluso con preferencia antigua; panel sólo a petición, saludo una vez por sesión y cierre con retorno de foco');
  await page.locator('#gw-query').focus();assert.equal(await page.locator('#gw-dialog[open]').count(),0);
  await page.locator('.gw-dock-teaser').waitFor({state:'visible'});assert.equal(await page.locator('#gw-query').evaluate(n=>document.activeElement===n),true);
  await help();await page.locator('.gw-guide-pause').click();await close();await open('Especial:GuiaWiki/wiki');
  await page.locator('.gw-filter-form input[name=q]').focus();assert.equal(await page.locator('.gw-dock-teaser').isVisible(),false);
  await help();assert.equal(await page.locator('.gw-guide-pause').innerText(),'Activar consejos');await close();
  report.checks.push('Consejos por reglas sin abrir panel ni robar foco; pausa conservada al navegar');
  for(const width of [360,390,768,1024,1440,1920]){
   await page.setViewportSize({width,height:900});
   for(const section of ['destinos','naturaleza','capacitacion']){
    await open('Especial:GuiaWiki/'+section);
    const size=await page.locator('.gw-reading-area').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));
    assert.ok(size.scroll<=size.width+1,section+' desborda a '+width);
    assert.equal(await page.locator('#gw-dialog[open]').count(),0);assert.equal(await page.locator('.gw-side-link[aria-current]').count(),1);
    report.viewports.push({width,section,overflow:false});
   }
  }
  await page.setViewportSize({width:1440,height:1000});await open('Especial:GuiaWiki/destinos');assert.ok(await page.locator('.gw-knowledge-row').count()>0);
  await page.screenshot({path:path.join(evidence,'redisenio-destinos.png')});
  await open('Especial:GuiaWiki/naturaleza',{category:'Fauna'});assert.ok(await page.locator('.gw-knowledge-row').count()>0);
  await page.screenshot({path:path.join(evidence,'redisenio-naturaleza.png')});
  await open('Especial:GuiaWiki/capacitacion');assert.equal(await page.locator('.gw-learning-steps li').count(),3);assert.ok(await page.locator('.gw-knowledge-row').count()>0);
  await page.screenshot({path:path.join(evidence,'redisenio-capacitacion.png')});
  report.checks.push('Destinos, naturaleza por categorías y capacitación con contenido real y 18 combinaciones de módulo/tamaño');
  await help();await page.locator('[data-gw-tool=search]').click();await page.locator('[aria-label="Filtrar tipos de resultado"]').selectOption('documents');
  await page.locator('#gw-assistant-query').fill('bienvenida');await page.locator('#gw-tool-body form button[type=submit]').click();
  await page.locator('#gw-tool-body .gw-page-list li > a:first-child').first().waitFor();
  const links=await page.locator('#gw-tool-body .gw-page-list li > a:first-child').allTextContents();assert.ok(links.every(t=>/^Archivo:|^File:/.test(t)));
  await close();assert.equal(calls.filter(c=>c.get('op')==='assist').length,0);
  report.checks.push('Búsqueda de metadatos públicos por API; ninguna llamada generativa al navegar o filtrar');
  const title='Borrador de interfaz '+Date.now();await open('Especial:GuiaWiki/wiki');await page.locator('[data-gw-action=create]').click();
  await page.locator('#gw-new-title').fill(title);await page.locator('#gw-new-structure').selectOption('destino');
  await page.locator('#gw-tool-body').getByRole('button',{name:'Abrir el editor',exact:true}).click();
  await page.locator('#gw-organization .gw-notice').waitFor();assert.match(await page.locator('#wpTextbox1').inputValue(),/\{\{Destino/);
  await page.locator('#wpPreview').click();await page.locator('#wikiPreview').waitFor();
  assert.equal((await api({action:'query',titles:title})).query.pages[0].missing,true);
  await page.screenshot({path:path.join(evidence,'redisenio-destino-previa.png')});
  await open('Lago Sandoval',{action:'edit',gwstructure:'manual'});await page.locator('#gw-organization').waitFor();
  assert.doesNotMatch(await page.locator('#wpTextbox1').inputValue(),/Material académico propuesto/);
  report.checks.push('Destino con plantilla nativa y vista previa sin publicar; ningún reemplazo de artículos existentes');
  const credentials=JSON.parse(fs.readFileSync(path.join(root,'.runtime/demo-credentials.json'),'utf8'));
  const login=(await api({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
  assert.equal((await api({action:'login',lgname:'Ana Bosque Demo',lgpassword:credentials['Ana Bosque Demo'],lgtoken:login})).login.result,'Success');
  await open('Lago Sandoval');await help();const start=Date.now();await question('¿Qué información hay publicada sobre Lago Sandoval?');
  const answer=page.locator('#gw-dialog .gw-conversation-turn').last();await answer.locator('.gw-ai-output,.gw-error').waitFor({timeout:110000});
  assert.equal(await answer.locator('.gw-error').count(),0,await answer.innerText());assert.ok(await answer.locator('.gw-answer-sources a').count()>0);
  report.ai_timings.push({operation:'consulta-local-real',duration_ms:Date.now()-start});report.real_generation=true;
  assert.equal(await answer.locator('.gw-reply-kind').innerText(),'Fragmento literal seleccionado por IA local');
  assert.ok(await answer.locator('.gw-answer-sources').getByRole('link',{name:/Lago Sandoval — referencia documentada/}).count()>0);
  assert.doesNotMatch(await answer.locator('.gw-ai-output').innerText(),/Ucayali|Chirigota/);
  await page.screenshot({path:path.join(evidence,'redisenio-guiaia-fuentes.png')});
  report.checks.push('Consulta autenticada al modelo local real con fuentes y revisión');
  assert.deepEqual(await stats(),before);assert.deepEqual(errors,[]);report.statistics_unchanged=true;report.passed=true;
 }catch(error){report.error=error.message;await page.screenshot({path:path.join(evidence,'redisenio-error.png')}).catch(()=>{});throw error;}
 finally{report.javascript_errors=errors;fs.writeFileSync(path.join(evidence,'assistant-results.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify(report));}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
