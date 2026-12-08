/* Diseño y asistencia sobre MediaWiki real. No guarda artículos ni documentos. */
const { chromium } = require('../.runtime/qa/node_modules/playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const evidence = path.join(root, 'docs/evidencias');
const base = 'http://localhost:8080';
const address = title => base + '/index.php?' + new URLSearchParams({ title });

(async () => {
    const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'es-PE' });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = [], failedAssets = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
        if (response.url().includes('/GuiaWiki/resources/') && response.status() >= 400) failedAssets.push(response.url());
    });
    const report = { passed: false, browser: 'Microsoft Edge', checks: [], screenshots: [], real_generation: false };
    const api = async data => (await context.request.post(base + '/api.php', { form: { format: 'json', formatversion: '2', ...data } })).json();
    const snapshot = async () => (await api({ action: 'query', meta: 'siteinfo', siprop: 'statistics' })).query.statistics;
    const capture = async name => {
        await page.evaluate(async () => {
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
            document.querySelector('.mw-page-container').scrollTo({ top: 0, left: 0, behavior: 'instant' });
            await document.fonts.ready;
            await new Promise(requestAnimationFrame);
            await new Promise(requestAnimationFrame);
        });
        await page.screenshot({ path: path.join(evidence, name) });
        report.screenshots.push(name);
    };
    try {
        const before = await snapshot();
        await page.goto(address('Especial:GuiaWiki'));
        await page.locator('.gw-assistant[data-state=ready]').waitFor();
        await page.locator('.gw-hero').waitFor();
        const csrf = (await api({ action: 'query', meta: 'tokens' })).query.tokens.csrftoken;
        const status = (await api({ action: 'guiawiki', op: 'status', token: csrf })).guiawiki;
        assert.deepEqual(Object.keys(status).sort(), ['available', 'canGenerate', 'generationReady', 'local']);
        assert.equal(status.generationReady, true);
        assert.equal(status.local, true);
        assert.equal(status.canGenerate, false);
        const denied = await api({ action: 'guiawiki', op: 'assist', task: 'summarize', title: 'Lago Sandoval', token: csrf });
        assert.equal(denied.error.code, 'permissiondenied');
        report.checks.push('Estado real anónimo sin secretos; generación anónima denegada en servidor');
        for (const width of [360, 390, 768, 1024, 1440, 1920]) {
            await page.setViewportSize({ width, height: 1000 });
            await page.waitForFunction(() => matchMedia('(min-width: 1280px)').matches === document.body.classList.contains('gw-companion-expanded'));
            const bounds = await page.evaluate(() => ({ width: innerWidth, content: document.documentElement.scrollWidth }));
            assert.ok(bounds.content <= bounds.width + 1, `Desbordamiento a ${width}px: ${bounds.content}`);
            assert.ok(await page.locator('.gw-launcher').isVisible());
            if (width >= 1280) {
                const dock = await page.locator('.gw-assistant').boundingBox();
                const content = await page.locator('.mw-page-container').boundingBox();
                assert.ok(content.x + content.width <= dock.x, 'La tarjeta no debe cubrir contenido en escritorio');
            }
            report.checks.push(`Diseño y asistente visibles a ${width}px`);
            if (width === 390) await capture('diseno-movil.png');
        }
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.locator('[data-gw-scene-choice=sendero]').click();
        assert.equal(await page.locator('.gw-hero').getAttribute('data-gw-scene'), 'sendero');
        await page.locator('[data-gw-scene-choice=dosel]').click();
        assert.match(await page.locator('.gw-hero').evaluate(node => getComputedStyle(node).backgroundImage), /amazonia-dosel/);
        await page.locator('[data-gw-scene-choice=rio]').click();
        report.checks.push('Selector de los tres paisajes con imágenes locales');
        await capture('diseno-inicio.png');
        for (const [group, count] of [['naturaleza', 2], ['rutas', 1], ['comunidad', 3], ['all', 6]]) {
            await page.locator(`[data-gw-filter=${group}]`).click();
            assert.equal(await page.locator('.gw-category-card:visible').count(), count);
            assert.equal(await page.locator(`[data-gw-filter=${group}]`).getAttribute('aria-pressed'), 'true');
        }
        report.checks.push('Filtros reales de rutas, naturaleza y comunidad');
        await page.locator('#gw-query').fill('Sandoval');
        await page.locator('#gw-search-form button').click();
        await page.locator('#gw-search-results').getByRole('link', { name: 'Lago Sandoval', exact: true }).waitFor();
        report.checks.push('Buscador de portada conectado al contenido de MediaWiki');
        await page.locator('.gw-dock-toggle').click();
        assert.equal(await page.locator('.gw-dock-content').isVisible(), false);
        await page.goto(address('GuíaWiki:Foros'));
        await page.locator('.gw-forum-grid').waitFor();
        assert.equal(await page.locator('.gw-assistant.is-collapsed').count(), 1);
        await page.locator('.gw-dock-toggle').click();
        await page.locator('.gw-assistant[data-state=ready]').waitFor();
        const topics = await page.locator('.gw-forum-grid > li').count();
        assert.ok(topics >= 10);
        await page.locator('#gw-forum-query').fill('flora');
        assert.equal(await page.locator('.gw-forum-grid > li:visible').count(), 1);
        await page.locator('#gw-forum-query').fill('');
        assert.equal(await page.locator('.gw-forum-grid > li:visible').count(), topics);
        await capture('diseno-foros.png');
        report.checks.push('Foros con tarjetas y filtro; minimizar GuíaIA se conserva entre páginas');
        await page.locator('.gw-dock-actions').getByRole('button', { name: 'Buscar', exact: true }).click();
        await page.locator('#gw-assistant-query').fill('Sandoval');
        await page.locator('#gw-dialog form button').click();
        await page.locator('#gw-dialog').getByRole('link', { name: 'Lago Sandoval', exact: true }).waitFor();
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('#gw-dialog').evaluate(node => node.open), false);
        report.checks.push('Asistente: búsqueda contextual y cierre con Escape');
        for (const title of ['Categoría:Flora', 'Especial:GuiaWiki/documentos', 'Especial:Entrar']) {
            await page.goto(address(title));
            await page.locator('.gw-launcher').waitFor();
            assert.ok(await page.locator('.gw-launcher').isVisible());
        }
        report.checks.push('GuíaIA accesible también en categorías, biblioteca e inicio de sesión');
        const credentials = JSON.parse(fs.readFileSync(path.join(root, '.runtime/demo-credentials.json'), 'utf8'));
        const loginToken = (await api({ action: 'query', meta: 'tokens', type: 'login' })).query.tokens.logintoken;
        const login = await api({ action: 'login', lgname: 'Ana Bosque Demo', lgpassword: credentials['Ana Bosque Demo'], lgtoken: loginToken });
        assert.equal(login.login.result, 'Success');
        await page.goto(address('Especial:DocumentosPrivados'));
        await page.locator('#gw-private-file').waitFor();
        for (const width of [1440, 390]) {
            await page.setViewportSize({ width, height: 1000 });
            const size = await page.evaluate(() => ({ content: document.documentElement.scrollWidth, width: innerWidth }));
            assert.ok(size.content <= size.width + 1, `Desbordamiento en biblioteca privada a ${width}px`);
            assert.ok(await page.locator('.gw-launcher').isVisible());
        }
        report.checks.push('Biblioteca privada y asistente a 1440 y 390 px, sin subir ni descargar archivos');
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.goto(address('Lago Sandoval'));
        await page.locator('.gw-assistant[data-state=ready]').waitFor();
        assert.doesNotMatch(await page.locator('#gw-ai-status').innerText(), /inicia sesión/);
        await page.locator('.gw-dock-actions').getByRole('button', { name: 'Esta página', exact: true }).click();
        await page.locator('#gw-dialog').getByRole('button', { name: 'Resumir este artículo', exact: true }).click();
        await page.locator('#gw-dialog .gw-ai-output').waitFor({ timeout: 110000 });
        assert.ok((await page.locator('#gw-dialog .gw-ai-output').innerText()).trim().length > 20);
        await page.locator('#gw-dialog').getByRole('heading', { name: 'Propuesta generada por IA local', exact: true }).waitFor();
        await page.locator('#gw-dialog .gw-ai-result').getByRole('link', { name: '[1] Lago Sandoval', exact: true }).waitFor();
        report.real_generation = true;
        await capture('diseno-guiaia.png');
        await page.keyboard.press('Escape');
        report.checks.push('Resumen real con Ollama, permisos y vínculo a su fuente');
        const offlineStatus = async route => {
            if (new URLSearchParams(route.request().postData() || '').get('op') === 'status') {
                await route.fulfill({ json: { guiawiki: { available: false, generationReady: false, local: false, canGenerate: true } } });
            } else await route.continue();
        };
        await page.route('**/api.php', offlineStatus);
        await page.reload();
        await page.locator('.gw-assistant[data-state=unavailable]').waitFor();
        assert.match(await page.locator('#gw-ai-status').innerText(), /IA no disponible/);
        await page.unroute('**/api.php', offlineStatus);
        await page.reload();
        await page.locator('.gw-assistant[data-state=ready]').waitFor();
        report.checks.push('Estado no disponible representado correctamente (respuesta de estado simulada sólo en esta comprobación de interfaz)');
        assert.deepEqual(await snapshot(), before, 'La prueba no debe guardar cambios en el contenido');
        assert.deepEqual(errors, []);
        assert.deepEqual(failedAssets, []);
        report.checks.push('Sin cambios en artículos/documentos, errores JavaScript ni recursos faltantes');
        report.passed = true;
    } catch (error) {
        report.error = error.message;
        await page.screenshot({ path: path.join(root, '.runtime/qa/design-failure.png') }).catch(() => {});
        throw error;
    } finally {
        fs.writeFileSync(path.join(evidence, 'design-results.json'), JSON.stringify(report, null, 2) + '\n');
        await browser.close();
        console.log(JSON.stringify(report, null, 2));
    }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
