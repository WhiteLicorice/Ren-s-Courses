// Orchestrator reproduction of the audit's measured claims. Reads output/ only.
const REPO = 'D:/Creative Corner/Projects/Software/RensCourses';
const { chromium } = require(REPO + '/node_modules/@playwright/test');
const fs = require('fs');
const path = require('path');

const ORIGIN = 'http://audit.local';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
    '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json' };

function resolveFile(urlPath) {
    const clean = decodeURIComponent(urlPath.split('?')[0]).replace(/^\/+/, '');
    const base = path.join(REPO, 'output', clean);
    for (const candidate of [base, base + '.html', path.join(base, 'index.html')]) {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
    }
    return null;
}

async function open(browser, urlPath, { transformHtml } = {}) {
    const context = await browser.newContext({
        viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, serviceWorkers: 'block'
    });
    const page = await context.newPage();
    await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== ORIGIN) return route.abort();
        const file = resolveFile(url.pathname);
        if (!file) return route.fulfill({ status: 404, body: 'not found' });
        let body = fs.readFileSync(file);
        const type = TYPES[path.extname(file)] || 'application/octet-stream';
        if (transformHtml && type === 'text/html') body = Buffer.from(transformHtml(body.toString('utf8')));
        return route.fulfill({ status: 200, contentType: type, body });
    });
    await page.goto(ORIGIN + urlPath, { waitUntil: 'load' });
    return { context, page };
}

const rect = el => { const r = el.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; };

