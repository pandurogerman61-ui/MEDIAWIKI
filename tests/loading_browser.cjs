/* Carga inicial, navegación y recarga con JavaScript retenido. No modifica datos. */
const { chromium } = require('../.runtime/qa/node_modules/playwright-core');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..'), evidence = path.join(root, 'docs/evidencias');
const address = title => 'http://localhost:8080/index.php?' + new URLSearchParams({ title });

(async () => {
    const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
    const report = { passed: false, checks: [], screenshots: [], scope: 'Estilos de la respuesta inicial; scripts retrasados deliberadamente para detectar contenido sin diseño. Sin generación de IA ni escrituras.' };
    const errors = [];
    let releaseScripts = () => {};
    try {
        const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'es-PE' });
        const page = await context.newPage();
        const cdp = await context.newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
        page.on('pageerror', error => errors.push(error.message));
        let gate, held = 0;
        function hold() { held = 0; gate = new Promise(resolve => { releaseScripts = resolve; }); }
        hold();
        await page.route('**/load.php?**', async route => {
            if (route.request().resourceType() === 'script') { held++; await gate; }
            await route.continue();
        });
        async function styledBeforeScripts(label, selector, display) {
            await page.locator(selector).first().waitFor({ state: 'attached' });
            const state = await page.evaluate(({ selector }) => {
                const node = document.querySelector(selector);
                return {
                    blockingStyles: [...document.head.querySelectorAll('link[rel=stylesheet]')].some(link => {
                        const modules = new URL(link.href).searchParams.get('modules') || '';
                        return modules.includes('ext.guiawiki.styles');
                    }),
                    color: getComputedStyle(document.documentElement).getPropertyValue('--gw-forest').trim(),
                    display: getComputedStyle(node).display,
                    jsReady: document.body.classList.contains('gw-layout-ready')
                };
            }, { selector });
            assert.equal(state.blockingStyles, true, label + ': estilos ausentes en la cabecera HTML');
            assert.equal(state.color.toLowerCase(), '#102e24', label + ': identidad visual antes de JavaScript');
            assert.equal(state.display, display, label + ': composición sin diseño');
            assert.equal(state.jsReady, false, label + ': la prueba debe observar la página antes del script');
            assert.ok(held > 0, label + ': scripts retenidos');
            report.checks.push(label + ': diseño aplicado antes de JavaScript, con caché desactivada');
        }
        await page.goto(address('Especial:GuiaWiki'), { waitUntil: 'domcontentloaded' });
        await styledBeforeScripts('Primera carga', '.gw-editorial-hero', 'grid');
        await page.screenshot({ path: path.join(evidence, 'carga-antes-javascript.png') });
        report.screenshots.push('carga-antes-javascript.png');
        releaseScripts();
        await page.waitForFunction(() => document.body.classList.contains('gw-layout-ready'), null, { polling: 100 });
        hold();
        await page.locator('.gw-side-link').filter({ hasText: 'Foros de discusión' }).click();
        await page.waitForURL(/GuiaWiki\/foros/, { waitUntil: 'domcontentloaded' });
        await styledBeforeScripts('Cambio de sección', '.gw-forum-row', 'grid');
        releaseScripts();
        await page.waitForFunction(() => document.body.classList.contains('gw-layout-ready'), null, { polling: 100 });
        hold();
        await page.reload({ waitUntil: 'domcontentloaded' });
        await styledBeforeScripts('Recarga', '.gw-forum-row', 'grid');
        releaseScripts();
        await page.waitForFunction(() => document.body.classList.contains('gw-layout-ready'), null, { polling: 100 });
        assert.ok(await page.locator('.gw-launcher').isVisible());
        report.checks.push('GuíaIA y navegación se activan al finalizar la carga del script');
        assert.deepEqual(errors, []);
        await context.close();

        const noScript = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 }, locale: 'es-PE' });
        const fallback = await noScript.newPage();
        await fallback.goto(address('Especial:GuiaWiki'));
        assert.equal(await fallback.locator('.gw-editorial-hero').evaluate(node => getComputedStyle(node).display), 'grid');
        assert.equal(await fallback.locator('.gw-home-search button').evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(38, 115, 79)');
        await fallback.screenshot({ path: path.join(evidence, 'carga-sin-javascript-movil.png') });
        report.screenshots.push('carga-sin-javascript-movil.png');
        report.checks.push('Presentación con estilos también sin JavaScript en móvil');
        await noScript.close();
        report.passed = true;
    } catch (error) {
        report.error = error.message;
        throw error;
    } finally {
        releaseScripts();
        fs.writeFileSync(path.join(evidence, 'loading-results.json'), JSON.stringify(report, null, 2) + '\n');
        await browser.close();
        console.log(JSON.stringify(report, null, 2));
    }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
