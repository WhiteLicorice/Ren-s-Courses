// Diagram widget audit: control row, touch drag, step-change page movement.
const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
const fs = require('fs');

const BASE = 'http://localhost:8091';
const URL = BASE + '/articles/cmsc-124-act3';
const WIDTHS = [360, 390, 430];

const collect = () => {
  const vis = (el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
  };
  const dims = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return {
      w: Math.round(r.width * 10) / 10,
      h: Math.round(r.height * 10) / 10,
      x: Math.round(r.left * 10) / 10,
      y: Math.round(r.top * 10) / 10,
      offsetTop: Math.round(r.top - el.parentElement.getBoundingClientRect().top),
      text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40),
      disabled: el.disabled ?? null,
    };
  };
  const widgets = [];
  for (const widget of document.querySelectorAll('[data-interactive-diagram]')) {
    const controls = widget.querySelector('[data-diagram-controls]');
    const cs = controls ? getComputedStyle(controls) : null;
    const children = controls ? Array.from(controls.children) : [];
    const tops = new Set(children.map(c => Math.round(c.getBoundingClientRect().top)));
    const prev = widget.querySelector('[data-diagram-action="previous"]');
    const next = widget.querySelector('[data-diagram-action="next"]');
    const play = widget.querySelector('[data-diagram-action="play"]');
    const speedLabel = widget.querySelector('[data-diagram-speed]')?.closest('label');
    const speed = widget.querySelector('[data-diagram-speed]');
    const status = widget.querySelector('[data-diagram-status]');
    const viewport = widget.querySelector('[data-diagram-step]:not([hidden]) [data-diagram-viewport]');
    const svg = widget.querySelector('[data-diagram-step]:not([hidden]) .diagram-stage svg');
    let labelStats = null;
    if (svg) {
      const vb = (svg.getAttribute('viewBox') || '').split(/\s+/).map(Number);
      const vbW = vb[2] || 0;
      const stageW = svg.getBoundingClientRect().width;
      const scale = vbW ? stageW / vbW : 0;
      let minPx = Infinity, minPainted = Infinity, n = 0;
      for (const el of svg.querySelectorAll('text, tspan, .nodeLabel, .edgeLabel, foreignObject span, foreignObject p, foreignObject div')) {
        if (!(el.textContent || '').trim()) continue;
        const px = parseFloat(getComputedStyle(el).fontSize);
        if (!(px > 0)) continue;
        n++; minPx = Math.min(minPx, px); minPainted = Math.min(minPainted, px * scale);
      }
      labelStats = {
        labels: n,
        viewBoxWidth: vbW,
        stageWidth: Math.round(stageW * 10) / 10,
        scale: Math.round(scale * 1000) / 1000,
        minComputedPx: n ? Math.round(minPx * 100) / 100 : null,
        minPaintedPx: n ? Math.round(minPainted * 100) / 100 : null,
      };
    }
    widgets.push({
      title: (widget.querySelector('h2') || {}).textContent,
      initialized: widget.dataset.diagramInitialized || null,
      controlsHidden: controls ? controls.hidden : null,
      controls: controls ? {
        w: Math.round(controls.getBoundingClientRect().width * 10) / 10,
        h: Math.round(controls.getBoundingClientRect().height * 10) / 10,
        flexWrap: cs.flexWrap,
        gap: cs.gap,
        padding: cs.padding,
        childCount: children.length,
        distinctRowTops: tops.size,
        wraps: tops.size > 1,
      } : null,
      previous: dims(prev),
      status: { ...dims(status), ariaLive: status ? status.getAttribute('aria-live') : null, tag: status ? status.tagName : null },
      next: dims(next),
      speedLabel: dims(speedLabel),
      speedSelect: dims(speed),
      play: dims(play),
      layout: widget.dataset.diagramLayout || null,
      viewport: viewport ? {
        clientWidth: viewport.clientWidth,
        scrollWidth: viewport.scrollWidth,
        scrollLeft: Math.round(viewport.scrollLeft),
        overflow: viewport.scrollWidth - viewport.clientWidth,
      } : null,
      labelStats,
    });
  }
  return {
    pageScrollY: Math.round(window.scrollY),
    docHeight: document.documentElement.scrollHeight,
    innerWidth: window.innerWidth,
    widgets,
  };
};

async function touchDrag(client, page, targetSelector, distance) {
  const box = await page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
  }, targetSelector);
  if (!box) return { error: 'target not found' };
  const points = [];
  for (let i = 0; i <= 10; i++) {
    points.push({ x: box.x - (distance * i) / 10, y: box.y });
  }
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: points[0].x, y: points[0].y, radiusX: 8, radiusY: 8, force: 1 }],
  });
  for (let i = 1; i < points.length; i++) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: points[i].x, y: points[i].y, radiusX: 8, radiusY: 8, force: 1 }],
    });
    await page.waitForTimeout(16);
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  return box;
}

