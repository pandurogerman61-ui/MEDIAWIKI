/* Mediciones locales y caché de archivos públicos. Sin generación de IA ni escrituras. */
const { chromium } = require('../.runtime/qa/node_modules/playwright-core');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const evidence = path.resolve(__dirname, '../docs/evidencias');
const base = 'http://localhost:8080';
(async () => {
    const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
    const report = { passed: false, checks: [], samples: [], scope: 'Edge local, perfil nuevo y servidor previamente utilizado; caché HTTP normal. Las muestras no son una prueba de carga ni garantizan tiempos universales.' };
    try {
        const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'es-PE' });
        const file = '/extensions/GuiaWiki/resources/logo.svg';
        const asset = await context.request.get(base + file);
        assert.equal(asset.status(), 200);
        assert.match(asset.headers()['cache-control'], /max-age=0, must-revalidate/);
        assert.ok(asset.headers().etag);
        const unchanged = await context.request.get(base + file, { headers: { 'If-None-Match': asset.headers().etag } });
        assert.equal(unchanged.status(), 304); assert.equal((await unchanged.body()).length, 0);
        const byDate = await context.request.get(base + file, { headers: { 'If-Modified-Since': asset.headers()['last-modified'] } });
        assert.equal(byDate.status(), 304);
        const changedTag = await context.request.get(base + file, { headers: { 'If-None-Match': '"distinta"', 'If-Modified-Since': asset.headers()['last-modified'] } });
        assert.equal(changedTag.status(), 200);
        const versioned = await context.request.head(base + file + '?abcde');
        assert.match(versioned.headers()['cache-control'], /max-age=31536000, immutable/);
        assert.equal((await versioned.body()).length, 0);
        report.checks.push('Recursos públicos: ETag, fechas, 304, prioridad de ETag y versiones inmutables; HEAD sin cuerpo');
        const api = await context.request.get(base + '/api.php?action=query&meta=userinfo&format=json');
        assert.equal(api.status(), 200);
        assert.doesNotMatch(api.headers()['cache-control'] || '', /public|immutable/);
        const missingUpload = await context.request.get(base + '/images/archivo-inexistente-para-prueba.pdf');
        assert.equal(missingUpload.status(), 404);
        assert.doesNotMatch(missingUpload.headers()['cache-control'] || '', /public|immutable/);
        report.checks.push('La API y las rutas de archivos de usuarios no reciben la política pública del router');
        await context.addInitScript(() => {
            window.gwPerf = {};
            new MutationObserver(() => {
                if (document.body?.classList.contains('gw-layout-ready') && !window.gwPerf.interactive) {
                    window.gwPerf.interactive = performance.now();
                }
            }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
        });
        const page = await context.newPage(), errors = [];
        page.on('pageerror', error => errors.push(error.message));
        for (const [name, title] of [['inicio-nuevo', 'Especial:GuiaWiki'], ['recarga', 'Especial:GuiaWiki'], ['foros', 'Especial:GuiaWiki/foros']]) {
            if (name === 'recarga') await page.reload({ waitUntil: 'domcontentloaded' });
            else await page.goto(base + '/index.php?' + new URLSearchParams({ title }), { waitUntil: 'domcontentloaded' });
            await page.waitForFunction(() => document.body.classList.contains('gw-layout-ready'), null, { polling: 100 });
            await page.evaluate(() => document.fonts.ready);
            const sample = await page.evaluate(() => {
                const nav = performance.getEntriesByType('navigation')[0];
                const resources = performance.getEntriesByType('resource');
                return {
                    interactive_ms: Math.round(window.gwPerf.interactive),
                    ttfb_ms: Math.round(nav.responseStart),
                    dom_ready_ms: Math.round(nav.domContentLoadedEventEnd),
                    resources: resources.length,
                    bytes_transferred: resources.reduce((total, item) => total + item.transferSize, 0),
                    image_from_cache: resources.filter(item => item.name.includes('amazonia-rio.webp') && item.transferSize === 0).length > 0
                };
            });
            sample.name = name; report.samples.push(sample);
            if (name === 'recarga') assert.equal(sample.image_from_cache, true);
        }
        assert.deepEqual(errors, []);
        report.checks.push('La recarga reutiliza la fotografía; interfaz, menú y GuíaIA operativos sin errores JavaScript');
        report.passed = true;
    } catch (error) { report.error = error.message; throw error; }
    finally {
        fs.writeFileSync(path.join(evidence, 'performance-results.json'), JSON.stringify(report, null, 2) + '\n');
        await browser.close(); console.log(JSON.stringify(report, null, 2));
    }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
