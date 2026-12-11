// Confirm the failure when the Play/Speed markup is removed but the JS is not.
const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');

(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const p = await c.newPage();
  const errors = [];
  p.on('pageerror', e => errors.push(String(e).slice(0, 300)));
  await p.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      for (const c of document.querySelectorAll('[data-diagram-controls]')) {
        c.querySelector('[data-diagram-speed]')?.closest('label')?.remove();
        c.querySelector('[data-diagram-action="play"]')?.remove();
      }
    });
  });
  await p.goto('http://localhost:8091/articles/cmsc-124-act3', { waitUntil: 'load' });
  await p.evaluate(() => document.querySelector('[data-interactive-diagram]').scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(6000);
  const res = await p.evaluate(() => [...document.querySelectorAll('[data-interactive-diagram]')].map(w => ({
    init: w.dataset.diagramInitialized,
    controlsHidden: w.querySelector('[data-diagram-controls]')?.hidden,
    error: (w.querySelector('[data-diagram-error]')?.textContent || '').trim(),
    errorHidden: w.querySelector('[data-diagram-error]')?.hidden,
    sourceHidden: w.querySelector('[data-diagram-source]')?.hidden,
    svg: !!w.querySelector('.diagram-stage svg'),
  })));
  console.log(JSON.stringify({ res, errors }, null, 1));
  await b.close();
})();
