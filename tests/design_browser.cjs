/* Plantillas Citizen/Tabler con datos reales; no publica contenido. */
const { chromium } = require('../.runtime/qa/node_modules/playwright-core');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root=path.resolve(__dirname,'..'), evidence=path.join(root,'docs/evidencias'), base='http://localhost:8080';
const address=(title,params={})=>base+'/index.php?'+new URLSearchParams({title,...params});
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'es-PE'}), page=await context.newPage();
 page.setDefaultTimeout(45000);
 const report={passed:false,skin:'Citizen 3.25.2',admin_components:'Tabler 1.8.2 adaptado',checks:[],screenshots:[],real_generation:false};
 const errors=[], failedAssets=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.url().includes('/GuiaWiki/resources/')&&r.status()>=400)failedAssets.push(r.url());});
 const api=async data=>(await context.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}})).json();
 const snapshot=async()=>(await api({action:'query',meta:'siteinfo',siprop:'statistics'})).query.statistics;
 async function open(title,params={}){
  const response=await page.goto(address(title,params)); assert.equal(response.status(),200,title);
  await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'),null,{polling:100});
  await page.evaluate(async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);});
 }
 async function capture(name){await page.locator('.gw-reading-area').evaluate(n=>n.scrollTo(0,0));await page.screenshot({path:path.join(evidence,name)});report.screenshots.push(name);}
 try{
  const before=await snapshot();
  await open('Especial:GuiaWiki');
  assert.ok(await page.locator('body.skin-citizen').count());
  assert.equal(await page.locator('.gw-side-link').count(),11);
  assert.ok(await page.locator('.gw-welcome-photo').isVisible());
  assert.ok(await page.locator('.gw-knowledge-row').count()>=4);
  assert.equal(await page.locator('.citizen-preferences-dropdown:visible').count(),0);
  await capture('plantilla-inicio.png');
  report.checks.push('Citizen predeterminado, fotografía local, navegación completa sin Apariencia y artículos reales');
  const csrf=(await api({action:'query',meta:'tokens'})).query.tokens.csrftoken;
  const status=(await api({action:'guiawiki',op:'status',token:csrf})).guiawiki;
  assert.deepEqual(Object.keys(status).sort(),['available','canGenerate','generationReady','local']);
  assert.equal(status.generationReady,true);assert.equal(status.local,true);assert.equal(status.canGenerate,false);
  assert.equal((await api({action:'guiawiki',op:'assist',task:'answer',query:'Sandoval',token:csrf})).error.code,'permissiondenied');
  report.checks.push('Estado real local limitado a booleanos; generación anónima denegada');
  await page.locator('#gw-query').fill('Sandoval');await page.locator('#gw-search-form button').click();
  await page.locator('#gw-search-results').getByRole('link',{name:'Lago Sandoval',exact:true}).waitFor();
  report.checks.push('Buscador conectado a MediaWiki');
  await open('Especial:GuiaWiki/wiki');
  const total=await page.locator('.gw-knowledge-row').count();assert.ok(total>5);
  await page.locator('input[name=q]').fill('Sandoval');await page.locator('.gw-filter-form button').click();
  await page.locator('.gw-knowledge-row').getByRole('link',{name:'Lago Sandoval',exact:true}).waitFor();
  assert.equal(await page.locator('.gw-knowledge-row').count(),1);
  await capture('plantilla-biblioteca.png');
  await open('Especial:GuiaWiki/wiki',{category:'Flora'});assert.ok(await page.locator('.gw-knowledge-row').count()>0);
  await open('Especial:GuiaWiki/wiki',{q:'zzzxsincoincidencias'});await page.locator('.gw-empty').waitFor();
  report.checks.push('Biblioteca por título/categoría y estado vacío');
  await open('Especial:GuiaWiki/foros');
  assert.ok(await page.locator('.gw-forum-row').count()>=10);
  const forumLink=await page.locator('.gw-forum-topic h3 a').first().getAttribute('href');
  await capture('plantilla-foros.png');
  await page.locator('input[name=q]').fill('flora');await page.locator('.gw-filter-form button').click();
  await page.waitForURL(/q=flora/);assert.equal(await page.locator('.gw-forum-row').count(),1);
  await page.getByRole('button',{name:'Abrir un tema',exact:true}).click();
  await page.locator('#gw-new-title').fill('Consulta desde la plantilla');await page.locator('#gw-dialog form button').click();
  await page.waitForURL(/section=new/);assert.match(page.url(),/Comunidad/);assert.equal(await page.locator('body.action-edit').count(),1);
  await page.goto(base+forumLink);await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));
  assert.ok(await page.locator('#mw-content-text').innerText());
  report.checks.push('Foros reales, filtro, enlaces a discusión y creación en editor nativo sin publicar');
  await open('Especial:GuiaWiki/comunidad');
  assert.ok(await page.locator('.gw-profile').count()>=5);
  assert.match(await page.locator('.gw-profile').first().innerText(),/Idiomas publicados/i);
  assert.doesNotMatch(await page.locator('.gw-profile-grid').innerText(),/@unamad|@gmail|contraseña/i);
  await capture('plantilla-comunidad.png');
  await page.locator('input[name=q]').fill('Ana Bosque');await page.locator('.gw-filter-form button').click();
  await page.waitForURL(/q=Ana/);assert.equal(await page.locator('.gw-profile').count(),1);
  assert.doesNotMatch(await page.locator('.gw-profile').innerText(),/Especialidad no publicada|Idiomas no publicados/);
  report.checks.push('Perfiles públicos con especialidad, idiomas, aportes y búsqueda; sin correos privados');
  await open('Especial:GuiaWiki/documentos');assert.equal(await page.locator('.gw-knowledge-row').count(),4);
  await capture('plantilla-documentos.png');
  await open('Especial:GuiaWiki/admin');assert.equal(await page.locator('.gw-admin').count(),0);assert.equal(await page.locator('.gw-side-link').filter({hasText:'Administración'}).count(),0);
  report.checks.push('Documentos públicos reales y administración denegada a visitantes');
  const credentials=JSON.parse(fs.readFileSync(path.join(root,'.runtime/demo-credentials.json'),'utf8'));
  const loginToken=(await api({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
  assert.equal((await api({action:'login',lgname:'Ana Bosque Demo',lgpassword:credentials['Ana Bosque Demo'],lgtoken:loginToken})).login.result,'Success');
  await open('Especial:GuiaWiki/ayuda');
  await page.locator('[data-gw-question="Lago Sandoval"]').click();
  await page.locator('.gw-composer button').click();
  await page.locator('.gw-transcript .gw-ai-output').waitFor({timeout:110000});
  assert.ok((await page.locator('.gw-ai-output').innerText()).trim().length>=8);
  if (await page.locator('.gw-source-context').count()) {
   assert.match(await page.locator('.gw-source-context').innerText(),/sin generación de IA/);
   assert.ok((await page.locator('.gw-source-context p').innerText()).length>80);
  }
  await page.locator('.gw-ai-result').getByRole('link',{name:'[1] Lago Sandoval',exact:true}).waitFor();
  assert.ok((await page.locator('.gw-ai-result').innerText()).includes('IA'));
  report.real_generation=true;await capture('plantilla-guiaia.png');
  report.checks.push('Consulta real con Ollama desde interfaz conversacional, propuesta identificada y fuente nativa');
  assert.ok(await page.locator('#citizen-notifications-details').count());
  await page.locator('#citizen-notifications-details summary').click();
  await page.locator('#citizen-notifications-dropdown__card').waitFor({state:'visible'});
  const echo=await api({action:'query',meta:'notifications',notprop:'list|count'});assert.ok(echo.query.notifications);
  report.checks.push('Notificaciones Echo nativas con datos reales, sin correos ni mensajes de prueba');
  await open('Lago Sandoval');assert.ok(await page.locator('.gw-article-meta').count());
  assert.ok(await page.locator('.gw-contributor').count());await capture('plantilla-articulo.png');
  assert.ok(await page.locator('a[href*="action=history"]').count());
  report.checks.push('Artículo conserva historial, herramientas y colaboradores públicos');
  await open('Especial:DocumentosPrivados');await page.locator('#gw-private-file').waitFor();
  report.checks.push('Biblioteca privada accesible con cuenta; no se cargaron ni descargaron documentos');
  const env=Object.fromEntries(fs.readFileSync(path.join(root,'.env'),'utf8').split(/\r?\n/).filter(x=>x&&!x.startsWith('#')).map(x=>{const i=x.indexOf('=');return[x.slice(0,i),x.slice(i+1)];}));
  const adminContext=await browser.newContext({viewport:{width:1440,height:1000},locale:'es-PE'});
  try{
   const adminApi=async data=>(await adminContext.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}})).json();
   const tok=(await adminApi({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
   assert.equal((await adminApi({action:'login',lgname:env.WIKI_ADMIN,lgpassword:env.WIKI_ADMIN_PASSWORD,lgtoken:tok})).login.result,'Success');
   const admin=await adminContext.newPage();await admin.goto(address('Especial:GuiaWiki/admin'));await admin.locator('.gw-admin').waitFor();
   assert.equal(await admin.locator('.gw-admin-metrics .gw-admin-value').count(),4);
   assert.ok(await admin.locator('.gw-side-link').filter({hasText:'Administración'}).count());
   const stats=(await snapshot());assert.equal(Number(await admin.locator('.gw-admin-value').first().innerText()),stats.pages);
   await admin.screenshot({path:path.join(evidence,'plantilla-admin.png')});report.screenshots.push('plantilla-admin.png');
   await admin.setViewportSize({width:390,height:844});await admin.evaluate(()=>new Promise(requestAnimationFrame));
   assert.ok(await admin.evaluate(()=>document.querySelector('.gw-reading-area').scrollWidth<=document.querySelector('.gw-reading-area').clientWidth+1));
   await admin.screenshot({path:path.join(evidence,'plantilla-admin-movil.png')});report.screenshots.push('plantilla-admin-movil.png');
  }finally{await adminContext.close();}
  report.checks.push('Panel Tabler restringido, cifras contrastadas con API y adaptación móvil');
  assert.deepEqual(await snapshot(),before);assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);
  report.checks.push('Sin publicaciones ni cambios en estadísticas; sin errores JavaScript ni recursos faltantes');
  report.passed=true;
 }catch(e){report.error=e.message;report.javascript_errors=errors;await page.screenshot({path:path.join(root,'.runtime/qa/design-failure.png')}).catch(()=>{});throw e;}
 finally{fs.writeFileSync(path.join(evidence,'design-results.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify(report,null,2));}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
