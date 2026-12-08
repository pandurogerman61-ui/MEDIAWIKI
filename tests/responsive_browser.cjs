/* Geometría, ampliación de texto y ventanas equivalentes a zoom; no cambia datos. */
const { chromium } = require('../.runtime/qa/node_modules/playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const evidence = path.join(root, 'docs/evidencias');
const address = title => 'http://localhost:8080/index.php?' + new URLSearchParams({ title });

(async () => {
    const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'es-PE' });
    // Reproduce la preferencia que antes mantenía la tarjeta expandida al reducir la ventana.
    await context.addInitScript(() => sessionStorage.setItem('gw-assistant-compact', 'false'));
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const report = { passed: false, checks: [], viewports: [], zoom_scope: 'Ventanas CSS equivalentes al área disponible al usar zoom; no cambia ni automatiza el ajuste de zoom del navegador del usuario.', screenshots: [] };
    async function settled() {
        await page.evaluate(async () => {
            await document.fonts.ready;
            await new Promise(requestAnimationFrame);
            await new Promise(requestAnimationFrame);
        });
    }
    async function openPage(title) {
        await page.goto(address(title));
        await settled();
        await page.waitForFunction(() => document.body.classList.contains('gw-layout-ready'), null, { polling: 100 });
    }
    async function geometry(label) {
        await settled();
        const layout = await page.evaluate(() => {
            const rect = selector => document.querySelector(selector).getBoundingClientRect().toJSON();
            const area = document.querySelector('.mw-page-container');
            return { width: innerWidth, height: innerHeight, documentWidth: document.documentElement.scrollWidth,
                mainWidth: area.clientWidth, mainScrollWidth: area.scrollWidth, header: rect('.vector-header-container'),
                main: rect('.mw-page-container'), assistant: rect('.gw-assistant'), expanded: document.body.classList.contains('gw-companion-expanded') };
        });
        assert.ok(layout.documentWidth <= layout.width + 1, `${label}: desbordamiento de la página`);
        assert.ok(layout.mainScrollWidth <= layout.mainWidth + 1, `${label}: desbordamiento del contenido ${layout.mainScrollWidth}/${layout.mainWidth}`);
        for (const name of ['header', 'main', 'assistant']) {
            const rect = layout[name];
            assert.ok(rect.left >= -1 && rect.right <= layout.width + 1 && rect.top >= -1 && rect.bottom <= layout.height + 1, `${label}: ${name} fuera de pantalla`);
        }
        assert.ok(layout.header.bottom <= layout.main.top + 1, `${label}: cabecera sobre contenido`);
        if (layout.expanded) assert.ok(layout.main.right <= layout.assistant.left + 1, `${label}: GuíaIA sobre contenido`);
        else assert.ok(layout.main.bottom <= layout.assistant.top + 1, `${label}: barra de GuíaIA sobre contenido`);
        assert.ok(layout.main.height >= 30, `${label}: falta espacio para leer`);
        assert.equal(await page.locator('.vector-appearance-landmark:visible, #vector-appearance:visible').count(), 0);
        report.viewports.push({ label, width: layout.width, height: layout.height, expanded: layout.expanded });
    }
    async function screenshot(name) {
        await page.locator('.mw-page-container').evaluate(node => node.scrollTo(0, 0));
        await settled();
        await page.screenshot({ path: path.join(evidence, name) });
        report.screenshots.push(name);
    }
    try {
        await openPage('Especial:GuiaWiki');
        for (const [width, height] of [[320, 568], [360, 640], [390, 844], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [1920, 1080], [844, 390], [568, 320]]) {
            await page.setViewportSize({ width, height });
            await geometry(`${width}×${height}`);
        }
        report.checks.push('Diez tamaños y orientaciones con zonas separadas y sin desbordamiento');
        for (const zoom of [0.8, 1.25, 1.5, 2, 3, 4]) {
            const width = Math.floor(1440 / zoom), height = Math.floor(900 / zoom);
            await page.setViewportSize({ width, height });
            await geometry(`Viewport equivalente a ${Math.round(zoom * 100)}%`);
        }
        report.checks.push('Reflujo con ventanas CSS equivalentes a ampliación de 80% a 400%');
        for (const width of [1440, 768, 390]) {
            await page.setViewportSize({ width, height: 900 });
            await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
            await geometry(`Texto 200% a ${width}px`);
            assert.equal(await page.locator('.gw-assistant.is-collapsed').count(), 1);
            await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
        }
        report.checks.push('Texto ampliado al 200% sin conservar una tarjeta demasiado grande');
        await page.setViewportSize({ width: 320, height: 640 });
        await settled();
        await page.locator('.gw-sections-toggle').click();
        assert.equal(await page.locator('.gw-nav-link:visible').count(), 6);
        await geometry('Menú móvil abierto');
        await page.locator('.gw-sections-toggle').click();
        await page.locator('#p-search .search-toggle').click();
        await page.locator('#searchInput').fill('Sandoval');
        for (const selector of ['#searchInput', '#searchform button', '.gw-search-close']) {
            const box = await page.locator(selector).boundingBox();
            assert.ok(box && box.x >= 0 && box.x + box.width <= 321, `${selector}: no cabe en el buscador`);
        }
        await geometry('Buscador móvil abierto');
        await screenshot('adaptacion-buscador.png');
        await page.getByRole('button', { name: 'Cerrar búsqueda', exact: true }).click();
        assert.equal(await page.locator('.vector-header-search-toggled').count(), 0);
        report.checks.push('Lupa, campo y botón de búsqueda completos a 320px; cierre accesible');
        await page.locator('#gw-query').fill('Sandoval');
        await page.locator('#gw-search-form button').click();
        await page.locator('#gw-search-results').getByRole('link', { name: 'Lago Sandoval', exact: true }).waitFor();
        await geometry('Búsqueda en portada');
        report.checks.push('Buscador de portada utilizable sin que GuíaIA tape el botón');
        await page.locator('.gw-dock-toggle').click();
        await page.locator('#gw-dialog').waitFor({ state: 'visible' });
        await page.setViewportSize({ width: 360, height: 225 });
        await settled();
        const dialog = await page.locator('#gw-dialog').boundingBox();
        assert.ok(dialog.x >= 0 && dialog.y >= 0 && dialog.x + dialog.width <= 361 && dialog.y + dialog.height <= 226);
        await page.locator('#gw-dialog').getByRole('button', { name: 'Cerrar', exact: true }).click();
        report.checks.push('Herramientas de GuíaIA dentro de una ventana corta y cierre alcanzable');
        for (const [width, height] of [[390, 844], [844, 390], [568, 320]]) {
            await page.setViewportSize({ width, height });
            await openPage('Especial:GuiaWiki');
            const tools = page.getByRole('button', { name: 'Herramientas', exact: true });
            await tools.click();
            await settled();
            const menu = await page.locator('#vector-page-tools-dropdown .vector-dropdown-content').boundingBox();
            const area = await page.locator('.mw-page-container').boundingBox();
            assert.ok(menu && menu.y >= area.y - 1 && menu.y + menu.height <= area.y + area.height + 1, `Menú de herramientas recortado a ${width}×${height}`);
            await tools.click();
        }
        report.checks.push('Menú nativo de herramientas dentro del área de lectura, también en horizontal');
        for (const title of ['GuíaWiki:Foros', 'Lago Sandoval', 'Especial:GuiaWiki/documentos']) {
            await page.setViewportSize({ width: 390, height: 844 });
            await openPage(title);
            await geometry(title);
            await page.locator('.mw-page-container').evaluate(node => node.scrollTo(0, node.scrollHeight));
            await geometry(title + ' al final');
        }
        report.checks.push('Artículos, foros y biblioteca sin barras superpuestas al principio o al final');
        await openPage('Lago Sandoval');
        const table = page.locator('.gw-table-scroll').first();
        assert.ok(await table.count());
        const fragment = page.locator('.vector-toc-link').last();
        if (await fragment.count() && await fragment.isVisible()) await fragment.click();
        await geometry('Artículo con tabla y navegación nativa');
        report.checks.push('Tablas con desplazamiento propio y enlaces nativos conservados');
        await page.setViewportSize({ width: 1440, height: 900 });
        await openPage('Especial:GuiaWiki');
        await page.evaluate(() => {
            document.documentElement.classList.replace('vector-feature-appearance-pinned-clientpref-0', 'vector-feature-appearance-pinned-clientpref-1');
        });
        await geometry('Antigua preferencia Apariencia fijada');
        await screenshot('adaptacion-escritorio.png');
        await page.setViewportSize({ width: 390, height: 844 });
        await geometry('Regreso a móvil con preferencia de escritorio guardada');
        await screenshot('adaptacion-movil.png');
        assert.deepEqual(errors, []);
        report.checks.push('Panel Apariencia ausente aunque estuviera fijado; sin excepciones JavaScript');
        report.passed = true;
    } catch (error) {
        report.error = error.message;
        report.javascript_errors = errors;
        report.page_state = await page.evaluate(() => ({ url: location.href, ready: document.readyState, module: mw.loader.getState('ext.guiawiki'), classes: document.body.className, body: document.body.getBoundingClientRect().toJSON() })).catch(() => null);
        await page.screenshot({ path: path.join(root, '.runtime/qa/responsive-failure.png') }).catch(() => {});
        throw error;
    } finally {
        fs.writeFileSync(path.join(evidence, 'responsive-results.json'), JSON.stringify(report, null, 2) + '\n');
        await browser.close();
        console.log(JSON.stringify(report, null, 2));
    }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