(async () => {
    const browser = await chromium.launch();
    const out = { chromium: browser.version() };

    // 1. Diagram control row and widget height per step.
    {
        const { context, page } = await open(browser, '/articles/cmsc-124-act3');
        const widgets = page.locator('[data-interactive-diagram]');
        out.widgetCount = await widgets.count();
        out.diagram = [];
        for (let i = 0; i < out.widgetCount; i++) {
            const widget = widgets.nth(i);
            await widget.scrollIntoViewIfNeeded();
            await page.waitForFunction(el => el.dataset.diagramInitialized === 'true', await widget.elementHandle(), { timeout: 30000 });
            const row = await widget.evaluate(el => {
                const rect = n => { const r = n.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10, Math.round(r.top)]; };
                const controls = el.querySelector('[data-diagram-controls]');
                return {
                    row: rect(controls),
                    previous: rect(el.querySelector('[data-diagram-action="previous"]')),
                    status: rect(el.querySelector('[data-diagram-status]')),
                    next: rect(el.querySelector('[data-diagram-action="next"]')),
                    speed: rect(el.querySelector('[data-diagram-speed]')),
                    play: rect(el.querySelector('[data-diagram-action="play"]')),
                    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
                };
            });
            const heights = [];
            const steps = await widget.locator('[data-diagram-step]').count();
            for (let s = 0; s < steps; s++) {
                heights.push(await widget.evaluate(el => ({
                    widget: Math.round(el.getBoundingClientRect().height),
                    stage: Math.round(el.querySelector('[data-diagram-step]:not([hidden]) [data-diagram-viewport]').getBoundingClientRect().height),
                    doc: document.documentElement.scrollHeight
                })));
                if (s < steps - 1) await widget.locator('[data-diagram-action="next"]').click();
            }
            // Simulate the removal after init and measure the row again.
            const after = await widget.evaluate(el => {
                el.querySelector('[data-diagram-speed]').closest('label').remove();
                el.querySelector('[data-diagram-action="play"]').remove();
                const controls = el.querySelector('[data-diagram-controls]');
                const style = getComputedStyle(controls);
                const inner = controls.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
                const kids = Array.from(controls.children).map(k => k.getBoundingClientRect().width);
                const gap = parseFloat(style.columnGap) || 0;
                return { rowHeight: Math.round(controls.getBoundingClientRect().height), contentBox: inner,
                    needed: Math.round((kids.reduce((a, b) => a + b, 0) + gap * (kids.length - 1)) * 10) / 10 };
            });
            out.diagram.push({ steps, row, heights, after });
        }

        // Tap targets and fonts on the article page.
        out.article = await page.evaluate(() => {
            const rect = n => { if (!n) return null; const r = n.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; };
            const details = Array.from(document.querySelectorAll('details')).find(d => d.querySelector('ul a[data-target]') || /contents/i.test(d.textContent));
            if (details) details.open = true;
            const tocLink = Array.from(document.querySelectorAll('a[data-target]')).find(a => a.getBoundingClientRect().height > 0);
            const tdCode = document.querySelector('.prose td code, td code');
            return {
                copyButton: rect(document.querySelector('.copy-button')),
                tocLink: rect(tocLink),
                tocLinkFont: tocLink ? getComputedStyle(tocLink).fontSize : null,
                tocTruncated: Array.from(document.querySelectorAll('a[data-target]')).filter(a => a.innerText.endsWith('...')).length,
                tdCodeFont: tdCode ? getComputedStyle(tdCode).fontSize : null,
                hoverNone: matchMedia('(hover: none)').matches
            };
        });
        await context.close();
    }

    // 2. Markup-only removal: strip Speed and Play from the HTML before the script runs.
    {
        const strip = html => html
            .replace(/<label[^>]*>\s*Speed[\s\S]*?<\/label>/g, '')
            .replace(/<button[^>]*data-diagram-action="play"[\s\S]*?<\/button>/g, '');
        const { context, page } = await open(browser, '/articles/cmsc-124-act3', { transformHtml: strip });
        const errors = [];
        page.on('pageerror', e => errors.push(String(e.message)));
        const widget = page.locator('[data-interactive-diagram]').first();
        await widget.scrollIntoViewIfNeeded();
        await page.waitForTimeout(8000);
        out.markupOnlyRemoval = await widget.evaluate(el => ({
            stillHasPlay: !!el.querySelector('[data-diagram-action="play"]'),
            stillHasSpeed: !!el.querySelector('[data-diagram-speed]'),
            initialized: el.dataset.diagramInitialized,
            controlsHidden: el.querySelector('[data-diagram-controls]').hidden,
            svgCount: el.querySelectorAll('svg').length,
            errorText: Array.from(el.querySelectorAll('[data-diagram-error]')).map(n => n.hidden ? '' : n.textContent.trim()).filter(Boolean)[0] || null
        }));
        out.markupOnlyRemoval.pageErrors = errors;
        await context.close();
    }

    // 3. Calendar and home: small labels, chips, badge contrast.
    const contrastHelpers = `
        const toRgb = c => { const k = document.createElement('canvas'); k.width = k.height = 1; const x = k.getContext('2d', { willReadFrequently: true });
            x.clearRect(0,0,1,1); x.fillStyle = c; x.fillRect(0,0,1,1); const d = x.getImageData(0,0,1,1).data; return [d[0], d[1], d[2], d[3] / 255]; };
        const over = (f, b) => [0,1,2].map(i => f[i] * f[3] + b[i] * (1 - f[3]));
        const lum = c => { const v = c.map(n => { n /= 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
        const background = el => { const layers = []; for (let n = el; n; n = n.parentElement) { const c = toRgb(getComputedStyle(n).backgroundColor); if (c[3] > 0) { layers.push(c); if (c[3] === 1) break; } }
            let base = [255,255,255]; for (const l of layers.reverse()) base = over(l, base); return base; };
        const ratio = el => { const bg = background(el); let op = 1; for (let n = el; n; n = n.parentElement) op *= parseFloat(getComputedStyle(n).opacity);
            const fg = toRgb(getComputedStyle(el).color); const mixed = over([fg[0], fg[1], fg[2], fg[3] * op], bg);
            const a = lum(mixed), b = lum(bg); return Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 100) / 100; };
    `;
    for (const theme of ['light', 'dark']) {
        const { context, page } = await open(browser, '/calendar/');
        await page.evaluate(t => localStorage.setItem('user-theme', t), theme);
        await page.reload({ waitUntil: 'load' });
        const calendar = await page.evaluate(new Function(contrastHelpers + `
            const rect = n => { if (!n) return null; const r = n.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; };
            const small = Array.from(document.querySelectorAll('span')).filter(s => getComputedStyle(s).fontSize === '10px' && s.getBoundingClientRect().height > 0 && s.textContent.trim());
            const byText = {}; for (const s of small) { const t = s.textContent.trim(); if (!(t in byText)) byText[t] = ratio(s); }
            return { theme: document.documentElement.className + '|' + (document.documentElement.dataset.theme || ''),
                tenPxCount: small.length, tenPxRatios: byText,
                selectNone: getComputedStyle(document.querySelector('.select-none')).userSelect,
                chip: rect(document.querySelector('.filter-btn')),
                pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        `));
        await page.goto(ORIGIN + '/', { waitUntil: 'load' });
        const home = await page.evaluate(new Function(contrastHelpers + `
            const rect = n => { if (!n) return null; const r = n.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; };
            const pick = cls => Array.from(document.querySelectorAll('[class*="' + cls + '"]')).find(n => n.getBoundingClientRect().height > 0);
            const green = pick('text-green-500'), red = pick('text-red-500');
            const tag = Array.from(document.querySelectorAll('.bg-accent-dim')).find(n => n.getBoundingClientRect().height > 0);
            return { green: green ? [green.textContent.trim().slice(0, 30), ratio(green)] : null,
                red: red ? [red.textContent.trim().slice(0, 30), ratio(red)] : null,
                accentTag: tag ? [tag.textContent.trim().slice(0, 20), getComputedStyle(tag).fontSize, ratio(tag)] : null,
                chip: rect(document.querySelector('.course-filter-chip')),
                offlineBadge: rect(document.querySelector('.offline-status-control')),
                pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
        `));
        out[theme] = { calendar, home };
        await context.close();
    }

    await browser.close();
    console.log(JSON.stringify(out, null, 1));
})().catch(error => { console.error(error); process.exit(1); });
