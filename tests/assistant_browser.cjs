/* Asistente contextual real: consejos por reglas y consultas Ollama identificadas. Sin publicar. */
const {chromium}=require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'), evidence=path.join(root,'docs/evidencias'), base='http://localhost:8080';
const address=(title,params={})=>base+'/index.php?'+new URLSearchParams({title,...params});
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const report={passed:false,checks:[],real_generation:false,conversation_persistence:'Sólo en memoria de la página actual; no se guarda en almacenamiento del navegador.'};
 const context=await browser.newContext({viewport:{width:1920,height:1080},locale:'es-PE'}),page=await context.newPage();
 const errors=[],calls=[],consoleErrors=[];page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});page.on('pageerror',error=>errors.push(error.message));page.on('request',r=>{if(r.url().endsWith('/api.php')&&r.postData())calls.push(new URLSearchParams(r.postData()));});
 page.setDefaultTimeout(45000);
 const api=async data=>(await context.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}})).json();
 const stats=async()=>(await api({action:'query',meta:'siteinfo',siprop:'statistics'})).query.statistics;
 async function open(title,params={}){await page.goto(address(title,params));await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'),null,{polling:100});await page.evaluate(()=>document.fonts.ready);}
 async function question(text){await page.locator('#gw-dock-query').fill(text);await page.locator('.gw-assistant .gw-composer button').click();}
 async function answer(){const turn=page.locator('.gw-assistant .gw-conversation-turn').last();await turn.locator('.gw-ai-output, .gw-error').waitFor({timeout:110000});assert.equal(await turn.locator('.gw-error').count(),0,await turn.innerText());}
 try{
  const before=await stats();await open('Especial:GuiaWiki');
  await page.locator('.gw-guide-greeting').getByText('Hola, ¿cómo te va? Soy GuíaIA.',{exact:true}).waitFor();
  assert.ok(await page.locator('#gw-dock-query').isVisible());
  await question('hola');await page.locator('.gw-assistant .gw-guide-reply').getByText('Guía de uso · respuesta preparada',{exact:true}).waitFor();
  assert.match(await page.locator('.gw-assistant .gw-guide-reply').innerText(),/Qué buscas en específico/);
  assert.equal(calls.filter(p=>p.get('op')==='assist').length,0);
  report.checks.push('Saludo y conversación directa en el panel; sin generación automática ni simulada');
  await question('¿Qué puedo hacer aquí?');await page.locator('.gw-assistant .gw-conversation-turn').last().getByText('Estás en GuíaWiki.',{exact:false}).waitFor();
  await question('¿Cómo publico un artículo?');await page.locator('.gw-assistant .gw-conversation-turn').last().getByText('Mostrar previsualización',{exact:false}).waitFor();
  await question('¿Cómo me registro?');await page.locator('.gw-assistant .gw-conversation-turn').last().getByText('Las cuentas las habilita un administrador',{exact:false}).waitFor();
  assert.equal(calls.filter(p=>p.get('op')==='assist').length,0);
  await page.screenshot({path:path.join(evidence,'asistente-saludo.png')});
  report.checks.push('Preguntas de uso y publicación respondidas por reglas con pasos y confirmación nativa');
  await question('¿Qué información hay sobre Lago Sandoval?');
  await page.locator('.gw-assistant .gw-guided-results').getByRole('link',{name:'Lago Sandoval',exact:true}).waitFor();
  assert.equal(calls.filter(p=>p.get('op')==='assist').length,0);
  report.checks.push('Visitante: búsqueda con pregunta natural y fuentes reales, sin conceder generación');
  await open('Especial:GuiaWiki/wiki');await page.locator('.gw-filter-form input[name=q]').focus();
  assert.match(await page.locator('.gw-guide-tip').innerText(),/filtra por el título/);
  await page.locator('.gw-guide-pause').click();await page.locator('.gw-filter-form select').focus();
  assert.match(await page.locator('.gw-guide-tip').innerText(),/filtra por el título/);
  await page.locator('.gw-guide-pause').click();await page.locator('.gw-filter-form input[name=q]').focus();await page.locator('.gw-filter-form select').focus();
  assert.match(await page.locator('.gw-guide-tip').innerText(),/Elige una categoría/);
  await open('Especial:GuiaWiki/foros');assert.match(await page.locator('.gw-guide-tip').innerText(),/conversación/);
  report.checks.push('Consejos según sección, foco y filtros; pausa y reactivación sin llamadas al modelo');
  const credentials=JSON.parse(fs.readFileSync(path.join(root,'.runtime/demo-credentials.json'),'utf8'));
  const token=(await api({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
  assert.equal((await api({action:'login',lgname:'Ana Bosque Demo',lgpassword:credentials['Ana Bosque Demo'],lgtoken:token})).login.result,'Success');
  await open('Especial:GuiaWiki');assert.match(await page.locator('.gw-guide-greeting').innerText(),/Ana Bosque Demo/);
  await question('¿De qué trata la ficha del Lago Sandoval?');
  await answer();
  assert.ok((await page.locator('.gw-assistant .gw-ai-output').innerText()).length>=30);
  await page.locator('.gw-assistant .gw-answer-sources').getByRole('link',{name:'[1] Lago Sandoval',exact:true}).waitFor();
  assert.ok(await page.locator('.gw-answer-evidence').count());report.real_generation=true;
  await page.screenshot({path:path.join(evidence,'asistente-respuesta.png')});
  await question('¿Y qué puedo completar en esa ficha?');
  await answer();
  assert.ok(calls.some(p=>p.get('task')==='consult'&&p.get('previousquery')&&p.get('contexttitles').includes('Lago Sandoval')));
  report.checks.push('Dos respuestas reales de Ollama, fragmentos verificados y seguimiento con fuentes releídas en servidor');
  await page.locator('.gw-launcher').click();
  assert.equal(await page.locator('#gw-dialog .gw-ai-output').count(),2);
  await page.keyboard.press('Escape');
  assert.equal(await page.evaluate(()=>Object.keys(sessionStorage).some(k=>/conversation|transcript|message/i.test(k))),false);
  report.checks.push('La conversación se conserva al abrir/cerrar herramientas; no se almacena en sessionStorage');
  await page.route('**/api.php',route=>{const data=new URLSearchParams(route.request().postData()||'');return data.get('op')==='assist'?route.abort('failed'):route.continue();});
  await question('Prueba de recuperación de conexión');
  await page.locator('.gw-assistant .gw-conversation-turn').last().locator('.gw-error').waitFor();
  assert.equal(await page.locator('.gw-assistant .gw-composer button').isEnabled(),true);
  await page.unroute('**/api.php');await question('¿Puedes ayudarme?');
  await page.locator('.gw-assistant .gw-conversation-turn').last().getByText('Guía de uso · respuesta preparada',{exact:true}).waitFor();
  report.checks.push('Fallo de red provocado: mensaje y acceso a ayuda; formulario recuperado sin fingir una respuesta de IA');
  await open('Prueba de orientación del asistente',{action:'edit'});await page.locator('#wpTextbox1').fill('Un borrador para revisar con respeto.');
  await page.locator('#wpTextbox1').focus();assert.match(await page.locator('.gw-guide-tip').innerText(),/borrador/);
  await page.locator('#wpTextbox1').fill('Este borrador contiene la palabra idiota.');
  assert.match(await page.locator('.gw-guide-tip').innerText(),/lenguaje no permitido/);
  assert.ok(await page.locator('#gw-language-warning .gw-error').count());
  page.on('dialog',dialog=>dialog.accept());
  report.checks.push('Editor con orientación contextual y advertencia de lenguaje, sin guardar el borrador');
  await page.setViewportSize({width:390,height:844});await open('Especial:GuiaWiki');
  await page.locator('.gw-launcher').click();
  await page.locator('#gw-dialog textarea').fill('hola');await page.locator('#gw-dialog .gw-composer button').click();
  await page.locator('#gw-dialog .gw-guide-reply').getByText('Guía de uso · respuesta preparada',{exact:true}).waitFor();
  const box=await page.locator('#gw-dialog').boundingBox();assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=391&&box.y+box.height<=845);
  await page.screenshot({path:path.join(evidence,'asistente-movil.png')});
  report.checks.push('Conversación y saludo utilizables en móvil dentro de la ventana');
  assert.deepEqual(await stats(),before);assert.deepEqual(errors,[]);report.passed=true;
 }catch(error){report.error=error.message;report.javascript_errors=errors;report.console_errors=consoleErrors;report.modules=await page.evaluate(()=>window.mw?Object.fromEntries(['ext.guiawiki','ext.guiawiki.styles','mediawiki.api','mediawiki.util','mediawiki.user'].map(name=>[name,mw.loader.getState(name)])):{}).catch(()=>({}));await page.screenshot({path:path.join(root,'.runtime/qa/assistant-failure.png')}).catch(()=>{});throw error;}
 finally{fs.writeFileSync(path.join(evidence,'assistant-results.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify(report,null,2));}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
