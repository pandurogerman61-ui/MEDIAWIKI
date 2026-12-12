/* Foro real: DiscussionTools publica una respuesta de otro autor en una copia aislada. */
const {chromium}=require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base=process.env.GUIAWIKI_TEST_BASE_URL,evidence=path.join(root,'docs/evidencias');
if(!/^http:\/\/(?:localhost|127\.0\.0\.1):8083$/.test(base||''))throw new Error('Este recorrido de escritura requiere el ensayo aislado en el puerto 8083.');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const report={passed:false,base,checks:[]},errors=[];
 try{
  const credentials=JSON.parse(fs.readFileSync(path.join(root,'.runtime/demo-credentials.json'),'utf8'));
  async function client(name){
   const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'es-PE'});
   const api=async data=>(await context.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}})).json();
   const login=(await api({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
   assert.equal((await api({action:'login',lgname:name,lgpassword:credentials[name],lgtoken:login})).login.result,'Success');
   return{context,api};
  }
  const author=await client('Ana Bosque Demo'),reply=await client('Carlos Collpa Demo');
  const title='Discusión:Comunidad/Auditoría de foro '+Date.now();
  const text='== Consulta académica de prueba ==\n¿Cómo mejoramos las fuentes de esta ficha ficticia? --~~~~';
  const preview=await author.api({action:'parse',title,text,prop:'text'});
  assert.ok(preview.parse.text.includes('Consulta académica'));
  const token=(await author.api({action:'query',meta:'tokens'})).query.tokens.csrftoken;
  assert.equal((await author.api({action:'edit',title,text,token,summary:'Creación autorizada en copia de auditoría tras vista previa'})).edit.result,'Success');
  report.checks.push('Tema nativo preparado con vista previa y publicado mediante API, permiso y CSRF');
  const page=await reply.context.newPage(),actions=[];page.setDefaultTimeout(45000);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{
   if(!request.url().includes('/api.php'))return;
   const body=request.postData()||'',multipart=body.match(/name="action"\r?\n\r?\n([^\r\n]+)/);
   actions.push(new URL(request.url()).searchParams.get('action')||new URLSearchParams(body).get('action')||(multipart&&multipart[1]));
  });
  await page.goto(base+'/index.php?'+new URLSearchParams({title}));
  await page.getByRole('button',{name:'Responder',exact:true}).first().click();
  const widget=page.locator('.ext-discussiontools-ui-replyWidget:visible');
  await widget.waitFor();
  const answer='Propongo revisar las referencias oficiales y marcar los datos pendientes. Aporte académico de auditoría.';
  const answerPreview=await reply.api({action:'parse',title,text:answer,prop:'text'});
  assert.ok(answerPreview.parse.text.includes('Propongo revisar'));
  const editor=widget.locator('.ve-ce-documentNode[contenteditable=true]:visible').first();
  await editor.click();await editor.pressSequentially(answer,{delay:1});
  await widget.getByRole('button',{name:'Responder',exact:true}).click();
  await widget.waitFor({state:'hidden'});
  const revisions=(await reply.api({action:'query',prop:'revisions',titles:title,rvprop:'user|content|ids',rvslots:'main',rvlimit:'5'})).query.pages[0].revisions;
  assert.equal(revisions[0].user,'Carlos Collpa Demo');assert.equal(revisions[1].user,'Ana Bosque Demo');
  assert.ok(revisions[0].slots.main.content.includes(answer));
  report.native_api_actions=actions.filter(Boolean);
  report.checks.push('Botón Responder y editor oficiales de DiscussionTools; publicación confirmada en la revisión nativa');
  report.checks.push('Historial real con dos autores y respuesta firmada; sin servicio de foro paralelo');
  await page.goto(base+'/index.php?title=Especial:GuiaWiki/foros');
  await page.getByRole('link',{name:title.replace('Discusión:Comunidad/',''),exact:true}).waitFor();
  await page.screenshot({path:path.join(evidence,'foro-nativo.png')});
  report.checks.push('El tema publicado aparece en el directorio real de foros');
  assert.deepEqual(errors,[]);report.passed=true;report.title=title;
 }catch(error){report.error=error.message;report.javascript_errors=errors;for(const context of browser.contexts()){for(const page of context.pages()){report.visible_errors=await page.locator('.oo-ui-messageDialog-message,.ext-discussiontools-ui-replyWidget').allTextContents().catch(()=>[]);await page.screenshot({path:path.join(root,'.runtime/audit/forum-failure.png')}).catch(()=>{});}}throw error;}
 finally{fs.writeFileSync(path.join(evidence,'foro-nativo.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify(report));}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
