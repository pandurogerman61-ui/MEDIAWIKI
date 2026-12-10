/* Pruebas de interfaz sobre Edge instalado. No descarga otro navegador. */
const { chromium } = require('../.runtime/qa/node_modules/playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const evidence = path.join(root, 'docs', 'evidencias');
const base = 'http://localhost:8080';
const address = (title, params = {}) => base + '/index.php?' + new URLSearchParams({title, ...params});

(async () => {
    fs.mkdirSync(evidence, { recursive: true });
    const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
    const context = await browser.newContext({ viewport: {width:1440,height:1000}, locale:'es-PE' });
    const page = await context.newPage();
    page.setDefaultTimeout(45000);
    const errors = [], consoleErrors = [];
    page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});
    page.on('pageerror', error => errors.push(error.message));
    const report = {browser:'Microsoft Edge', checks:[], screenshots:[]};
    try {
        await page.goto(address('Especial:GuiaWiki'));
        await page.locator('.gw-launcher').waitFor();
        await page.screenshot({path:path.join(evidence,'inicio-escritorio.png'), fullPage:true});
        report.screenshots.push('inicio-escritorio.png');
        for (const width of [360,390,768,1024,1440,1920]) {
            await page.setViewportSize({width,height:1000});
            const sizes = await page.evaluate(() => ({width:innerWidth, content:document.documentElement.scrollWidth}));
            assert.ok(sizes.content <= sizes.width + 1, `Desbordamiento en ${width}: ${sizes.content}`);
            report.checks.push(`Inicio sin desbordamiento a ${width}px`);
            if (width === 390) {
                await page.screenshot({path:path.join(evidence,'inicio-movil.png'),fullPage:true});
                report.screenshots.push('inicio-movil.png');
            }
        }
        await page.setViewportSize({width:1440,height:1000});
        await page.locator('#gw-query').fill('Sandoval');
        await page.locator('#gw-search-form button').click();
        await page.locator('#gw-search-results').getByRole('link',{name:'Lago Sandoval',exact:true}).waitFor();
        report.checks.push('Búsqueda con resultados reales y enlaces');
        await page.locator('.gw-launcher').click();
        await page.locator('#gw-dialog').waitFor({state:'visible'});
        await page.locator('#gw-dialog [data-gw-tool=help]').click();
        await page.getByRole('button',{name:'Crear un artículo',exact:true}).click();
        await page.locator('#gw-new-title').fill('Prueba desde la ayuda contextual');
        await page.locator('#gw-dialog').getByRole('button',{name:'Abrir el editor',exact:true}).waitFor();
        await page.screenshot({path:path.join(evidence,'ayuda-contextual.png')});
        report.screenshots.push('ayuda-contextual.png');
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#gw-dialog').evaluate(node=>node.open),false);
        report.checks.push('Ayuda contextual, formulario de creación y cierre con teclado');

        const credentials = JSON.parse(fs.readFileSync(path.join(root,'.runtime/demo-credentials.json'),'utf8'));
        const api = async data => {
            const response = await context.request.post(base+'/api.php',{form:{format:'json',formatversion:'2',...data}});
            return response.json();
        };
        const token = (await api({action:'query',meta:'tokens',type:'login'})).query.tokens.logintoken;
        const login = await api({action:'login',lgname:'Ana Bosque Demo',lgpassword:credentials['Ana Bosque Demo'],lgtoken:token});
        assert.equal(login.login.result,'Success');
        const csrf = (await api({action:'query',meta:'tokens'})).query.tokens.csrftoken;
        await api({action:'options',change:'visualeditor-hideusered=1',token:csrf});
        await page.goto(address('Prueba de editor contextual',{action:'edit'}));
        await page.locator('#gw-editor-tools').waitFor();
        await page.locator('#wpTextbox1').fill('Una computadora disponible para la comunidad.');
        await page.locator('#gw-language-warning').getByText('No se detectaron términos',{exact:false}).waitFor();
        await page.locator('#wpTextbox1').fill('Demostración del filtro: eres un i' + String.fromCharCode(0x200b) + 'diota.');
        await page.locator('#gw-language-warning .gw-error').waitFor();
        await page.screenshot({path:path.join(evidence,'moderacion-editor.png'),fullPage:true});
        report.screenshots.push('moderacion-editor.png');
        page.once('dialog',dialog=>dialog.accept());
        await page.getByRole('button',{name:'Preparar reemplazo por ****',exact:true}).click();
        assert.ok((await page.locator('#wpTextbox1').inputValue()).includes('****'));
        await page.locator('#gw-language-warning').getByText('No se detectaron términos',{exact:false}).waitFor();
        report.checks.push('Filtro durante la escritura y reemplazo confirmado por asteriscos');
        const beforeProposal = await page.locator('#wpTextbox1').inputValue();
        await page.getByRole('button',{name:'Mejorar redacción',exact:true}).click();
        const health = await (await context.request.get('http://127.0.0.1:8091/health')).json();
        if (health.ready && health.provider === 'ollama') {
            await page.locator('.gw-ai-output').waitFor({timeout:100000});
            assert.ok((await page.locator('.gw-ai-output').innerText()).trim().length > 15);
            report.checks.push('Modelo local real mejora un borrador desde la interfaz');
            await page.screenshot({path:path.join(evidence,'ia-local-editor.png'),fullPage:true});
            report.screenshots.push('ia-local-editor.png');
            const proposal = await page.locator('.gw-ai-output').innerText();
            assert.equal(await page.locator('#wpTextbox1').inputValue(),beforeProposal);
            page.once('dialog',dialog=>dialog.dismiss());
            await page.getByRole('button',{name:'Usar esta propuesta en el borrador',exact:true}).click();
            assert.equal(await page.locator('#wpTextbox1').inputValue(),beforeProposal);
            page.once('dialog',dialog=>dialog.accept());
            await page.getByRole('button',{name:'Usar esta propuesta en el borrador',exact:true}).click();
            assert.equal(await page.locator('#wpTextbox1').inputValue(),proposal);
            report.checks.push('La propuesta sólo cambia el borrador tras confirmación; no se publica');
        } else {
            await page.locator('.gw-ai-result').getByText('no está configurada',{exact:false}).waitFor();
            report.checks.push('Proveedor sin configurar muestra error explícito, sin simular IA');
        }
        await page.keyboard.press('Escape');
        // No guardar: las pruebas de interfaz sólo modifican el borrador.
        page.on('dialog',dialog=>dialog.accept());
        await page.goto(address('Lago Sandoval'));
        await page.locator('.gw-article-tools').waitFor();
        report.checks.push('Herramientas de resumen y explicación junto al artículo');
        const visual = await api({action:'visualeditor',paction:'parse',page:'Lago Sandoval',uselang:'es'});
        assert.equal(visual.visualeditor && visual.visualeditor.result,'success',JSON.stringify(visual));
        report.checks.push('VisualEditor/Parsoid responde con contenido real');
        if (health.ready && health.provider === 'ollama') {
            await page.goto(address('Especial:GuiaWiki'));
            await page.evaluate(async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);});
            await page.waitForFunction(()=>document.body.classList.contains('gw-layout-ready'),null,{polling:100});
            await page.locator('#gw-query').fill('Sandoval');
            await page.locator('#gw-search-form button').click();
            await page.getByRole('button',{name:'Consultar las fuentes con IA',exact:true}).click();
            await page.locator('.gw-ai-output').waitFor({timeout:100000});
            await page.getByRole('heading',{name:'Fragmento de la fuente elegido por IA',exact:true}).waitFor();
            assert.match(await page.locator('.gw-ai-output').innerText(),/\[1\]/);
            report.checks.push('Consulta real con fragmento seleccionado por IA y cotejado con su fuente');
            await page.screenshot({path:path.join(evidence,'ia-local-fuentes.png'),fullPage:true});
            report.screenshots.push('ia-local-fuentes.png');
        }
        assert.deepEqual(errors,[]);
        report.checks.push('Sin excepciones JavaScript en los recorridos comprobados');
        report.passed = true;
    } catch(error) {
        report.passed = false;
        report.error = error.message;
        report.console_errors = consoleErrors;
        report.modules = await page.evaluate(()=>window.mw?Object.fromEntries(['ext.guiawiki','ext.guiawiki.styles','mediawiki.api','mediawiki.util','mediawiki.user'].map(name=>[name,mw.loader.getState(name)])):{}).catch(()=>({}));
        await page.screenshot({path:path.join(evidence,'error-qa.png'),fullPage:true}).catch(()=>{});
        throw error;
    } finally {
        fs.writeFileSync(path.join(evidence,'browser-results.json'),JSON.stringify(report,null,2));
        await browser.close();
        console.log(JSON.stringify(report,null,2));
    }
})().catch(error=>{console.error(error.message);process.exitCode=1;});

