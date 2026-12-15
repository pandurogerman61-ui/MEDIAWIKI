/* Escrituras sólo en la copia restaurada 8083. Generación local real, sin tocar la wiki original. */
const {chromium}=require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='http://localhost:8083';
const evidence=path.join(root,'docs/evidencias'),stamp=Date.now();
const url=(title,params={})=>base+'/index.php?'+new URLSearchParams({title,...params});
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const report={passed:false,base,checks:[],real_generation:[],scope:'Copia restaurada independiente. Las escrituras de prueba se conservan en 8083.'};
 const errors=[],credentials=JSON.parse(fs.readFileSync(path.join(root,'.runtime/demo-credentials.json'),'utf8'));
 async function account(name){
  const context=await browser.newContext({viewport:{width:1920,height:1080},locale:'es-PE'});
  const api=async values=>(await context.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...values}})).json();
  const token=(await api({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
  assert.equal((await api({action:'login',lgname:name,lgpassword:credentials[name],lgtoken:token})).login.result,'Success');
  const csrf=(await api({action:'query',meta:'tokens'})).query.tokens.csrftoken;
  return {context,api,csrf,name};
 }
 const original=await browser.newContext();
 const originalStats=async()=>(await(await original.request.get('http://localhost:8080/api.php?action=query&meta=siteinfo&siprop=statistics&format=json')).json()).query.statistics;
 async function edit(user,title,text,extra={}){
  const preview=await user.api({action:'parse',title,text,prop:'text'});assert.ok(preview.parse?.text,'Falta vista previa');
  const result=await user.api({action:'edit',title,text,summary:'Prueba autorizada del ciclo de conocimiento en copia restaurada',token:user.csrf,...extra});
  assert.equal(result.edit?.result,'Success',JSON.stringify(result));return result.edit;
 }
 async function open(page,title,params={}){await page.goto(url(title,params));await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'),null,{polling:50});}
 try{
  const before=await originalStats(),guide=await account('Ana Bosque Demo'),other=await account('Carlos Collpa Demo');
  const title='Ciclo colaborativo de prueba '+stamp;
  const first=await edit(guide,title,'== Conocimiento de demostración ==\nRegistrar el tema, las fuentes y la revisión humana.\n[[Categoría:Capacitación]]');
  const second=await edit(other,title,'== Conocimiento de demostración ==\nRegistrar el tema, las fuentes, el responsable de revisión y la discusión de origen.\n[[Categoría:Capacitación]]');
  const revisions=(await guide.api({action:'query',prop:'revisions',titles:title,rvprop:'ids|user',rvlimit:3})).query.pages[0].revisions;
  assert.equal(revisions[0].user,other.name);assert.equal(revisions[1].user,guide.name);
  const diff=await guide.api({action:'compare',fromrev:first.newrevid,torev:second.newrevid,prop:'diff'});assert.ok(diff.compare.body);
  const restored=await guide.api({action:'edit',title,undo:second.newrevid,undoafter:first.newrevid,token:guide.csrf,summary:'Restauración confirmada en copia de prueba'});assert.equal(restored.edit?.result,'Success');
  report.checks.push('Dos guías crean y editan; historial, comparación y restauración nativos con autores reales de prueba');
  const page=await guide.context.newPage();page.setDefaultTimeout(45000);page.on('pageerror',error=>errors.push(error.message));
  page.on('dialog',dialog=>dialog.type()==='confirm'?dialog.accept():dialog.dismiss());
  await open(page,'Especial:GuiaWiki/foros');await page.locator('[data-gw-action=topic]').first().click();
  await page.locator('#gw-new-title').fill('equipamiento');
  await page.locator('.gw-similar-suggestions .gw-knowledge-links a').first().waitFor();
  assert.match(await page.locator('.gw-similar-suggestions').innerText(),/reglas/);
  await page.screenshot({path:path.join(evidence,'mejoras-similares.png')});await page.keyboard.press('Escape');
  report.checks.push('Temas similares antes de publicar; enlaces reales y comparación identificada como léxica');
  const thread='Discusión:Comunidad/Ciclo de conocimiento '+stamp;
  await edit(guide,thread,'== Organizar una experiencia compartida ==\nPropuesta académica: registrar una experiencia con fecha, fuentes y revisión del coordinador. No contiene información oficial de recorridos. ~~~~');
  const threadText=(await guide.api({action:'query',prop:'revisions',titles:thread,rvprop:'content',rvslots:'main'})).query.pages[0].revisions[0].slots.main.content;
  await edit(other,thread,threadText+'\n: Coincido en conservar las fuentes y el enlace de esta discusión antes de publicar el artículo. ~~~~');
  await open(page,thread);await page.locator('.gw-article-tools').getByRole('button',{name:'Preguntar, traducir y aprender',exact:true}).click();
  await page.getByRole('button',{name:'Convertir discusión en propuesta Wiki',exact:true}).click();
  await page.locator('#gw-dialog .gw-proposal-text').waitFor({state:'attached',timeout:110000});
  await page.getByRole('button',{name:'Revisar como artículo nuevo',exact:true}).waitFor();
  assert.ok((await page.locator('#gw-dialog .gw-ai-output').innerText()).length>40);
  report.real_generation.push('Síntesis real de discusión con Ollama');
  await page.locator('#gw-dialog .gw-proposal-comparison summary').click();
  const proposal=page.locator('#gw-dialog .gw-proposal-text');const value=await proposal.inputValue();
  await proposal.fill(value+'\n\nRevisión humana de prueba: conservar la discusión de origen.');
  const newTitle='Conocimiento revisado del foro '+stamp;
  await page.locator('input[placeholder="Título del artículo nuevo"]').fill(newTitle);
  await page.screenshot({path:path.join(evidence,'mejoras-foro-propuesta.png')});
  await page.getByRole('button',{name:'Revisar como artículo nuevo',exact:true}).click();
  await page.locator('#wpTextbox1').waitFor();
  await page.locator('#gw-organization .gw-notice').waitFor();
  const draft=await page.locator('#wpTextbox1').inputValue();assert.ok(draft.includes(thread));assert.ok(draft.includes('EnlacePermanente/'));assert.ok(draft.includes('Revisión humana de prueba'));
  assert.equal(await page.evaluate(()=>Object.keys(sessionStorage).some(key=>key.startsWith('gw-draft-'))),false);
  let notPublished=(await guide.api({action:'query',titles:newTitle})).query.pages[0];assert.equal(notPublished.missing,true);
  await page.locator('#wpPreview').click();await page.locator('.previewnote').waitFor();
  await page.screenshot({path:path.join(evidence,'mejoras-editor-previa.png')});
  await page.locator('#wpSave').click();await page.waitForURL(address=>!address.searchParams.has('action'));
  const created=(await guide.api({action:'query',prop:'revisions',titles:newTitle,rvprop:'user|content|ids',rvslots:'main'})).query.pages[0].revisions[0];
  assert.equal(created.user,guide.name);assert.ok(created.slots.main.content.includes(thread));
  report.checks.push('Discusión → síntesis editable → traslado confirmado → previsualización → publicación nativa; origen, revisión y autores conservados');
  await open(page,'Especial:GuiaWiki/espacio');
  await page.locator('[name=enabled]').check();await page.locator('[name=interest][value="Capacitación"]').check();
  await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.getByRole('button',{name:'Revisar y guardar preferencias',exact:true}).click()]);
  await page.locator('[name=enabled]').waitFor();assert.equal(await page.locator('[name=enabled]').isChecked(),true);
  assert.ok(await page.locator('.gw-knowledge-list a').count());await page.screenshot({path:path.join(evidence,'mejoras-espacio.png')});
  await page.locator('[name=enabled]').uncheck();await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.getByRole('button',{name:'Revisar y guardar preferencias',exact:true}).click()]);
  assert.equal(await page.locator('[name=enabled]').isChecked(),false);
  report.checks.push('Preferencias guardadas por API nativa con CSRF y confirmación; recomendaciones voluntarias y desactivables');
  const forbidden=await guide.api({action:'guiawiki',op:'insights',token:guide.csrf});assert.ok(forbidden.error||forbidden.errors);
  const result=await guide.api({action:'guiawiki',op:'search',query:'Lago Sandoval',token:guide.csrf});
  const source=result.guiawiki.items.find(item=>item.title==='Lago Sandoval');assert.ok(source.pageid&&source.revision&&source.revisionUrl&&source.updated&&Array.isArray(source.categories));assert.equal(result.guiawiki.semantic,false);
  report.checks.push('Fuentes con página, revisión, fecha y categorías; administración denegada al guía');
  await page.setViewportSize({width:390,height:844});await open(page,'Especial:GuiaWiki/espacio');
  assert.ok(await page.locator('.gw-reading-area').evaluate(node=>node.scrollWidth<=node.clientWidth+1));await page.screenshot({path:path.join(evidence,'mejoras-espacio-movil.png')});
  assert.deepEqual(await originalStats(),before);assert.deepEqual(errors,[]);report.original_unchanged=true;report.passed=true;
 }catch(error){report.error=error.message;report.javascript_errors=errors;for(const ctx of browser.contexts())for(const page of ctx.pages())await page.screenshot({path:path.join(root,'.runtime/qa/knowledge-failure.png')}).catch(()=>{});throw error;}
 finally{fs.writeFileSync(path.join(evidence,'knowledge-cycle-results.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify(report,null,2));}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
