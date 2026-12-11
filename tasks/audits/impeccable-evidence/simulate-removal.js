// Simulate the Play/Speed removal in the live DOM and measure the resulting row.
const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
const fs = require('fs');
const BASE = 'http://localhost:8091/articles/cmsc-124-act3';

(async () => {
  const b = await chromium.launch();
  const out = [];
  for (const w of [360, 390, 430]) {
    const c = await b.newContext({ viewport: { width: w, height: 900 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', deviceScaleFactor: 2 });
    const p = await c.newPage();
    await p.goto(BASE, { waitUntil: 'load' });
    await p.evaluate(() => document.querySelector('[data-interactive-diagram]').scrollIntoView({ block: 'center' }));
    await p.waitForFunction(() => document.querySelector('[data-interactive-diagram]')?.dataset.diagramInitialized === 'true', { timeout: 60000 }).catch(() => {});
    await p.waitForTimeout(500);
    const before = await p.evaluate(() => {
      const c = document.querySelector('[data-diagram-controls]');
      const r = c.getBoundingClientRect(); const cs = getComputedStyle(c);
      return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, gap: cs.gap, padding: cs.padding, wrap: cs.flexWrap, children: [...c.children].map(x => ({ tag: x.tagName, text: x.textContent.replace(/\s+/g, ' ').trim().slice(0, 20), w: Math.round(x.getBoundingClientRect().width * 10) / 10, h: Math.round(x.getBoundingClientRect().height * 10) / 10, top: Math.round(x.getBoundingClientRect().top * 10) / 10 })) };
    });
    // remove Speed label and Play button from every widget, as the owner decided
    await p.evaluate(() => {
      for (const c of document.querySelectorAll('[data-diagram-controls]')) {
        c.querySelector('[data-diagram-speed]')?.closest('label')?.remove();
        c.querySelector('[data-diagram-action="play"]')?.remove();
      }
    });
    await p.waitForTimeout(200);
    const after = await p.evaluate(() => {
      const c = document.querySelector('[data-diagram-controls]');
      const r = c.getBoundingClientRect(); const cs = getComputedStyle(c);
      const kids = [...c.children].map(x => ({ tag: x.tagName, text: x.textContent.replace(/\s+/g, ' ').trim().slice(0, 20), w: Math.round(x.getBoundingClientRect().width * 10) / 10, h: Math.round(x.getBoundingClientRect().height * 10) / 10, top: Math.round(x.getBoundingClientRect().top * 10) / 10, left: Math.round(x.getBoundingClientRect().left * 10) / 10, right: Math.round(x.getBoundingClientRect().right * 10) / 10 }));
      const tops = new Set(kids.map(k => k.top));
      const need = kids.reduce((s, k) => s + k.w, 0) + (kids.length - 1) * parseFloat(cs.gap);
      const contentW = c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      return { w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, clientW: c.clientWidth, contentW, need: Math.round(need * 10) / 10, spare: Math.round((contentW - need) * 10) / 10, rows: tops.size, children: kids };
    });
    out.push({ width: w, before, after });
    await c.close();
  }
  fs.writeFileSync('C:/Users/Ren/AppData/Local/Temp/impeccable-audit-scratch/removal-sim.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
