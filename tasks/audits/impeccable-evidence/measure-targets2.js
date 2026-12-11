const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
const fs = require('fs');
const BASE = 'http://localhost:8091';
const PAGES = [['home', '/'], ['materials', '/materials/'], ['course', '/materials/cmsc-124'], ['calendar', '/calendar/'], ['faqs', '/faqs/'], ['bookings', '/bookings/'], ['act3', '/articles/cmsc-124-act3'], ['lab', '/articles/cmsc-124-lab1'], ['ps', '/articles/cmsc-125-ps1']];

const SCAN = () => {
  const inClosed = el => { const d = el.closest('details'); return d && !d.open; };
  const vis = el => {
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0 &&
      cs.pointerEvents !== 'none' && r.width >= 1 && r.height >= 1 && !inClosed(el) && !el.closest('.sr-only');
  };
  const sel = el => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; const c = (el.getAttribute('class') || '').split(/\s+/).filter(Boolean).slice(0, 3); if (c.length) s += '.' + c.join('.'); return s; };
  const label = el => ((el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim()).slice(0, 42);
  const effRect = el => {
    const r = el.getBoundingClientRect();
    let best = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height };
    for (const d of el.querySelectorAll('*')) {
      const cs = getComputedStyle(d);
      if (cs.position !== 'absolute') continue;
      const dr = d.getBoundingClientRect();
      if (dr.width <= 0 || dr.height <= 0) continue;
      if (dr.width * dr.height > best.w * best.h) {
        best = { left: Math.min(best.left, dr.left), top: Math.min(best.top, dr.top), right: Math.max(best.right, dr.left + dr.width), bottom: Math.max(best.bottom, dr.top + dr.height), w: dr.width, h: dr.height };
      }
    }
    return best;
  };
  const out = [];
  for (const el of document.querySelectorAll('a,button,select,summary,input,textarea,[role="button"]')) {
    if (!vis(el)) continue;
    const r = effRect(el); const base = el.getBoundingClientRect();
    const inline = el.tagName === 'A' && getComputedStyle(el).display === 'inline' && !!el.closest('p,li,td,th,dd,dt');
    out.push({ sel: sel(el), text: label(el), w: Math.round(r.w * 10) / 10, h: Math.round(r.h * 10) / 10, baseW: Math.round(base.width * 10) / 10, baseH: Math.round(base.height * 10) / 10, overlay: r.w > base.width * 1.5 || r.h > base.height * 1.5, inline });
  }
  const under = out.filter(t => t.w < 44 || t.h < 44);
  const els = [...document.querySelectorAll('a,button,select,summary,input,textarea,[role="button"]')].filter(vis);
  const pairs = [];
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
    const a = els[i], b = els[j]; if (a.contains(b) || b.contains(a)) continue;
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const dx = Math.max(0, Math.max(ra.left - rb.right, rb.left - ra.right));
    const dy = Math.max(0, Math.max(ra.top - rb.bottom, rb.top - ra.bottom));
    const d = Math.hypot(dx, dy); if (d < 8) pairs.push({ a: sel(a) + ' ' + label(a), b: sel(b) + ' ' + label(b), gap: Math.round(d * 10) / 10 });
  }
  return { total: out.length, under, underGenuine: under.filter(t => !t.overlay && !t.inline), pairs };
};

(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', deviceScaleFactor: 2 });
  const out = {};
  for (const [k, path] of PAGES) {
    const p = await c.newPage(); await p.goto(BASE + path, { waitUntil: 'load' }); await p.waitForTimeout(700);
    out[k] = await p.evaluate(SCAN); await p.close();
  }
  fs.writeFileSync('C:/Users/Ren/AppData/Local/Temp/impeccable-audit-scratch/targets2.json', JSON.stringify(out, null, 2));
  console.log('done'); await b.close();
})();
