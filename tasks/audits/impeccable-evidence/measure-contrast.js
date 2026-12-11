// Contrast audit v2: real theme path (localStorage + reload), canvas alpha.
const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
const fs = require('fs');

const BASE = 'http://localhost:8091';
const PAGES = [
  { key: 'home', path: '/' },
  { key: 'materials', path: '/materials/' },
  { key: 'course', path: '/materials/cmsc-124' },
  { key: 'calendar', path: '/calendar/' },
  { key: 'faqs', path: '/faqs/' },
  { key: 'bookings', path: '/bookings/' },
  { key: 'act3', path: '/articles/cmsc-124-act3' },
  { key: 'lab', path: '/articles/cmsc-124-lab1' },
  { key: 'ps', path: '/articles/cmsc-125-ps1' },
];

const SCAN = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1; canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const cache = new Map();
  const resolve = (str) => {
    if (cache.has(str)) return cache.get(str);
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = str;
    ctx.fillRect(0, 0, 1, 1);
    const p = ctx.getImageData(0, 0, 1, 1).data;
    const out = { r: p[0], g: p[1], b: p[2], a: p[3] / 255 };
    cache.set(str, out);
    return out;
  };
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const contrast = (a, b) => {
    const l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const blend = (fg, bg, a) => ({
    r: Math.round(fg.r * a + bg.r * (1 - a)),
    g: Math.round(fg.g * a + bg.g * (1 - a)),
    b: Math.round(fg.b * a + bg.b * (1 - a)),
  });
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    return r.width >= 1 && r.height >= 1 && !el.closest('.sr-only');
  };
  const sel = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const cls = (el.getAttribute('class') || '').split(/\s+/).filter(Boolean).slice(0, 3);
    if (cls.length) s += '.' + cls.join('.');
    return s;
  };
  const bgInfo = (el) => {
    const stack = [];
    let node = el;
    let bgImage = null, imageNode = null;
    while (node) {
      const cs = getComputedStyle(node);
      const c = resolve(cs.backgroundColor);
      if (c.a > 0) stack.push(c);
      if (!bgImage && cs.backgroundImage && cs.backgroundImage !== 'none') {
        bgImage = cs.backgroundImage.slice(0, 90);
        imageNode = sel(node);
      }
      if (c.a === 1) break;
      node = node.parentElement;
    }
    let base = { r: 255, g: 255, b: 255 };
    for (let i = stack.length - 1; i >= 0; i--) base = blend(stack[i], base, stack[i].a);
    return { rgb: base, bgImage, imageNode };
  };

  const items = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const own = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!own) continue;
    const cs = getComputedStyle(el);
    const fgRaw = resolve(cs.color);
    const bg = bgInfo(el);
    const fg = fgRaw.a < 1 ? blend(fgRaw, bg.rgb, fgRaw.a) : fgRaw;
    const ratio = contrast(fg, bg.rgb);
    const px = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 700;
    const large = px >= 24 || (bold && px >= 18.66);
    const required = large ? 3 : 4.5;
    if (ratio < required) {
      items.push({
        sel: sel(el),
        text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 44),
        colorRaw: cs.color,
        fg: `rgb(${fg.r}, ${fg.g}, ${fg.b})`,
        bg: `rgb(${bg.rgb.r}, ${bg.rgb.g}, ${bg.rgb.b})`,
        bgImage: bg.bgImage, imageNode: bg.imageNode,
        px: Math.round(px * 10) / 10, bigText: large,
        ratio: Math.round(ratio * 100) / 100, required,
      });
    }
  }
  items.sort((a, b) => a.ratio - b.ratio);

  const sample = {};
  const grab = (name, selector) => {
    const el = document.querySelector(selector);
    if (!el) return;
    const cs = getComputedStyle(el);
    const raw = resolve(cs.color);
    const bg = bgInfo(el);
    const fg = raw.a < 1 ? blend(raw, bg.rgb, raw.a) : raw;
    sample[name] = { colorRaw: cs.color, bg: `rgb(${bg.rgb.r}, ${bg.rgb.g}, ${bg.rgb.b})`, ratio: Math.round(contrast(fg, bg.rgb) * 100) / 100, px: cs.fontSize };
  };
  grab('body', 'body');
  grab('proseP', '.prose p');
  grab('dim', '.text-text-dim');
  grab('accent', '.text-accent');
  grab('heading', 'h1, .prose h1, .prose h2');
  grab('code', '.prose code, pre code');

  return {
    theme: document.documentElement.getAttribute('data-theme'),
    prism: (document.getElementById('prism-theme-link') || {}).href || null,
    total: items.length,
    violations: items.slice(0, 80),
    sample,
  };
};

(async () => {
  const browser = await chromium.launch();
  const out = [];
  for (const theme of ['dark', 'light']) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true, isMobile: true, serviceWorkers: 'block', deviceScaleFactor: 1,
      colorScheme: theme,
    });
    await context.addInitScript((t) => {
      try { localStorage.setItem('user-theme', t); } catch (e) {}
    }, theme);
    for (const p of PAGES) {
      const page = await context.newPage();
      await page.goto(BASE + p.path, { waitUntil: 'load', timeout: 45000 });
      await page.waitForTimeout(900);
      const res = await page.evaluate(SCAN);
      out.push({ page: p.key, theme, ...res });
      await page.close();
    }
    await context.close();
  }
  fs.writeFileSync('C:/Users/Ren/AppData/Local/Temp/impeccable-audit-scratch/contrast.json', JSON.stringify(out, null, 2));
  console.log('contrast v2 done');
  await browser.close();
})();
