/* Perfiles laborales del caso académico y actividad nativa separadas; sólo lectura. */
const {chromium}=require('../.runtime/qa/node_modules/playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),base='http://localhost:8080',out=path.join(root,'docs/evidencias');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true}),ctx=await browser.newContext(),page=await ctx.newPage();
 const report={passed:false,writes:false,profiles:[],viewports:[]},errors=[];page.on('pageerror',e=>errors.push(e.message));
 const api=async data=>(await ctx.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}})).json();
 const stats=async()=>(await api({action:'query',meta:'siteinfo',siprop:'statistics'})).query.statistics;
 const open=async title=>{await page.goto(base+'/index.php?'+new URLSearchParams({title}));await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'));};
 try{
  const before=await stats(),pack=JSON.parse(fs.readFileSync(path.join(root,'data/professional-profiles.json'),'utf8'));
  for(const p of pack.entries){
   const native=(await api({action:'query',prop:'revisions',titles:p.title,rvprop:'user|content',rvslots:'main'})).query.pages[0];
   const text=native.revisions[0].slots.main.content;assert.equal(text.trimEnd(),(p.stages[0].text+p.stages[0].append).trimEnd());assert.equal(native.revisions[0].user,p.stages[0].author);assert.ok(text.includes('== Habilidades =='));assert.ok(text.includes('gw-profile-disclaimer'));report.profiles.push(p.title);
  }
  await open('Especial:GuiaWiki/comunidad');assert.equal(await page.locator('.gw-profile').count(),8);assert.equal(await page.locator('.gw-skill-pill').count(),32);assert.equal(await page.locator('.gw-profile-disclaimer').count(),1);assert.doesNotMatch(await page.locator('.gw-profile-grid').innerText(),/Perfil ficticio|Idiomas de ejemplo/);
  for(const width of [360,390,768,1024,1440,1920]){
   await page.setViewportSize({width,height:1000});const s=await page.locator('.gw-reading-area').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));assert.ok(s.scroll<=s.width+1);report.viewports.push({module:'directorio',width,overflow:false});
  }
  await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:path.join(out,'perfiles-directorio.png')});
  await open('Usuario:Pedro Guacamayo Demo');assert.match(await page.locator('#mw-content-text').innerText(),/Mediación de desacuerdos/);assert.match(await page.locator('#mw-content-text').innerText(),/Responsabilidades en el equipo/);assert.equal(await page.locator('.gw-profile-disclaimer').count(),1);assert.equal(await page.getByRole('heading',{name:'Perfil ficticio',exact:true}).count(),0);
  for(const width of [390,1440]){await page.setViewportSize({width,height:1000});const s=await page.locator('.gw-reading-area').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));assert.ok(s.scroll<=s.width+1);report.viewports.push({module:'perfil',width,overflow:false});await page.screenshot({path:path.join(out,'perfil-pedro-'+width+'.png')});}
  assert.deepEqual(await stats(),before);assert.deepEqual(errors,[]);report.statistics_unchanged=true;
  const token=(await api({action:'query',meta:'tokens'})).query.tokens.csrftoken;
  const found=await api({action:'guiawiki',op:'search',query:'Pedro Guacamayo Demo',token});assert.ok(found.guiawiki.items.find(p=>p.title==='Usuario:Pedro Guacamayo Demo')?.notice.includes('ficticio'));report.ai_source_notice_verified=true;report.passed=true;
 }catch(e){report.error=e.message;throw e;}
 finally{report.javascript_errors=errors;fs.writeFileSync(path.join(out,'professional-profiles-results.json'),JSON.stringify(report,null,2)+'\n');await browser.close();console.log(JSON.stringify({passed:report.passed,profiles:report.profiles.length,states:report.viewports.length,error:report.error}));}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
