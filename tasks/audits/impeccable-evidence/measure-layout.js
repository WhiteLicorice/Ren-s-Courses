// Layout, tap-target, font, overflow, nav, TOC, contrast, reduced-motion audit.
// Read-only. Writes JSON to the scratch folder.
const { chromium } = require('D:/Creative Corner/Projects/Software/RensCourses/node_modules/playwright');
const fs = require('fs');

const BASE = 'http://localhost:8091';
const WIDTHS = [
  { w: 360, h: 740 },
  { w: 390, h: 844 },
  { w: 430, h: 932 },
];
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

const INIT = () => {
  const visible = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    if (el.closest('.sr-only')) return false;
    return true;
  };
  const label = (el) => {
    let t = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
    return t.slice(0, 48);
  };
  const sel = (el) => {
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const cls = (el.getAttribute('class') || '').split(/\s+/).filter(Boolean).slice(0, 3);
    if (cls.length) s += '.' + cls.join('.');
    return s;
  };

  // ---------- page overflow ----------
  const de = document.documentElement;
  const vw = de.clientWidth;
  const overflow = {
    scrollWidth: de.scrollWidth,
    clientWidth: vw,
    overflows: de.scrollWidth > vw + 1,
    culprits: [],
  };
  if (overflow.overflows) {
    const all = Array.from(document.querySelectorAll('body *'));
    const far = [];
    for (const el of all) {
      const r = el.getBoundingClientRect();
      if (!visible(el)) continue;
      const right = r.right;
      if (right > vw + 1) far.push({ el, right, width: r.width });
    }
    far.sort((a, b) => b.right - a.right);
    overflow.culprits = far.slice(0, 8).map(x => ({
      sel: sel(x.el),
      text: label(x.el),
      right: Math.round(x.right * 10) / 10,
      width: Math.round(x.width * 10) / 10,
    }));
  }

  // ---------- tap targets ----------
  const targets = [];
  for (const el of document.querySelectorAll('a, button, select, summary, input, textarea, [role="button"]')) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    targets.push({
      sel: sel(el),
      text: label(el),
      w: Math.round(r.width * 10) / 10,
      h: Math.round(r.height * 10) / 10,
      left: Math.round(r.left * 10) / 10,
      top: Math.round(r.top * 10) / 10,
      right: Math.round(r.right * 10) / 10,
      bottom: Math.round(r.bottom * 10) / 10,
    });
  }
  const under44 = targets.filter(t => t.w < 44 || t.h < 44);

  // pairs closer than 8px, ignoring nested targets
  const els = Array.from(document.querySelectorAll('a, button, select, summary, input, textarea, [role="button"]'))
    .filter(visible);
  const closePairs = [];
  for (let i = 0; i < els.length; i++) {
    for (let j = i + 1; j < els.length; j++) {
      const a = els[i], b = els[j];
      if (a.contains(b) || b.contains(a)) continue;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const dx = Math.max(0, Math.max(ra.left - rb.right, rb.left - ra.right));
      const dy = Math.max(0, Math.max(ra.top - rb.bottom, rb.top - ra.bottom));
      const dist = Math.hypot(dx, dy);
      if (dist < 8) {
        closePairs.push({
          a: sel(a) + ' ' + label(a),
          b: sel(b) + ' ' + label(b),
          gap: Math.round(dist * 10) / 10,
        });
      }
    }
  }

  // ---------- fonts ----------
  const parseColor = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return { r: 0, g: 0, b: 0, a: 1 };
    const p = m[1].split(',').map(x => parseFloat(x.trim()));
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const contrast = (a, b) => {
    const l1 = lum(a), l2 = lum(b);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const blend = (fg, bg) => ({
    r: Math.round(fg.r * fg.a + bg.r * (1 - fg.a)),
    g: Math.round(fg.g * fg.a + bg.g * (1 - fg.a)),
    b: Math.round(fg.b * fg.a + bg.b * (1 - fg.a)),
    a: 1,
  });
  const bgOf = (el) => {
    const stack = [];
    let node = el;
    while (node) {
      const c = parseColor(getComputedStyle(node).backgroundColor);
      if (c.a > 0) stack.push(c);
      if (c.a === 1) break;
      node = node.parentElement;
    }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = stack.length - 1; i >= 0; i--) base = blend(stack[i], base);
    return base;
  };
  const fontItems = [];
  const fontSelectors = 'p, li, td, th, code, pre code, svg text, svg tspan, foreignObject span, foreignObject p, foreignObject div, h1, h2, h3, h4, blockquote, dt, dd';
  for (const el of document.querySelectorAll(fontSelectors)) {
    if (!visible(el)) continue;
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize);
    if (!(size > 0)) continue;
    const inDiagram = !!el.closest('[data-interactive-diagram]');
    fontItems.push({
      sel: sel(el),
      text: text.slice(0, 32),
      px: Math.round(size * 100) / 100,
      inDiagram,
      svg: !!el.closest('svg'),
    });
  }
  const under14 = fontItems.filter(f => f.px < 14);

  // diagram painted label size = computed px * (stage width / viewBox width)
  const diagramLabels = [];
  for (const widget of document.querySelectorAll('[data-interactive-diagram]')) {
    const svg = widget.querySelector('.diagram-stage svg');
    if (!svg) continue;
    const vb = (svg.getAttribute('viewBox') || '').split(/\s+/).map(Number);
    const vbW = vb[2] || 0;
    const stageW = svg.getBoundingClientRect().width;
    const scale = vbW > 0 ? stageW / vbW : 0;
    const stepVis = widget.querySelector('[data-diagram-step]:not([hidden])');
    if (!stepVis) continue;
    const labels = stepVis.querySelectorAll('text, tspan, .nodeLabel, .edgeLabel, foreignObject span, foreignObject p, foreignObject div');
    let minPx = Infinity, minPainted = Infinity, count = 0;
    for (const el of labels) {
      const text = (el.textContent || '').trim();
      if (!text) continue;
      const px = parseFloat(getComputedStyle(el).fontSize);
      if (!(px > 0)) continue;
      count++;
      minPx = Math.min(minPx, px);
      minPainted = Math.min(minPainted, px * scale);
    }
    diagramLabels.push({
      title: (widget.querySelector('h2') || {}).textContent,
      layout: widget.dataset.diagramLayout || null,
      viewBoxWidth: vbW,
      stageWidth: Math.round(stageW * 10) / 10,
      scale: Math.round(scale * 1000) / 1000,
      labelCount: count,
      minComputedPx: count ? Math.round(minPx * 100) / 100 : null,
      minPaintedPx: count ? Math.round(minPainted * 100) / 100 : null,
    });
  }

  // ---------- tables and code blocks ----------
  const tables = [];
  for (const t of document.querySelectorAll('table')) {
    if (!visible(t)) continue;
    const r = t.getBoundingClientRect();
    let wrapper = t.parentElement;
    let scrollBox = null;
    while (wrapper && wrapper !== document.body) {
      const cs = getComputedStyle(wrapper);
      if (/(auto|scroll)/.test(cs.overflowX)) { scrollBox = wrapper; break; }
      wrapper = wrapper.parentElement;
    }
    tables.push({
      sel: sel(t),
      pageW: Math.round(r.width * 10) / 10,
      right: Math.round(r.right * 10) / 10,
      viewport: vw,
      widensPage: r.right > vw + 1,
      scrollBox: scrollBox ? sel(scrollBox) : null,
      scrollBoxOverflow: scrollBox ? scrollBox.scrollWidth - scrollBox.clientWidth : null,
    });
  }
  const codeBlocks = [];
  for (const pre of document.querySelectorAll('pre')) {
    if (!visible(pre)) continue;
    const r = pre.getBoundingClientRect();
    const cs = getComputedStyle(pre);
    const wrapper = pre.closest('.code-wrapper');
    let scrollBox = null;
    let node = pre;
    while (node && node !== document.body) {
      if (/(auto|scroll)/.test(getComputedStyle(node).overflowX)) { scrollBox = node; break; }
      node = node.parentElement;
    }
    codeBlocks.push({
      sel: sel(pre),
      pageW: Math.round(r.width * 10) / 10,
      right: Math.round(r.right * 10) / 10,
      widensPage: r.right > vw + 1,
      overflowX: cs.overflowX,
      scrollBox: scrollBox ? sel(scrollBox) : null,
      scrollBoxOverflow: scrollBox ? scrollBox.scrollWidth - scrollBox.clientWidth : null,
      insideDiagram: !!pre.closest('[data-interactive-diagram]'),
    });
  }

  // ---------- nav + toc + hover ----------
  const nav = {
    toggle: (() => {
      const b = document.querySelector('#toggle-button');
      if (!b || !visible(b)) return null;
      const r = b.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), visible: true };
    })(),
    desktopNavDisplay: (() => {
      const n = document.querySelector('header nav');
      return n ? getComputedStyle(n).display : null;
    })(),
    logo: (() => {
      const a = document.querySelector('header a[href=""]');
      if (!a) return null;
      const r = a.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    })(),
    mobileMenuItems: null,
  };
  const mm = document.querySelector('#mobile-menu-container');
  if (mm) {
    const links = Array.from(mm.querySelectorAll('a'));
    nav.mobileMenuItems = links.map(a => ({
      text: (a.textContent || '').replace(/\s+/g, ' ').trim(),
      href: a.getAttribute('href'),
    }));
  }
  const toc = {
    mobileDetails: !!document.querySelector('details group'),
    mobileSummary: (() => {
      const s = document.querySelector('#mobile-toc-content');
      const det = s ? s.closest('details') : null;
      const sum = det ? det.querySelector('summary') : null;
      if (!sum) return null;
      const r = sum.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), visible: visible(sum) };
    })(),
    mobileLinks: (() => {
      const s = document.querySelector('#mobile-toc-content');
      return s ? s.querySelectorAll('a').length : null;
    })(),
    desktopAsideDisplay: (() => {
      const a = document.querySelector('aside');
      return a ? getComputedStyle(a).display : null;
    })(),
  };
  const hover = {
    hoverNone: matchMedia('(hover: none)').matches,
    pointerCoarse: matchMedia('(pointer: coarse)').matches,
    copyButton: (() => {
      const b = document.querySelector('.copy-button');
      if (!b) return null;
      return { opacity: getComputedStyle(b).opacity, display: getComputedStyle(b).display };
    })(),
    submissionMenu: document.querySelectorAll('.submission-menu').length,
  };

  // ---------- contrast ----------
  const textEls = Array.from(document.querySelectorAll('body *')).filter(el => {
    if (!visible(el)) return false;
    if (el.closest('[hidden]')) return false;
    // Only elements whose own direct text is non-empty.
    const own = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    return own;
  });
  const contrastItems = [];
  for (const el of textEls) {
    const cs = getComputedStyle(el);
    const fg = parseColor(cs.color);
    const bg = bgOf(el);
    const ratio = contrast(blend(fg, bg), bg);
    const px = parseFloat(cs.fontSize);
    const bold = parseInt(cs.fontWeight, 10) >= 700;
    const large = px >= 24 || (bold && px >= 18.66);
    const required = large ? 3 : 4.5;
    if (ratio < required) {
      contrastItems.push({
        sel: sel(el),
        text: (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40),
        color: cs.color,
        bg: `rgb(${bg.r}, ${bg.g}, ${bg.b})`,
        px: Math.round(px * 10) / 10,
        bigText: large,
        ratio: Math.round(ratio * 100) / 100,
        required,
      });
    }
  }
  const minContrast = contrastItems.sort((a, b) => a.ratio - b.ratio).slice(0, 40);

  return {
    url: location.pathname,
    viewport: { w: window.innerWidth, h: window.innerHeight },
    overflow,
    targets: { count: targets.length, under44, closePairs: closePairs.slice(0, 40) },
    fonts: { count: fontItems.length, under14: under14.slice(0, 60), minPx: Math.min(...fontItems.map(f => f.px)) },
    diagramLabels,
    tables,
    codeBlocks,
    nav,
    toc,
    hover,
    contrast: { theme: document.documentElement.getAttribute('data-theme'), violations: minContrast },
  };
};

