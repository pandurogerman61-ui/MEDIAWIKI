const { chromium } = require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'), base=process.env.GUIAWIKI_TEST_BASE_URL||'http://localhost:8080';
if(!/^http:\/\/(?:localhost|127\.0\.0\.1):(?:8080|8083)$/.test(base))throw new Error('Las pruebas con credenciales sólo admiten la instalación loopback.');
(async()=>{
  const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'es-PE'});
  const page=await context.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const report={passed:false,checks:[]};
  try{
    const api=async data=>(await context.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}})).json();
    const credentials=JSON.parse(fs.readFileSync(path.join(root,'.runtime/demo-credentials.json'),'utf8'));
    const token=(await api({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
    assert.equal((await api({action:'login',lgname:'Ana Bosque Demo',lgpassword:credentials['Ana Bosque Demo'],lgtoken:token})).login.result,'Success');
    await page.goto(base+'/index.php?title=Especial:DocumentosPrivados');
    await page.locator('#gw-private-file').waitFor();
    const name='Privado-interfaz-'+Date.now()+'.pdf';
    const form=page.locator('form[enctype="multipart/form-data"]');
    await form.locator('input[type=file]').setInputFiles({name,mimeType:'application/pdf',buffer:fs.readFileSync(path.join(root,'data/documentos/Guia-de-bienvenida-demo.pdf'))});
    await form.locator('input[name="groups[]"][value="coordinador"]').check();
    await form.locator('input[name=confirmation]').check();
    await form.getByRole('button',{name:'Guardar documento privado'}).click();
    const card=page.locator('article').filter({has:page.getByRole('heading',{name,exact:true})});
    await card.waitFor();
    await page.locator('.gw-launcher').waitFor();
    report.checks.push('Carga privada con grupos y confirmación mediante el formulario real');
    await card.getByRole('button',{name:'Leer texto del PDF',exact:true}).click();
    await card.locator('.gw-ai-output').filter({hasText:'GUIAWIKI AMAZONIA'}).waitFor({timeout:60000});
    report.checks.push('Extracción real visible junto al documento sin usar un proveedor externo');
    await page.screenshot({path:path.join(root,'docs/evidencias/documentos-privados.png'),fullPage:true});
    await page.setViewportSize({width:390,height:900});
    const size=await page.evaluate(()=>({content:document.documentElement.scrollWidth,viewport:innerWidth}));
    assert.ok(size.content<=size.viewport+1,JSON.stringify(size));
    report.checks.push('Formulario y biblioteca privada sin desbordamiento a 390 px');
    await page.screenshot({path:path.join(root,'docs/evidencias/documentos-privados-movil.png'),fullPage:true});
    const row=await card.locator('[data-document-id]').first().getAttribute('data-document-id');
    const anonymous=await browser.newContext();
    const denied=await anonymous.request.get(base+'/index.php?'+new URLSearchParams({title:'Especial:DocumentosPrivados/descargar/'+row}));
    assert.equal(denied.status(),403);
    await anonymous.close();
    report.checks.push('Descarga privada rechazada desde otra sesión anónima');
    assert.deepEqual(errors,[]);
    report.checks.push('Sin excepciones JavaScript en la biblioteca privada');
    report.passed=true;
  }catch(error){ report.error=error.message; report.messages=await page.locator('.gw-document-result').allTextContents(); await page.screenshot({path:path.join(root,'docs/evidencias/documents-qa-error.png'),fullPage:true}).catch(()=>{}); throw error; }
  finally{fs.writeFileSync(path.join(root,'docs/evidencias/documents-browser-results.json'),JSON.stringify(report,null,2));await browser.close();console.log(JSON.stringify(report,null,2));}
})().catch(e=>{console.error(e.message);process.exitCode=1});

