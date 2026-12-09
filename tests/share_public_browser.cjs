/* Navegador real sobre el túnel. No envía sesiones locales ni escribe contenido. */
const {chromium}=require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const origin=JSON.parse(fs.readFileSync(path.join(root,'.runtime/share/state.json'),'utf8')).origin;
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const report={passed:false,checks:[],scope:'Edge por HTTPS mediante el túnel público; perfil vacío, sin credenciales locales, sin generación ni escrituras.'};
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},locale:'es-PE'}),errors=[];
  page.setDefaultTimeout(60000);page.on('pageerror',error=>errors.push(error.message));
  assert.equal((await page.goto(origin+'/index.php?title=Especial:GuiaWiki')).status(),200);
  await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'),null,{polling:100});
  assert.equal(await page.evaluate(()=>mw.config.get('wgServer')),origin);
  assert.equal(await page.evaluate(()=>mw.config.get('wgUserName')),null);
  await page.locator('#gw-query').fill('Sandoval');await page.locator('#gw-search-form button').click();
  await page.locator('#gw-search-results').getByRole('link',{name:'Lago Sandoval',exact:true}).waitFor();
  report.checks.push('Portada, scripts, estilos y búsqueda reales por HTTPS, usuario anónimo y origen público correcto');
  await page.locator('.gw-reading-area').evaluate(node=>node.scrollTo({top:0,behavior:'instant'}));
  await page.screenshot({path:path.join(root,'docs/evidencias/compartir-escritorio.png')});
  await page.setViewportSize({width:390,height:844});
  await page.locator('.gw-sidebar-toggle').click();
  await page.locator('.gw-side-link').filter({hasText:'Foros de discusión'}).click();
  await page.waitForURL(/GuiaWiki\/foros/);
  await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'),null,{polling:100});
  assert.ok(await page.locator('.gw-forum-row').count()>=10);
  const layout=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,reading:document.querySelector('.gw-reading-area').getBoundingClientRect().bottom,assistant:document.querySelector('.gw-assistant').getBoundingClientRect().top}));
  assert.ok(layout.scroll<=layout.width+1 && layout.reading<=layout.assistant+1);
  await page.screenshot({path:path.join(root,'docs/evidencias/compartir-movil.png')});
  report.checks.push('Navegación móvil a Foros y GuíaIA visible sin superposición');
  assert.deepEqual(errors,[]);report.passed=true;
 }catch(error){report.error=error.message;throw error;}
 finally{fs.writeFileSync(path.join(root,'docs/evidencias/share-browser-results.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify(report,null,2));}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