(async () => {
  const browser = await chromium.launch();
  const out = [];
  const errors = [];
  for (const width of WIDTHS) {
    const context = await browser.newContext({
      viewport: { width: width.w, height: width.h },
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block',
      deviceScaleFactor: 2,
    });
    for (const p of PAGES) {
      const page = await context.newPage();
      page.on('pageerror', e => errors.push({ width: width.w, page: p.key, error: String(e).slice(0, 200) }));
      try {
        await page.goto(BASE + p.path, { waitUntil: 'load', timeout: 45000 });
        await page.waitForTimeout(700);
        // reveal diagram widgets far down the page
        if (p.key === 'act3') {
          await page.evaluate(() => {
            for (const w of document.querySelectorAll('[data-interactive-diagram]')) {
              w.scrollIntoView({ block: 'start' });
            }
            window.scrollTo(0, 0);
          });
          await page.waitForTimeout(2500);
        }
        const dark = await page.evaluate(INIT);
        // light theme: flip the attribute the CSS keys on
        await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
        await page.waitForTimeout(250);
        const light = await page.evaluate(INIT);
        out.push({ width: width.w, page: p.key, path: p.path, dark, light });
      } catch (e) {
        out.push({ width: width.w, page: p.key, path: p.path, error: String(e).slice(0, 300) });
      }
      await page.close();
    }
    await context.close();
  }
  // contrast on other themes is same CSS; dark is default.
  fs.writeFileSync('C:/Users/Ren/AppData/Local/Temp/impeccable-audit-scratch/layout.json', JSON.stringify({ out, errors }, null, 2));
  console.log('done', out.length, 'page runs;', errors.length, 'page errors');
  await browser.close();
})();