(async () => {
  const browser = await chromium.launch();
  const out = [];
  for (const w of WIDTHS) {
    const context = await browser.newContext({
      viewport: { width: w, height: 900 },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block',
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
    await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
    try {
      await page.waitForFunction(() => {
        const ws = document.querySelectorAll('[data-interactive-diagram]');
        return ws.length > 0 && Array.from(ws).every(x => x.dataset.diagramInitialized !== 'loading');
      }, { timeout: 60000 });
    } catch (e) {
      // report what is there
    }
    // trigger any widget that has not entered view, then wait for render
    await page.evaluate(() => {
      for (const x of document.querySelectorAll('[data-interactive-diagram]')) x.scrollIntoView({ block: 'center' });
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelector('[data-interactive-diagram]').scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(1200);
    const initial = await page.evaluate(collect);

    // find a pan widget
    const panInfo = await page.evaluate(() => {
      for (const widget of document.querySelectorAll('[data-interactive-diagram]')) {
        const vp = widget.querySelector('[data-diagram-step]:not([hidden]) [data-diagram-viewport]');
        if (vp && vp.scrollWidth - vp.clientWidth > 20) {
          vp.closest('[data-interactive-diagram]').dataset.auditPan = '1';
          vp.dataset.auditPanViewport = '1';
          return { overflow: vp.scrollWidth - vp.clientWidth, layout: widget.dataset.diagramLayout, title: (widget.querySelector('h2') || {}).textContent };
        }
      }
      return null;
    });

    let touch = null;
    if (panInfo) {
      await page.evaluate(() => document.querySelector('[data-audit-pan-viewport]').scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(400);
      const before = await page.evaluate(() => {
        const vp = document.querySelector('[data-audit-pan-viewport]');
        return { scrollLeft: Math.round(vp.scrollLeft), pageY: Math.round(window.scrollY) };
      });
      const client = await context.newCDPSession(page);
      await touchDrag(client, page, '[data-audit-pan-viewport]', 140);
      await page.waitForTimeout(500);
      const after = await page.evaluate(() => {
        const vp = document.querySelector('[data-audit-pan-viewport]');
        return { scrollLeft: Math.round(vp.scrollLeft), pageY: Math.round(window.scrollY) };
      });
      touch = { before, after, panned: after.scrollLeft - before.scrollLeft, pageMoved: after.pageY - before.pageY };
    }

    // step-change page movement on the first widget
    const stepMove = await page.evaluate(async () => {
      const widget = document.querySelector('[data-interactive-diagram]');
      widget.scrollIntoView({ block: 'center' });
      await new Promise(r => setTimeout(r, 300));
      const before = {
        pageY: Math.round(window.scrollY),
        docH: document.documentElement.scrollHeight,
        widgetTop: Math.round(widget.getBoundingClientRect().top),
        status: widget.querySelector('[data-diagram-status]')?.textContent,
      };
      const next = widget.querySelector('[data-diagram-action="next"]');
      if (next && !next.disabled) next.click();
      await new Promise(r => setTimeout(r, 600));
      const after = {
        pageY: Math.round(window.scrollY),
        docH: document.documentElement.scrollHeight,
        widgetTop: Math.round(widget.getBoundingClientRect().top),
        status: widget.querySelector('[data-diagram-status]')?.textContent,
      };
      return { before, after, pageMoved: after.pageY - before.pageY, widgetMoved: after.widgetTop - before.widgetTop };
    });

    // text that mentions Play or Speed, anywhere on the page
    const textMentions = await page.evaluate(() => {
      const hits = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walker.nextNode())) {
        const t = n.textContent.replace(/\s+/g, ' ').trim();
        if (/\b(play|speed|pause)\b/i.test(t)) {
          const el = n.parentElement;
          hits.push({ text: t.slice(0, 80), tag: el.tagName, cls: el.getAttribute('class') || '', inDiagram: !!el.closest('[data-interactive-diagram]') });
        }
        if (hits.length > 20) break;
      }
      return hits;
    });

    const ariaLive = await page.evaluate(() => Array.from(document.querySelectorAll('[aria-live]')).map(el => ({
      tag: el.tagName, cls: el.getAttribute('class') || '', live: el.getAttribute('aria-live'), text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80),
    })));

    out.push({ width: w, initial, panInfo, touch, stepMove, textMentions, ariaLive, errors });
    await context.close();
  }
  fs.writeFileSync('C:/Users/Ren/AppData/Local/Temp/impeccable-audit-scratch/diagram.json', JSON.stringify(out, null, 2));
  console.log('diagram done');
  await browser.close();
})();
